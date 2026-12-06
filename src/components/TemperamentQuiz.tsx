import { ArrowLeft, CheckCircle2, RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Product, ProductUnitOption } from '../types/shop.ts';
import {
  formatTomanPrice,
  getProductUnitOptions,
} from '../utils/shopHelpers.ts';
import {
  evaluateMizajQuiz,
  MIZAJ_QUESTIONS,
  recommendProductsForMizaj,
} from '../utils/temperamentQuiz.ts';

interface TemperamentQuizProps {
  products: Product[];
  onAddToCart: (product: Product, option?: ProductUnitOption, qty?: number) => void;
  onInspectProduct: (product: Product) => void;
  onAskAdvisor: (prompt: string) => void;
}

export function TemperamentQuiz({
  products,
  onAddToCart,
  onInspectProduct,
  onAskAdvisor,
}: TemperamentQuizProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [completed, setCompleted] = useState(false);
  const [addedId, setAddedId] = useState<string | null>(null);

  const currentQuestion = MIZAJ_QUESTIONS[stepIndex];
  const answeredCount = Object.keys(answers).length;

  const resultProfile = useMemo(() => {
    if (!completed) return null;
    return evaluateMizajQuiz(answers);
  }, [answers, completed]);

  const recommendations = useMemo(() => {
    if (!resultProfile) return [];
    return recommendProductsForMizaj(resultProfile, products, 3);
  }, [products, resultProfile]);

  const handleSelectOption = (questionId: string, optionId: string) => {
    const nextAnswers = { ...answers, [questionId]: optionId };
    setAnswers(nextAnswers);

    if (stepIndex < MIZAJ_QUESTIONS.length - 1) {
      setStepIndex((prev) => prev + 1);
    } else {
      setCompleted(true);
    }
  };

  const handleReset = () => {
    setAnswers({});
    setStepIndex(0);
    setCompleted(false);
  };

  return (
    <section
      id="mizaj-quiz"
      className="scroll-mt-20 border-t border-[#E5DDD0] bg-[#FAF7F2] py-16"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-4 space-y-4">
            <p className="text-xs font-semibold text-[#B8832A]">
              فصل ۰۱ · مزاج‌شناسی طب ایرانی
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#231D18] leading-snug [text-wrap:balance]">
              آزمون تعاملی تشخیص مزاج پایه
            </h2>
            <p className="text-sm text-[#5C5046] leading-relaxed">
              پاسخ به ۵ پرسش کوتاه، الگوی گرمی، سردی، تری و خشکی بدن شما را روشن
              می‌کند و گیاهان مصلحِ موجود در قفسه عطاری حکیم را متناسب با طبع شما
              پیشنهاد می‌دهد.
            </p>

            <div className="pt-3 border-t border-[#E5DDD0] flex items-center justify-between text-xs text-[#5C5046]">
              <span>پیشرفت ارزیابی</span>
              <span className="tabular-nums font-semibold text-[#1B3B2B]">
                {formatTomanPrice(completed ? MIZAJ_QUESTIONS.length : answeredCount)} از{' '}
                {formatTomanPrice(MIZAJ_QUESTIONS.length)} پرسش
              </span>
            </div>
            <div className="h-1.5 w-full bg-[#EAE1D3] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#1B3B2B] transition-all duration-300"
                style={{
                  width: `${
                    ((completed ? MIZAJ_QUESTIONS.length : answeredCount) /
                      MIZAJ_QUESTIONS.length) *
                    100
                  }%`,
                }}
              />
            </div>
          </div>

          <div className="lg:col-span-8 bg-white border border-[#E5DDD0] rounded-2xl p-6 sm:p-8">
            {!completed && currentQuestion ? (
              <div className="space-y-6">
                <div className="flex items-center justify-between gap-4 border-b border-[#EFE8DC] pb-4">
                  <span className="text-xs text-[#5C5046] tabular-nums">
                    پرسش {formatTomanPrice(stepIndex + 1)} از{' '}
                    {formatTomanPrice(MIZAJ_QUESTIONS.length)}
                  </span>
                  {stepIndex > 0 && (
                    <button
                      type="button"
                      onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
                      className="text-xs font-medium text-[#5C5046] hover:text-[#1B3B2B] cursor-pointer"
                    >
                      بازگشت به پرسش قبل
                    </button>
                  )}
                </div>

                <h3 className="text-lg font-bold text-[#231D18]">
                  {currentQuestion.prompt}
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {currentQuestion.options.map((opt) => {
                    const isSelected = answers[currentQuestion.id] === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectOption(currentQuestion.id, opt.id)}
                        className={`text-right p-4 rounded-xl border text-sm leading-relaxed transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-[#EDF3EE] border-[#1B3B2B] text-[#1B3B2B] font-semibold'
                            : 'bg-[#FAF7F2] border-[#E5DDD0] text-[#3B322B] hover:border-[#B8832A] hover:bg-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : resultProfile ? (
              <div className="space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EFE8DC] pb-5">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-xs text-[#B8832A] font-semibold">
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      <span>نتیجه ارزیابی مزاج شما</span>
                      <span aria-hidden="true">·</span>
                      <span>طبع {resultProfile.temperamentLabel}</span>
                    </div>
                    <h3 className="font-editorial text-2xl sm:text-3xl font-bold text-[#1B3B2B]">
                      {resultProfile.title}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#5C5046] border border-[#DDD3C4] rounded-lg hover:bg-[#FAF7F2] cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>آزمون مجدد</span>
                  </button>
                </div>

                <div className="space-y-2 text-sm text-[#4D4238] leading-relaxed">
                  <p>{resultProfile.summary}</p>
                  <p className="text-xs text-[#5C5046] bg-[#FAF7F2] border border-[#EAE1D3] rounded-xl p-3.5">
                    <strong className="text-[#1B3B2B] ml-1">توصیه روزانه حکیم:</strong>
                    {resultProfile.dailyAdvice}
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <h4 className="text-sm font-bold text-[#231D18]">
                      گیاهان پیشنهادی متعادل‌کننده برای شما
                    </h4>
                    <button
                      type="button"
                      onClick={() =>
                        onAskAdvisor(
                          `نتیجه آزمون مزاج من «${resultProfile.title} (${resultProfile.temperamentLabel})» شد. چه برنامه دمنوش روزانه‌ای پیشنهاد می‌کنید؟`
                        )
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B3B2B] hover:text-[#B8832A] cursor-pointer whitespace-nowrap"
                    >
                      <span>مشاوره تکمیلی با عطار هوشمند</span>
                      <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {recommendations.map((herb) => {
                      const defaultOpt = getProductUnitOptions(herb)[0];
                      const isJustAdded = addedId === herb._id;

                      return (
                        <div
                          key={herb._id}
                          className="border border-[#E5DDD0] bg-[#FAF7F2] rounded-xl p-4 flex flex-col justify-between gap-3"
                        >
                          <div className="space-y-1.5">
                            <p className="text-[11px] text-[#5C5046]">
                              {herb.category} · طبع {herb.temperament}
                            </p>
                            <button
                              type="button"
                              onClick={() => onInspectProduct(herb)}
                              className="text-sm font-bold text-[#231D18] hover:text-[#1B3B2B] text-right cursor-pointer"
                            >
                              {herb.name}
                            </button>
                            <p className="text-xs text-[#1B3B2B]">
                              {herb.benefits.slice(0, 2).join(' · ')}
                            </p>
                          </div>

                          <div className="pt-2.5 border-t border-[#E5DDD0] flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#231D18] tabular-nums">
                              {formatTomanPrice(defaultOpt.price)} تومان
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                onAddToCart(herb, defaultOpt, 1);
                                setAddedId(herb._id);
                                setTimeout(() => {
                                  setAddedId((cur) =>
                                    cur === herb._id ? null : cur
                                  );
                                }, 1200);
                              }}
                              className="px-3 py-1.5 text-xs font-medium text-white bg-[#1B3B2B] rounded-lg hover:bg-[#27523C] cursor-pointer whitespace-nowrap"
                            >
                              {isJustAdded ? 'اضافه شد' : 'افزودن به سبد'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
