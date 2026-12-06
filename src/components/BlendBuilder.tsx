import { Check, Plus, ShoppingBag } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Product } from '../types/shop.ts';
import {
  calculateCustomBlendClientSummary,
  CUSTOM_BLEND_WEIGHTS,
  formatTomanPrice,
  formatWeight,
} from '../utils/shopHelpers.ts';

interface BlendBuilderProps {
  products: Product[];
  onAddCustomBlend: (herbs: Product[], totalWeightGrams: number) => void;
}

export function BlendBuilder({
  products,
  onAddCustomBlend,
}: BlendBuilderProps) {
  // گیاهان خشک، دمنوش‌ها و ادویه‌جات مناسب ترکیب دمنوش سفارشی
  const blendableHerbs = useMemo(
    () =>
      products.filter(
        (p) =>
          p.stock > 0 &&
          p.category !== 'عرقیات گیاهی' &&
          p.category !== 'روغن‌های گیاهی'
      ),
    [products]
  );

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [weightGrams, setWeightGrams] = useState<number>(200);
  const [feedback, setFeedback] = useState<string | null>(null);

  const selectedHerbs = useMemo(
    () => blendableHerbs.filter((h) => selectedIds.includes(h._id)),
    [blendableHerbs, selectedIds]
  );

  const blendSummary = useMemo(() => {
    if (selectedHerbs.length < 2) return null;
    return calculateCustomBlendClientSummary(selectedHerbs, weightGrams);
  }, [selectedHerbs, weightGrams]);

  const toggleHerb = (herbId: string) => {
    setFeedback(null);
    setSelectedIds((prev) => {
      if (prev.includes(herbId)) {
        return prev.filter((id) => id !== herbId);
      }
      if (prev.length >= 4) {
        return prev;
      }
      return [...prev, herbId];
    });
  };

  const handleAddBlend = () => {
    if (selectedHerbs.length < 2) return;
    onAddCustomBlend(selectedHerbs, weightGrams);
    setFeedback('پکیج دمنوش ترکیبی شما با ۱۰٪ تخفیف به سبد خرید اضافه شد.');
    setTimeout(() => setFeedback(null), 2600);
  };

  if (blendableHerbs.length < 2) return null;

  return (
    <section
      id="blend-builder"
      className="scroll-mt-20 border-t border-[#E5DDD0] bg-[#F3EDE2]/65 py-16"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-semibold text-[#B8832A]">
              فصل ۰۲ · کارگاه ترکیب اختصاصی
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#231D18] [text-wrap:balance]">
              پکیج‌ساز دمنوش ترکیبی سفارشی
            </h2>
            <p className="text-sm text-[#5C5046] leading-relaxed">
              ۲ تا ۴ گیاه دارویی دلخواه را انتخاب کنید تا عطاران ما بسته اختصاصی
              شما را تازه ترکیب و بسته‌بندی کنند — با ۱۰٪ تخفیف خودکار روی کل پکیج.
            </p>
          </div>

          <p className="text-xs text-[#5C5046] tabular-nums">
            انتخاب‌شده: {formatTomanPrice(selectedHerbs.length)} از حداکثر ۴ گیاه
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {blendableHerbs.map((herb) => {
              const isSelected = selectedIds.includes(herb._id);
              const isMaxed = !isSelected && selectedIds.length >= 4;

              return (
                <button
                  key={herb._id}
                  type="button"
                  disabled={isMaxed}
                  onClick={() => toggleHerb(herb._id)}
                  className={`text-right p-4 rounded-xl border transition-all flex items-start justify-between gap-3 cursor-pointer disabled:opacity-45 ${
                    isSelected
                      ? 'bg-[#EDF3EE] border-[#1B3B2B]'
                      : 'bg-white border-[#E5DDD0] hover:border-[#B8832A]'
                  }`}
                >
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-[#231D18]">
                      {herb.name}
                    </p>
                    <p className="text-xs text-[#5C5046]">
                      طبع {herb.temperament} · {herb.benefits[0]}
                    </p>
                  </div>
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${
                      isSelected
                        ? 'bg-[#1B3B2B] text-white border-[#1B3B2B]'
                        : 'bg-[#FAF7F2] text-[#5C5046] border-[#DDD3C4]'
                    }`}
                    aria-hidden="true"
                  >
                    {isSelected ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Plus className="w-4 h-4" />
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-5 bg-white border border-[#E5DDD0] rounded-2xl p-6 space-y-5">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#5C5046]">
                وزن خالص بسته ترکیبی
              </p>
              <div
                className="grid grid-cols-3 gap-2"
                role="group"
                aria-label="انتخاب وزن پکیج ترکیبی"
              >
                {CUSTOM_BLEND_WEIGHTS.map((w) => {
                  const active = weightGrams === w;
                  return (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setWeightGrams(w)}
                      className={`py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer tabular-nums ${
                        active
                          ? 'bg-[#1B3B2B] text-white border-[#1B3B2B]'
                          : 'bg-[#FAF7F2] text-[#4D4238] border-[#DDD3C4] hover:bg-[#EFE8DC]'
                      }`}
                    >
                      {formatWeight(w)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-[#EFE8DC] pt-4 space-y-2.5 text-sm">
              {selectedHerbs.length < 2 ? (
                <p className="text-xs text-[#6B5D52] leading-relaxed">
                  برای محاسبه طبع نهایی، وزن مرسوله پستکس و قیمت پکیج با ۱۰٪
                  تخفیف، حداقل ۲ گیاه از فهرست سمت راست انتخاب کنید.
                </p>
              ) : blendSummary ? (
                <>
                  <div className="flex items-start justify-between gap-3 text-xs">
                    <span className="text-[#5C5046]">ترکیب انتخابی</span>
                    <span className="font-semibold text-[#231D18] text-left">
                      {selectedHerbs.map((h) => h.name).join(' + ')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#5C5046]">طبع غالب ترکیب</span>
                    <span className="font-semibold text-[#1B3B2B]">
                      {blendSummary.dominantTemperament}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#5C5046]">وزن مرسوله (برای پستکس)</span>
                    <span className="tabular-nums text-[#231D18]">
                      {formatWeight(blendSummary.parcelWeightGrams)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#6B5D52] pt-2 border-t border-[#EFE8DC]">
                    <span>قیمت قبل از تخفیف</span>
                    <span className="line-through tabular-nums">
                      {formatTomanPrice(blendSummary.originalPrice)} تومان
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#B8832A] font-semibold">
                    <span>تخفیف ۱۰٪ کارگاه ترکیب</span>
                    <span className="tabular-nums">
                      −{formatTomanPrice(blendSummary.discountAmount)} تومان
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-base font-bold text-[#1B3B2B] pt-2 border-t border-[#EFE8DC]">
                    <span>مبلغ نهایی پکیج</span>
                    <span className="tabular-nums">
                      {formatTomanPrice(blendSummary.finalPrice)} تومان
                    </span>
                  </div>
                </>
              ) : null}
            </div>

            {feedback && (
              <p className="text-xs text-[#1B3B2B] bg-[#EDF3EE] border border-[#B7D0BC] rounded-lg px-3 py-2">
                {feedback}
              </p>
            )}

            <button
              type="button"
              disabled={selectedHerbs.length < 2}
              onClick={handleAddBlend}
              className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#1B3B2B] rounded-lg hover:bg-[#27523C] disabled:opacity-45 cursor-pointer transition-colors inline-flex items-center justify-center gap-2"
            >
              <ShoppingBag className="w-4 h-4" aria-hidden="true" />
              <span>افزودن پکیج ترکیبی به سبد خرید</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
