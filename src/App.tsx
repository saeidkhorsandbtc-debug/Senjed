import { Heart, Search, Star } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { AiAdvisorDrawer } from './components/AiAdvisorDrawer.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { BlendBuilder } from './components/BlendBuilder.tsx';
import { BotanicalVisual } from './components/BotanicalVisual.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { Header } from './components/Header.tsx';
import { OrdersView } from './components/OrdersView.tsx';
import { ProductModal } from './components/ProductModal.tsx';
import { TemperamentQuiz } from './components/TemperamentQuiz.tsx';
import type {
  AppView,
  AuthUser,
  CartItem,
  Product,
  ProductUnitOption,
  TherapeuticCollection,
} from './types/shop.ts';
import {
  addCustomBlendToCartState,
  addToCartState,
  calculateCartTotals,
  formatTomanPrice,
  getProductUnitOptions,
  loadStoredJson,
  saveStoredJson,
  syncCartWithProducts,
  updateCartQtyState,
} from './utils/shopHelpers.ts';

const CART_STORAGE_KEY = 'attari_hakim_cart_v2';
const WISHLIST_STORAGE_KEY = 'attari_hakim_wishlist_v1';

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

const COLLECTIONS: Array<{
  key: TherapeuticCollection;
  index: string;
  subtitle: string;
}> = [
  {
    key: 'آرامش و خواب',
    index: '۰۱',
    subtitle: 'بابونه شیرازی و گل‌گاوزبان اعلا برای رفع تنش روزانه',
  },
  {
    key: 'تنفس و ایمنی',
    index: '۰۲',
    subtitle: 'آویشن کوهی سرشار از تیمول برای تقویت مجاری تنفسی',
  },
  {
    key: 'پاکسازی و کبد',
    index: '۰۳',
    subtitle: 'عرقیات خنک کاسنی و شاهتره جهت تعدیل حرارت بدن',
  },
  {
    key: 'نشاط و انرژی',
    index: '۰۴',
    subtitle: 'زعفران سرگل قائنات و گلاب دوآتشه سنتی کاشان',
  },
];

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('store');
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [checkoutAuthNotice, setCheckoutAuthNotice] = useState(false);

  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedUnitsByProduct, setSelectedUnitsByProduct] = useState<
    Record<string, string>
  >({});

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedTemperament, setSelectedTemperament] = useState('');
  const [selectedCollection, setSelectedCollection] = useState<
    TherapeuticCollection | ''
  >('');
  const [wishlistOnly, setWishlistOnly] = useState(false);

  const [cart, setCart] = useState<CartItem[]>(() =>
    loadStoredJson<CartItem[]>(CART_STORAGE_KEY, [])
  );
  const [wishlistIds, setWishlistIds] = useState<string[]>(() =>
    loadStoredJson<string[]>(WISHLIST_STORAGE_KEY, [])
  );

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const [isChatOpen, setIsChatOpen] = useState(false);
  const [advisorPrompt, setAdvisorPrompt] = useState<string | null>(null);
  const [addedFeedbackId, setAddedFeedbackId] = useState<string | null>(null);

  useEffect(() => {
    saveStoredJson(CART_STORAGE_KEY, cart);
  }, [cart]);

  useEffect(() => {
    saveStoredJson(WISHLIST_STORAGE_KEY, wishlistIds);
  }, [wishlistIds]);

  const fetchFullCatalog = useCallback(async () => {
    try {
      const res = await fetch('/api/products');
      const json = (await res.json()) as {
        success?: boolean;
        data?: Product[];
      };
      if (res.ok && json.success && Array.isArray(json.data)) {
        setAllProducts(json.data);
        setCart((prev) => syncCartWithProducts(prev, json.data!));
      }
    } catch {
      // خطای بارگذاری اصلی در fetchProducts مدیریت می‌شود
    }
  }, []);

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

        if (!query) {
          setAllProducts(freshList);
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
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [fetchProducts]);

  const refreshCatalogAll = useCallback(async () => {
    await Promise.all([fetchProducts(), fetchFullCatalog()]);
  }, [fetchProducts, fetchFullCatalog]);

  const displayedProducts = useMemo(() => {
    return products.filter((p) => {
      if (selectedCollection && p.therapeuticCollection !== selectedCollection) {
        return false;
      }
      if (wishlistOnly && !wishlistIds.includes(p._id)) {
        return false;
      }
      return true;
    });
  }, [products, selectedCollection, wishlistOnly, wishlistIds]);

  const handleToggleWishlist = (productId: string) => {
    setWishlistIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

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

  const handleAddCustomBlend = (herbs: Product[], totalWeightGrams: number) => {
    setCart((prev) => addCustomBlendToCartState(prev, herbs, totalWeightGrams));
  };

  const handleAuthSuccess = (token: string, user: AuthUser) => {
    setAuthToken(token);
    setAuthUser(user);
    setCheckoutAuthNotice(false);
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

  const handleScrollToSection = (sectionId: string) => {
    if (activeView !== 'store') {
      setActiveView('store');
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
      return;
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSelectCollection = (col: TherapeuticCollection) => {
    setSelectedCollection((prev) => (prev === col ? '' : col));
    setWishlistOnly(false);
    setTimeout(() => {
      document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
    }, 80);
  };

  const clearAllFilters = () => {
    setSearch('');
    setSelectedCategory('');
    setSelectedTemperament('');
    setSelectedCollection('');
    setWishlistOnly(false);
  };

  const { totalCount } = calculateCartTotals(cart);
  const catalogForTools = allProducts.length > 0 ? allProducts : products;

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#231D18]">
      <Header
        activeView={activeView}
        authUser={authUser}
        cartCount={totalCount}
        onNavigate={handleNavigate}
        onScrollToSection={handleScrollToSection}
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
            onStoreProductsChanged={refreshCatalogAll}
            onBackToStore={() => setActiveView('store')}
          />
        ) : (
          <>
            {/* ۱. ویترین سرمقاله‌ای اصلی */}
            <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-10 pb-12">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
                  <p className="text-xs font-semibold text-[#B8832A]">
                    خانه طب سنتی ایرانی · دست‌چین مزارع ارگانیک
                  </p>
                  <h1 className="font-editorial text-4xl sm:text-5xl font-bold leading-[1.3] text-[#231D18] [text-wrap:balance] max-w-xl">
                    شفای اصیل طبیعت، متناسب با طبع و مزاج شما
                  </h1>
                  <p className="text-base text-[#5C5046] leading-relaxed max-w-xl">
                    در عطاری حکیم، ابتدا مزاج پایه خود را بشناسید، گیاهان دارویی و
                    دمنوش‌های تازه را با وزن گرمی دلخواه یا ترکیب سفارشی برگزینید
                    و هزینه ارسال را به‌صورت آنلاین با پستکس محاسبه کنید.
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <a
                      href="#catalog"
                      className="px-6 py-3 text-sm font-semibold text-white bg-[#1B3B2B] rounded-lg hover:bg-[#27523C] transition-colors whitespace-nowrap"
                    >
                      مشاهده قفسه محصولات
                    </a>
                    <button
                      type="button"
                      onClick={() => handleScrollToSection('mizaj-quiz')}
                      className="px-6 py-3 text-sm font-semibold text-[#1B3B2B] border border-[#C9B99F] rounded-lg hover:bg-[#F3EDE2] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      آزمون تشخیص مزاج
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-6">
                  <div className="w-full h-full min-h-[290px] aspect-[16/9] lg:aspect-auto rounded-2xl overflow-hidden border border-[#E5DDD0] bg-[#EFE8DC]">
                    <img
                      src="/images/hero_persian_apothecary_1796229458384.jpg"
                      alt="مجموعه شیشه‌های گیاهان دارویی، زعفران، بابونه و هاون برنجی عطاری حکیم"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>

              {/* کلکسیون‌های درمانی هدفمند (تمام‌عرض زیر ویترین اصلی) */}
              <div className="mt-12 pt-8 border-t border-[#E5DDD0] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {COLLECTIONS.map((col) => {
                  const active = selectedCollection === col.key;
                  return (
                    <button
                      key={col.key}
                      type="button"
                      onClick={() => handleSelectCollection(col.key)}
                      className={`text-right p-4 rounded-xl border transition-all cursor-pointer space-y-1.5 ${
                        active
                          ? 'bg-[#EDF3EE] border-[#1B3B2B]'
                          : 'bg-white border-[#E5DDD0] hover:border-[#B8832A]'
                      }`}
                    >
                      <p className="text-xs font-semibold text-[#B8832A] tabular-nums">
                        {col.index} · کلکسیون درمانی
                      </p>
                      <h2 className="text-base font-bold text-[#231D18]">
                        {col.key}
                      </h2>
                      <p className="text-xs text-[#5C5046] leading-relaxed">
                        {col.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* ۲. قفسه فروشگاه، فیلترها و علاقه‌مندی‌ها */}
            <section
              id="catalog"
              className="scroll-mt-20 border-t border-[#E5DDD0] bg-[#F3EDE2]/60 py-14"
            >
              <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
                  <div>
                    <p className="text-xs font-semibold text-[#B8832A] mb-1">
                      قفسه منتخب عطاری
                    </p>
                    <h2 className="font-editorial text-3xl font-bold text-[#231D18]">
                      گیاهان دارویی، دمنوش‌ها و عرقیات اصیل
                    </h2>
                    <p className="text-sm text-[#5C5046] mt-1">
                      انتخاب مقدار گرمی یا بسته‌ای · مشاهده راهنمای دم‌آوری و نظرات
                      خریداران
                    </p>
                  </div>

                  <div className="flex items-center gap-3 text-xs text-[#5C5046]">
                    {selectedCollection && (
                      <button
                        type="button"
                        onClick={() => setSelectedCollection('')}
                        className="text-[#1B3B2B] underline underline-offset-4 cursor-pointer whitespace-nowrap"
                      >
                        حذف فیلتر «{selectedCollection}»
                      </button>
                    )}
                    <span className="tabular-nums">
                      {loading
                        ? 'در حال بارگذاری...'
                        : `${formatTomanPrice(displayedProducts.length)} محصول نمایش داده شده`}
                    </span>
                  </div>
                </div>

                <div className="bg-white border border-[#E5DDD0] rounded-xl p-4 mb-8 grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
                  <div className="lg:col-span-3 relative">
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
                      placeholder="جستجو در نام یا خواص..."
                      className="w-full pr-9 pl-3 py-2 text-sm bg-[#FAF7F2] border border-[#DDD3C4] rounded-lg focus:outline-none focus:border-[#1B3B2B]"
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
                              ? 'bg-[#1B3B2B] text-white'
                              : 'bg-[#F3EDE2] text-[#4D4238] hover:bg-[#E7DEC8]'
                          }`}
                        >
                          {cat.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="lg:col-span-2">
                    <label htmlFor="temperament-select" className="sr-only">
                      فیلتر بر اساس طبع
                    </label>
                    <select
                      id="temperament-select"
                      value={selectedTemperament}
                      onChange={(e) => setSelectedTemperament(e.target.value)}
                      className="w-full px-3 py-2 text-xs text-right bg-[#FAF7F2] border border-[#DDD3C4] rounded-lg focus:outline-none focus:border-[#1B3B2B]"
                    >
                      {TEMPERAMENTS.map((item) => (
                        <option key={item.label} value={item.value}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="lg:col-span-2">
                    <button
                      type="button"
                      onClick={() => setWishlistOnly((prev) => !prev)}
                      className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                        wishlistOnly
                          ? 'bg-[#FDF1EF] text-[#9C2F24] border-[#ECC8C3]'
                          : 'bg-[#FAF7F2] text-[#4D4238] border-[#DDD3C4] hover:bg-[#EFE8DC]'
                      }`}
                    >
                      <Heart
                        className={`w-3.5 h-3.5 ${wishlistOnly ? 'fill-[#9C2F24]' : ''}`}
                        aria-hidden="true"
                      />
                      <span>
                        علاقه‌مندی‌ها ({formatTomanPrice(wishlistIds.length)})
                      </span>
                    </button>
                  </div>
                </div>

                {loadError ? (
                  <div className="bg-white border border-[#ECC8C3] rounded-xl p-8 text-center space-y-2">
                    <p className="text-sm font-semibold text-[#8F291E]">
                      {loadError}
                    </p>
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="px-4 py-2 text-xs font-medium text-[#1B3B2B] border border-[#1B3B2B] rounded-lg hover:bg-[#EDF3EE] cursor-pointer"
                    >
                      تلاش دوباره
                    </button>
                  </div>
                ) : !loading && displayedProducts.length === 0 ? (
                  <div className="bg-white border border-[#E5DDD0] rounded-xl p-10 text-center space-y-3">
                    <p className="text-base font-medium text-[#4D4238]">
                      {wishlistOnly
                        ? 'هنوز گیاهی به فهرست علاقه‌مندی‌های خود اضافه نکرده‌اید.'
                        : 'محصولی با فیلترهای انتخابی یافت نشد.'}
                    </p>
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="px-4 py-2 text-xs font-medium text-[#1B3B2B] border border-[#1B3B2B] rounded-lg hover:bg-[#EDF3EE] cursor-pointer"
                    >
                      نمایش همه محصولات
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {displayedProducts.map((product) => {
                      const isAdded = addedFeedbackId === product._id;
                      const isAvailable = product.stock > 0;
                      const isFav = wishlistIds.includes(product._id);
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
                          <div className="relative aspect-[4/3] w-full bg-[#EFE8DC] overflow-hidden">
                            <button
                              type="button"
                              onClick={() => setActiveProduct(product)}
                              className="w-full h-full cursor-pointer text-right block"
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

                            <button
                              type="button"
                              onClick={() => handleToggleWishlist(product._id)}
                              aria-label={
                                isFav
                                  ? `حذف ${product.name} از علاقه‌مندی‌ها`
                                  : `افزودن ${product.name} به علاقه‌مندی‌ها`
                              }
                              className={`absolute top-3 left-3 w-9 h-9 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                                isFav
                                  ? 'bg-white/95 border-[#ECC8C3] text-[#9C2F24]'
                                  : 'bg-white/85 border-[#E5DDD0] text-[#5C5046] hover:bg-white'
                              }`}
                            >
                              <Heart
                                className={`w-4 h-4 ${isFav ? 'fill-[#9C2F24]' : ''}`}
                                aria-hidden="true"
                              />
                            </button>
                          </div>

                          <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                            <div className="space-y-2">
                              <div className="text-xs text-[#5C5046] flex items-center justify-between gap-2">
                                <span>
                                  {product.category} · طبع {product.temperament}
                                </span>
                                <span className="inline-flex items-center gap-0.5 text-[#B8832A] font-semibold tabular-nums shrink-0">
                                  <Star
                                    className="w-3.5 h-3.5 fill-[#B8832A]"
                                    aria-hidden="true"
                                  />
                                  {(product.averageRating ?? 4.9).toLocaleString('fa-IR')}
                                </span>
                              </div>

                              <h3 className="font-editorial text-xl font-bold text-[#231D18]">
                                <button
                                  type="button"
                                  onClick={() => setActiveProduct(product)}
                                  className="text-right hover:text-[#1B3B2B] transition-colors cursor-pointer"
                                >
                                  {product.name}
                                </button>
                              </h3>

                              <p className="text-sm text-[#5C5046] line-clamp-2 leading-relaxed">
                                {product.description}
                              </p>

                              <p className="text-xs text-[#1B3B2B] font-medium pt-0.5">
                                {product.benefits.slice(0, 3).join(' · ')}
                              </p>

                              <div className="pt-2 space-y-1.5">
                                <span className="block text-[11px] text-[#5C5046]">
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
                                            ? 'bg-[#EDF3EE] text-[#1B3B2B] border-[#1B3B2B]'
                                            : 'bg-[#FAF7F2] text-[#5C5046] border-[#E5DDD0] hover:bg-[#EFE8DC]'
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
                                <span className="text-base font-bold text-[#1B3B2B] tabular-nums">
                                  {formatTomanPrice(activeUnit.price)}
                                </span>
                                <span className="text-xs text-[#5C5046] mr-1">
                                  تومان
                                </span>
                              </div>

                              <button
                                type="button"
                                disabled={!isAvailable}
                                onClick={() =>
                                  handleAddToCart(product, activeUnit, 1)
                                }
                                className="px-4 py-2 text-xs font-semibold text-white bg-[#1B3B2B] rounded-lg hover:bg-[#27523C] disabled:opacity-50 cursor-pointer transition-colors whitespace-nowrap"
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

            {/* ۳. آزمون تعاملی تشخیص مزاج با پیشنهاد خودکار گیاهان */}
            <TemperamentQuiz
              products={catalogForTools}
              onAddToCart={handleAddToCart}
              onInspectProduct={(p) => setActiveProduct(p)}
              onAskAdvisor={(prompt) => {
                setAdvisorPrompt(prompt);
                setIsChatOpen(true);
              }}
            />

            {/* ۴. پکیج‌ساز دمنوش ترکیبی سفارشی */}
            <BlendBuilder
              products={catalogForTools}
              onAddCustomBlend={handleAddCustomBlend}
            />

            {/* ۵. آیین دم‌آوری و اصول نگهداری گیاهان دارویی */}
            <section
              id="brewing-ritual"
              className="border-t border-[#E5DDD0] max-w-[1200px] mx-auto px-4 sm:px-6 py-14"
            >
              <div className="mb-8 space-y-1">
                <p className="text-xs font-semibold text-[#B8832A]">
                  فصل ۰۳ · آیین دم‌آوری سنتی
                </p>
                <h2 className="font-editorial text-3xl font-bold text-[#231D18]">
                  سه اصل طلایی برای حفظ اسانس و خواص گیاه
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 border-t border-[#E5DDD0] pt-8">
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#B8832A]">
                    ۰۱ · دمای آب ۸۵ تا ۹۲ درجه
                  </p>
                  <h3 className="text-base font-bold text-[#231D18]">
                    پرهیز از جوشاندن مستقیم گلبرگ‌ها
                  </h3>
                  <p className="text-sm text-[#5C5046] leading-relaxed">
                    جوشیدن شدید اسانس‌های فرّار بابونه و گل‌گاوزبان را از بین
                    می‌برد؛ پس از جوش‌آمدن کتری دو دقیقه صبر کنید و سپس آب را
                    روی گیاه بریزید.
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#B8832A]">
                    ۰۲ · قوری چینی یا شیشه‌ای با درپوش
                  </p>
                  <h3 className="text-base font-bold text-[#231D18]">
                    حفظ عطر طبیعی در بخار غیرمستقیم
                  </h3>
                  <p className="text-sm text-[#5C5046] leading-relaxed">
                    بستن درپوش قوری هنگام دم‌کشیدن (۸ تا ۱۲ دقیقه) باعث بازگشت
                    قطرات معطر بخار به دمنوش و حفظ کامل اثر درمانی می‌شود.
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#B8832A]">
                    ۰۳ · تعادل با مصلح طبیعی
                  </p>
                  <h3 className="text-base font-bold text-[#231D18]">
                    هم‌نشینی گیاه با طبع بدن شما
                  </h3>
                  <p className="text-sm text-[#5C5046] leading-relaxed">
                    در طب ایرانی هر گیاه در کنار مصلح مناسب (مانند لیمو عمانی با
                    گل‌گاوزبان یا عسل طبیعی با آویشن) بیشترین سازگاری و اثر را
                    ایجاد می‌کند.
                  </p>
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      <footer className="border-t border-[#E5DDD0] bg-[#EFE8DC]/70 pt-6 pb-20 sm:py-6">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 sm:pl-44 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#5C5046]">
          <p>© ۱۴۰۵ عطاری حکیم — فروشگاه آنلاین گیاهان دارویی و دمنوش‌های ارگانیک</p>
          <p>توصیه‌های گیاهی و مشاوره هوشمند جایگزین معاینه پزشک متخصص نیست.</p>
        </div>
      </footer>

      <ProductModal
        product={activeProduct}
        authUser={authUser}
        authToken={authToken}
        isWishlisted={
          activeProduct ? wishlistIds.includes(activeProduct._id) : false
        }
        onToggleWishlist={handleToggleWishlist}
        onClose={() => setActiveProduct(null)}
        onAddToCart={handleAddToCart}
        onAskAdvisor={(prompt) => {
          setAdvisorPrompt(prompt);
          setIsChatOpen(true);
        }}
        onRequireAuth={() => {
          setCheckoutAuthNotice(false);
          setIsAuthModalOpen(true);
        }}
        onReviewSubmitted={refreshCatalogAll}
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
        onOrderCreated={refreshCatalogAll}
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
        initialQuestion={advisorPrompt}
        products={catalogForTools}
        onOpen={() => setIsChatOpen(true)}
        onClose={() => setIsChatOpen(false)}
        onClearInitialQuestion={() => setAdvisorPrompt(null)}
        onAddToCart={handleAddToCart}
        onInspectProduct={(p) => {
          setIsChatOpen(false);
          setActiveProduct(p);
        }}
      />
    </div>
  );
}
