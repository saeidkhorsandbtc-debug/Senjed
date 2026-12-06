import { Printer, X } from 'lucide-react';
import { useEffect } from 'react';
import type { OrderRecord } from '../types/shop.ts';
import { formatTomanPrice, formatWeight } from '../utils/shopHelpers.ts';

interface OrderInvoiceModalProps {
  order: OrderRecord | null;
  onClose: () => void;
}

const STATUS_LABELS: Record<string, string> = {
  pending: 'در انتظار بررسی',
  processing: 'در حال آماده‌سازی',
  shipped: 'ارسال شده',
  delivered: 'تحویل داده شده',
  cancelled: 'لغو شده',
};

export function OrderInvoiceModal({ order, onClose }: OrderInvoiceModalProps) {
  useEffect(() => {
    if (!order) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [order, onClose]);

  if (!order) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="invoice-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white border border-[#DFD5C5] rounded-2xl shadow-2xl p-6 sm:p-8 space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E5DDD0] pb-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#B8832A]">
              فاکتور فروش و برچسب ارسال پستکس
            </p>
            <h2
              id="invoice-modal-title"
              className="font-editorial text-2xl font-bold text-[#1B3B2B]"
            >
              عطاری حکیم · سفارش {order.orderNumber}
            </h2>
            <p className="text-xs text-[#5C5046] tabular-nums">
              تاریخ ثبت: {new Date(order.createdAt).toLocaleDateString('fa-IR')} ·
              وضعیت: {STATUS_LABELS[order.status] || order.status}
            </p>
          </div>

          <div className="no-print flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#1B3B2B] rounded-lg hover:bg-[#27523C] cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>چاپ فاکتور</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="بستن فاکتور"
              className="p-2 rounded-lg text-[#5C5046] hover:bg-[#F3EDE2] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-[#FAF7F2] border border-[#E5DDD0] rounded-xl p-4">
          <div className="space-y-1.5">
            <p className="font-bold text-[#231D18]">مشخصات گیرنده</p>
            <p className="text-[#4D4238]">نام: {order.customerName}</p>
            <p className="text-[#4D4238] tabular-nums">
              تماس: {order.customerContact}
            </p>
            <p className="text-[#4D4238]">
              مقصد: {order.destinationProvince || 'تهران'}،{' '}
              {order.destinationCity || 'تهران'}
            </p>
          </div>
          <div className="space-y-1.5">
            <p className="font-bold text-[#231D18]">اطلاعات ارسال پستکس</p>
            <p className="text-[#4D4238]">
              سرویس: {order.shippingCarrier || 'پست پیشتاز (پستکس)'}
            </p>
            <p className="text-[#4D4238] tabular-nums">
              وزن مرسوله: {formatWeight(order.totalWeightGrams || 0)}
            </p>
            <p className="text-[#4D4238] leading-relaxed">
              نشانی: {order.shippingAddress}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right">
            <thead className="border-b border-[#E5DDD0] text-[#5C5046]">
              <tr>
                <th className="py-2.5 pl-4 font-semibold">شرح کالا / پکیج</th>
                <th className="py-2.5 px-3 font-semibold whitespace-nowrap">مقدار / وزن</th>
                <th className="py-2.5 px-3 font-semibold whitespace-nowrap text-center">تعداد</th>
                <th className="py-2.5 pr-3 font-semibold whitespace-nowrap text-left">مبلغ کل</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE8DC]">
              {order.items.map((item, idx) => (
                <tr key={`${item.productId}-${idx}`}>
                  <td className="py-2.5 pl-4 font-medium text-[#231D18]">
                    {item.name}
                  </td>
                  <td className="py-2.5 px-3 text-[#5C5046] whitespace-nowrap">
                    {item.unitLabel || 'بسته استاندارد'}
                  </td>
                  <td className="py-2.5 px-3 tabular-nums text-center whitespace-nowrap">
                    {formatTomanPrice(item.quantity)}
                  </td>
                  <td className="py-2.5 pr-3 font-semibold text-[#1B3B2B] tabular-nums text-left whitespace-nowrap">
                    {formatTomanPrice(item.price * item.quantity)} تومان
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border-t border-[#E5DDD0] pt-4 space-y-2 text-sm max-w-xs mr-auto">
          <div className="flex justify-between text-xs text-[#5C5046]">
            <span>جمع کالاها</span>
            <span className="tabular-nums">
              {formatTomanPrice(order.subtotal)} تومان
            </span>
          </div>
          <div className="flex justify-between text-xs text-[#5C5046]">
            <span>هزینه ارسال پستکس</span>
            <span className="tabular-nums">
              {formatTomanPrice(order.shippingFee)} تومان
            </span>
          </div>
          <div className="flex justify-between font-bold text-[#1B3B2B] pt-2 border-t border-[#E5DDD0]">
            <span>جمع کل فاکتور</span>
            <span className="tabular-nums">
              {formatTomanPrice(order.totalAmount)} تومان
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
