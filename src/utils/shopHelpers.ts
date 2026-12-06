import type {
  CartItem,
  CustomBlendMeta,
  Product,
  ProductUnitOption,
} from '../types/shop.ts';

export const CUSTOM_BLEND_WEIGHTS = [100, 200, 400] as const;
export const CUSTOM_BLEND_DISCOUNT_RATE = 0.1;

export function formatTomanPrice(amount: number): string {
  const safeAmount =
    Number.isFinite(amount) && amount >= 0 ? Math.round(amount) : 0;
  return safeAmount.toLocaleString('fa-IR');
}

export function formatWeight(weightGrams: number): string {
  const safe = Math.max(0, Math.round(weightGrams));
  if (safe >= 1000) {
    const kg = (safe / 1000).toLocaleString('fa-IR', {
      maximumFractionDigits: 2,
    });
    return `${kg} کیلوگرم`;
  }
  return `${safe.toLocaleString('fa-IR')} گرم`;
}

export function getProductUnitOptions(product: Product): ProductUnitOption[] {
  if (Array.isArray(product.unitOptions) && product.unitOptions.length > 0) {
    return product.unitOptions;
  }
  return [
    {
      label: product.unitType ? `۱ ${product.unitType}` : 'بسته استاندارد',
      amount: 1,
      unit: product.unitType || 'بسته',
      weightGrams: 150,
      price: product.price,
    },
  ];
}

export function buildCartItemKey(productId: string, unitLabel: string): string {
  return `${productId}::${unitLabel}`;
}

function resolvePricePer100g(product: Product): number {
  const options = getProductUnitOptions(product);
  const exact100 = options.find((opt) => opt.unit === 'گرم' && opt.amount === 100);
  if (exact100) return exact100.price;

  const firstGram = options.find((opt) => opt.unit === 'گرم' && opt.amount > 0);
  if (firstGram) {
    return Math.round((firstGram.price / firstGram.amount) * 100);
  }
  return Math.max(40000, Math.round(product.price));
}

export function resolveBlendTemperament(temperaments: string[]): string {
  let warm = 0;
  let cold = 0;
  let dry = 0;
  let moist = 0;

  for (const t of temperaments) {
    if (t.includes('گرم')) warm += 1;
    if (t.includes('سرد')) cold += 1;
    if (t.includes('خشک')) dry += 1;
    if (t.includes('تر')) moist += 1;
  }

  const thermal = warm > cold ? 'گرم' : cold > warm ? 'سرد' : 'معتدل';
  if (thermal === 'معتدل') return 'معتدل و متوازن';
  if (dry > moist) return `${thermal} و خشک`;
  if (moist > dry) return `${thermal} و تر`;
  return `${thermal} مایل به معتدل`;
}

export function calculateCustomBlendClientSummary(
  herbs: Product[],
  totalWeightGrams: number
): {
  totalWeightGrams: number;
  parcelWeightGrams: number;
  originalPrice: number;
  discountAmount: number;
  finalPrice: number;
  dominantTemperament: string;
  label: string;
} {
  const safeWeight = CUSTOM_BLEND_WEIGHTS.includes(
    totalWeightGrams as (typeof CUSTOM_BLEND_WEIGHTS)[number]
  )
    ? totalWeightGrams
    : 200;

  const count = Math.max(1, herbs.length);
  const perHerbWeight = safeWeight / count;
  let rawSum = 0;
  for (const h of herbs) {
    rawSum += (resolvePricePer100g(h) * perHerbWeight) / 100;
  }

  const originalPrice = Math.round(rawSum / 500) * 500;
  const discountAmount =
    Math.round((originalPrice * CUSTOM_BLEND_DISCOUNT_RATE) / 500) * 500;
  const finalPrice = Math.max(10000, originalPrice - discountAmount);

  return {
    totalWeightGrams: safeWeight,
    parcelWeightGrams: safeWeight + 45,
    originalPrice,
    discountAmount,
    finalPrice,
    dominantTemperament: resolveBlendTemperament(herbs.map((h) => h.temperament)),
    label: `پکیج ترکیبی ${safeWeight.toLocaleString('fa-IR')} گرم`,
  };
}

function getUsedStockForProduct(
  items: CartItem[],
  productId: string,
  excludeKey?: string
): number {
  let used = 0;
  for (const item of items) {
    if (excludeKey && item.key === excludeKey) continue;
    if (item.isCustomBlend && item.customBlend) {
      if (item.customBlend.componentIds.includes(productId)) {
        used += item.quantity;
      }
    } else if (item.product._id === productId) {
      used += item.quantity;
    }
  }
  return used;
}

export function addToCartState(
  items: CartItem[],
  product: Product,
  option?: ProductUnitOption,
  qtyToAdd = 1
): CartItem[] {
  if (product.stock <= 0 || qtyToAdd < 1) return items;

  const selectedOption = option || getProductUnitOptions(product)[0];
  const key = buildCartItemKey(product._id, selectedOption.label);

  const totalUsedForProduct = getUsedStockForProduct(items, product._id);
  const remainingStock = Math.max(0, product.stock - totalUsedForProduct);
  if (remainingStock <= 0) return items;

  const actualAdd = Math.min(qtyToAdd, remainingStock);
  const existing = items.find((item) => item.key === key);

  if (existing) {
    return items.map((item) =>
      item.key === key
        ? { ...item, product, selectedOption, quantity: item.quantity + actualAdd }
        : item
    );
  }

  return [
    ...items,
    { key, product, selectedOption, quantity: actualAdd, isCustomBlend: false },
  ];
}

export function addCustomBlendToCartState(
  items: CartItem[],
  herbs: Product[],
  totalWeightGrams: number
): CartItem[] {
  if (herbs.length < 2 || herbs.length > 4) return items;

  // بررسی کمترین موجودی باقیمانده میان تمام گیاهان تشکیل‌دهنده ترکیب
  let minRemaining = Infinity;
  for (const h of herbs) {
    const used = getUsedStockForProduct(items, h._id);
    minRemaining = Math.min(minRemaining, Math.max(0, h.stock - used));
  }
  if (minRemaining < 1) return items;

  const sortedHerbs = [...herbs].sort((a, b) => a._id.localeCompare(b._id));
  const summary = calculateCustomBlendClientSummary(sortedHerbs, totalWeightGrams);
  const componentIds = sortedHerbs.map((h) => h._id);
  const componentNames = sortedHerbs.map((h) => h.name);
  const key = `blend::${componentIds.join('+')}::${summary.totalWeightGrams}`;

  const customBlend: CustomBlendMeta = {
    componentIds,
    componentNames,
    totalWeightGrams: summary.totalWeightGrams,
    dominantTemperament: summary.dominantTemperament,
    originalPrice: summary.originalPrice,
    discountAmount: summary.discountAmount,
  };

  const blendOption: ProductUnitOption = {
    label: `${summary.label} · ۱۰٪ تخفیف`,
    amount: summary.totalWeightGrams,
    unit: 'گرم',
    weightGrams: summary.parcelWeightGrams,
    price: summary.finalPrice,
  };

  const minStock = Math.min(...sortedHerbs.map((h) => h.stock));
  const virtualProduct: Product = {
    _id: `blend-${componentIds.join('-')}`,
    name: `پکیج دمنوش سفارشی (${componentNames.join(' + ')})`,
    description: `ترکیب دست‌ساز شامل ${componentNames.join('، ')} با طبع ${summary.dominantTemperament}`,
    price: summary.finalPrice,
    image: sortedHerbs[0].image,
    category: 'دمنوش‌ها',
    temperament: summary.dominantTemperament,
    benefits: Array.from(new Set(sortedHerbs.flatMap((h) => h.benefits))).slice(0, 3),
    stock: minStock,
    unitType: 'گرم',
    unitOptions: [blendOption],
  };

  const existing = items.find((item) => item.key === key);
  if (existing) {
    return items.map((item) =>
      item.key === key
        ? {
            ...item,
            product: virtualProduct,
            selectedOption: blendOption,
            customBlend,
            quantity: item.quantity + 1,
          }
        : item
    );
  }

  return [
    ...items,
    {
      key,
      product: virtualProduct,
      selectedOption: blendOption,
      quantity: 1,
      isCustomBlend: true,
      customBlend,
    },
  ];
}

export function updateCartQtyState(
  items: CartItem[],
  cartKey: string,
  nextQty: number
): CartItem[] {
  if (nextQty <= 0) {
    return items.filter((item) => item.key !== cartKey);
  }

  const target = items.find((item) => item.key === cartKey);
  if (!target) return items;

  if (target.isCustomBlend && target.customBlend) {
    const maxAllowed = Math.max(1, target.product.stock);
    return items.map((item) =>
      item.key === cartKey
        ? { ...item, quantity: Math.min(nextQty, maxAllowed) }
        : item
    );
  }

  const otherQtySameProduct = getUsedStockForProduct(
    items,
    target.product._id,
    cartKey
  );

  const maxAllowedForThisLine = Math.max(
    1,
    target.product.stock - otherQtySameProduct
  );

  return items.map((item) => {
    if (item.key !== cartKey) return item;
    const cappedQty = Math.min(nextQty, maxAllowedForThisLine);
    return { ...item, quantity: cappedQty };
  });
}

/**
 * همگام‌سازی سبد خرید با آخرین قیمت‌ها و موجودی انبار به‌صورت تجمعی (در میان تمام اوزان یک محصول و اجزای پکیج‌های ترکیبی).
 */
export function syncCartWithProducts(
  items: CartItem[],
  latestProducts: Product[]
): CartItem[] {
  if (latestProducts.length === 0) return items;
  const byId = new Map(latestProducts.map((p) => [p._id, p]));
  const remainingByProductId = new Map(
    latestProducts.map((p) => [p._id, Math.max(0, p.stock)])
  );

  const synced: CartItem[] = [];

  for (const item of items) {
    if (item.isCustomBlend && item.customBlend) {
      const freshHerbs = item.customBlend.componentIds
        .map((id) => byId.get(id))
        .filter((p): p is Product => Boolean(p));

      if (freshHerbs.length !== item.customBlend.componentIds.length) {
        continue;
      }

      const maxAvailable = Math.min(
        ...freshHerbs.map((h) => remainingByProductId.get(h._id) ?? 0)
      );
      if (maxAvailable <= 0) continue;

      const nextQty = Math.min(item.quantity, maxAvailable);
      for (const h of freshHerbs) {
        remainingByProductId.set(
          h._id,
          Math.max(0, (remainingByProductId.get(h._id) ?? 0) - nextQty)
        );
      }

      const summary = calculateCustomBlendClientSummary(
        freshHerbs,
        item.customBlend.totalWeightGrams
      );
      const nextOption: ProductUnitOption = {
        label: `${summary.label} · ۱۰٪ تخفیف`,
        amount: summary.totalWeightGrams,
        unit: 'گرم',
        weightGrams: summary.parcelWeightGrams,
        price: summary.finalPrice,
      };

      synced.push({
        ...item,
        selectedOption: nextOption,
        product: {
          ...item.product,
          price: summary.finalPrice,
          stock: Math.min(...freshHerbs.map((h) => h.stock)),
        },
        customBlend: {
          ...item.customBlend,
          componentNames: freshHerbs.map((h) => h.name),
          dominantTemperament: summary.dominantTemperament,
          originalPrice: summary.originalPrice,
          discountAmount: summary.discountAmount,
        },
        quantity: nextQty,
      });
      continue;
    }

    const fresh = byId.get(item.product._id);
    if (!fresh) continue;

    const remaining = remainingByProductId.get(fresh._id) ?? 0;
    if (remaining <= 0) continue;

    const nextQty = Math.min(item.quantity, remaining);
    remainingByProductId.set(fresh._id, remaining - nextQty);

    const options = getProductUnitOptions(fresh);
    const matchedOpt =
      options.find((opt) => opt.label === item.selectedOption.label) ||
      options[0];

    synced.push({
      ...item,
      product: fresh,
      selectedOption: matchedOpt,
      quantity: nextQty,
    });
  }

  return synced;
}

export function calculateCartTotals(
  items: CartItem[],
  customShippingFee?: number | null
): {
  totalCount: number;
  subtotal: number;
  totalWeightGrams: number;
  shippingFee: number;
  grandTotal: number;
} {
  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce(
    (sum, item) => sum + item.selectedOption.price * item.quantity,
    0
  );
  const totalWeightGrams = items.reduce(
    (sum, item) => sum + item.selectedOption.weightGrams * item.quantity,
    0
  );

  const shippingFee =
    subtotal === 0
      ? 0
      : typeof customShippingFee === 'number' && customShippingFee >= 0
        ? Math.round(customShippingFee)
        : 53000;

  return {
    totalCount,
    subtotal,
    totalWeightGrams,
    shippingFee,
    grandTotal: subtotal + shippingFee,
  };
}

export function escapeCsvCell(value: unknown): string {
  const raw = String(value ?? '').replace(/\r?\n/g, ' ').trim();
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function loadStoredJson<T>(key: string, fallback: T): T {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveStoredJson<T>(key: string, value: T): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // چشم‌پوشی از خطای محدودیت حافظه مرورگر
  }
}
