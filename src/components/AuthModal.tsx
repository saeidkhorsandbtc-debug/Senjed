import { LogOut, ShieldCheck, User, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type { AuthUser } from '../types/shop.ts';

interface AuthModalProps {
  isOpen: boolean;
  authUser: AuthUser | null;
  checkoutRequiredNotice?: boolean;
  onClose: () => void;
  onAuthSuccess: (token: string, user: AuthUser) => void;
  onLogout: () => void;
  onOpenOrders: () => void;
  onOpenAdmin: () => void;
}

export function AuthModal({
  isOpen,
  authUser,
  checkoutRequiredNotice = false,
  onClose,
  onAuthSuccess,
  onLogout,
  onOpenOrders,
  onOpenAdmin,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'setup-admin'>('login');
  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [canSetupInitialAdmin, setCanSetupInitialAdmin] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);

    if (!authUser) {
      fetch('/api/auth/admin-status')
        .then((res) => res.json())
        .then((json: { success?: boolean; envConfigured?: boolean; adminClaimed?: boolean }) => {
          const allowSetup = Boolean(
            json.success && !json.envConfigured && !json.adminClaimed
          );
          setCanSetupInitialAdmin(allowSetup);
          if (!allowSetup && mode === 'setup-admin') {
            setMode('login');
          }
        })
        .catch(() => {
          setCanSetupInitialAdmin(false);
        });
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, authUser, onClose, mode]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const endpoint =
        mode === 'register'
          ? '/api/auth/register'
          : mode === 'setup-admin'
            ? '/api/auth/setup-admin'
            : '/api/auth/login';
      const body =
        mode === 'login'
          ? { identifier, password }
          : { name, identifier, password };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = (await response.json()) as {
        success?: boolean;
        token?: string;
        user?: AuthUser;
        message?: string;
      };

      if (!response.ok || !data.success || !data.token || !data.user) {
        throw new Error(data.message || 'خطا در ورود به حساب کاربری.');
      }

      setName('');
      setIdentifier('');
      setPassword('');
      setMode('login');
      onAuthSuccess(data.token, data.user);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'عملیات ورود ناموفق بود.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#FAF7F2] border border-[#DFD5C5] rounded-2xl p-6 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E5DDD0] pb-3">
          <h2
            id="auth-modal-title"
            className="text-lg font-bold text-[#26201B]"
          >
            {authUser
              ? 'حساب کاربری شما'
              : mode === 'login'
                ? 'ورود به حساب کاربری'
                : mode === 'register'
                  ? 'ثبت‌نام عضو جدید'
                  : 'تنظیم اولیه حساب مدیر'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پنجره حساب کاربری"
            className="p-1.5 rounded-lg text-[#5A4E44] hover:bg-[#EDE5D8] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {authUser ? (
          <div className="space-y-4">
            <div className="bg-white border border-[#E5DDD0] rounded-xl p-4 flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#EDF3EE] text-[#23422A] flex items-center justify-center shrink-0">
                <User className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="space-y-1 text-sm">
                <p className="font-bold text-[#26201B]">{authUser.name}</p>
                <p className="text-xs text-[#5A4E44] tabular-nums">
                  {authUser.phone || authUser.email || authUser.username}
                </p>
                <p className="text-xs font-medium text-[#23422A]">
                  نقش: {authUser.role === 'admin' ? 'مدیر فروشگاه' : 'عضو فروشگاه'}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              {authUser.role === 'admin' && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAdmin();
                  }}
                  className="w-full py-2.5 text-sm font-semibold text-white bg-[#23422A] rounded-lg hover:bg-[#2F5939] cursor-pointer transition-colors inline-flex items-center justify-center gap-2"
                >
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <span>ورود به پنل مدیریت</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenOrders();
                }}
                className={`w-full py-2.5 text-sm font-medium rounded-lg cursor-pointer transition-colors ${
                  authUser.role === 'admin'
                    ? 'text-[#23422A] border border-[#CFC3B2] bg-white hover:bg-[#EFE8DC]'
                    : 'text-white bg-[#23422A] hover:bg-[#2F5939]'
                }`}
              >
                مشاهده سفارش‌های من
              </button>
              <button
                type="button"
                onClick={() => {
                  onLogout();
                  onClose();
                }}
                className="w-full py-2.5 text-sm font-medium text-[#8F291E] border border-[#ECC8C3] bg-[#FDF1EF] rounded-lg hover:bg-[#F9E2DE] cursor-pointer transition-colors inline-flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>خروج از حساب کاربری</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {checkoutRequiredNotice && (
              <p className="text-xs bg-[#F2ECE1] text-[#4D4238] border border-[#DFD5C5] rounded-lg p-3 leading-relaxed">
                برای ثبت نهایی خرید و پیگیری وضعیت سفارش، ابتدا با ایمیل یا شماره
                تلفن خود وارد شوید یا ثبت‌نام کنید.
              </p>
            )}

            {mode !== 'setup-admin' && (
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#EFE8DC] rounded-lg">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    mode === 'login'
                      ? 'bg-white text-[#23422A] shadow-sm'
                      : 'text-[#5A4E44] hover:text-[#26201B]'
                  }`}
                >
                  ورود اعضا
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError(null);
                  }}
                  className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    mode === 'register'
                      ? 'bg-white text-[#23422A] shadow-sm'
                      : 'text-[#5A4E44] hover:text-[#26201B]'
                  }`}
                >
                  ثبت‌نام جدید
                </button>
              </div>
            )}

            {mode === 'setup-admin' && (
              <p className="text-xs bg-[#EDF3EE] text-[#23422A] border border-[#B7D0BC] rounded-lg p-3 leading-relaxed">
                هنوز متغیر محیطی مدیر تنظیم نشده است. این تنظیم فقط یک‌بار فعال
                است و پس از ذخیره، ورود مدیر صرفاً از همین فرم ورود با نام
                کاربری و رمز ذخیره‌شده انجام می‌شود.
              </p>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              {mode !== 'login' && (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="block text-xs font-medium text-[#4D4238] mb-1"
                  >
                    {mode === 'setup-admin' ? 'نام مدیر فروشگاه' : 'نام و نام خانوادگی'}
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={
                      mode === 'setup-admin' ? 'مدیر عطاری حکیم' : 'مثلاً: مریم رضایی'
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DDD3C4] rounded-lg focus:outline-none focus:border-[#23422A]"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-identifier"
                  className="block text-xs font-medium text-[#4D4238] mb-1"
                >
                  {mode === 'register'
                    ? 'ایمیل یا شماره تلفن همراه'
                    : 'نام کاربری، ایمیل یا شماره تلفن'}
                </label>
                <input
                  id="auth-identifier"
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={
                    mode === 'register'
                      ? '09123456789 یا user@example.com'
                      : '09123456789 یا نام کاربری / ایمیل'
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-[#DDD3C4] rounded-lg focus:outline-none focus:border-[#23422A] tabular-nums"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-medium text-[#4D4238] mb-1"
                >
                  رمز عبور (حداقل ۶ کاراکتر)
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#DDD3C4] rounded-lg focus:outline-none focus:border-[#23422A]"
                />
              </div>

              {error && (
                <p className="text-xs text-[#9C2F24]" role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#23422A] rounded-lg hover:bg-[#2F5939] disabled:opacity-50 cursor-pointer transition-colors"
              >
                {submitting
                  ? 'در حال بررسی...'
                  : mode === 'login'
                    ? 'ورود به حساب'
                    : mode === 'register'
                      ? 'ایجاد حساب کاربری'
                      : 'ذخیره حساب مدیر و ورود'}
              </button>
            </form>

            {canSetupInitialAdmin && mode === 'login' && (
              <div className="pt-2 border-t border-[#E5DDD0] text-center">
                <button
                  type="button"
                  onClick={() => {
                    setMode('setup-admin');
                    setName('مدیر عطاری حکیم');
                    setError(null);
                  }}
                  className="text-xs text-[#6B5D52] hover:text-[#23422A] underline underline-offset-4 cursor-pointer"
                >
                  تنظیم اولیه حساب مدیر فروشگاه (یک‌بار مصرف)
                </button>
              </div>
            )}

            {mode === 'setup-admin' && (
              <div className="pt-2 border-t border-[#E5DDD0] text-center">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className="text-xs text-[#6B5D52] hover:text-[#23422A] cursor-pointer"
                >
                  بازگشت به ورود عادی
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
