import { Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { AiAdvisorDrawer } from './components/AiAdvisorDrawer.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { BotanicalVisual } from './components/BotanicalVisual.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { Header } from './components/Header.tsx';
import { OrdersView } from './components/OrdersView.tsx';
import { ProductModal } from './components/ProductModal.tsx';
import type {
  AppView,
  AuthUser,
  CartItem,
  Product,
  ProductUnitOption,
} from './types/shop.ts';
import {
  addToCartState,
  calculateCartTotals,
  formatTomanPrice,
  getProductUnitOptions,
  syncCartWithProducts,
  updateCartQtyState,
} from './utils/shopHelpers.ts';

const CATEGORIES = [
  { label: 'همه', value: '' },
  { label: 'دمنوش‌ها', value: 'دمنوش‌ها' },
  { label: 'گیاهان دارویی', value: 'گیاهان دارویی' },
  { label: 'عرقیات گیاهی', value: 'عرقیات گیاهی' },
  { label: 'ادویه‌جات', value: 'ادویه‌جات' },
];

const TEMPERAMENTS = [
  { label: 'همه طبع‌ها', value: '' },
  { label: 'گرم و خشک', value: 'گرم و خشک' },
  { label: 'گرم و تر', value: 'گرم و تر' },
  { label: 'سرد و تر', value: 'سرد و تر' },
  { label: 'سرد و خشک', value: 'سرد و خشک' },
  { label: 'معتدل', value: 'معتدل' },
];

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('store');
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [checkoutAuthNotice, setCheckoutAuthNotice] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedUnitsByProduct, setSelectedUnitsByProduct] = useState<
    Record<string, string>
  >({});

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedTemperament, setSelectedTemperament] = useState('');

  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const [isChatOpen, setIsChatOpen] = useState(false);
  const [advisorPromptHerb, setAdvisorPromptHerb] = useState<string | null>(null);
  const [addedFeedbackId, setAddedFeedbackId] = useState<string | null>(null);

  const fetchProducts = useCallback(
    async (signal?: AbortSignal) => {
      try {
        setLoading(true);
        setLoadError(null);

        const params = new URLSearchParams();
        if (search.trim()) params.set('search', search.trim());
        if (selectedCategory) params.set('category', selectedCategory);
        if (selectedTemperament) params.set('temperament', selectedTemperament);

        const query = params.toString();
        const res = await fetch(
          `/api/products${query ? `?${query}` : ''}`,
          signal ? { signal } : undefined
        );
        const json = (await res.json()) as {
          success?: boolean;
          data?: Product[];
          message?: string;
        };

        if (!res.ok || !json.success) {
          throw new Error(json.message || 'خطا در دریافت محصولات.');
        }

        const freshList = json.data || [];
        setProducts(freshList);

        // همگام‌سازی قیمت و موجودی سبد خرید در صورت تغییر در پنل ادمین (فقط زمانی که فیلتر خالی است)
        if (!query) {
          setCart((prev) => syncCartWithProducts(prev, freshList));
        }
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        setLoadError(
          err instanceof Error
            ? err.message
            : 'امکان دریافت محصولات از سرور وجود ندارد.'
        );
      } finally {
        setLoading(false);
      }
    },
    [search, selectedCategory, selectedTemperament]
  );

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void fetchProducts(controller.signal);
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [fetchProducts]);

  const handleAddToCart = (
    product: Product,
    option?: ProductUnitOption,
    qty = 1
  ) => {
    const options = getProductUnitOptions(product);
    const chosenOption =
      option ||
      options.find((o) => o.label === selectedUnitsByProduct[product._id]) ||
      options[0];

    setCart((prev) => addToCartState(prev, product, chosenOption, qty));
    setAddedFeedbackId(product._id);
    setTimeout(() => {
      setAddedFeedbackId((current) =>
        current === product._id ? null : current
      );
    }, 1200);
  };

  const handleAuthSuccess = (token: string, user: AuthUser) => {
    setAuthToken(token);
    setAuthUser(user);
    setCheckoutAuthNotice(false);
    // اگر مدیر با نام کاربری و رمز ذخیره‌شده وارد شد و در حال تکمیل خرید نبود، مستقیماً پنل مدیریت باز شود
    if (user.role === 'admin' && !isCartOpen) {
      setActiveView('admin');
    }
  };

  const handleLogout = () => {
    setAuthToken(null);
    setAuthUser(null);
    if (activeView === 'admin') {
      setActiveView('store');
    }
  };

  const handleNavigate = (view: AppView) => {
    if (view === 'admin' && authUser?.role !== 'admin') {
      setActiveView('store');
      return;
    }
    setActiveView(view);
  };

  const { totalCount } = calculateCartTotals(cart);

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#26201B]">
      <Header
        activeView={activeView}
        authUser={authUser}
        cartCount={totalCount}
        onNavigate={handleNavigate}
        onOpenAuth={() => {
          setCheckoutAuthNotice(false);
          setIsAuthModalOpen(true);
        }}
        onOpenCart={() => setIsCartOpen(true)}
      />

      <main className="flex-1">
        {activeView === 'orders' ? (
          <OrdersView
            authUser={authUser}
            authToken={authToken}
            onOpenAuth={() => {
              setCheckoutAuthNotice(false);
              setIsAuthModalOpen(true);
            }}
            onBackToStore={() => setActiveView('store')}
          />
        ) : activeView === 'admin' && authUser?.role === 'admin' ? (
          <AdminDashboard
            authUser={authUser}
            authToken={authToken}
            onStoreProductsChanged={() => fetchProducts()}
            onBackToStore={() => setActiveView('store')}
          />
        ) : (
          <>
            {/* بخش خوش‌آمدگویی و معرفی فروشگاه */}
            <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-10 pb-14">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
                  <p className="text-xs font-semibold text-[#6B4E35]">
                    گیاهان دارویی دست‌چین و طب سنتی ایرانی
                  </p>
                  <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold leading-[1.35] text-[#26201B] [text-wrap:balance] max-w-xl">
                    شفای اصیل طبیعت، متناسب با طبع و مزاج شما
                  </h1>
                  <p className="text-base text-[#5A4E44] leading-relaxed max-w-xl">
                    در عطاری حکیم، گیاهان دارویی تازه، دمنوش‌های خالص و عرقیات سنتی را
                    با وزن و مقدار دلخواه انتخاب کنید و هزینه ارسال به شهر خود را به‌صورت
                    آنلاین با پستکس محاسبه نمایید.
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <a
                      href="#catalog"
                      className="px-6 py-3 text-sm font-semibold text-white bg-[#23422A] rounded-lg hover:bg-[#2F5939] transition-colors whitespace-nowrap"
                    >
                      مشاهده قفسه محصولات
                    </a>
                    <button
                      type="button"
                      onClick={() => setIsChatOpen(true)}
                      className="px-6 py-3 text-sm font-semibold text-[#4D4238] border border-[#CFC3B2] rounded-lg hover:bg-[#F1EAE0] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      گفتگو با عطار هوشمند
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-6">
                  <div className="w-full h-full min-h-[280px] aspect-[16/9] lg:aspect-auto rounded-2xl overflow-hidden border border-[#E5DDD0] bg-[#EFE8DC]">
                    <img
                      src="/images/hero_persian_apothecary_1796229458384.jpg"
                      alt="مجموعه شیشه‌های گیاهان دارویی، زعفران، بابونه و هاون برنجی عطاری حکیم"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* بخش فروشگاه و فیلتر محصولات */}
            <section
              id="catalog"
              className="border-t border-[#E5DDD0] bg-[#F5F0E6]/60 py-14"
            >
              <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
                  <div>
                    <h2 className="text-2xl font-bold text-[#26201B]">
                      قفسه گیاهان دارویی و دمنوش‌ها
                    </h2>
                    <p className="text-sm text-[#6B5D52] mt-1">
                      فیلتر بر اساس دسته‌بندی، طبع گیاه و انتخاب مقدار گرمی یا بسته‌ای
                    </p>
                  </div>

                  <div className="text-xs text-[#6B5D52] tabular-nums">
                    {loading
                      ? 'در حال بارگذاری...'
                      : `${formatTomanPrice(products.length)} محصول نمایش داده شده`}
                  </div>
                </div>

                <div className="bg-white border border-[#E5DDD0] rounded-xl p-4 mb-8 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                  <div className="lg:col-span-4 relative">
                    <label htmlFor="product-search" className="sr-only">
                      جستجو در نام یا خواص گیاه
                    </label>
                    <Search
                      className="w-4 h-4 text-[#7A6E63] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="product-search"
                      type="search"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="جستجو در نام یا خواص (مثلاً: بابونه، آرام‌بخش)"
                      className="w-full pr-9 pl-3 py-2 text-sm bg-[#FAF7F2] border border-[#DDD3C4] rounded-lg focus:outline-none focus:border-[#23422A]"
                    />
                  </div>

                  <div
                    className="lg:col-span-5 flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0"
                    role="group"
                    aria-label="فیلتر دسته‌بندی"
                  >
                    {CATEGORIES.map((cat) => {
                      const active = selectedCategory === cat.value;
                      return (
                        <button
                          key={cat.label}
                          type="button"
                          onClick={() => setSelectedCategory(cat.value)}
                          className={`px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-[#23422A] text-white'
                              : 'bg-[#F3EDE2] text-[#4D4238] hover:bg-[#E7DEC8]'
                          }`}
                        >
                          {cat.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="lg:col-span-3">
                    <label htmlFor="temperament-select" className="sr-only">
                      فیلتر بر اساس طبع
                    </label>
                    <select
                      id="temperament-select"
                      value={selectedTemperament}
                      onChange={(e) => setSelectedTemperament(e.target.value)}
                      className="w-full px-3 py-2 text-sm text-right bg-[#FAF7F2] border border-[#DDD3C4] rounded-lg focus:outline-none focus:border-[#23422A]"
                    >
                      {TEMPERAMENTS.map((item) => (
                        <option key={item.label} value={item.value}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {loadError ? (
                  <div className="bg-white border border-[#ECC8C3] rounded-xl p-8 text-center space-y-2">
                    <p className="text-sm font-semibold text-[#8F291E]">
                      {loadError}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearch('');
                        setSelectedCategory('');
                        setSelectedTemperament('');
                      }}
                      className="px-4 py-2 text-xs font-medium text-[#23422A] border border-[#23422A] rounded-lg hover:bg-[#EDF3EE] cursor-pointer"
                    >
                      تلاش دوباره
                    </button>
                  </div>
                ) : !loading && products.length === 0 ? (
                  <div className="bg-white border border-[#E5DDD0] rounded-xl p-10 text-center space-y-3">
                    <p className="text-base font-medium text-[#4D4238]">
                      محصولی با فیلترهای انتخابی یافت نشد
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearch('');
                        setSelectedCategory('');
                        setSelectedTemperament('');
                      }}
                      className="px-4 py-2 text-xs font-medium text-[#23422A] border border-[#23422A] rounded-lg hover:bg-[#EDF3EE] cursor-pointer"
                    >
                      نمایش همه محصولات
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {products.map((product) => {
                      const isAdded = addedFeedbackId === product._id;
                      const isAvailable = product.stock > 0;
                      const showImage =
                        Boolean(product.image) && !failedImages[product._id];
                      const unitOptions = getProductUnitOptions(product);
                      const activeUnit =
                        unitOptions.find(
                          (o) => o.label === selectedUnitsByProduct[product._id]
                        ) || unitOptions[0];

                      return (
                        <article
                          key={product._id}
                          className="bg-white border border-[#E5DDD0] rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
                        >
                          <button
                            type="button"
                            onClick={() => setActiveProduct(product)}
                            className="aspect-[4/3] w-full bg-[#EFE8DC] overflow-hidden cursor-pointer text-right"
                            aria-label={`مشاهده جزئیات ${product.name}`}
                          >
                            {showImage ? (
                              <img
                                src={product.image}
                                alt={product.name}
                                referrerPolicy="no-referrer"
                                onError={() =>
                                  setFailedImages((prev) => ({
                                    ...prev,
                                    [product._id]: true,
                                  }))
                                }
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <BotanicalVisual
                                botanicalKey={product.botanicalKey}
                                title={product.name}
                              />
                            )}
                          </button>

                          <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                            <div className="space-y-2">
                              <div className="text-xs text-[#6B5D52]">
                                <span>{product.category}</span>
                                <span className="mx-1.5" aria-hidden="true">
                                  ·
                                </span>
                                <span>طبع {product.temperament}</span>
                              </div>

                              <h3 className="text-base font-semibold text-[#26201B]">
                                <button
                                  type="button"
                                  onClick={() => setActiveProduct(product)}
                                  className="text-right hover:text-[#23422A] transition-colors cursor-pointer"
                                >
                                  {product.name}
                                </button>
                              </h3>

                              <p className="text-sm text-[#5A4E44] line-clamp-2 leading-relaxed">
                                {product.description}
                              </p>

                              <p className="text-xs text-[#23422A] font-medium pt-0.5">
                                {product.benefits.slice(0, 3).join(' · ')}
                              </p>

                              {/* انتخاب مقدار / وزن گرمی روی کارت محصول */}
                              <div className="pt-2 space-y-1.5">
                                <span className="block text-[11px] text-[#6B5D52]">
                                  مقدار انتخابی ({product.unitType || 'گرم'}):
                                </span>
                                <div
                                  className="flex flex-wrap gap-1.5"
                                  role="group"
                                  aria-label={`انتخاب مقدار ${product.name}`}
                                >
                                  {unitOptions.map((opt) => {
                                    const selected = opt.label === activeUnit.label;
                                    return (
                                      <button
                                        key={opt.label}
                                        type="button"
                                        onClick={() =>
                                          setSelectedUnitsByProduct((prev) => ({
                                            ...prev,
                                            [product._id]: opt.label,
                                          }))
                                        }
                                        className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                                          selected
                                            ? 'bg-[#EDF3EE] text-[#23422A] border-[#23422A]'
                                            : 'bg-[#FAF7F2] text-[#5A4E44] border-[#E5DDD0] hover:bg-[#EFE8DC]'
                                        }`}
                                      >
                                        {opt.label}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>

                            <div className="pt-3 border-t border-[#EFE8DC] flex items-center justify-between gap-3">
                              <div>
                                <span className="text-base font-bold text-[#23422A] tabular-nums">
                                  {formatTomanPrice(activeUnit.price)}
                                </span>
                                <span className="text-xs text-[#6B5D52] mr-1">
                                  تومان
                                </span>
                              </div>

                              <button
                                type="button"
                                disabled={!isAvailable}
                                onClick={() => handleAddToCart(product, activeUnit, 1)}
                                className="px-4 py-2 text-xs font-medium text-white bg-[#23422A] rounded-lg hover:bg-[#2F5939] disabled:opacity-50 cursor-pointer transition-colors whitespace-nowrap"
                              >
                                {!isAvailable
                                  ? 'ناموجود'
                                  : isAdded
                                    ? 'اضافه شد'
                                    : 'افزودن به سبد'}
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>

            {/* راهنمای طبع‌شناسی و اصالت */}
            <section
              id="temperament"
              className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14"
            >
              <div className="mb-8">
                <h2 className="text-2xl font-bold text-[#26201B]">
                  اصول طبع‌شناسی در انتخاب گیاه
                </h2>
                <p className="text-sm text-[#6B5D52] mt-1">
                  شناخت مزاج پایه برای انتخاب دمنوش متعادل
                </p>
              </div>

              <div
                id="craftsmanship"
                className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-[#E5DDD0] pt-8"
              >
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#6B4E35]">
                    ۰۱ · طبع گرم و خشک
                  </p>
                  <h3 className="text-base font-bold text-[#26201B]">
                    تقویت انرژی و رفع سردی
                  </h3>
                  <p className="text-sm text-[#5A4E44] leading-relaxed">
                    گیاهانی مانند بابونه، آویشن شیرازی و زعفران برای افراد دارای
                    مزاج سرد و فصول پاییز و زمستان انتخاب مناسبی هستند.
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#6B4E35]">
                    ۰۲ · طبع گرم و تر
                  </p>
                  <h3 className="text-base font-bold text-[#26201B]">
                    آرامش قلب و نشاط روزانه
                  </h3>
                  <p className="text-sm text-[#5A4E44] leading-relaxed">
                    گل‌گاوزبان و گلاب سنتی کاشان بدون ایجاد خشکی در بدن، به تعادل
                    اعصاب و رفع خستگی روزانه کمک می‌کنند.
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#6B4E35]">
                    ۰۳ · طبع سرد و تر
                  </p>
                  <h3 className="text-base font-bold text-[#26201B]">
                    تعدیل حرارت و پاکسازی
                  </h3>
                  <p className="text-sm text-[#5A4E44] leading-relaxed">
                    عرقیات خنک مانند کاسنی و شاهتره برای کاهش گرمی مزاج و پاکسازی
                    کبد در روزهای گرم کاربرد فراوان دارند.
                  </p>
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      <footer className="border-t border-[#E5DDD0] bg-[#EFE8DC]/70 pt-6 pb-20 sm:py-6">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 sm:pl-44 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#5A4E44]">
          <p>© ۱۴۰۵ عطاری حکیم — فروشگاه آنلاین گیاهان دارویی و دمنوش‌های ارگانیک</p>
          <p>توصیه‌های گیاهی و مشاوره هوشمند جایگزین معاینه پزشک متخصص نیست.</p>
        </div>
      </footer>

      <ProductModal
        product={activeProduct}
        onClose={() => setActiveProduct(null)}
        onAddToCart={handleAddToCart}
        onAskAdvisor={(herbName) => {
          setAdvisorPromptHerb(herbName);
          setIsChatOpen(true);
        }}
      />

      <CartDrawer
        isOpen={isCartOpen}
        items={cart}
        authUser={authUser}
        authToken={authToken}
        onClose={() => setIsCartOpen(false)}
        onUpdateQty={(cartKey, qty) =>
          setCart((prev) => updateCartQtyState(prev, cartKey, qty))
        }
        onClearCart={() => setCart([])}
        onRequireAuth={() => {
          setCheckoutAuthNotice(true);
          setIsAuthModalOpen(true);
        }}
        onOrderCreated={() => fetchProducts()}
        onViewOrders={() => setActiveView('orders')}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        authUser={authUser}
        checkoutRequiredNotice={checkoutAuthNotice}
        onClose={() => {
          setIsAuthModalOpen(false);
          setCheckoutAuthNotice(false);
        }}
        onAuthSuccess={handleAuthSuccess}
        onLogout={handleLogout}
        onOpenOrders={() => setActiveView('orders')}
        onOpenAdmin={() => setActiveView('admin')}
      />

      <AiAdvisorDrawer
        isOpen={isChatOpen}
        initialQuestion={advisorPromptHerb}
        onOpen={() => setIsChatOpen(true)}
        onClose={() => setIsChatOpen(false)}
        onClearInitialQuestion={() => setAdvisorPromptHerb(null)}
      />
    </div>
  );
}
