import type { CartItem, Product, ProductUnitOption } from '../types/shop.ts';

export function formatTomanPrice(amount: number): string {
  const safeAmount = Number.isFinite(amount) && amount >= 0 ? Math.round(amount) : 0;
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

export function addToCartState(
  items: CartItem[],
  product: Product,
  option?: ProductUnitOption,
  qtyToAdd = 1
): CartItem[] {
  if (product.stock <= 0 || qtyToAdd < 1) return items;

  const selectedOption = option || getProductUnitOptions(product)[0];
  const key = buildCartItemKey(product._id, selectedOption.label);

  // بررسی مجموع تعداد انتخاب‌شده از این محصول در همه واحدها برای رعایت سقف موجودی
  const totalUsedForProduct = items
    .filter((item) => item.product._id === product._id)
    .reduce((sum, item) => sum + item.quantity, 0);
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

  return [...items, { key, product, selectedOption, quantity: actualAdd }];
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

  const otherQtySameProduct = items
    .filter((item) => item.product._id === target.product._id && item.key !== cartKey)
    .reduce((sum, item) => sum + item.quantity, 0);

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

export function syncCartWithProducts(
  items: CartItem[],
  latestProducts: Product[]
): CartItem[] {
  if (latestProducts.length === 0) return items;
  const byId = new Map(latestProducts.map((p) => [p._id, p]));
  return items
    .map((item) => {
      const fresh = byId.get(item.product._id);
      if (!fresh || fresh.stock <= 0) return null;
      const options = getProductUnitOptions(fresh);
      const matchedOpt =
        options.find((opt) => opt.label === item.selectedOption.label) ||
        options[0];
      return {
        ...item,
        product: fresh,
        selectedOption: matchedOpt,
        quantity: Math.min(item.quantity, fresh.stock),
      };
    })
    .filter((x): x is CartItem => x !== null);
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
