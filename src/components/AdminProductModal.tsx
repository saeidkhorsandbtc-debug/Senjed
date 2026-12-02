import { Plus, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type { Product, ProductUnitOption } from '../types/shop.ts';
import { getProductUnitOptions } from '../utils/shopHelpers.ts';

interface AdminProductModalProps {
  isOpen: boolean;
  editingProduct: Product | null;
  authToken: string;
  onClose: () => void;
  onSaved: (message: string) => Promise<void> | void;
}

const CATEGORIES = [
  'دمنوش‌ها',
  'گیاهان دارویی',
  'عرقیات گیاهی',
  'ادویه‌جات',
  'روغن‌های گیاهی',
  'سایر',
];

const TEMPERAMENTS = [
  'گرم و خشک',
  'گرم و تر',
  'سرد و تر',
  'سرد و خشک',
  'معتدل',
  'گرم',
  'سرد',
];

const UNIT_TYPES = ['گرم', 'کیلوگرم', 'مثقال', 'میلی‌لیتر', 'لیتر', 'بسته', 'عدد'];

interface EditableOptionRow {
  label: string;
  amount: string;
  unit: string;
  weightGrams: string;
  price: string;
}

const GRAM_PRESET: EditableOptionRow[] = [
  { label: '۵۰ گرم', amount: '50', unit: 'گرم', weightGrams: '70', price: '55000' },
  { label: '۱۰۰ گرم', amount: '100', unit: 'گرم', weightGrams: '125', price: '95000' },
  { label: '۲۵۰ گرم', amount: '250', unit: 'گرم', weightGrams: '280', price: '225000' },
  { label: '۵۰۰ گرم', amount: '500', unit: 'گرم', weightGrams: '540', price: '420000' },
];

const LITER_PRESET: EditableOptionRow[] = [
  { label: '۵۰۰ میلی‌لیتر', amount: '500', unit: 'میلی‌لیتر', weightGrams: '620', price: '75000' },
  { label: '۱ لیتر', amount: '1', unit: 'لیتر', weightGrams: '1150', price: '135000' },
  { label: '۲ لیتر', amount: '2', unit: 'لیتر', weightGrams: '2250', price: '255000' },
];

export function AdminProductModal({
  isOpen,
  editingProduct,
  authToken,
  onClose,
  onSaved,
}: AdminProductModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('دمنوش‌ها');
  const [temperament, setTemperament] = useState('گرم و خشک');
  const [stock, setStock] = useState('20');
  const [unitType, setUnitType] = useState('گرم');
  const [benefits, setBenefits] = useState('');
  const [description, setDescription] = useState('');
  const [rows, setRows] = useState<EditableOptionRow[]>(GRAM_PRESET);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingProduct) {
      setName(editingProduct.name);
      setCategory(editingProduct.category);
      setTemperament(editingProduct.temperament);
      setStock(String(editingProduct.stock));
      setUnitType(editingProduct.unitType || 'گرم');
      setBenefits(editingProduct.benefits.join('، '));
      setDescription(editingProduct.description);
      const opts = getProductUnitOptions(editingProduct);
      setRows(
        opts.map((opt) => ({
          label: opt.label,
          amount: String(opt.amount),
          unit: opt.unit,
          weightGrams: String(opt.weightGrams),
          price: String(opt.price),
        }))
      );
    } else {
      setName('');
      setCategory('دمنوش‌ها');
      setTemperament('گرم و خشک');
      setStock('20');
      setUnitType('گرم');
      setBenefits('');
      setDescription('');
      setRows(GRAM_PRESET.map((r) => ({ ...r })));
    }
  }, [isOpen, editingProduct]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const updateRow = (
    idx: number,
    field: keyof EditableOptionRow,
    val: string
  ) => {
    setRows((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: val } : row))
    );
  };

  const addRow = () => {
    setRows((prev) => [
      ...prev,
      {
        label: unitType === 'گرم' ? '۱ کیلوگرم' : `۱ ${unitType}`,
        amount: unitType === 'گرم' ? '1000' : '1',
        unit: unitType,
        weightGrams: unitType === 'گرم' ? '1050' : '250',
        price: '150000',
      },
    ]);
  };

  const removeRow = (idx: number) => {
    setRows((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedOptions: ProductUnitOption[] = rows
      .map((r) => ({
        label: r.label.trim(),
        amount: Number(r.amount) || 1,
        unit: r.unit.trim() || unitType,
        weightGrams: Number(r.weightGrams) || 100,
        price: Number(r.price) || 0,
      }))
      .filter((opt) => opt.label && opt.weightGrams > 0 && opt.price > 0);

    if (parsedOptions.length === 0) {
      setError('حداقل یک واحد/وزن معتبر با قیمت و وزن مرسوله وارد کنید.');
      return;
    }

    setSaving(true);
    try {
      const url = editingProduct
        ? `/api/admin/products/${editingProduct._id}`
        : '/api/admin/products';
      const method = editingProduct ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          name: name.trim(),
          category,
          temperament,
          stock: Number(stock),
          unitType,
          benefits,
          description: description.trim(),
          price: parsedOptions[0].price,
          unitOptions: parsedOptions,
        }),
      });

      const json = (await res.json()) as { success?: boolean; message?: string };
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'ذخیره اطلاعات محصول ناموفق بود.');
      }

      await onSaved(
        editingProduct
          ? `محصول «${name.trim()}» و جدول اوزان آن بروزرسانی شد.`
          : `محصول جدید «${name.trim()}» با موفقیت اضافه شد.`
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ذخیره محصول.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-product-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#FAF7F2] border border-[#DFD5C5] rounded-2xl p-6 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E5DDD0] pb-3">
          <h2
            id="admin-product-modal-title"
            className="text-lg font-bold text-[#26201B]"
          >
            {editingProduct
              ? `ویرایش محصول: ${editingProduct.name}`
              : 'افزودن محصول جدید به قفسه عطاری'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن فرم محصول"
            className="p-1.5 rounded-lg text-[#5A4E44] hover:bg-[#EDE5D8] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="prod-name"
                className="block text-xs font-medium text-[#4D4238] mb-1"
              >
                نام گیاه یا محصول
              </label>
              <input
                id="prod-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثلاً: بهارنارنج شیراز"
                className="w-full px-3 py-2 text-sm bg-white border border-[#DDD3C4] rounded-lg focus:outline-none focus:border-[#23422A]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label
                  htmlFor="prod-category"
                  className="block text-xs font-medium text-[#4D4238] mb-1"
                >
                  دسته‌بندی
                </label>
                <select
                  id="prod-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-2.5 py-2 text-sm bg-white border border-[#DDD3C4] rounded-lg"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="prod-temperament"
                  className="block text-xs font-medium text-[#4D4238] mb-1"
                >
                  طبع گیاه
                </label>
                <select
                  id="prod-temperament"
                  value={temperament}
                  onChange={(e) => setTemperament(e.target.value)}
                  className="w-full px-2.5 py-2 text-sm bg-white border border-[#DDD3C4] rounded-lg"
                >
                  {TEMPERAMENTS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="prod-unit-type"
                className="block text-xs font-medium text-[#4D4238] mb-1"
              >
                واحد اصلی فروش
              </label>
              <select
                id="prod-unit-type"
                value={unitType}
                onChange={(e) => setUnitType(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#DDD3C4] rounded-lg"
              >
                {UNIT_TYPES.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="prod-stock"
                className="block text-xs font-medium text-[#4D4238] mb-1"
              >
                موجودی انبار (تعداد بسته)
              </label>
              <input
                id="prod-stock"
                type="number"
                min={0}
                required
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#DDD3C4] rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label
                htmlFor="prod-benefits"
                className="block text-xs font-medium text-[#4D4238] mb-1"
              >
                خواص (با ویرگول جدا کنید)
              </label>
              <input
                id="prod-benefits"
                type="text"
                value={benefits}
                onChange={(e) => setBenefits(e.target.value)}
                placeholder="آرام‌بخش، بهبود خواب"
                className="w-full px-3 py-2 text-sm bg-white border border-[#DDD3C4] rounded-lg"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="prod-desc"
              className="block text-xs font-medium text-[#4D4238] mb-1"
            >
              توضیحات محصول
            </label>
            <textarea
              id="prod-desc"
              rows={2}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="توضیح کوتاه و دقیق درباره کیفیت، روش مصرف و ویژگی‌های گیاه"
              className="w-full px-3 py-2 text-sm bg-white border border-[#DDD3C4] rounded-lg"
            />
          </div>

          {/* تنظیم واحدها و وزن‌های قابل انتخاب مشتری */}
          <div className="bg-white border border-[#E5DDD0] rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[#26201B]">
                  واحدها و اوزان قابل انتخاب توسط مشتری
                </h3>
                <p className="text-xs text-[#6B5D52]">
                  وزن مرسوله (گرم) در محاسبه خودکار هزینه ارسال پستکس استفاده می‌شود.
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setUnitType('گرم');
                    setRows(GRAM_PRESET.map((r) => ({ ...r })));
                  }}
                  className="px-2.5 py-1 text-xs border border-[#CFC3B2] rounded-md text-[#4D4238] hover:bg-[#EFE8DC] cursor-pointer"
                >
                  الگوی گرمی
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setUnitType('لیتر');
                    setRows(LITER_PRESET.map((r) => ({ ...r })));
                  }}
                  className="px-2.5 py-1 text-xs border border-[#CFC3B2] rounded-md text-[#4D4238] hover:bg-[#EFE8DC] cursor-pointer"
                >
                  الگوی عرقیات
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {rows.map((row, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-12 gap-2 items-center"
                >
                  <div className="col-span-4">
                    <input
                      type="text"
                      aria-label={`عنوان واحد ${idx + 1}`}
                      value={row.label}
                      onChange={(e) => updateRow(idx, 'label', e.target.value)}
                      placeholder="مثلاً: ۱۰۰ گرم"
                      className="w-full px-2.5 py-1.5 text-xs bg-[#FAF7F2] border border-[#DDD3C4] rounded-lg"
                    />
                  </div>
                  <div className="col-span-3">
                    <input
                      type="number"
                      min={1}
                      aria-label={`وزن مرسوله (گرم) ${idx + 1}`}
                      value={row.weightGrams}
                      onChange={(e) =>
                        updateRow(idx, 'weightGrams', e.target.value)
                      }
                      placeholder="وزن (گرم)"
                      className="w-full px-2.5 py-1.5 text-xs bg-[#FAF7F2] border border-[#DDD3C4] rounded-lg tabular-nums"
                    />
                  </div>
                  <div className="col-span-4">
                    <input
                      type="number"
                      min={0}
                      aria-label={`قیمت (تومان) ${idx + 1}`}
                      value={row.price}
                      onChange={(e) => updateRow(idx, 'price', e.target.value)}
                      placeholder="قیمت (تومان)"
                      className="w-full px-2.5 py-1.5 text-xs bg-[#FAF7F2] border border-[#DDD3C4] rounded-lg tabular-nums"
                    />
                  </div>
                  <div className="col-span-1 flex justify-end">
                    <button
                      type="button"
                      disabled={rows.length <= 1}
                      onClick={() => removeRow(idx)}
                      aria-label={`حذف ردیف واحد ${idx + 1}`}
                      className="p-1.5 text-[#8F291E] hover:bg-[#FDF1EF] rounded-lg disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={addRow}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#23422A] hover:underline cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>افزودن ردیف وزن یا واحد جدید</span>
            </button>
          </div>

          {error && (
            <p className="text-xs text-[#9C2F24]" role="alert">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E5DDD0]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#4D4238] border border-[#CFC3B2] rounded-lg hover:bg-[#EFE8DC] cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-semibold text-white bg-[#23422A] rounded-lg hover:bg-[#2F5939] disabled:opacity-50 cursor-pointer"
            >
              {saving
                ? 'در حال ذخیره...'
                : editingProduct
                  ? 'ذخیره تغییرات محصول'
                  : 'ثبت محصول در فروشگاه'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
