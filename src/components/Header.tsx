import { ShoppingBag, Menu, X } from 'lucide-react';
import { useState } from 'react';
import type { AppView, AuthUser } from '../types/shop.ts';
import { formatTomanPrice } from '../utils/shopHelpers.ts';

interface HeaderProps {
  activeView: AppView;
  authUser: AuthUser | null;
  cartCount: number;
  onNavigate: (view: AppView) => void;
  onOpenAuth: () => void;
  onOpenCart: () => void;
}

export function Header({
  activeView,
  authUser,
  cartCount,
  onNavigate,
  onOpenAuth,
  onOpenCart,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const isAdmin = authUser?.role === 'admin';

  const handleViewClick = (view: AppView) => {
    setMobileOpen(false);
    onNavigate(view);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF7F2]/95 backdrop-blur-sm border-b border-[#E5DDD0]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => handleViewClick('store')}
          className="text-lg font-bold tracking-tight text-[#23422A] whitespace-nowrap shrink-0 cursor-pointer"
        >
          عطاری حکیم
        </button>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#4D4238]">
          <button
            type="button"
            onClick={() => handleViewClick('store')}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'store'
                ? 'text-[#23422A] font-semibold underline underline-offset-8'
                : 'hover:text-[#23422A]'
            }`}
          >
            فروشگاه
          </button>
          <button
            type="button"
            onClick={() => handleViewClick('orders')}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'orders'
                ? 'text-[#23422A] font-semibold underline underline-offset-8'
                : 'hover:text-[#23422A]'
            }`}
          >
            پیگیری سفارش
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => handleViewClick('admin')}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'admin'
                  ? 'text-[#23422A] font-semibold underline underline-offset-8'
                  : 'hover:text-[#23422A]'
              }`}
            >
              پنل مدیریت
            </button>
          )}
          <button
            type="button"
            onClick={onOpenAuth}
            className="hover:text-[#23422A] transition-colors whitespace-nowrap shrink-0 cursor-pointer truncate max-w-[180px]"
          >
            {authUser ? `حساب: ${authUser.name}` : 'ورود / عضویت'}
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`باز کردن سبد خرید، ${formatTomanPrice(cartCount)} کالا`}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#23422A] rounded-lg hover:bg-[#2F5939] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23422A]"
          >
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            <span>سبد خرید</span>
            <span className="tabular-nums">({formatTomanPrice(cartCount)})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'بستن منو' : 'باز کردن منو'}
            aria-expanded={mobileOpen}
            className="md:hidden p-2 rounded-lg border border-[#DDD3C4] text-[#4D4238] hover:bg-[#F1EAE0] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav className="md:hidden border-t border-[#E5DDD0] bg-[#FAF7F2] px-4 py-3 flex flex-col gap-2 text-sm font-medium text-[#4D4238]">
          <button
            type="button"
            onClick={() => handleViewClick('store')}
            className="py-2 px-3 rounded-lg hover:bg-[#EFE8DC] text-right cursor-pointer"
          >
            فروشگاه
          </button>
          <button
            type="button"
            onClick={() => handleViewClick('orders')}
            className="py-2 px-3 rounded-lg hover:bg-[#EFE8DC] text-right cursor-pointer"
          >
            پیگیری سفارش
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => handleViewClick('admin')}
              className="py-2 px-3 rounded-lg hover:bg-[#EFE8DC] text-right cursor-pointer"
            >
              پنل مدیریت
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenAuth();
            }}
            className="py-2 px-3 rounded-lg hover:bg-[#EFE8DC] text-right cursor-pointer"
          >
            {authUser ? `حساب کاربری (${authUser.name})` : 'ورود / عضویت'}
          </button>
        </nav>
      )}
    </header>
  );
}
