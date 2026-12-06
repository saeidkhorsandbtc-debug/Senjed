import crypto from 'node:crypto';
import type { NextFunction, Response } from 'express';
import mongoose from 'mongoose';
import { isDatabaseConnected } from '../config/database.ts';
import { runtimeStore } from '../data/runtimeStore.ts';
import type { OrderStatus } from '../data/runtimeStore.ts';
import type {
  ProductRecord,
  ProductUnitOption,
} from '../data/seedProducts.ts';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import Order from '../models/Order.ts';
import Product from '../models/Product.ts';
import User from '../models/User.ts';

const VALID_CATEGORIES = new Set([
  'گیاهان دارویی',
  'دمنوش‌ها',
  'عرقیات گیاهی',
  'ادویه‌جات',
  'روغن‌های گیاهی',
  'سایر',
]);

const VALID_TEMPERAMENTS = new Set([
  'گرم',
  'سرد',
  'گرم و خشک',
  'گرم و تر',
  'سرد و خشک',
  'سرد و تر',
  'معتدل',
]);

const VALID_UNIT_TYPES = new Set([
  'گرم',
  'کیلوگرم',
  'مثقال',
  'میلی‌لیتر',
  'لیتر',
  'بسته',
  'عدد',
]);

const VALID_ORDER_STATUSES = new Set<OrderStatus>([
  'pending',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
]);

function getParamId(raw: string | string[] | undefined): string {
  return Array.isArray(raw) ? raw[0] || '' : raw || '';
}

function sanitizeUnitOptions(
  rawOptions: unknown,
  fallbackPrice: number,
  fallbackUnitType: string
): ProductUnitOption[] {
  if (Array.isArray(rawOptions) && rawOptions.length > 0) {
    const cleaned: ProductUnitOption[] = [];
    for (const item of rawOptions.slice(0, 12)) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const label = typeof obj.label === 'string' ? obj.label.trim() : '';
      const unit =
        typeof obj.unit === 'string' && obj.unit.trim()
          ? obj.unit.trim()
          : fallbackUnitType;
      const amount = Number(obj.amount ?? 1);
      const weightGrams = Number(obj.weightGrams ?? 100);
      const price = Number(obj.price ?? fallbackPrice);

      if (
        !label ||
        !Number.isFinite(amount) ||
        amount <= 0 ||
        !Number.isFinite(weightGrams) ||
        weightGrams < 1 ||
        !Number.isFinite(price) ||
        price < 0
      ) {
        continue;
      }

      cleaned.push({
        label,
        amount,
        unit,
        weightGrams: Math.round(weightGrams),
        price: Math.round(price),
      });
    }

    if (cleaned.length > 0) {
      return cleaned;
    }
  }

  return [
    {
      label: fallbackUnitType === 'گرم' ? '۱۰۰ گرم' : `۱ ${fallbackUnitType}`,
      amount: fallbackUnitType === 'گرم' ? 100 : 1,
      unit: fallbackUnitType,
      weightGrams: fallbackUnitType === 'لیتر' ? 1150 : 125,
      price: Math.round(fallbackPrice),
    },
  ];
}

export async function createProductAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const {
      name,
      description,
      price,
      image,
      category,
      temperament,
      benefits,
      stock,
      unitType,
      unitOptions,
    } = req.body ?? {};

    if (typeof name !== 'string' || !name.trim()) {
      res.status(400).json({ success: false, message: 'نام محصول الزامی است.' });
      return;
    }

    if (typeof description !== 'string' || !description.trim()) {
      res.status(400).json({
        success: false,
        message: 'توضیحات محصول الزامی است.',
      });
      return;
    }

    const numericStock = Number(stock ?? 10);
    if (!Number.isFinite(numericStock) || numericStock < 0) {
      res.status(400).json({
        success: false,
        message: 'موجودی معتبر وارد کنید.',
      });
      return;
    }

    const safeUnitType =
      typeof unitType === 'string' && VALID_UNIT_TYPES.has(unitType.trim())
        ? unitType.trim()
        : 'گرم';

    const fallbackPrice = Number(price ?? 0);
    const cleanedOptions = sanitizeUnitOptions(
      unitOptions,
      Number.isFinite(fallbackPrice) && fallbackPrice >= 0 ? fallbackPrice : 0,
      safeUnitType
    );
    const basePrice = cleanedOptions[0].price;

    if (!Number.isFinite(basePrice) || basePrice <= 0) {
      res.status(400).json({
        success: false,
        message: 'لطفاً قیمت معتبر برای حداقل یک وزن یا واحد وارد کنید.',
      });
      return;
    }

    const safeCategory =
      typeof category === 'string' && VALID_CATEGORIES.has(category.trim())
        ? (category.trim() as ProductRecord['category'])
        : 'گیاهان دارویی';

    const safeTemperament =
      typeof temperament === 'string' &&
      VALID_TEMPERAMENTS.has(temperament.trim())
        ? (temperament.trim() as ProductRecord['temperament'])
        : 'معتدل';

    const parsedBenefits = Array.isArray(benefits)
      ? benefits
          .filter((b): b is string => typeof b === 'string' && b.trim().length > 0)
          .map((b) => b.trim())
      : typeof benefits === 'string'
        ? benefits
            .split(/[،,]/)
            .map((b) => b.trim())
            .filter(Boolean)
        : [];

    if (parsedBenefits.length === 0) {
      parsedBenefits.push('طبیعی و دست‌چین');
    }

    const safeImage =
      typeof image === 'string' &&
      (image.trim().startsWith('/') || image.trim().startsWith('https://'))
        ? image.trim()
        : '';

    if (isDatabaseConnected()) {
      const created = await Product.create({
        name: name.trim(),
        description: description.trim(),
        price: basePrice,
        image: safeImage,
        category: safeCategory,
        temperament: safeTemperament,
        benefits: parsedBenefits,
        stock: Math.round(numericStock),
        unitType: safeUnitType,
        unitOptions: cleanedOptions,
      });

      res.status(201).json({ success: true, data: created });
      return;
    }

    const newProduct: ProductRecord = {
      _id: `herb-${crypto.randomUUID().slice(0, 8)}`,
      name: name.trim(),
      description: description.trim(),
      price: basePrice,
      image: safeImage,
      botanicalKey: 'chicory',
      category: safeCategory,
      temperament: safeTemperament,
      benefits: parsedBenefits,
      stock: Math.round(numericStock),
      unitType: safeUnitType,
      unitOptions: cleanedOptions,
      therapeuticCollection:
        safeCategory === 'عرقیات گیاهی'
          ? 'پاکسازی و کبد'
          : safeCategory === 'ادویه‌جات'
            ? 'نشاط و انرژی'
            : safeCategory === 'گیاهان دارویی'
              ? 'تنفس و ایمنی'
              : 'آرامش و خواب',
      brewingGuide: {
        waterTempC: 90,
        steepMinutes: '۸ تا ۱۰ دقیقه با درپوش قوری',
        dosage: '۱ قاشق غذاخوری برای هر لیوان',
        bestTime: 'عصر یا پس از وعده غذایی سبک',
        pairingTip: 'با کمی عسل طبیعی یا نبات زعفرانی سرو شود.',
      },
      scientificProfile: {
        botanicalName: 'Herba Naturalis',
        origin: 'مزارع ارگانیک ایران',
        activeCompounds: ['اسانس‌های فرّار طبیعی', 'فلاونوئیدهای آنتی‌اکسیدان'],
        precautions:
          'در دوران بارداری، شیردهی یا مصرف داروهای خاص با پزشک متخصص مشورت شود.',
      },
      averageRating: 5.0,
      reviewCount: 0,
    };

    runtimeStore.products.unshift(newProduct);
    res.status(201).json({ success: true, data: newProduct });
  } catch (error) {
    next(error);
  }
}

export async function updateProductAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = getParamId(req.params.id);
    if (!id) {
      res.status(400).json({ success: false, message: 'شناسه محصول الزامی است.' });
      return;
    }

    const updates: Record<string, unknown> = {};
    const {
      name,
      description,
      price,
      stock,
      category,
      temperament,
      benefits,
      unitType,
      unitOptions,
    } = req.body ?? {};

    if (typeof name === 'string' && name.trim()) updates.name = name.trim();
    if (typeof description === 'string' && description.trim()) {
      updates.description = description.trim();
    }
    if (typeof unitType === 'string' && VALID_UNIT_TYPES.has(unitType.trim())) {
      updates.unitType = unitType.trim();
    }
    if (benefits !== undefined) {
      const parsedBenefits = Array.isArray(benefits)
        ? benefits
            .filter((b): b is string => typeof b === 'string' && b.trim().length > 0)
            .map((b) => b.trim())
        : typeof benefits === 'string'
          ? benefits
              .split(/[،,]/)
              .map((b) => b.trim())
              .filter(Boolean)
          : [];
      if (parsedBenefits.length > 0) {
        updates.benefits = parsedBenefits;
      }
    }

    if (Array.isArray(unitOptions) && unitOptions.length > 0) {
      const safeUnit =
        (updates.unitType as string | undefined) || 'گرم';
      const cleaned = sanitizeUnitOptions(unitOptions, Number(price ?? 0), safeUnit);
      updates.unitOptions = cleaned;
      updates.price = cleaned[0].price;
    } else if (price !== undefined) {
      const p = Number(price);
      if (!Number.isFinite(p) || p < 0) {
        res.status(400).json({ success: false, message: 'قیمت نامعتبر است.' });
        return;
      }
      updates.price = Math.round(p);
    }

    if (stock !== undefined) {
      const s = Number(stock);
      if (!Number.isFinite(s) || s < 0) {
        res.status(400).json({ success: false, message: 'موجودی نامعتبر است.' });
        return;
      }
      updates.stock = Math.round(s);
    }
    if (typeof category === 'string' && VALID_CATEGORIES.has(category.trim())) {
      updates.category = category.trim();
    }
    if (
      typeof temperament === 'string' &&
      VALID_TEMPERAMENTS.has(temperament.trim())
    ) {
      updates.temperament = temperament.trim();
    }

    if (Object.keys(updates).length === 0) {
      res.status(400).json({
        success: false,
        message: 'هیچ فیلدی برای ویرایش ارسال نشد.',
      });
      return;
    }

    if (isDatabaseConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ success: false, message: 'شناسه محصول نامعتبر است.' });
        return;
      }

      // اگر فقط قیمت پایه در جدول سریع ویرایش شد، قیمت اولین واحد نیز هماهنگ شود
      if (updates.price !== undefined && !updates.unitOptions) {
        const existing = await Product.findById(id).lean();
        if (
          existing &&
          Array.isArray(existing.unitOptions) &&
          existing.unitOptions.length > 0
        ) {
          const nextOpts = existing.unitOptions.map((opt, idx) =>
            idx === 0 ? { ...opt, price: updates.price as number } : opt
          );
          updates.unitOptions = nextOpts;
        }
      }

      const updated = await Product.findByIdAndUpdate(id, updates, {
        new: true,
      }).lean();
      if (!updated) {
        res.status(404).json({ success: false, message: 'محصول یافت نشد.' });
        return;
      }
      res.status(200).json({ success: true, data: updated });
      return;
    }

    const target = runtimeStore.products.find((p) => p._id === id);
    if (!target) {
      res.status(404).json({ success: false, message: 'محصول یافت نشد.' });
      return;
    }

    if (updates.price !== undefined && !updates.unitOptions && target.unitOptions.length > 0) {
      target.unitOptions[0] = {
        ...target.unitOptions[0],
        price: updates.price as number,
      };
    }

    Object.assign(target, updates);
    res.status(200).json({ success: true, data: target });
  } catch (error) {
    next(error);
  }
}

export async function deleteProductAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = getParamId(req.params.id);
    if (!id) {
      res.status(400).json({ success: false, message: 'شناسه محصول الزامی است.' });
      return;
    }

    if (isDatabaseConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ success: false, message: 'شناسه محصول نامعتبر است.' });
        return;
      }
      const deleted = await Product.findByIdAndDelete(id).lean();
      if (!deleted) {
        res.status(404).json({ success: false, message: 'محصول یافت نشد.' });
        return;
      }
      res.status(200).json({ success: true, message: 'محصول حذف شد.' });
      return;
    }

    const idx = runtimeStore.products.findIndex((p) => p._id === id);
    if (idx === -1) {
      res.status(404).json({ success: false, message: 'محصول یافت نشد.' });
      return;
    }
    runtimeStore.products.splice(idx, 1);
    res.status(200).json({ success: true, message: 'محصول حذف شد.' });
  } catch (error) {
    next(error);
  }
}

export async function listUsersAdmin(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (isDatabaseConnected()) {
      const users = await User.find({})
        .select('name username email phone role isActive createdAt')
        .sort({ createdAt: -1 })
        .lean();

      res.status(200).json({
        success: true,
        data: users.map((u) => ({
          id: String(u._id),
          name: u.name,
          username: u.username || undefined,
          email: u.email || undefined,
          phone: u.phone || undefined,
          role: u.role,
          isActive: u.isActive,
          createdAt: u.createdAt,
        })),
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: runtimeStore.users.map((u) => ({
        id: u._id,
        name: u.name,
        username: u.username,
        email: u.email,
        phone: u.phone,
        role: u.role,
        isActive: u.isActive,
        createdAt: u.createdAt,
      })),
    });
  } catch (error) {
    next(error);
  }
}

export async function updateUserAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = getParamId(req.params.id);
    const { role, isActive } = req.body ?? {};

    if (id === req.authUser?.id && (role === 'user' || isActive === false)) {
      res.status(400).json({
        success: false,
        message: 'نمی‌توانید حساب مدیر فعلی خودتان را مسدود یا از مدیریت خارج کنید.',
      });
      return;
    }

    const updates: { role?: 'user' | 'admin'; isActive?: boolean } = {};
    if (role === 'user' || role === 'admin') updates.role = role;
    if (typeof isActive === 'boolean') updates.isActive = isActive;

    if (Object.keys(updates).length === 0) {
      res.status(400).json({
        success: false,
        message: 'تغییر معتبری برای کاربر ارسال نشد.',
      });
      return;
    }

    if (isDatabaseConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ success: false, message: 'شناسه کاربر نامعتبر است.' });
        return;
      }
      const updated = await User.findByIdAndUpdate(id, updates, { new: true })
        .select('name username email phone role isActive createdAt')
        .lean();

      if (!updated) {
        res.status(404).json({ success: false, message: 'کاربر یافت نشد.' });
        return;
      }

      res.status(200).json({
        success: true,
        data: {
          id: String(updated._id),
          name: updated.name,
          username: updated.username || undefined,
          email: updated.email || undefined,
          phone: updated.phone || undefined,
          role: updated.role,
          isActive: updated.isActive,
          createdAt: updated.createdAt,
        },
      });
      return;
    }

    const memUser = runtimeStore.users.find((u) => u._id === id);
    if (!memUser) {
      res.status(404).json({ success: false, message: 'کاربر یافت نشد.' });
      return;
    }

    if (updates.role) memUser.role = updates.role;
    if (typeof updates.isActive === 'boolean') memUser.isActive = updates.isActive;

    res.status(200).json({
      success: true,
      data: {
        id: memUser._id,
        name: memUser.name,
        username: memUser.username,
        email: memUser.email,
        phone: memUser.phone,
        role: memUser.role,
        isActive: memUser.isActive,
        createdAt: memUser.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function listOrdersAdmin(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (isDatabaseConnected()) {
      const orders = await Order.find({}).sort({ createdAt: -1 }).lean();
      res.status(200).json({ success: true, data: orders });
      return;
    }

    res.status(200).json({ success: true, data: runtimeStore.orders });
  } catch (error) {
    next(error);
  }
}

function collectOrderStockDeltas(
  items: Array<{
    productId: string;
    quantity: number;
    isCustomBlend?: boolean;
    blendComponentIds?: string[];
  }>
): Map<string, number> {
  const deltas = new Map<string, number>();
  for (const item of items) {
    if (
      item.isCustomBlend &&
      Array.isArray(item.blendComponentIds) &&
      item.blendComponentIds.length > 0
    ) {
      for (const compId of item.blendComponentIds) {
        deltas.set(compId, (deltas.get(compId) || 0) + item.quantity);
      }
    } else if (item.productId) {
      deltas.set(item.productId, (deltas.get(item.productId) || 0) + item.quantity);
    }
  }
  return deltas;
}

export async function updateOrderStatusAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = getParamId(req.params.id);
    const nextStatus = req.body?.status as OrderStatus;

    if (!VALID_ORDER_STATUSES.has(nextStatus)) {
      res.status(400).json({
        success: false,
        message: 'وضعیت سفارش نامعتبر است.',
      });
      return;
    }

    if (isDatabaseConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ success: false, message: 'شناسه سفارش نامعتبر است.' });
        return;
      }

      const existing = await Order.findById(id);
      if (!existing) {
        res.status(404).json({ success: false, message: 'سفارش یافت نشد.' });
        return;
      }

      const prevStatus = existing.status as OrderStatus;
      const deltas = collectOrderStockDeltas(existing.items);

      if (prevStatus !== 'cancelled' && nextStatus === 'cancelled') {
        for (const [productId, qty] of deltas.entries()) {
          if (mongoose.Types.ObjectId.isValid(productId)) {
            await Product.findByIdAndUpdate(productId, { $inc: { stock: qty } });
          }
        }
      } else if (prevStatus === 'cancelled' && nextStatus !== 'cancelled') {
        for (const [productId, qty] of deltas.entries()) {
          if (mongoose.Types.ObjectId.isValid(productId)) {
            const p = await Product.findById(productId).lean();
            if (p && p.stock < qty) {
              res.status(400).json({
                success: false,
                message: `موجودی «${p.name}» برای فعال‌سازی مجدد این سفارش کافی نیست.`,
              });
              return;
            }
          }
        }
        for (const [productId, qty] of deltas.entries()) {
          if (mongoose.Types.ObjectId.isValid(productId)) {
            await Product.findByIdAndUpdate(productId, { $inc: { stock: -qty } });
          }
        }
      }

      existing.status = nextStatus;
      await existing.save();

      res.status(200).json({ success: true, data: existing.toObject() });
      return;
    }

    const order = runtimeStore.orders.find((o) => o._id === id);
    if (!order) {
      res.status(404).json({ success: false, message: 'سفارش یافت نشد.' });
      return;
    }

    const prevStatus = order.status;
    const deltas = collectOrderStockDeltas(order.items);

    if (prevStatus !== 'cancelled' && nextStatus === 'cancelled') {
      for (const [productId, qty] of deltas.entries()) {
        const p = runtimeStore.products.find((prod) => prod._id === productId);
        if (p) p.stock += qty;
      }
    } else if (prevStatus === 'cancelled' && nextStatus !== 'cancelled') {
      for (const [productId, qty] of deltas.entries()) {
        const p = runtimeStore.products.find((prod) => prod._id === productId);
        if (p && p.stock < qty) {
          res.status(400).json({
            success: false,
            message: `موجودی «${p.name}» برای فعال‌سازی مجدد این سفارش کافی نیست.`,
          });
          return;
        }
      }
      for (const [productId, qty] of deltas.entries()) {
        const p = runtimeStore.products.find((prod) => prod._id === productId);
        if (p) p.stock = Math.max(0, p.stock - qty);
      }
    }

    order.status = nextStatus;
    res.status(200).json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
}
