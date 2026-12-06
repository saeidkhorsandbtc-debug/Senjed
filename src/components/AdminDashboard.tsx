import {
  BarChart3,
  Download,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Trash2,
  Truck,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  AuthUser,
  IranCity,
  OrderRecord,
  OrderStatus,
  Product,
  ShippingQuoteResponse,
} from '../types/shop.ts';
import {
  escapeCsvCell,
  formatTomanPrice,
  formatWeight,
  getProductUnitOptions,
} from '../utils/shopHelpers.ts';
import { AdminAnalyticsTab } from './AdminAnalyticsTab.tsx';
import { AdminProductModal } from './AdminProductModal.tsx';
import { OrderInvoiceModal } from './OrderInvoiceModal.tsx';
import { ORDER_STATUS_LABELS } from './OrdersView.tsx';

interface AdminDashboardProps {
  authUser: AuthUser | null;
  authToken: string | null;
  onStoreProductsChanged: () => Promise<void> | void;
  onBackToStore: () => void;
}

const CATEGORIES = [
  'همه دسته‌ها',
  'دمنوش‌ها',
  'گیاهان دارویی',
  'عرقیات گیاهی',
  'ادویه‌جات',
  'روغن‌های گیاهی',
  'سایر',
];

const ORDER_FILTER_OPTIONS: Array<{ value: 'all' | OrderStatus; label: string }> = [
  { value: 'all', label: 'همه وضعیت‌ها' },
  { value: 'pending', label: 'در انتظار بررسی' },
  { value: 'processing', label: 'در حال آماده‌سازی' },
  { value: 'shipped', label: 'ارسال شده' },
  { value: 'delivered', label: 'تحویل داده شده' },
  { value: 'cancelled', label: 'لغو شده' },
];

export function AdminDashboard({
  authUser,
  authToken,
  onStoreProductsChanged,
  onBackToStore,
}: AdminDashboardProps) {
  const [adminTab, setAdminTab] = useState<
    'analytics' | 'products' | 'orders' | 'users' | 'shipping'
  >('analytics');

  // داده‌های کامل پنل (مستقل از فیلترهای صفحه فروشگاه)
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [panelError, setPanelError] = useState<string | null>(null);
  const [panelFeedback, setPanelFeedback] = useState<string | null>(null);

  // جستجو و فیلتر در تب‌های ادمین
  const [productSearch, setProductSearch] = useState('');
  const [productCategory, setProductCategory] = useState('همه دسته‌ها');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | OrderStatus>('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [userSearch, setUserSearch] = useState('');

  // ویرایش سریع قیمت پایه و موجودی + تاییدیه حذف بدون window.confirm
  const [priceEdits, setPriceEdits] = useState<Record<string, string>>({});
  const [stockEdits, setStockEdits] = useState<Record<string, string>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // مودال افزودن / ویرایش کامل محصول و واحدهای گرمی + فاکتور چاپی
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<OrderRecord | null>(null);

  // بخش تست و وضعیت پستکس در پنل ادمین
  const [shippingMeta, setShippingMeta] = useState<{
    originCity: IranCity;
    postexLiveConfigured: boolean;
    cities: IranCity[];
  } | null>(null);
  const [testCityCode, setTestCityCode] = useState<number>(180); // اصفهان
  const [testWeightGrams, setTestWeightGrams] = useState<string>('500');
  const [testQuote, setTestQuote] = useState<ShippingQuoteResponse | null>(null);

  const fetchAllAdminData = useCallback(async () => {
    if (!authToken || authUser?.role !== 'admin') return;
    setLoading(true);
    setPanelError(null);

    try {
      const [productsRes, ordersRes, usersRes, shippingRes] = await Promise.all([
        fetch('/api/products'),
        fetch('/api/admin/orders', {
          headers: { Authorization: `Bearer ${authToken}` },
        }),
        fetch('/api/admin/users', {
          headers: { Authorization: `Bearer ${authToken}` },
        }),
        fetch('/api/shipping/cities'),
      ]);

      const productsJson = (await productsRes.json()) as {
        success?: boolean;
        data?: Product[];
      };
      const ordersJson = (await ordersRes.json()) as {
        success?: boolean;
        data?: OrderRecord[];
        message?: string;
      };
      const usersJson = (await usersRes.json()) as {
        success?: boolean;
        data?: AuthUser[];
        message?: string;
      };
      const shippingJson = (await shippingRes.json()) as {
        success?: boolean;
        originCity?: IranCity;
        postexLiveConfigured?: boolean;
        cities?: IranCity[];
      };

      if (!ordersRes.ok || !ordersJson.success) {
        throw new Error(ordersJson.message || 'خطا در دریافت سفارش‌ها.');
      }
      if (!usersRes.ok || !usersJson.success) {
        throw new Error(usersJson.message || 'خطا در دریافت کاربران.');
      }

      const loadedProducts = productsJson.data || [];
      setAllProducts(loadedProducts);
      setOrders(ordersJson.data || []);
      setUsers(usersJson.data || []);

      const nextPrices: Record<string, string> = {};
      const nextStocks: Record<string, string> = {};
      loadedProducts.forEach((p) => {
        nextPrices[p._id] = String(p.price);
        nextStocks[p._id] = String(p.stock);
      });
      setPriceEdits(nextPrices);
      setStockEdits(nextStocks);

      if (shippingJson.success && shippingJson.originCity && shippingJson.cities) {
        setShippingMeta({
          originCity: shippingJson.originCity,
          postexLiveConfigured: Boolean(shippingJson.postexLiveConfigured),
          cities: shippingJson.cities,
        });
      }
    } catch (err) {
      setPanelError(
        err instanceof Error ? err.message : 'خطا در بارگذاری اطلاعات پنل مدیریت.'
      );
    } finally {
      setLoading(false);
    }
  }, [authToken, authUser?.role]);

  useEffect(() => {
    if (authUser?.role === 'admin') {
      void fetchAllAdminData();
    }
  }, [authUser?.role, fetchAllAdminData]);

  const handleQuickSaveProduct = async (product: Product) => {
    if (!authToken) return;
    setPanelError(null);
    setPanelFeedback(null);

    try {
      const res = await fetch(`/api/admin/products/${product._id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          price: Number(priceEdits[product._id]),
          stock: Number(stockEdits[product._id]),
        }),
      });

      const data = (await res.json()) as { success?: boolean; message?: string };
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'ویرایش قیمت/موجودی انجام نشد.');
      }

      setPanelFeedback(`قیمت و موجودی «${product.name}» با موفقیت ذخیره شد.`);
      await Promise.all([fetchAllAdminData(), onStoreProductsChanged()]);
    } catch (err) {
      setPanelError(
        err instanceof Error ? err.message : 'خطا در بروزرسانی محصول.'
      );
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    if (!authToken) return;
    setPanelError(null);
    setPanelFeedback(null);

    try {
      const res = await fetch(`/api/admin/products/${productId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });

      const data = (await res.json()) as { success?: boolean; message?: string };
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'حذف محصول انجام نشد.');
      }

      setConfirmDeleteId(null);
      setPanelFeedback('محصول از فروشگاه حذف شد.');
      await Promise.all([fetchAllAdminData(), onStoreProductsChanged()]);
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'خطا در حذف محصول.');
    }
  };

  const handleOrderStatusChange = async (
    orderId: string,
    status: OrderStatus
  ) => {
    if (!authToken) return;
    setPanelError(null);
    setPanelFeedback(null);

    try {
      const res = await fetch(`/api/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ status }),
      });

      const data = (await res.json()) as { success?: boolean; message?: string };
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'تغییر وضعیت سفارش ناموفق بود.');
      }

      setPanelFeedback(
        status === 'cancelled'
          ? 'سفارش لغو شد و موجودی کالاها به انبار بازگشت.'
          : 'وضعیت سفارش با موفقیت تغییر کرد.'
      );
      await Promise.all([fetchAllAdminData(), onStoreProductsChanged()]);
    } catch (err) {
      setPanelError(
        err instanceof Error ? err.message : 'خطا در تغییر وضعیت سفارش.'
      );
    }
  };

  const handleUpdateUser = async (
    userId: string,
    updates: { role?: 'user' | 'admin'; isActive?: boolean }
  ) => {
    if (!authToken) return;
    setPanelError(null);
    setPanelFeedback(null);

    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(updates),
      });

      const data = (await res.json()) as { success?: boolean; message?: string };
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'ویرایش کاربر انجام نشد.');
      }

      setPanelFeedback('سطح دسترسی کاربر بروزرسانی شد.');
      await fetchAllAdminData();
    } catch (err) {
      setPanelError(
        err instanceof Error ? err.message : 'خطا در ویرایش کاربر.'
      );
    }
  };

  const handleTestPostexQuote = useCallback(async () => {
    setPanelError(null);
    try {
      const res = await fetch('/api/shipping/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          destinationCityCode: testCityCode,
          weightGrams: Number(testWeightGrams) || 500,
          parcelValueToman: 250000,
        }),
      });
      const json = (await res.json()) as {
        success?: boolean;
        data?: ShippingQuoteResponse;
        message?: string;
      };
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.message || 'خطا در استعلام نرخ پستکس.');
      }
      setTestQuote(json.data);
    } catch (err) {
      setPanelError(
        err instanceof Error ? err.message : 'استعلام نرخ ارسال ناموفق بود.'
      );
    }
  }, [testCityCode, testWeightGrams]);

  useEffect(() => {
    if (adminTab === 'shipping' && !testQuote) {
      void handleTestPostexQuote();
    }
  }, [adminTab, testQuote, handleTestPostexQuote]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return allProducts.filter((p) => {
      const matchesCat =
        productCategory === 'همه دسته‌ها' || p.category === productCategory;
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.temperament.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [allProducts, productSearch, productCategory]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      const matchesStatus =
        orderStatusFilter === 'all' || o.status === orderStatusFilter;
      const matchesSearch =
        !q ||
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerContact.toLowerCase().includes(q) ||
        (o.destinationCity || '').toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [orders, orderStatusFilter, orderSearch]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter(
      (u) =>
        !q ||
        u.name.toLowerCase().includes(q) ||
        (u.phone || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.username || '').toLowerCase().includes(q)
    );
  }, [users, userSearch]);

  // محاسبه شاخص‌های کلیدی پنل
  const lowStockCount = allProducts.filter((p) => p.stock <= 5).length;
  const pendingOrdersCount = orders.filter((o) => o.status === 'pending').length;
  const totalSalesToman = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + o.totalAmount, 0);

  const handleExportOrdersCsv = () => {
    const headers = [
      'کد سفارش',
      'تاریخ',
      'نام مشتری',
      'تماس',
      'استان',
      'شهر',
      'روش ارسال',
      'وزن مرسوله (گرم)',
      'اقلام سفارش',
      'جمع کالا (تومان)',
      'هزینه ارسال (تومان)',
      'مبلغ کل (تومان)',
      'وضعیت',
    ];

    const rows = filteredOrders.map((order) => {
      const itemsText = order.items
        .map(
          (i) =>
            `${i.name}${i.unitLabel ? ` [${i.unitLabel}]` : ''} × ${i.quantity}`
        )
        .join(' | ');

      return [
        order.orderNumber,
        new Date(order.createdAt).toLocaleDateString('fa-IR'),
        order.customerName,
        order.customerContact,
        order.destinationProvince || '',
        order.destinationCity || '',
        order.shippingCarrier || order.shippingMethod || 'پستکس',
        order.totalWeightGrams || 0,
        itemsText,
        order.subtotal,
        order.shippingFee,
        order.totalAmount,
        ORDER_STATUS_LABELS[order.status],
      ]
        .map(escapeCsvCell)
        .join(',');
    });

    const csvContent = '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `attari-hakim-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setPanelFeedback(`فایل اکسل (CSV) شامل ${formatTomanPrice(filteredOrders.length)} سفارش دانلود شد.`);
  };

  // محافظت کامل: فقط حساب مدیر واردشده دسترسی دارد
  if (!authUser || !authToken || authUser.role !== 'admin') {
    return (
      <section className="max-w-[540px] mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="text-xl font-bold text-[#26201B]">
          دسترسی محدود به مدیر فروشگاه
        </h1>
        <p className="text-sm text-[#5A4E44] leading-relaxed">
          برای مشاهده پنل مدیریت، با نام کاربری و رمز مدیر از بخش ورود اعضا
          وارد شوید.
        </p>
        <button
          type="button"
          onClick={onBackToStore}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-[#23422A] rounded-lg hover:bg-[#2F5939] cursor-pointer"
        >
          بازگشت به فروشگاه
        </button>
      </section>
    );
  }

  return (
    <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* هدر پنل مدیریت */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E5DDD0] pb-5">
        <div>
          <p className="text-xs font-semibold text-[#6B4E35] mb-1">
            میز کار مدیر · {authUser.name}
          </p>
          <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-[#1D1B18]">
            پنل مدیریت عطاری حکیم
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void fetchAllAdminData()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#4D4238] border border-[#CFC3B2] bg-white rounded-lg hover:bg-[#EFE8DC] cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>بروزرسانی</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingProduct(null);
              setProductModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#23422A] rounded-lg hover:bg-[#2F5939] cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>افزودن محصول جدید</span>
          </button>
        </div>
      </div>

      {/* خلاصه وضعیت فروشگاه (KPI Strip) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E5DDD0] rounded-xl p-4 space-y-1">
          <p className="text-xs text-[#6B5D52]">تعداد محصولات قفسه</p>
          <p className="text-2xl font-bold text-[#26201B] tabular-nums">
            {formatTomanPrice(allProducts.length)}
          </p>
          <p className="text-xs text-[#6B4E35] tabular-nums">
            {lowStockCount > 0
              ? `${formatTomanPrice(lowStockCount)} کالا نیازمند شارژ موجودی`
              : 'موجودی همه کالاها مطلوب است'}
          </p>
        </div>

        <div className="bg-white border border-[#E5DDD0] rounded-xl p-4 space-y-1">
          <p className="text-xs text-[#6B5D52]">سفارش‌های ثبت‌شده</p>
          <p className="text-2xl font-bold text-[#26201B] tabular-nums">
            {formatTomanPrice(orders.length)}
          </p>
          <p className="text-xs text-[#23422A] tabular-nums">
            {formatTomanPrice(pendingOrdersCount)} سفارش در انتظار بررسی
          </p>
        </div>

        <div className="bg-white border border-[#E5DDD0] rounded-xl p-4 space-y-1">
          <p className="text-xs text-[#6B5D52]">مجموع فروش فعال</p>
          <p className="text-2xl font-bold text-[#23422A] tabular-nums">
            {formatTomanPrice(totalSalesToman)}
          </p>
          <p className="text-xs text-[#6B5D52]">تومان (شامل هزینه ارسال)</p>
        </div>

        <div className="bg-white border border-[#E5DDD0] rounded-xl p-4 space-y-1">
          <p className="text-xs text-[#6B5D52]">اعضای ثبت‌نام‌شده</p>
          <p className="text-2xl font-bold text-[#26201B] tabular-nums">
            {formatTomanPrice(users.length)}
          </p>
          <p className="text-xs text-[#6B5D52]">
            {shippingMeta?.postexLiveConfigured
              ? 'API پستکس: متصل (زنده)'
              : 'پستکس: تعرفه استاندارد فعال'}
          </p>
        </div>
      </div>

      {/* تب‌های اصلی مدیریت */}
      <div className="flex items-center gap-1.5 p-1 bg-[#EFE8DC] rounded-xl overflow-x-auto">
        <button
          type="button"
          onClick={() => setAdminTab('analytics')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
            adminTab === 'analytics'
              ? 'bg-white text-[#1B3B2B] shadow-sm'
              : 'text-[#5A4E44] hover:text-[#26201B]'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>تحلیل و نمودار</span>
        </button>
        <button
          type="button"
          onClick={() => setAdminTab('products')}
          className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
            adminTab === 'products'
              ? 'bg-white text-[#1B3B2B] shadow-sm'
              : 'text-[#5A4E44] hover:text-[#26201B]'
          }`}
        >
          محصولات و اوزان ({formatTomanPrice(allProducts.length)})
        </button>
        <button
          type="button"
          onClick={() => setAdminTab('orders')}
          className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
            adminTab === 'orders'
              ? 'bg-white text-[#1B3B2B] shadow-sm'
              : 'text-[#5A4E44] hover:text-[#26201B]'
          }`}
        >
          سفارش‌ها ({formatTomanPrice(orders.length)})
        </button>
        <button
          type="button"
          onClick={() => setAdminTab('users')}
          className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
            adminTab === 'users'
              ? 'bg-white text-[#1B3B2B] shadow-sm'
              : 'text-[#5A4E44] hover:text-[#26201B]'
          }`}
        >
          کاربران ({formatTomanPrice(users.length)})
        </button>
        <button
          type="button"
          onClick={() => setAdminTab('shipping')}
          className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
            adminTab === 'shipping'
              ? 'bg-white text-[#1B3B2B] shadow-sm'
              : 'text-[#5A4E44] hover:text-[#26201B]'
          }`}
        >
          ارسال پستکس
        </button>
      </div>

      {panelError && (
        <div
          className="bg-[#FDF1EF] border border-[#ECC8C3] text-[#8F291E] rounded-xl p-3 text-sm"
          role="alert"
        >
          {panelError}
        </div>
      )}
      {panelFeedback && (
        <div className="bg-[#EDF3EE] border border-[#B7D0BC] text-[#23422A] rounded-xl p-3 text-sm">
          {panelFeedback}
        </div>
      )}

      {/* تب ۰: تحلیل و نمودار فروش */}
      {adminTab === 'analytics' && (
        <AdminAnalyticsTab
          products={allProducts}
          orders={orders}
          onJumpToProducts={() => setAdminTab('products')}
        />
      )}

      {/* تب ۱: محصولات، قیمت‌ها و اوزان گرمی */}
      {adminTab === 'products' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#E5DDD0] rounded-xl p-3.5 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search
                className="w-4 h-4 text-[#7A6E63] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="جستجو در محصولات پنل مدیریت"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="جستجوی محصول بر اساس نام، دسته یا طبع..."
                className="w-full pr-9 pl-3 py-2 text-xs bg-[#FAF7F2] border border-[#DDD3C4] rounded-lg focus:outline-none focus:border-[#23422A]"
              />
            </div>

            <select
              aria-label="فیلتر دسته‌بندی مدیریت"
              value={productCategory}
              onChange={(e) => setProductCategory(e.target.value)}
              className="px-3 py-2 text-xs bg-[#FAF7F2] border border-[#DDD3C4] rounded-lg"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-white border border-[#E5DDD0] rounded-2xl overflow-x-auto">
            <table className="w-full text-sm text-right">
              <thead className="bg-[#FAF7F2] border-b border-[#E5DDD0] text-xs text-[#5A4E44]">
                <tr>
                  <th className="py-3 px-4 font-semibold">محصول</th>
                  <th className="py-3 px-4 font-semibold">اوزان / واحدها</th>
                  <th className="py-3 px-4 font-semibold">قیمت پایه (تومان)</th>
                  <th className="py-3 px-4 font-semibold">موجودی</th>
                  <th className="py-3 px-4 font-semibold">مدیریت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE8DC]">
                {filteredProducts.map((product) => {
                  const opts = getProductUnitOptions(product);
                  const isConfirmingDelete = confirmDeleteId === product._id;

                  return (
                    <tr key={product._id} className="hover:bg-[#FAF7F2]/60">
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-[#26201B]">
                          {product.name}
                        </p>
                        <p className="text-xs text-[#6B5D52] mt-0.5">
                          {product.category} · طبع {product.temperament}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#4D4238]">
                        {opts.map((o) => o.label).join(' · ')}
                      </td>
                      <td className="py-3.5 px-4">
                        <input
                          type="number"
                          min={0}
                          aria-label={`قیمت ${product.name}`}
                          value={priceEdits[product._id] ?? String(product.price)}
                          onChange={(e) =>
                            setPriceEdits((prev) => ({
                              ...prev,
                              [product._id]: e.target.value,
                            }))
                          }
                          className="w-28 px-2.5 py-1.5 text-xs bg-[#FAF7F2] border border-[#DDD3C4] rounded-lg tabular-nums"
                        />
                      </td>
                      <td className="py-3.5 px-4">
                        <input
                          type="number"
                          min={0}
                          aria-label={`موجودی ${product.name}`}
                          value={stockEdits[product._id] ?? String(product.stock)}
                          onChange={(e) =>
                            setStockEdits((prev) => ({
                              ...prev,
                              [product._id]: e.target.value,
                            }))
                          }
                          className="w-20 px-2.5 py-1.5 text-xs bg-[#FAF7F2] border border-[#DDD3C4] rounded-lg tabular-nums"
                        />
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleQuickSaveProduct(product)}
                            className="px-3 py-1.5 text-xs font-medium text-white bg-[#23422A] rounded-lg hover:bg-[#2F5939] cursor-pointer whitespace-nowrap"
                          >
                            ذخیره سریع
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProduct(product);
                              setProductModalOpen(true);
                            }}
                            aria-label={`ویرایش کامل و اوزان ${product.name}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#4D4238] border border-[#CFC3B2] rounded-lg hover:bg-[#EFE8DC] cursor-pointer whitespace-nowrap"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>ویرایش و اوزان</span>
                          </button>
                          {isConfirmingDelete ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => void handleDeleteProduct(product._id)}
                                className="px-2 py-1.5 text-xs font-medium text-white bg-[#8F291E] rounded-lg cursor-pointer"
                              >
                                حذف شود
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1.5 text-xs text-[#5A4E44] border border-[#DDD3C4] rounded-lg cursor-pointer"
                              >
                                لغو
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(product._id)}
                              aria-label={`حذف ${product.name}`}
                              className="p-1.5 text-[#8F291E] border border-[#ECC8C3] rounded-lg hover:bg-[#FDF1EF] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* تب ۲: سفارش‌ها */}
      {adminTab === 'orders' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#E5DDD0] rounded-xl p-3.5 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search
                className="w-4 h-4 text-[#7A6E63] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="جستجو در سفارش‌ها"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="جستجو بر اساس کد سفارش، نام مشتری یا شهر مقصد..."
                className="w-full pr-9 pl-3 py-2 text-xs bg-[#FAF7F2] border border-[#DDD3C4] rounded-lg focus:outline-none focus:border-[#23422A]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="فیلتر وضعیت سفارش‌ها"
                value={orderStatusFilter}
                onChange={(e) =>
                  setOrderStatusFilter(e.target.value as 'all' | OrderStatus)
                }
                className="px-3 py-2 text-xs bg-[#FAF7F2] border border-[#DDD3C4] rounded-lg"
              >
                {ORDER_FILTER_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleExportOrdersCsv}
                disabled={filteredOrders.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1B3B2B] bg-[#FAF7F2] border border-[#C9BEAE] rounded-lg hover:bg-[#EFE8DC] disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>دانلود اکسل (CSV)</span>
              </button>
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="bg-white border border-[#E5DDD0] rounded-2xl p-8 text-center text-sm text-[#6B5D52]">
              سفارشی با این مشخصات یافت نشد.
            </div>
          ) : (
            filteredOrders.map((order) => (
              <div
                key={order._id}
                className="bg-white border border-[#E5DDD0] rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-bold text-[#26201B] tabular-nums">
                      {order.orderNumber}
                    </span>
                    <span className="text-[#8E8176]" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-[#4D4238] font-medium">
                      {order.customerName}
                    </span>
                    <span className="text-xs text-[#6B5D52] tabular-nums">
                      ({order.customerContact})
                    </span>
                  </div>
                  <p className="text-xs text-[#4D4238]">
                    {order.items
                      .map(
                        (i) =>
                          `${i.name}${i.unitLabel ? ` [${i.unitLabel}]` : ''} × ${i.quantity}`
                      )
                      .join('، ')}
                  </p>
                  <p className="text-xs text-[#6B5D52] tabular-nums">
                    مقصد: {order.destinationProvince || ''}،{' '}
                    {order.destinationCity || 'تهران'} ·{' '}
                    {order.shippingCarrier || 'پستکس'} (
                    {formatWeight(order.totalWeightGrams || 0)}) · مبلغ کل:{' '}
                    <strong className="text-[#23422A]">
                      {formatTomanPrice(order.totalAmount)} تومان
                    </strong>
                  </p>
                  <p className="text-xs text-[#7A6E63]">
                    نشانی: {order.shippingAddress}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setInvoiceOrder(order)}
                    aria-label={`مشاهده و چاپ فاکتور سفارش ${order.orderNumber}`}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#1B3B2B] border border-[#CFC3B2] bg-[#FAF7F2] rounded-lg hover:bg-[#EFE8DC] cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>فاکتور</span>
                  </button>

                  <label
                    htmlFor={`status-${order._id}`}
                    className="text-xs text-[#5A4E44]"
                  >
                    وضعیت:
                  </label>
                  <select
                    id={`status-${order._id}`}
                    value={order.status}
                    onChange={(e) =>
                      void handleOrderStatusChange(
                        order._id,
                        e.target.value as OrderStatus
                      )
                    }
                    className="px-3 py-2 text-xs font-medium bg-[#FAF7F2] border border-[#DDD3C4] rounded-lg"
                  >
                    {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map(
                      (statusKey) => (
                        <option key={statusKey} value={statusKey}>
                          {ORDER_STATUS_LABELS[statusKey]}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* تب ۳: کاربران */}
      {adminTab === 'users' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#E5DDD0] rounded-xl p-3.5">
            <div className="relative max-w-md">
              <Search
                className="w-4 h-4 text-[#7A6E63] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="جستجو در کاربران"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="جستجوی کاربر با نام، شماره تماس، ایمیل یا نام کاربری..."
                className="w-full pr-9 pl-3 py-2 text-xs bg-[#FAF7F2] border border-[#DDD3C4] rounded-lg focus:outline-none focus:border-[#23422A]"
              />
            </div>
          </div>

          <div className="bg-white border border-[#E5DDD0] rounded-2xl overflow-x-auto">
            {filteredUsers.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#6B5D52]">
                کاربری یافت نشد.
              </div>
            ) : (
              <table className="w-full text-sm text-right">
                <thead className="bg-[#FAF7F2] border-b border-[#E5DDD0] text-xs text-[#5A4E44]">
                  <tr>
                    <th className="py-3 px-4 font-semibold">نام کاربر</th>
                    <th className="py-3 px-4 font-semibold">شناسه ورود</th>
                    <th className="py-3 px-4 font-semibold">نقش</th>
                    <th className="py-3 px-4 font-semibold">وضعیت</th>
                    <th className="py-3 px-4 font-semibold">کنترل دسترسی</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE8DC]">
                  {filteredUsers.map((u) => {
                    const isSelf = u.id === authUser.id;
                    return (
                      <tr key={u.id}>
                        <td className="py-3 px-4 font-medium text-[#26201B]">
                          {u.name}
                        </td>
                        <td className="py-3 px-4 text-xs text-[#5A4E44] tabular-nums">
                          {u.phone || u.email || u.username}
                        </td>
                        <td className="py-3 px-4 text-xs font-medium text-[#23422A]">
                          {u.role === 'admin' ? 'مدیر' : 'کاربر عادی'}
                        </td>
                        <td className="py-3 px-4 text-xs">
                          {u.isActive ? 'فعال' : 'مسدود'}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={isSelf}
                              onClick={() =>
                                void handleUpdateUser(u.id, {
                                  role: u.role === 'admin' ? 'user' : 'admin',
                                })
                              }
                              className="px-2.5 py-1.5 text-xs border border-[#CFC3B2] rounded-lg hover:bg-[#EFE8DC] disabled:opacity-40 cursor-pointer whitespace-nowrap"
                            >
                              {u.role === 'admin' ? 'تنزل به کاربر' : 'ارتقا به مدیر'}
                            </button>
                            <button
                              type="button"
                              disabled={isSelf}
                              onClick={() =>
                                void handleUpdateUser(u.id, {
                                  isActive: !u.isActive,
                                })
                              }
                              className="px-2.5 py-1.5 text-xs border border-[#ECC8C3] text-[#8F291E] rounded-lg hover:bg-[#FDF1EF] disabled:opacity-40 cursor-pointer whitespace-nowrap"
                            >
                              {u.isActive ? 'مسدود کردن' : 'فعال کردن'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* تب ۴: وضعیت و شبیه‌ساز ارسال پستکس */}
      {adminTab === 'shipping' && (
        <div className="bg-white border border-[#E5DDD0] rounded-2xl p-6 space-y-5">
          <div className="flex items-start justify-between gap-4 border-b border-[#EFE8DC] pb-4">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-[#26201B] flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#23422A]" aria-hidden="true" />
                <span>اتصال و استعلام تعرفه پستکس (Postex)</span>
              </h2>
              <p className="text-xs text-[#5A4E44] leading-relaxed">
                شهر مبدأ انبار:{' '}
                <strong>{shippingMeta?.originCity.name || 'تهران'}</strong> · وضعیت
                اتصال:{' '}
                <strong>
                  {shippingMeta?.postexLiveConfigured
                    ? 'کلید POSTEX_API_KEY فعال است (استعلام زنده)'
                    : 'حالت محاسبه تعرفه استاندارد پستکس (برای اتصال مستقیم، POSTEX_API_KEY را در تنظیمات سرور قرار دهید)'}
                </strong>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label
                htmlFor="admin-test-city"
                className="block text-xs font-medium text-[#4D4238] mb-1"
              >
                شهر مقصد آزمایشی
              </label>
              <select
                id="admin-test-city"
                value={testCityCode}
                onChange={(e) => setTestCityCode(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#DDD3C4] rounded-lg"
              >
                {(shippingMeta?.cities || []).map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.province} — {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="admin-test-weight"
                className="block text-xs font-medium text-[#4D4238] mb-1"
              >
                وزن خالص بار (گرم)
              </label>
              <input
                id="admin-test-weight"
                type="number"
                min={50}
                max={30000}
                value={testWeightGrams}
                onChange={(e) => setTestWeightGrams(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#DDD3C4] rounded-lg tabular-nums"
              />
            </div>
            <button
              type="button"
              onClick={() => void handleTestPostexQuote()}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#23422A] rounded-lg hover:bg-[#2F5939] cursor-pointer"
            >
              محاسبه تعرفه ارسال
            </button>
          </div>

          {testQuote && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
              {testQuote.quotes.map((q) => (
                <div
                  key={q.serviceCode}
                  className="bg-[#FAF7F2] border border-[#E5DDD0] rounded-xl p-4 space-y-1"
                >
                  <p className="text-sm font-bold text-[#26201B]">
                    {q.serviceName}
                  </p>
                  <p className="text-xs text-[#6B5D52]">{q.deliverySla}</p>
                  <p className="text-base font-bold text-[#23422A] tabular-nums pt-1">
                    {formatTomanPrice(q.priceToman)} تومان
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <AdminProductModal
        isOpen={productModalOpen}
        editingProduct={editingProduct}
        authToken={authToken}
        onClose={() => setProductModalOpen(false)}
        onSaved={async (msg) => {
          setPanelFeedback(msg);
          await Promise.all([fetchAllAdminData(), onStoreProductsChanged()]);
        }}
      />

      <OrderInvoiceModal
        order={invoiceOrder}
        onClose={() => setInvoiceOrder(null)}
      />
    </section>
  );
}
