import type { ProductRecord } from '../data/seedProducts.ts';

export interface ProductQueryInput {
  category?: unknown;
  temperament?: unknown;
  search?: unknown;
  inStock?: unknown;
}

export function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function buildMongoProductFilter(query: ProductQueryInput): Record<string, unknown> {
  const filter: Record<string, unknown> = {};

  if (typeof query.category === 'string' && query.category.trim()) {
    filter.category = query.category.trim();
  }

  if (typeof query.temperament === 'string' && query.temperament.trim()) {
    filter.temperament = query.temperament.trim();
  }

  if (query.inStock === 'true' || query.inStock === true) {
    filter.stock = { $gt: 0 };
  }

  if (typeof query.search === 'string' && query.search.trim()) {
    const safeSearch = escapeRegex(query.search.trim());
    filter.$or = [
      { name: { $regex: safeSearch, $options: 'i' } },
      { description: { $regex: safeSearch, $options: 'i' } },
      { benefits: { $regex: safeSearch, $options: 'i' } },
    ];
  }

  return filter;
}

export function filterProductsInMemory(
  products: ProductRecord[],
  query: ProductQueryInput
): ProductRecord[] {
  const category =
    typeof query.category === 'string' ? query.category.trim() : '';
  const temperament =
    typeof query.temperament === 'string' ? query.temperament.trim() : '';
  const search =
    typeof query.search === 'string' ? query.search.trim().toLowerCase() : '';
  const onlyInStock = query.inStock === 'true' || query.inStock === true;

  return products.filter((product) => {
    if (category && product.category !== category) return false;
    if (temperament && product.temperament !== temperament) return false;
    if (onlyInStock && product.stock <= 0) return false;

    if (search) {
      const inName = product.name.toLowerCase().includes(search);
      const inDesc = product.description.toLowerCase().includes(search);
      const inBenefits = product.benefits.some((b) =>
        b.toLowerCase().includes(search)
      );
      if (!inName && !inDesc && !inBenefits) return false;
    }

    return true;
  });
}

export function validateChatMessage(
  message: unknown
): { valid: true; text: string } | { valid: false; error: string } {
  if (typeof message !== 'string' || !message.trim()) {
    return { valid: false, error: 'لطفاً سوال یا پیام خود را وارد کنید.' };
  }

  const trimmed = message.trim();
  if (trimmed.length > 1000) {
    return {
      valid: false,
      error: 'طول پیام نباید بیشتر از ۱۰۰۰ کاراکتر باشد.',
    };
  }

  return { valid: true, text: trimmed };
}
