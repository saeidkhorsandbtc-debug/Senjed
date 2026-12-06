import { Heart, Minus, Plus, Star, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type {
  AuthUser,
  Product,
  ProductReview,
  ProductUnitOption,
} from '../types/shop.ts';
import {
  formatTomanPrice,
  formatWeight,
  getProductUnitOptions,
} from '../utils/shopHelpers.ts';
import { BotanicalVisual } from './BotanicalVisual.tsx';

interface ProductModalProps {
  product: Product | null;
  authUser: AuthUser | null;
  authToken: string | null;
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onClose: () => void;
  onAddToCart: (product: Product, option: ProductUnitOption, qty: number) => void;
  onAskAdvisor: (prompt: string) => void;
  onRequireAuth: () => void;
  onReviewSubmitted: () => Promise<void> | void;
}

type DetailTab = 'brewing' | 'science' | 'reviews';

export function ProductModal({
  product,
  authUser,
  authToken,
  isWishlisted,
  onToggleWishlist,
  onClose,
  onAddToCart,
  onAskAdvisor,
  onRequireAuth,
  onReviewSubmitted,
}: ProductModalProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [selectedLabel, setSelectedLabel] = useState<string>('');
  const [qty, setQty] = useState(1);
  const [activeTab, setActiveTab] = useState<DetailTab>('brewing');

  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSuccess, setReviewSuccess] = useState<string | null>(null);
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    setImgFailed(false);
    setQty(1);
    setActiveTab('brewing');
    setReviewError(null);
    setReviewSuccess(null);
    setReviewComment('');
    setReviewRating(5);
    if (product) {
      const opts = getProductUnitOptions(product);
      setSelectedLabel(opts[0]?.label || '');
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const controller = new AbortController();
    setReviewsLoading(true);

    fetch(`/api/products/${product._id}/reviews`, { signal: controller.signal })
      .then((res) => res.json())
      .then((json: { success?: boolean; data?: ProductReview[] }) => {
        if (json.success && Array.isArray(json.data)) {
          setReviews(json.data);
        }
      })
      .catch(() => {
        // چشم‌پوشی از لغو درخواست هنگام بستن پنجره
      })
      .finally(() => {
        setReviewsLoading(false);
      });

    return () => controller.abort();
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [product, onClose]);

  if (!product) return null;

  const isAvailable = product.stock > 0;
  const options = getProductUnitOptions(product);
  const selectedOption =
    options.find((opt) => opt.label === selectedLabel) || options[0];

  const brewing = product.brewingGuide || {
    waterTempC: 90,
    steepMinutes: '۸ تا ۱۰ دقیقه با درپوش قوری',
    dosage: '۱ قاشق غذاخوری برای هر لیوان',
    bestTime: 'عصر یا پیش از خواب',
    pairingTip: 'با مقدار کمی عسل طبیعی سرو شود.',
  };

  const science = product.scientificProfile || {
    botanicalName: 'Herba Naturalis',
    origin: 'مزارع ارگانیک ایران',
    activeCompounds: ['اسانس‌های فرّار طبیعی', 'فلاونوئیدها'],
    precautions: 'در دوران بارداری و مصرف داروهای خاص با پزشک مشورت شود.',
  };

  const avgRating =
    reviews.length > 0
      ? (
          reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
        ).toFixed(1)
      : (product.averageRating ?? 4.9).toFixed(1);

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!authUser || !authToken) {
      onRequireAuth();
      return;
    }

    setReviewError(null);
    setReviewSuccess(null);
    setSubmittingReview(true);

    try {
      const res = await fetch(`/api/products/${product._id}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          rating: reviewRating,
          comment: reviewComment.trim(),
        }),
      });

      const json = (await res.json()) as {
        success?: boolean;
        data?: ProductReview;
        message?: string;
      };

      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.message || 'ثبت دیدگاه انجام نشد.');
      }

      setReviews((prev) => [json.data!, ...prev]);
      setReviewComment('');
      setReviewSuccess('دیدگاه شما با موفقیت ثبت شد.');
      await onReviewSubmitted();
    } catch (err) {
      setReviewError(
        err instanceof Error ? err.message : 'خطا در ارسال دیدگاه.'
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[92vh] overflow-y-auto bg-[#FAF7F2] border border-[#DFD5C5] rounded-2xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* بخش بالایی دو‌ستونه: تصویر و ماژول خرید یکپارچه */}
        <div className="grid grid-cols-1 md:grid-cols-12 border-b border-[#E5DDD0]">
          <div className="md:col-span-5 aspect-[4/3] md:aspect-auto md:h-full bg-[#EFE8DC] relative">
            {product.image && !imgFailed ? (
              <img
                src={product.image}
                alt={product.name}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <BotanicalVisual
                botanicalKey={product.botanicalKey}
                title={product.name}
              />
            )}
          </div>

          <div className="md:col-span-7 p-6 flex flex-col justify-between gap-5">
            <div>
              <div className="flex items-start justify-between gap-4 mb-2">
                <div className="text-xs text-[#5C5046] flex flex-wrap items-center gap-1.5">
                  <span>{product.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>طبع {product.temperament}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-[#B8832A] font-semibold tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-[#B8832A]" aria-hidden="true" />
                    {Number(avgRating).toLocaleString('fa-IR')} ({formatTomanPrice(reviews.length || product.reviewCount || 0)} دیدگاه)
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleWishlist(product._id)}
                    aria-label={
                      isWishlisted ? 'حذف از علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی‌ها'
                    }
                    className={`p-1.5 rounded-lg border cursor-pointer transition-colors ${
                      isWishlisted
                        ? 'bg-[#FDF1EF] border-[#ECC8C3] text-[#9C2F24]'
                        : 'bg-white border-[#DDD3C4] text-[#5C5046] hover:bg-[#EFE8DC]'
                    }`}
                  >
                    <Heart
                      className={`w-4 h-4 ${isWishlisted ? 'fill-[#9C2F24]' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="بستن جزئیات محصول"
                    className="p-1.5 rounded-lg text-[#5C5046] hover:bg-[#EDE5D8] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <h2
                id="product-modal-title"
                className="font-editorial text-2xl sm:text-3xl font-bold text-[#231D18] mb-2"
              >
                {product.name}
              </h2>

              <p className="text-sm text-[#5C5046] leading-relaxed mb-4">
                {product.description}
              </p>

              <p className="text-xs text-[#1B3B2B] font-medium mb-4">
                خواص درمانی: {product.benefits.join(' · ')}
              </p>

              <div className="border-t border-[#E5DDD0] pt-3 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#3B322B]">
                    انتخاب وزن / مقدار ({product.unitType || 'گرم'}):
                  </span>
                  <span className="text-[#5C5046] tabular-nums">
                    وزن مرسوله: {formatWeight(selectedOption.weightGrams * qty)}
                  </span>
                </div>

                <div
                  className="flex flex-wrap gap-1.5"
                  role="group"
                  aria-label="انتخاب مقدار محصول"
                >
                  {options.map((opt) => {
                    const active = opt.label === selectedOption.label;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => setSelectedLabel(opt.label)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#1B3B2B] text-white border-[#1B3B2B]'
                            : 'bg-white text-[#4D4238] border-[#DDD3C4] hover:bg-[#EFE8DC]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="border-t border-[#E5DDD0] pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xl font-bold text-[#1B3B2B] tabular-nums">
                    {formatTomanPrice(selectedOption.price * qty)}
                  </span>
                  <span className="text-xs text-[#5C5046] mr-1">تومان</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setQty((prev) => Math.max(1, prev - 1))}
                    disabled={qty <= 1}
                    aria-label="کاهش تعداد"
                    className="w-8 h-8 rounded-lg border border-[#DDD3C4] bg-white flex items-center justify-center text-[#4D4238] hover:bg-[#F1EAE0] disabled:opacity-40 cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-6 text-center text-sm font-semibold tabular-nums">
                    {formatTomanPrice(qty)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setQty((prev) => Math.min(product.stock, prev + 1))
                    }
                    disabled={!isAvailable || qty >= product.stock}
                    aria-label="افزایش تعداد"
                    className="w-8 h-8 rounded-lg border border-[#DDD3C4] bg-white flex items-center justify-center text-[#4D4238] hover:bg-[#F1EAE0] disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  disabled={!isAvailable}
                  onClick={() => {
                    onAddToCart(product, selectedOption, qty);
                    onClose();
                  }}
                  className="flex-1 px-4 py-2.5 text-sm font-semibold text-white bg-[#1B3B2B] rounded-lg hover:bg-[#27523C] disabled:opacity-50 cursor-pointer transition-colors"
                >
                  {isAvailable
                    ? `افزودن ${selectedOption.label} به سبد`
                    : 'ناموجود'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onAskAdvisor(
                      `درباره خواص، طبع، روش دم‌آوری و احتیاط‌های مصرف «${product.name}» توضیح بده.`
                    );
                  }}
                  className="px-4 py-2.5 text-sm font-medium text-[#4D4238] border border-[#CFC3B2] rounded-lg hover:bg-[#EFE8DC] cursor-pointer transition-colors whitespace-nowrap"
                >
                  سوال از عطار هوشمند
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* بخش تب‌های تخصصی: آیین دم‌آوری | پروفایل علمی | نظرات خریداران */}
        <div className="p-6 space-y-5 bg-white">
          <div
            className="flex items-center gap-1 p-1 bg-[#F3EDE2] rounded-xl overflow-x-auto"
            role="tablist"
            aria-label="جزئیات تخصصی محصول"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'brewing'}
              onClick={() => setActiveTab('brewing')}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'brewing'
                  ? 'bg-white text-[#1B3B2B] shadow-sm'
                  : 'text-[#5C5046] hover:text-[#231D18]'
              }`}
            >
              راهنمای دم‌آوری
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'science'}
              onClick={() => setActiveTab('science')}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'science'
                  ? 'bg-white text-[#1B3B2B] shadow-sm'
                  : 'text-[#5C5046] hover:text-[#231D18]'
              }`}
            >
              پروفایل علمی و احتیاط‌ها
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'reviews'}
              onClick={() => setActiveTab('reviews')}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'reviews'
                  ? 'bg-white text-[#1B3B2B] shadow-sm'
                  : 'text-[#5C5046] hover:text-[#231D18]'
              }`}
            >
              نظرات خریداران ({formatTomanPrice(reviews.length)})
            </button>
          </div>

          {activeTab === 'brewing' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-b border-[#EFE8DC] pb-4">
                <div className="space-y-1">
                  <p className="text-xs text-[#B8832A] font-semibold">دمای ایده‌آل آب</p>
                  <p className="text-sm font-bold text-[#231D18] tabular-nums">
                    {formatTomanPrice(brewing.waterTempC)} درجه سانتی‌گراد
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-[#B8832A] font-semibold">زمان دم‌کشیدن</p>
                  <p className="text-sm font-bold text-[#231D18]">
                    {brewing.steepMinutes}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-[#B8832A] font-semibold">بهترین زمان مصرف</p>
                  <p className="text-sm font-bold text-[#231D18]">
                    {brewing.bestTime}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-[#4D4238] leading-relaxed">
                <p>
                  <strong className="text-[#231D18] ml-1">میزان مصرف:</strong>
                  {brewing.dosage}
                </p>
                <p>
                  <strong className="text-[#231D18] ml-1">پیشنهاد ترکیب:</strong>
                  {brewing.pairingTip}
                </p>
              </div>
            </div>
          )}

          {activeTab === 'science' && (
            <div className="space-y-4 text-sm text-[#4D4238] leading-relaxed">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-b border-[#EFE8DC] pb-4">
                <div>
                  <p className="text-xs text-[#B8832A] font-semibold mb-1">
                    نام علمی (گیاه‌شناسی)
                  </p>
                  <p className="font-mono text-sm text-[#231D18]" dir="ltr">
                    {science.botanicalName || '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#B8832A] font-semibold mb-1">
                    خاستگاه و اقلیم برداشت
                  </p>
                  <p className="font-medium text-[#231D18]">{science.origin}</p>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#231D18] mb-1">
                  ترکیبات مؤثره طبیعی:
                </p>
                <p className="text-sm text-[#1B3B2B] font-medium">
                  {science.activeCompounds.join(' · ')}
                </p>
              </div>

              <div className="bg-[#FAF7F2] border border-[#E5DDD0] rounded-xl p-3.5 text-xs text-[#5C5046] leading-relaxed">
                <strong className="text-[#8F291E] ml-1">احتیاط‌ها و منع مصرف:</strong>
                {science.precautions}
              </div>
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 space-y-3">
                {reviewsLoading ? (
                  <p className="text-xs text-[#5C5046]">در حال بارگذاری دیدگاه‌ها...</p>
                ) : reviews.length === 0 ? (
                  <p className="text-xs text-[#5C5046]">
                    هنوز دیدگاهی برای این محصول ثبت نشده است. اولین نفر باشید!
                  </p>
                ) : (
                  reviews.map((rev) => (
                    <div
                      key={rev._id}
                      className="border-b border-[#EFE8DC] pb-3 last:border-b-0 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#231D18]">
                          {rev.userName}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[#B8832A] font-semibold tabular-nums">
                          <Star
                            className="w-3.5 h-3.5 fill-[#B8832A]"
                            aria-hidden="true"
                          />
                          {formatTomanPrice(rev.rating)} از ۵ ·{' '}
                          <span className="text-[#6B5D52] font-normal">
                            {new Date(rev.createdAt).toLocaleDateString('fa-IR')}
                          </span>
                        </span>
                      </div>
                      <p className="text-sm text-[#4D4238] leading-relaxed">
                        {rev.comment}
                      </p>
                    </div>
                  ))
                )}
              </div>

              <div className="lg:col-span-5 bg-[#FAF7F2] border border-[#E5DDD0] rounded-xl p-4 space-y-3">
                <h3 className="text-sm font-bold text-[#231D18]">
                  ثبت تجربه و امتیاز شما
                </h3>

                {!authUser || !authToken ? (
                  <div className="space-y-3">
                    <p className="text-xs text-[#5C5046] leading-relaxed">
                      برای ثبت دیدگاه و امتیازدهی، ابتدا وارد حساب کاربری خود
                      شوید.
                    </p>
                    <button
                      type="button"
                      onClick={onRequireAuth}
                      className="w-full py-2 text-xs font-semibold text-white bg-[#1B3B2B] rounded-lg hover:bg-[#27523C] cursor-pointer"
                    >
                      ورود یا ثبت‌نام برای ثبت دیدگاه
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleReviewSubmit} className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[#5C5046]">امتیاز شما:</span>
                      <div
                        className="flex items-center gap-1"
                        role="group"
                        aria-label="انتخاب امتیاز ستاره‌ای"
                      >
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setReviewRating(star)}
                            aria-label={`${star} ستاره`}
                            className="p-1 cursor-pointer"
                          >
                            <Star
                              className={`w-4 h-4 ${
                                star <= reviewRating
                                  ? 'fill-[#B8832A] text-[#B8832A]'
                                  : 'text-[#CFC3B2]'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    <textarea
                      rows={3}
                      required
                      minLength={5}
                      maxLength={600}
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="تجربه خود را از عطر، تازگی و کیفیت این گیاه بنویسید..."
                      className="w-full px-3 py-2 text-xs bg-white border border-[#DDD3C4] rounded-lg focus:outline-none focus:border-[#1B3B2B]"
                    />

                    {reviewError && (
                      <p className="text-xs text-[#9C2F24]" role="alert">
                        {reviewError}
                      </p>
                    )}
                    {reviewSuccess && (
                      <p className="text-xs text-[#1B3B2B]">{reviewSuccess}</p>
                    )}

                    <button
                      type="submit"
                      disabled={submittingReview || reviewComment.trim().length < 5}
                      className="w-full py-2 text-xs font-semibold text-white bg-[#1B3B2B] rounded-lg hover:bg-[#27523C] disabled:opacity-50 cursor-pointer"
                    >
                      {submittingReview ? 'در حال ثبت...' : 'ارسال دیدگاه'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
