import { Minus, Package, Plus, Trash2, Truck, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import type {
  AuthUser,
  CartItem,
  IranCity,
  OrderRecord,
  ShippingQuoteOption,
  ShippingQuoteResponse,
} from '../types/shop.ts';
import {
  calculateCartTotals,
  formatTomanPrice,
  formatWeight,
} from '../utils/shopHelpers.ts';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  authUser: AuthUser | null;
  authToken: string | null;
  onClose: () => void;
  onUpdateQty: (cartKey: string, nextQty: number) => void;
  onClearCart: () => void;
  onRequireAuth: () => void;
  onOrderCreated: () => Promise<void> | void;
  onViewOrders: () => void;
}

export function CartDrawer({
  isOpen,
  items,
  authUser,
  authToken,
  onClose,
  onUpdateQty,
  onClearCart,
  onRequireAuth,
  onOrderCreated,
  onViewOrders,
}: CartDrawerProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [createdOrder, setCreatedOrder] = useState<OrderRecord | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // وضعیت محاسبه ارسال پستکس
  const [cities, setCities] = useState<IranCity[]>([]);
  const [provinces, setProvinces] = useState<string[]>([]);
  const [selectedProvince, setSelectedProvince] = useState('تهران');
  const [selectedCityCode, setSelectedCityCode] = useState<number>(1);
  const [quoteData, setQuoteData] = useState<ShippingQuoteResponse | null>(null);
  const [selectedServiceCode, setSelectedServiceCode] = useState<string>('PISHTAZ');
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  useEffect(() => {
    if (authUser) {
      setCustomerName(authUser.name);
      setCustomerPhone(authUser.phone || authUser.email || '');
    } else {
      setCustomerName('');
      setCustomerPhone('');
    }
  }, [authUser]);

  useEffect(() => {
    if (!isOpen || cities.length > 0) return;

    fetch('/api/shipping/cities')
      .then((res) => res.json())
      .then(
        (json: {
          success?: boolean;
          provinces?: string[];
          cities?: IranCity[];
        }) => {
          if (json.success && Array.isArray(json.cities) && json.cities.length > 0) {
            setCities(json.cities);
            setProvinces(json.provinces || []);
          }
        }
      )
      .catch(() => {
        // در صورت خطای موقت شبکه، بار بعدی دوباره تلاش می‌شود
      });
  }, [isOpen, cities.length]);

  const provinceCities = useMemo(
    () => cities.filter((c) => c.province === selectedProvince),
    [cities, selectedProvince]
  );

  const rawTotals = useMemo(() => calculateCartTotals(items, 0), [items]);

  useEffect(() => {
    if (!isOpen || items.length === 0 || rawTotals.totalWeightGrams <= 0) {
      setQuoteData(null);
      return;
    }

    const controller = new AbortController();
    setQuoteLoading(true);
    setQuoteError(null);

    fetch('/api/shipping/quote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        destinationCityCode: selectedCityCode,
        weightGrams: rawTotals.totalWeightGrams,
        parcelValueToman: rawTotals.subtotal,
      }),
      signal: controller.signal,
    })
      .then((res) => res.json())
      .then(
        (json: {
          success?: boolean;
          data?: ShippingQuoteResponse;
          message?: string;
        }) => {
          if (!json.success || !json.data) {
            throw new Error(json.message || 'خطا در استعلام نرخ ارسال پستکس.');
          }
          setQuoteData(json.data);
          setSelectedServiceCode((prev) =>
            json.data!.quotes.some((q) => q.serviceCode === prev)
              ? prev
              : json.data!.quotes[0]?.serviceCode || 'PISHTAZ'
          );
        }
      )
      .catch((err) => {
        if ((err as Error).name === 'AbortError') return;
        setQuoteError(
          err instanceof Error ? err.message : 'استعلام نرخ ارسال ناموفق بود.'
        );
      })
      .finally(() => {
        setQuoteLoading(false);
      });

    return () => controller.abort();
  }, [isOpen, items.length, rawTotals.totalWeightGrams, rawTotals.subtotal, selectedCityCode]);

  if (!isOpen) return null;

  const selectedQuote: ShippingQuoteOption | undefined =
    quoteData?.quotes.find((q) => q.serviceCode === selectedServiceCode) ||
    quoteData?.quotes[0];

  const { subtotal, totalWeightGrams, shippingFee, grandTotal } =
    calculateCartTotals(items, selectedQuote?.priceToman ?? null);

  const handleProvinceChange = (nextProvince: string) => {
    setSelectedProvince(nextProvince);
    const firstCity = cities.find((c) => c.province === nextProvince);
    if (firstCity) {
      setSelectedCityCode(firstCity.code);
    }
  };

  const handleCheckout = async (e: FormEvent) => {
    e.preventDefault();

    if (!authUser || !authToken) {
      onRequireAuth();
      return;
    }

    if (!customerName.trim() || !customerPhone.trim() || !customerAddress.trim()) {
      setFormError('لطفاً نام، شماره تماس و نشانی کامل ارسال را وارد کنید.');
      return;
    }

    setFormError(null);
    setSubmitting(true);

    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerContact: customerPhone.trim(),
          destinationCityCode: selectedCityCode,
          shippingMethod: selectedQuote?.serviceCode || selectedServiceCode,
          shippingAddress: customerAddress.trim(),
          items: items.map((item) =>
            item.isCustomBlend && item.customBlend
              ? {
                  isCustomBlend: true,
                  blendComponentIds: item.customBlend.componentIds,
                  blendWeightGrams: item.customBlend.totalWeightGrams,
                  quantity: item.quantity,
                }
              : {
                  productId: item.product._id,
                  unitLabel: item.selectedOption.label,
                  quantity: item.quantity,
                }
          ),
        }),
      });

      const data = (await response.json()) as {
        success?: boolean;
        data?: OrderRecord;
        message?: string;
      };

      if (!response.ok || !data.success || !data.data) {
        throw new Error(data.message || 'ثبت سفارش انجام نشد.');
      }

      setCreatedOrder(data.data);
      onClearCart();
      await onOrderCreated();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'خطا در ثبت سفارش. دوباره تلاش کنید.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setCreatedOrder(null);
    setFormError(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40"
      role="dialog"
      aria-modal="true"
      aria-label="سبد خرید"
      onClick={resetAndClose}
    >
      <div
        className="w-full max-w-md h-full bg-[#FAF7F2] border-r border-[#DFD5C5] flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#E5DDD0] flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#26201B]">سبد خرید شما</h2>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="بستن سبد خرید"
            className="p-2 rounded-lg text-[#5A4E44] hover:bg-[#EDE5D8] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {createdOrder ? (
            <div className="bg-white border border-[#DFD5C5] rounded-xl p-6 text-center space-y-4">
              <p className="text-sm font-bold text-[#23422A]">
                سفارش شما با کد {createdOrder.orderNumber} ثبت شد
              </p>
              <p className="text-xs text-[#5A4E44] leading-relaxed">
                ارسال به {createdOrder.destinationProvince}، {createdOrder.destinationCity} با{' '}
                {createdOrder.shippingCarrier} ({formatWeight(createdOrder.totalWeightGrams || 0)})
              </p>
              <p className="text-sm text-[#5A4E44] leading-relaxed">
                می‌توانید مراحل آماده‌سازی و ارسال را در بخش پیگیری سفارش مشاهده
                کنید.
              </p>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    resetAndClose();
                    onViewOrders();
                  }}
                  className="w-full py-2.5 text-sm font-semibold text-white bg-[#23422A] rounded-lg hover:bg-[#2F5939] cursor-pointer"
                >
                  پیگیری وضعیت سفارش
                </button>
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="w-full py-2.5 text-sm font-medium text-[#4D4238] border border-[#CFC3B2] rounded-lg hover:bg-[#EFE8DC] cursor-pointer"
                >
                  بازگشت به فروشگاه
                </button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <p className="text-base font-medium text-[#4D4238]">
                سبد خرید شما خالی است
              </p>
              <p className="text-sm text-[#7A6E63]">
                گیاهان دارویی یا دمنوش مورد نیازتان را با وزن دلخواه انتخاب کنید.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map(({ key, product, selectedOption, quantity, isCustomBlend, customBlend }) => (
                <div
                  key={key}
                  className="bg-white border border-[#E5DDD0] rounded-xl p-4 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1">
                    <h3 className="text-sm font-semibold text-[#1D1B18]">
                      {product.name}
                    </h3>
                    {isCustomBlend && customBlend ? (
                      <p className="text-[11px] text-[#7A5418] leading-relaxed">
                        ترکیب سفارشی ({customBlend.dominantTemperament}) · شامل ۱۰٪ تخفیف پکیج
                      </p>
                    ) : null}
                    <p className="text-xs text-[#6B5D52]">
                      مقدار: <strong className="text-[#1D1B18]">{selectedOption.label}</strong>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      وزن: <span className="tabular-nums">{formatWeight(selectedOption.weightGrams * quantity)}</span>
                    </p>
                    <p className="text-sm font-medium text-[#1B3B2B] tabular-nums">
                      {formatTomanPrice(selectedOption.price * quantity)} تومان
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onUpdateQty(key, quantity - 1)}
                      aria-label={`کاهش تعداد ${product.name} (${selectedOption.label})`}
                      className="w-8 h-8 rounded-lg border border-[#DDD3C4] flex items-center justify-center text-[#4D4238] hover:bg-[#F1EAE0] cursor-pointer"
                    >
                      {quantity === 1 ? (
                        <Trash2 className="w-3.5 h-3.5" />
                      ) : (
                        <Minus className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <span className="w-7 text-center text-sm font-semibold tabular-nums">
                      {formatTomanPrice(quantity)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateQty(key, quantity + 1)}
                      disabled={quantity >= product.stock}
                      aria-label={`افزایش تعداد ${product.name} (${selectedOption.label})`}
                      className="w-8 h-8 rounded-lg border border-[#DDD3C4] flex items-center justify-center text-[#4D4238] hover:bg-[#F1EAE0] disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}

              {/* محاسبه‌گر ارسال پستکس بر اساس شهر مقصد و وزن مرسوله */}
              <div className="bg-white border border-[#E5DDD0] rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-[#26201B]">
                    <Truck className="w-4 h-4 text-[#23422A]" aria-hidden="true" />
                    <span>محاسبه ارسال پستکس</span>
                  </div>
                  <span className="text-xs text-[#6B5D52] tabular-nums inline-flex items-center gap-1">
                    <Package className="w-3.5 h-3.5" aria-hidden="true" />
                    وزن بار: {formatWeight(totalWeightGrams)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label
                      htmlFor="shipping-province"
                      className="block text-xs text-[#5A4E44] mb-1"
                    >
                      استان مقصد
                    </label>
                    <select
                      id="shipping-province"
                      value={selectedProvince}
                      onChange={(e) => handleProvinceChange(e.target.value)}
                      className="w-full px-2.5 py-2 text-xs bg-[#FAF7F2] border border-[#DDD3C4] rounded-lg focus:outline-none focus:border-[#23422A]"
                    >
                      {provinces.length > 0 ? (
                        provinces.map((prov) => (
                          <option key={prov} value={prov}>
                            {prov}
                          </option>
                        ))
                      ) : (
                        <option value="تهران">تهران</option>
                      )}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="shipping-city"
                      className="block text-xs text-[#5A4E44] mb-1"
                    >
                      شهر مقصد
                    </label>
                    <select
                      id="shipping-city"
                      value={selectedCityCode}
                      onChange={(e) => setSelectedCityCode(Number(e.target.value))}
                      className="w-full px-2.5 py-2 text-xs bg-[#FAF7F2] border border-[#DDD3C4] rounded-lg focus:outline-none focus:border-[#23422A]"
                    >
                      {provinceCities.length > 0 ? (
                        provinceCities.map((city) => (
                          <option key={city.code} value={city.code}>
                            {city.name}
                          </option>
                        ))
                      ) : (
                        <option value={1}>تهران</option>
                      )}
                    </select>
                  </div>
                </div>

                {quoteLoading ? (
                  <p className="text-xs text-[#6B5D52] py-1">
                    در حال استعلام نرخ ارسال پستکس...
                  </p>
                ) : quoteError ? (
                  <p className="text-xs text-[#9C2F24]" role="alert">
                    {quoteError}
                  </p>
                ) : quoteData ? (
                  <div className="space-y-2">
                    <p className="text-[11px] text-[#6B5D52]">
                      مبدأ: {quoteData.originCity.name} ← مقصد:{' '}
                      {quoteData.destinationCity.name} · وزن کل با بسته‌بندی:{' '}
                      <span className="tabular-nums">
                        {formatWeight(quoteData.chargeableWeightGrams)}
                      </span>
                    </p>
                    <div className="space-y-1.5" role="radiogroup" aria-label="انتخاب روش ارسال پستکس">
                      {quoteData.quotes.map((quote) => {
                        const checked =
                          quote.serviceCode ===
                          (selectedQuote?.serviceCode || selectedServiceCode);
                        return (
                          <label
                            key={quote.serviceCode}
                            className={`flex items-center justify-between gap-2 p-2.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                              checked
                                ? 'bg-[#EDF3EE] border-[#23422A] text-[#26201B]'
                                : 'bg-[#FAF7F2] border-[#E5DDD0] text-[#4D4238] hover:bg-[#F2ECE1]'
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <input
                                type="radio"
                                name="postex-method"
                                value={quote.serviceCode}
                                checked={checked}
                                onChange={() =>
                                  setSelectedServiceCode(quote.serviceCode)
                                }
                                className="accent-[#23422A]"
                              />
                              <span>
                                <strong className="block font-semibold">
                                  {quote.serviceName}
                                </strong>
                                <span className="text-[11px] text-[#6B5D52]">
                                  {quote.deliverySla}
                                </span>
                              </span>
                            </span>
                            <span className="font-bold text-[#23422A] tabular-nums whitespace-nowrap">
                              {formatTomanPrice(quote.priceToman)} تومان
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="bg-[#F2ECE1] rounded-xl p-4 space-y-2 text-sm">
                <div className="flex justify-between text-[#5A4E44]">
                  <span>جمع کالاها</span>
                  <span className="tabular-nums">
                    {formatTomanPrice(subtotal)} تومان
                  </span>
                </div>
                <div className="flex justify-between text-[#5A4E44]">
                  <span>
                    هزینه ارسال — {selectedQuote?.serviceName || 'پستکس'}
                  </span>
                  <span className="tabular-nums">
                    {formatTomanPrice(shippingFee)} تومان
                  </span>
                </div>
                <div className="flex justify-between font-bold text-[#26201B] pt-2 border-t border-[#DFD5C5]">
                  <span>مبلغ قابل پرداخت</span>
                  <span className="tabular-nums text-[#23422A]">
                    {formatTomanPrice(grandTotal)} تومان
                  </span>
                </div>
              </div>

              {!authUser || !authToken ? (
                <div className="bg-white border border-[#DFD5C5] rounded-xl p-4 space-y-3">
                  <p className="text-xs font-semibold text-[#4D4238] leading-relaxed">
                    ثبت سفارش فقط برای اعضای فروشگاه امکان‌پذیر است. برای ادامه
                    خرید وارد حساب شوید یا با ایمیل/شماره تلفن ثبت‌نام کنید.
                  </p>
                  <button
                    type="button"
                    onClick={onRequireAuth}
                    className="w-full py-3 text-sm font-semibold text-white bg-[#23422A] rounded-lg hover:bg-[#2F5939] cursor-pointer transition-colors"
                  >
                    ورود یا ثبت‌نام برای ثبت سفارش
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleCheckout}
                  className="pt-2 border-t border-[#E5DDD0] space-y-3"
                >
                  <p className="text-sm font-semibold text-[#26201B]">
                    مشخصات تحویل سفارش ({authUser.name})
                  </p>

                  <div>
                    <label
                      htmlFor="checkout-name"
                      className="block text-xs text-[#5A4E44] mb-1"
                    >
                      نام و نام خانوادگی گیرنده
                    </label>
                    <input
                      id="checkout-name"
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="مثلاً: سارا محمدی"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#DDD3C4] rounded-lg focus:outline-none focus:border-[#23422A]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-phone"
                      className="block text-xs text-[#5A4E44] mb-1"
                    >
                      شماره تماس یا ایمیل پیگیری
                    </label>
                    <input
                      id="checkout-phone"
                      type="text"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="09120000000"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#DDD3C4] rounded-lg focus:outline-none focus:border-[#23422A] tabular-nums"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-address"
                      className="block text-xs text-[#5A4E44] mb-1"
                    >
                      نشانی دقیق ارسال (در شهر {quoteData?.destinationCity.name || 'انتخابی'})
                    </label>
                    <textarea
                      id="checkout-address"
                      rows={2}
                      value={customerAddress}
                      onChange={(e) => setCustomerAddress(e.target.value)}
                      placeholder="خیابان، کوچه، پلاک، واحد و کد پستی"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#DDD3C4] rounded-lg focus:outline-none focus:border-[#23422A]"
                    />
                  </div>

                  {formError && (
                    <p className="text-xs text-[#9C2F24]" role="alert">
                      {formError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting || quoteLoading}
                    className="w-full py-3 text-sm font-semibold text-white bg-[#23422A] rounded-lg hover:bg-[#2F5939] disabled:opacity-50 cursor-pointer transition-colors"
                  >
                    {submitting ? 'در حال ثبت سفارش...' : 'ثبت نهایی سفارش'}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
