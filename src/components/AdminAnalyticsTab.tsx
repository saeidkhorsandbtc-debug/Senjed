import { AlertTriangle, BarChart3 } from 'lucide-react';
import { useMemo } from 'react';
import type { OrderRecord, OrderStatus, Product } from '../types/shop.ts';
import { formatTomanPrice } from '../utils/shopHelpers.ts';

interface AdminAnalyticsTabProps {
  products: Product[];
  orders: OrderRecord[];
  onJumpToProducts: () => void;
}

const STATUS_META: Array<{ key: OrderStatus; label: string; color: string }> = [
  { key: 'pending', label: 'در انتظار بررسی', color: '#B8832A' },
  { key: 'processing', label: 'در حال آماده‌سازی', color: '#3E6B50' },
  { key: 'shipped', label: 'ارسال شده', color: '#1B3B2B' },
  { key: 'delivered', label: 'تحویل داده شده', color: '#16A34A' },
  { key: 'cancelled', label: 'لغو شده', color: '#9C2F24' },
];

export function AdminAnalyticsTab({
  products,
  orders,
  onJumpToProducts,
}: AdminAnalyticsTabProps) {
  const analytics = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== 'cancelled');
    const productById = new Map(products.map((p) => [p._id, p]));

    const revenueByCategory = new Map<string, number>();
    const topProductsMap = new Map<
      string,
      { name: string; qty: number; revenue: number }
    >();

    for (const order of activeOrders) {
      for (const item of order.items) {
        const lineRevenue = item.price * item.quantity;
        const catalogProduct = productById.get(item.productId);
        const category = item.isCustomBlend
          ? 'پکیج ترکیبی سفارشی'
          : catalogProduct?.category || 'سایر';

        revenueByCategory.set(
          category,
          (revenueByCategory.get(category) || 0) + lineRevenue
        );

        const existing = topProductsMap.get(item.name) || {
          name: item.name,
          qty: 0,
          revenue: 0,
        };
        existing.qty += item.quantity;
        existing.revenue += lineRevenue;
        topProductsMap.set(item.name, existing);
      }
    }

    const categorySeries = Array.from(revenueByCategory.entries())
      .map(([category, revenue]) => ({ category, revenue }))
      .sort((a, b) => b.revenue - a.revenue);

    const maxCategoryRevenue = Math.max(
      1,
      ...categorySeries.map((c) => c.revenue)
    );

    const statusCounts = STATUS_META.map((s) => ({
      ...s,
      count: orders.filter((o) => o.status === s.key).length,
    }));

    const topProducts = Array.from(topProductsMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    const lowStockProducts = products
      .filter((p) => p.stock <= 12)
      .sort((a, b) => a.stock - b.stock);

    const avgOrderValue =
      activeOrders.length > 0
        ? Math.round(
            activeOrders.reduce((s, o) => s + o.totalAmount, 0) /
              activeOrders.length
          )
        : 0;

    return {
      activeOrderCount: activeOrders.length,
      avgOrderValue,
      categorySeries,
      maxCategoryRevenue,
      statusCounts,
      topProducts,
      lowStockProducts,
    };
  }, [orders, products]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* نمودار فروش به تفکیک دسته‌بندی */}
        <div className="lg:col-span-7 bg-white border border-[#E5DDD0] rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-[#231D18] inline-flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#1B3B2B]" aria-hidden="true" />
                <span>فروش فعال به تفکیک دسته‌بندی</span>
              </h2>
              <p className="text-xs text-[#5C5046]">
                میانگین ارزش هر سفارش فعال:{' '}
                <span className="font-semibold text-[#1B3B2B] tabular-nums">
                  {formatTomanPrice(analytics.avgOrderValue)} تومان
                </span>
              </p>
            </div>
            <span className="text-xs text-[#5C5046] tabular-nums">
              {formatTomanPrice(analytics.activeOrderCount)} سفارش فعال
            </span>
          </div>

          {analytics.categorySeries.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#5C5046] bg-[#FAF7F2] rounded-xl border border-[#EFE8DC]">
              هنوز سفارش فعالی ثبت نشده است. با ثبت اولین سفارش، نمودار فروش
              دسته‌بندی‌ها به‌صورت خودکار رسم می‌شود.
            </div>
          ) : (
            <div className="space-y-3.5">
              {analytics.categorySeries.map((entry) => {
                const pct = Math.max(
                  6,
                  Math.round(
                    (entry.revenue / analytics.maxCategoryRevenue) * 100
                  )
                );
                return (
                  <div key={entry.category} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#231D18]">
                        {entry.category}
                      </span>
                      <span className="text-[#1B3B2B] font-semibold tabular-nums">
                        {formatTomanPrice(entry.revenue)} تومان
                      </span>
                    </div>
                    <div className="h-2.5 w-full bg-[#F3EDE2] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#1B3B2B] rounded-full transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* توزیع وضعیت سفارش‌ها */}
        <div className="lg:col-span-5 bg-white border border-[#E5DDD0] rounded-2xl p-6 space-y-5">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-[#231D18]">
              توزیع وضعیت سفارش‌ها
            </h2>
            <p className="text-xs text-[#5C5046]">
              نمای کلی صف بررسی، ارسال و تحویل
            </p>
          </div>

          <div className="space-y-3">
            {analytics.statusCounts.map((row) => {
              const total = Math.max(1, orders.length);
              const pct = orders.length > 0 ? Math.round((row.count / total) * 100) : 0;
              return (
                <div key={row.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#3B322B] font-medium">
                      {row.label}
                    </span>
                    <span className="tabular-nums text-[#5C5046]">
                      {formatTomanPrice(row.count)} سفارش ({formatTomanPrice(pct)}٪)
                    </span>
                  </div>
                  <div className="h-2 w-full bg-[#F3EDE2] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${row.count > 0 ? Math.max(5, pct) : 0}%`,
                        backgroundColor: row.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ردیف دوم: پرفروش‌ترین اقلام + هشدار موجودی کم */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-[#E5DDD0] rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-[#231D18]">
            پرفروش‌ترین محصولات و پکیج‌ها
          </h2>

          {analytics.topProducts.length === 0 ? (
            <p className="text-xs text-[#5C5046]">
              اطلاعات فروش اقلام پس از ثبت سفارش مشتریان در این جدول نمایش داده
              می‌شود.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-right">
                <thead className="border-b border-[#E5DDD0] text-[#5C5046]">
                  <tr>
                    <th className="py-2 font-semibold">عنوان محصول</th>
                    <th className="py-2 font-semibold">تعداد فروش</th>
                    <th className="py-2 font-semibold">درآمد</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE8DC]">
                  {analytics.topProducts.map((item) => (
                    <tr key={item.name}>
                      <td className="py-2.5 font-medium text-[#231D18]">
                        {item.name}
                      </td>
                      <td className="py-2.5 tabular-nums text-[#5C5046]">
                        {formatTomanPrice(item.qty)} عدد
                      </td>
                      <td className="py-2.5 font-semibold text-[#1B3B2B] tabular-nums">
                        {formatTomanPrice(item.revenue)} تومان
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E5DDD0] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#231D18] inline-flex items-center gap-1.5">
              <AlertTriangle
                className="w-4 h-4 text-[#B8832A]"
                aria-hidden="true"
              />
              <span>هشدار موجودی انبار</span>
            </h2>
            <button
              type="button"
              onClick={onJumpToProducts}
              className="text-xs font-semibold text-[#1B3B2B] hover:underline cursor-pointer"
            >
              مدیریت انبار
            </button>
          </div>

          {analytics.lowStockProducts.length === 0 ? (
            <p className="text-xs text-[#1B3B2B] bg-[#EDF3EE] border border-[#B7D0BC] rounded-xl p-3.5">
              موجودی تمام محصولات قفسه در سطح مطلوب (بالای ۱۲ بسته) قرار دارد.
            </p>
          ) : (
            <div className="space-y-2.5">
              {analytics.lowStockProducts.map((p) => (
                <div
                  key={p._id}
                  className="flex items-center justify-between gap-3 py-2 border-b border-[#EFE8DC] last:border-b-0 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#231D18]">{p.name}</p>
                    <p className="text-[#5C5046]">{p.category}</p>
                  </div>
                  <span
                    className={`font-bold tabular-nums ${
                      p.stock <= 5 ? 'text-[#9C2F24]' : 'text-[#B8832A]'
                    }`}
                  >
                    {formatTomanPrice(p.stock)} بسته باقیمانده
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
