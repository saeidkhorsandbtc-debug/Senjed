import crypto from 'node:crypto';
import type { NextFunction, Response } from 'express';
import mongoose from 'mongoose';
import { isDatabaseConnected } from '../config/database.ts';
import { findIranCityByCode } from '../data/iranCities.ts';
import { runtimeStore } from '../data/runtimeStore.ts';
import type { StoreOrderItem } from '../data/runtimeStore.ts';
import type { ProductUnitOption } from '../data/seedProducts.ts';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import Order from '../models/Order.ts';
import Product from '../models/Product.ts';
import { getPostexShippingQuotes } from '../services/postexService.ts';
import { normalizeDigits } from '../utils/authUtils.ts';
import {
  ALLOWED_BLEND_WEIGHTS,
  calculateCustomBlendPricing,
} from '../utils/blendPricing.ts';

function resolveUnitOption(
  product: { price: number; unitOptions?: ProductUnitOption[] },
  requestedLabel?: string
): { label: string; price: number; weightGrams: number } {
  const options = Array.isArray(product.unitOptions) ? product.unitOptions : [];
  if (options.length > 0) {
    const matched = requestedLabel
      ? options.find((opt) => opt.label === requestedLabel)
      : options[0];
    const chosen = matched || options[0];
    return {
      label: chosen.label,
      price: chosen.price,
      weightGrams: chosen.weightGrams,
    };
  }

  return {
    label: 'بسته استاندارد',
    price: product.price,
    weightGrams: 150,
  };
}

interface SanitizedStandardInput {
  kind: 'standard';
  productId: string;
  unitLabel?: string;
  quantity: number;
}

interface SanitizedBlendInput {
  kind: 'blend';
  blendComponentIds: string[];
  blendWeightGrams: number;
  quantity: number;
}

type SanitizedOrderInput = SanitizedStandardInput | SanitizedBlendInput;

export async function createOrder(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.authUser) {
      res.status(401).json({
        success: false,
        message: 'برای ثبت سفارش باید عضو شوید یا وارد حساب کاربری خود شوید.',
      });
      return;
    }

    const rawName = req.body?.customerName;
    const rawContact = req.body?.customerContact;
    const rawAddress = req.body?.shippingAddress;
    const rawItems = req.body?.items;
    const rawCityCode = Number(req.body?.destinationCityCode ?? 1);
    const rawShippingMethod =
      typeof req.body?.shippingMethod === 'string'
        ? req.body.shippingMethod.trim().toUpperCase()
        : 'PISHTAZ';

    const destinationCity = findIranCityByCode(rawCityCode);
    if (!destinationCity) {
      res.status(400).json({
        success: false,
        message: 'لطفاً استان و شهر مقصد معتبر را برای محاسبه ارسال پستکس انتخاب کنید.',
      });
      return;
    }

    const customerName =
      typeof rawName === 'string' && rawName.trim().length >= 2
        ? rawName.trim()
        : req.authUser.name;

    const contactFallback = req.authUser.phone || req.authUser.email || '';
    const customerContact =
      typeof rawContact === 'string' && rawContact.trim().length >= 5
        ? normalizeDigits(rawContact.trim())
        : contactFallback;

    if (typeof rawAddress !== 'string' || rawAddress.trim().length < 8) {
      res.status(400).json({
        success: false,
        message: 'لطفاً نشانی کامل ارسال (حداقل ۸ کاراکتر) را وارد کنید.',
      });
      return;
    }

    if (!Array.isArray(rawItems) || rawItems.length === 0) {
      res.status(400).json({
        success: false,
        message: 'سبد خرید شما خالی است.',
      });
      return;
    }

    const sanitizedInputs: SanitizedOrderInput[] = [];
    for (const entry of rawItems) {
      if (
        !entry ||
        typeof entry.quantity !== 'number' ||
        !Number.isInteger(entry.quantity) ||
        entry.quantity < 1 ||
        entry.quantity > 50
      ) {
        res.status(400).json({
          success: false,
          message: 'اطلاعات اقلام سبد خرید نامعتبر است.',
        });
        return;
      }

      if (entry.isCustomBlend === true) {
        const rawIds: unknown[] = Array.isArray(entry.blendComponentIds)
          ? entry.blendComponentIds
          : [];
        const uniqueIds = Array.from(
          new Set(
            rawIds
              .filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
              .map((id) => id.trim())
          )
        );
        const weight = Number(entry.blendWeightGrams);

        if (
          uniqueIds.length < 2 ||
          uniqueIds.length > 4 ||
          !ALLOWED_BLEND_WEIGHTS.includes(
            weight as (typeof ALLOWED_BLEND_WEIGHTS)[number]
          )
        ) {
          res.status(400).json({
            success: false,
            message: 'پکیج ترکیبی باید شامل ۲ تا ۴ گیاه و وزن ۱۰۰، ۲۰۰ یا ۴۰۰ گرم باشد.',
          });
          return;
        }

        sanitizedInputs.push({
          kind: 'blend',
          blendComponentIds: uniqueIds,
          blendWeightGrams: weight,
          quantity: entry.quantity,
        });
      } else {
        if (typeof entry.productId !== 'string' || !entry.productId.trim()) {
          res.status(400).json({
            success: false,
            message: 'شناسه یکی از کالاهای سبد خرید نامعتبر است.',
          });
          return;
        }

        sanitizedInputs.push({
          kind: 'standard',
          productId: entry.productId.trim(),
          unitLabel:
            typeof entry.unitLabel === 'string' ? entry.unitLabel.trim() : undefined,
          quantity: entry.quantity,
        });
      }
    }

    const orderNumber = `HK-${crypto.randomInt(100000, 999999)}`;
    const verifiedItems: StoreOrderItem[] = [];
    const requiredStockByProduct = new Map<string, number>();

    for (const item of sanitizedInputs) {
      if (item.kind === 'standard') {
        requiredStockByProduct.set(
          item.productId,
          (requiredStockByProduct.get(item.productId) || 0) + item.quantity
        );
      } else {
        for (const compId of item.blendComponentIds) {
          requiredStockByProduct.set(
            compId,
            (requiredStockByProduct.get(compId) || 0) + item.quantity
          );
        }
      }
    }

    if (isDatabaseConnected()) {
      const loadedProducts = new Map<
        string,
        {
          _id: unknown;
          name: string;
          price: number;
          stock: number;
          temperament: string;
          unitOptions?: ProductUnitOption[];
        }
      >();

      for (const [productId, totalQty] of requiredStockByProduct.entries()) {
        if (!mongoose.Types.ObjectId.isValid(productId)) {
          res.status(400).json({
            success: false,
            message: 'شناسه یکی از محصولات نامعتبر است.',
          });
          return;
        }

        const product = await Product.findById(productId).lean();
        if (!product) {
          res.status(404).json({
            success: false,
            message: 'یکی از محصولات انتخابی دیگر موجود نیست.',
          });
          return;
        }

        if (product.stock < totalQty) {
          res.status(400).json({
            success: false,
            message: `موجودی «${product.name}» کافی نیست (موجودی فعلی: ${product.stock}).`,
          });
          return;
        }

        loadedProducts.set(productId, product);
      }

      for (const item of sanitizedInputs) {
        if (item.kind === 'standard') {
          const product = loadedProducts.get(item.productId)!;
          const unitOpt = resolveUnitOption(product, item.unitLabel);
          verifiedItems.push({
            productId: String(product._id),
            name: product.name,
            price: unitOpt.price,
            quantity: item.quantity,
            unitLabel: unitOpt.label,
            weightGrams: unitOpt.weightGrams,
            isCustomBlend: false,
          });
        } else {
          const blendHerbs = item.blendComponentIds.map((id) => {
            const p = loadedProducts.get(id)!;
            return {
              _id: String(p._id),
              name: p.name,
              price: p.price,
              temperament: p.temperament,
              unitOptions: p.unitOptions,
            };
          });
          const summary = calculateCustomBlendPricing(
            blendHerbs,
            item.blendWeightGrams
          );
          verifiedItems.push({
            productId: `blend-${item.blendComponentIds.join('-')}`,
            name: `پکیج دمنوش سفارشی (${summary.componentNames.join(' + ')})`,
            price: summary.finalPrice,
            quantity: item.quantity,
            unitLabel: `${summary.label} · ۱۰٪ تخفیف`,
            weightGrams: summary.parcelWeightGrams,
            isCustomBlend: true,
            blendComponentIds: item.blendComponentIds,
            blendComponents: summary.componentNames,
          });
        }
      }

      const subtotal = verifiedItems.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
      );
      const totalWeightGrams = verifiedItems.reduce(
        (sum, item) => sum + item.weightGrams * item.quantity,
        0
      );

      const quoteRes = await getPostexShippingQuotes({
        destinationCityCode: destinationCity.code,
        weightGrams: totalWeightGrams,
        parcelValueToman: subtotal,
      });

      const chosenQuote =
        quoteRes.quotes.find((q) => q.serviceCode === rawShippingMethod) ||
        quoteRes.quotes[0];

      for (const [productId, totalQty] of requiredStockByProduct.entries()) {
        await Product.findByIdAndUpdate(productId, {
          $inc: { stock: -totalQty },
        });
      }

      const createdOrder = await Order.create({
        orderNumber,
        userId: req.authUser.id,
        customerName,
        customerContact,
        destinationProvince: destinationCity.province,
        destinationCity: destinationCity.name,
        destinationCityCode: destinationCity.code,
        shippingAddress: rawAddress.trim(),
        shippingMethod: chosenQuote.serviceCode,
        shippingCarrier: chosenQuote.serviceName,
        totalWeightGrams,
        items: verifiedItems,
        subtotal,
        shippingFee: chosenQuote.priceToman,
        totalAmount: subtotal + chosenQuote.priceToman,
        status: 'pending',
      });

      res.status(201).json({
        success: true,
        data: createdOrder,
      });
      return;
    }

    // حالت پیش‌نمایش در حافظه سرور
    for (const [productId, totalQty] of requiredStockByProduct.entries()) {
      const product = runtimeStore.products.find((p) => p._id === productId);
      if (!product) {
        res.status(404).json({
          success: false,
          message: 'یکی از محصولات انتخابی یافت نشد.',
        });
        return;
      }
      if (product.stock < totalQty) {
        res.status(400).json({
          success: false,
          message: `موجودی «${product.name}» کافی نیست (موجودی فعلی: ${product.stock}).`,
        });
        return;
      }
    }

    for (const item of sanitizedInputs) {
      if (item.kind === 'standard') {
        const product = runtimeStore.products.find((p) => p._id === item.productId)!;
        const unitOpt = resolveUnitOption(product, item.unitLabel);
        verifiedItems.push({
          productId: product._id,
          name: product.name,
          price: unitOpt.price,
          quantity: item.quantity,
          unitLabel: unitOpt.label,
          weightGrams: unitOpt.weightGrams,
          isCustomBlend: false,
        });
      } else {
        const blendHerbs = item.blendComponentIds.map((id) => {
          const p = runtimeStore.products.find((prod) => prod._id === id)!;
          return {
            _id: p._id,
            name: p.name,
            price: p.price,
            temperament: p.temperament,
            unitOptions: p.unitOptions,
          };
        });
        const summary = calculateCustomBlendPricing(
          blendHerbs,
          item.blendWeightGrams
        );
        verifiedItems.push({
          productId: `blend-${item.blendComponentIds.join('-')}`,
          name: `پکیج دمنوش سفارشی (${summary.componentNames.join(' + ')})`,
          price: summary.finalPrice,
          quantity: item.quantity,
          unitLabel: `${summary.label} · ۱۰٪ تخفیف`,
          weightGrams: summary.parcelWeightGrams,
          isCustomBlend: true,
          blendComponentIds: item.blendComponentIds,
          blendComponents: summary.componentNames,
        });
      }
    }

    const subtotal = verifiedItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );
    const totalWeightGrams = verifiedItems.reduce(
      (sum, item) => sum + item.weightGrams * item.quantity,
      0
    );

    const quoteRes = await getPostexShippingQuotes({
      destinationCityCode: destinationCity.code,
      weightGrams: totalWeightGrams,
      parcelValueToman: subtotal,
    });
    const chosenQuote =
      quoteRes.quotes.find((q) => q.serviceCode === rawShippingMethod) ||
      quoteRes.quotes[0];

    for (const [productId, totalQty] of requiredStockByProduct.entries()) {
      const target = runtimeStore.products.find((p) => p._id === productId);
      if (target) {
        target.stock = Math.max(0, target.stock - totalQty);
      }
    }

    const createdOrder = {
      _id: `ord-${crypto.randomUUID()}`,
      orderNumber,
      userId: req.authUser.id,
      customerName,
      customerContact,
      destinationProvince: destinationCity.province,
      destinationCity: destinationCity.name,
      destinationCityCode: destinationCity.code,
      shippingAddress: rawAddress.trim(),
      shippingMethod: chosenQuote.serviceCode,
      shippingCarrier: chosenQuote.serviceName,
      totalWeightGrams,
      items: verifiedItems,
      subtotal,
      shippingFee: chosenQuote.priceToman,
      totalAmount: subtotal + chosenQuote.priceToman,
      status: 'pending' as const,
      createdAt: new Date().toISOString(),
    };

    runtimeStore.orders.unshift(createdOrder);

    res.status(201).json({
      success: true,
      data: createdOrder,
    });
  } catch (error) {
    next(error);
  }
}

export async function getMyOrders(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.authUser) {
      res.status(401).json({
        success: false,
        message: 'احراز هویت الزامی است.',
      });
      return;
    }

    if (isDatabaseConnected()) {
      const orders = await Order.find({ userId: req.authUser.id })
        .sort({ createdAt: -1 })
        .lean();

      res.status(200).json({
        success: true,
        count: orders.length,
        data: orders,
      });
      return;
    }

    const orders = runtimeStore.orders.filter(
      (order) => order.userId === req.authUser!.id
    );
    res.status(200).json({
      success: true,
      count: orders.length,
      data: orders,
    });
  } catch (error) {
    next(error);
  }
}
