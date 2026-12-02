import { Minus, Plus, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Product, ProductUnitOption } from '../types/shop.ts';
import {
  formatTomanPrice,
  formatWeight,
  getProductUnitOptions,
} from '../utils/shopHelpers.ts';
import { BotanicalVisual } from './BotanicalVisual.tsx';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, option: ProductUnitOption, qty: number) => void;
  onAskAdvisor: (herbName: string) => void;
}

export function ProductModal({
  product,
  onClose,
  onAddToCart,
  onAskAdvisor,
}: ProductModalProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [selectedLabel, setSelectedLabel] = useState<string>('');
  const [qty, setQty] = useState(1);

  useEffect(() => {
    setImgFailed(false);
    setQty(1);
    if (product) {
      const opts = getProductUnitOptions(product);
      setSelectedLabel(opts[0]?.label || '');
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [product, onClose]);

  if (!product) return null;

  const isAvailable = product.stock > 0;
  const options = getProductUnitOptions(product);
  const selectedOption =
    options.find((opt) => opt.label === selectedLabel) || options[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[#FAF7F2] border border-[#DFD5C5] rounded-2xl overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-2"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="aspect-[4/3] md:aspect-auto md:h-full bg-[#EFE8DC] relative">
          {product.image && !imgFailed ? (
            <img
              src={product.image}
              alt={product.name}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <BotanicalVisual
              botanicalKey={product.botanicalKey}
              title={product.name}
            />
          )}
        </div>

        <div className="p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-start justify-between gap-4 mb-3">
              <div className="text-xs text-[#6B5D52]">
                <span>{product.category}</span>
                <span className="mx-1.5" aria-hidden="true">
                  ·
                </span>
                <span>طبع {product.temperament}</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="بستن جزئیات محصول"
                className="p-1.5 rounded-lg text-[#5A4E44] hover:bg-[#EDE5D8] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <h2
              id="product-modal-title"
              className="text-xl font-bold text-[#26201B] mb-2"
            >
              {product.name}
            </h2>

            <p className="text-sm text-[#5A4E44] leading-relaxed mb-4">
              {product.description}
            </p>

            <div className="border-t border-[#E5DDD0] pt-3 mb-4">
              <p className="text-xs font-semibold text-[#4D4238] mb-1">
                خواص درمانی اصلی:
              </p>
              <p className="text-sm text-[#23422A] font-medium">
                {product.benefits.join(' · ')}
              </p>
            </div>

            <div className="border-t border-[#E5DDD0] pt-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#4D4238]">
                  انتخاب وزن / مقدار ({product.unitType || 'گرم'}):
                </span>
                <span className="text-[#6B5D52] tabular-nums">
                  وزن مرسوله: {formatWeight(selectedOption.weightGrams * qty)}
                </span>
              </div>

              <div
                className="flex flex-wrap gap-1.5"
                role="group"
                aria-label="انتخاب مقدار محصول"
              >
                {options.map((opt) => {
                  const active = opt.label === selectedOption.label;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setSelectedLabel(opt.label)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#23422A] text-white border-[#23422A]'
                          : 'bg-white text-[#4D4238] border-[#DDD3C4] hover:bg-[#EFE8DC]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="border-t border-[#E5DDD0] pt-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xl font-bold text-[#23422A] tabular-nums">
                  {formatTomanPrice(selectedOption.price * qty)}
                </span>
                <span className="text-xs text-[#6B5D52] mr-1">تومان</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setQty((prev) => Math.max(1, prev - 1))}
                  disabled={qty <= 1}
                  aria-label="کاهش تعداد"
                  className="w-8 h-8 rounded-lg border border-[#DDD3C4] bg-white flex items-center justify-center text-[#4D4238] hover:bg-[#F1EAE0] disabled:opacity-40 cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-6 text-center text-sm font-semibold tabular-nums">
                  {formatTomanPrice(qty)}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setQty((prev) => Math.min(product.stock, prev + 1))
                  }
                  disabled={!isAvailable || qty >= product.stock}
                  aria-label="افزایش تعداد"
                  className="w-8 h-8 rounded-lg border border-[#DDD3C4] bg-white flex items-center justify-center text-[#4D4238] hover:bg-[#F1EAE0] disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                disabled={!isAvailable}
                onClick={() => {
                  onAddToCart(product, selectedOption, qty);
                  onClose();
                }}
                className="flex-1 px-4 py-2.5 text-sm font-medium text-white bg-[#23422A] rounded-lg hover:bg-[#2F5939] disabled:opacity-50 cursor-pointer transition-colors"
              >
                {isAvailable
                  ? `افزودن ${selectedOption.label} به سبد`
                  : 'ناموجود'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onAskAdvisor(product.name);
                }}
                className="px-4 py-2.5 text-sm font-medium text-[#4D4238] border border-[#CFC3B2] rounded-lg hover:bg-[#EFE8DC] cursor-pointer transition-colors"
              >
                سوال از عطار
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
