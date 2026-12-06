import { RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type { AuthUser, OrderRecord, OrderStatus } from '../types/shop.ts';
import { formatTomanPrice, formatWeight } from '../utils/shopHelpers.ts';

interface OrdersViewProps {
  authUser: AuthUser | null;
  authToken: string | null;
  onOpenAuth: () => void;
  onBackToStore: () => void;
}

const ORDER_STEPS: Array<{ key: OrderStatus; label: string }> = [
  { key: 'pending', label: 'ثبت شده' },
  { key: 'processing', label: 'در حال آماده‌سازی' },
  { key: 'shipped', label: 'ارسال شده' },
  { key: 'delivered', label: 'تحویل داده شده' },
];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'در انتظار بررسی',
  processing: 'در حال آماده‌سازی',
  shipped: 'ارسال شده',
  delivered: 'تحویل داده شده',
  cancelled: 'لغو شده',
};

export function OrdersView({
  authUser,
  authToken,
  onOpenAuth,
  onBackToStore,
}: OrdersViewProps) {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchOrders = useCallback(async () => {
    if (!authToken) return;
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/orders/my', {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });
      const json = (await response.json()) as {
        success?: boolean;
        data?: OrderRecord[];
        message?: string;
      };

      if (!response.ok || !json.success) {
        throw new Error(json.message || 'خطا در دریافت وضعیت سفارشات.');
      }

      setOrders(json.data || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'امکان دریافت سفارشات وجود ندارد.'
      );
    } finally {
      setLoading(false);
    }
  }, [authToken]);

  useEffect(() => {
    if (authToken) {
      void fetchOrders();
    } else {
      setOrders([]);
    }
  }, [authToken, fetchOrders]);

  if (!authUser || !authToken) {
    return (
      <section className="max-w-[900px] mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-[#E5DDD0] rounded-2xl p-8 text-center space-y-4">
          <h1 className="text-2xl font-bold text-[#26201B]">
            پیگیری وضعیت سفارشات
          </h1>
          <p className="text-sm text-[#5A4E44] max-w-md mx-auto leading-relaxed">
            برای مشاهده تاریخچه خریدها و بررسی وضعیت لحظه‌ای ارسال سفارشات خود،
            ابتدا وارد حساب کاربری شوید.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#23422A] rounded-lg hover:bg-[#2F5939] cursor-pointer"
            >
              ورود یا ثبت‌نام
            </button>
            <button
              type="button"
              onClick={onBackToStore}
              className="px-5 py-2.5 text-sm font-medium text-[#4D4238] border border-[#CFC3B2] rounded-lg hover:bg-[#EFE8DC] cursor-pointer"
            >
              بازگشت به فروشگاه
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-[1000px] mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E5DDD0] pb-4">
        <div>
          <h1 className="text-2xl font-bold text-[#26201B]">
            سفارش‌های {authUser.name}
          </h1>
          <p className="text-sm text-[#6B5D52] mt-1">
            وضعیت آماده‌سازی و ارسال سفارش‌های ثبت‌شده شما
          </p>
        </div>

        <button
          type="button"
          onClick={() => void fetchOrders()}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#23422A] border border-[#CFC3B2] bg-white rounded-lg hover:bg-[#EFE8DC] cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>بروزرسانی وضعیت</span>
        </button>
      </div>

      {error && (
        <div className="bg-[#FDF1EF] border border-[#ECC8C3] text-[#8F291E] rounded-xl p-4 text-sm">
          {error}
        </div>
      )}

      {!loading && orders.length === 0 ? (
        <div className="bg-white border border-[#E5DDD0] rounded-2xl p-10 text-center space-y-3">
          <p className="text-base font-semibold text-[#4D4238]">
            هنوز سفارشی ثبت نکرده‌اید
          </p>
          <p className="text-sm text-[#6B5D52]">
            پس از افزودن گیاهان دارویی به سبد خرید و ثبت سفارش، مراحل ارسال اینجا
            نمایش داده می‌شود.
          </p>
          <button
            type="button"
            onClick={onBackToStore}
            className="px-5 py-2.5 text-sm font-medium text-white bg-[#23422A] rounded-lg hover:bg-[#2F5939] cursor-pointer"
          >
            مشاهده محصولات
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => {
            const stepIndex = ORDER_STEPS.findIndex(
              (step) => step.key === order.status
            );
            const isCancelled = order.status === 'cancelled';

            return (
              <article
                key={order._id}
                className="bg-white border border-[#E5DDD0] rounded-2xl p-5 sm:p-6 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EFE8DC] pb-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="font-bold text-[#26201B] tabular-nums">
                        سفارش {order.orderNumber}
                      </span>
                      <span className="text-[#8E8176]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-xs text-[#6B5D52] tabular-nums">
                        {new Date(order.createdAt).toLocaleDateString('fa-IR')}
                      </span>
                    </div>
                    <p className="text-xs text-[#5A4E44]">
                      {order.destinationCity
                        ? `${order.destinationProvince || ''}، ${order.destinationCity} — `
                        : ''}
                      نشانی ارسال: {order.shippingAddress}
                    </p>
                    {(order.shippingCarrier || order.totalWeightGrams) && (
                      <p className="text-xs text-[#6B5D52] tabular-nums">
                        روش ارسال: {order.shippingCarrier || 'پستکس'}
                        {order.totalWeightGrams
                          ? ` · وزن مرسوله: ${formatWeight(order.totalWeightGrams)}`
                          : ''}
                        {` · هزینه ارسال: ${formatTomanPrice(order.shippingFee)} تومان`}
                      </p>
                    )}
                  </div>

                  <div className="text-right sm:text-left">
                    <p className="text-xs font-semibold text-[#23422A]">
                      وضعیت: {ORDER_STATUS_LABELS[order.status]}
                    </p>
                    <p className="text-base font-bold text-[#26201B] tabular-nums mt-0.5">
                      {formatTomanPrice(order.totalAmount)} تومان
                    </p>
                  </div>
                </div>

                {isCancelled ? (
                  <p className="text-xs font-medium text-[#8F291E] bg-[#FDF1EF] border border-[#ECC8C3] rounded-lg px-3 py-2">
                    این سفارش لغو شده است.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {ORDER_STEPS.map((step, idx) => {
                      const reached = stepIndex >= idx;
                      return (
                        <div
                          key={step.key}
                          className={`px-3 py-2 rounded-lg border text-xs font-medium text-center ${
                            reached
                              ? 'bg-[#EDF3EE] border-[#B7D0BC] text-[#23422A]'
                              : 'bg-[#FAF7F2] border-[#E5DDD0] text-[#8E8176]'
                          }`}
                        >
                          {step.label}
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="space-y-1.5 text-sm">
                  {order.items.map((item, idx) => (
                    <div
                      key={`${order._id}-${item.productId}-${item.unitLabel || idx}`}
                      className="flex items-start justify-between gap-3 text-[#4D4238] py-1.5 border-b border-dashed border-[#EFE8DC] last:border-b-0"
                    >
                      <div>
                        <span>
                          {item.name}
                          {item.unitLabel ? (
                            <span className="text-xs text-[#6B5D52] mr-1.5">
                              ({item.unitLabel})
                            </span>
                          ) : null}{' '}
                          ×{' '}
                          <span className="tabular-nums">
                            {formatTomanPrice(item.quantity)}
                          </span>
                        </span>
                        {item.isCustomBlend && item.blendComponents && item.blendComponents.length > 0 && (
                          <p className="text-[11px] text-[#7A5418] mt-0.5">
                            اجزای ترکیب: {item.blendComponents.join('، ')}
                          </p>
                        )}
                      </div>
                      <span className="tabular-nums font-medium shrink-0">
                        {formatTomanPrice(item.price * item.quantity)} تومان
                      </span>
                    </div>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
