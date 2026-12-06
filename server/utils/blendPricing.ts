import type { ProductUnitOption } from '../data/seedProducts.ts';

export const CUSTOM_BLEND_DISCOUNT_RATE = 0.1;
export const ALLOWED_BLEND_WEIGHTS = [100, 200, 400] as const;

export interface BlendHerbInput {
  _id: string;
  name: string;
  price: number;
  temperament: string;
  unitOptions?: ProductUnitOption[];
}

export interface CustomBlendPricingResult {
  totalWeightGrams: number;
  parcelWeightGrams: number;
  originalPrice: number;
  discountAmount: number;
  finalPrice: number;
  dominantTemperament: string;
  label: string;
  componentNames: string[];
}

/**
 * استخراج نرخ هر ۱۰۰ گرم محصول بر اساس گزینه‌های وزنی ثبت‌شده برای محاسبه دقیق قیمت پکیج ترکیبی.
 */
export function resolvePricePer100g(herb: BlendHerbInput): number {
  const options = Array.isArray(herb.unitOptions) ? herb.unitOptions : [];
  const exact100 = options.find((opt) => opt.unit === 'گرم' && opt.amount === 100);
  if (exact100) return exact100.price;

  const firstGramOpt = options.find((opt) => opt.unit === 'گرم' && opt.amount > 0);
  if (firstGramOpt) {
    return Math.round((firstGramOpt.price / firstGramOpt.amount) * 100);
  }

  return Math.max(40000, Math.round(herb.price));
}

export function resolveDominantTemperament(temperaments: string[]): string {
  let warmScore = 0;
  let coldScore = 0;
  let dryScore = 0;
  let moistScore = 0;

  for (const temp of temperaments) {
    if (temp.includes('گرم')) warmScore += 1;
    if (temp.includes('سرد')) coldScore += 1;
    if (temp.includes('خشک')) dryScore += 1;
    if (temp.includes('تر')) moistScore += 1;
  }

  const thermal =
    warmScore > coldScore
      ? 'گرم'
      : coldScore > warmScore
        ? 'سرد'
        : 'معتدل';

  if (thermal === 'معتدل') {
    return 'معتدل و متوازن';
  }

  if (dryScore > moistScore) return `${thermal} و خشک`;
  if (moistScore > dryScore) return `${thermal} و تر`;
  return `${thermal} مایل به معتدل`;
}

export function calculateCustomBlendPricing(
  herbs: BlendHerbInput[],
  totalWeightGrams: number
): CustomBlendPricingResult {
  const safeWeight = ALLOWED_BLEND_WEIGHTS.includes(
    totalWeightGrams as (typeof ALLOWED_BLEND_WEIGHTS)[number]
  )
    ? totalWeightGrams
    : 200;

  const count = Math.max(1, herbs.length);
  const weightPerHerb = safeWeight / count;

  let rawSum = 0;
  for (const herb of herbs) {
    const ratePer100g = resolvePricePer100g(herb);
    rawSum += (ratePer100g * weightPerHerb) / 100;
  }

  const originalPrice = Math.round(rawSum / 500) * 500;
  const discountAmount = Math.round((originalPrice * CUSTOM_BLEND_DISCOUNT_RATE) / 500) * 500;
  const finalPrice = Math.max(10000, originalPrice - discountAmount);
  const parcelWeightGrams = safeWeight + 45; // وزن خالص ترکیب + قوطی/پاکت محافظ

  return {
    totalWeightGrams: safeWeight,
    parcelWeightGrams,
    originalPrice,
    discountAmount,
    finalPrice,
    dominantTemperament: resolveDominantTemperament(herbs.map((h) => h.temperament)),
    label: `پکیج ترکیبی ${safeWeight.toLocaleString('fa-IR')} گرم`,
    componentNames: herbs.map((h) => h.name),
  };
}

/**
 * ایمن‌سازی سلول CSV در برابر تزریق فرمول اکسل (CSV Formula Injection) و نقل‌قول استاندارد.
 */
export function escapeCsvCell(value: unknown): string {
  const raw = String(value ?? '').replace(/\r?\n/g, ' ').trim();
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
}
