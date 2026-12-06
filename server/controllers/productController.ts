import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { isDatabaseConnected } from '../config/database.ts';
import { runtimeStore } from '../data/runtimeStore.ts';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import Product from '../models/Product.ts';
import Review from '../models/Review.ts';
import {
  buildMongoProductFilter,
  filterProductsInMemory,
} from '../utils/productFilter.ts';

function extractParamId(raw: string | string[] | undefined): string {
  return Array.isArray(raw) ? raw[0] || '' : raw || '';
}

export async function getAllProducts(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (isDatabaseConnected()) {
      const filter = buildMongoProductFilter(req.query);
      const products = await Product.find(filter).sort({ createdAt: -1 }).lean();

      res.status(200).json({
        success: true,
        source: 'mongodb',
        count: products.length,
        data: products,
      });
      return;
    }

    const products = filterProductsInMemory(runtimeStore.products, req.query);
    res.status(200).json({
      success: true,
      source: 'catalog',
      count: products.length,
      data: products,
    });
  } catch (error) {
    next(error);
  }
}

export async function getProductById(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = extractParamId(req.params.id);

    if (!id) {
      res.status(400).json({
        success: false,
        message: 'شناسه محصول الزامی است.',
      });
      return;
    }

    if (isDatabaseConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({
          success: false,
          message: 'شناسه محصول معتبر نیست.',
        });
        return;
      }

      const product = await Product.findById(id).lean();
      if (!product) {
        res.status(404).json({
          success: false,
          message: 'محصول مورد نظر یافت نشد.',
        });
        return;
      }

      res.status(200).json({
        success: true,
        source: 'mongodb',
        data: product,
      });
      return;
    }

    const product = runtimeStore.products.find((item) => item._id === id);
    if (!product) {
      res.status(404).json({
        success: false,
        message: 'محصول مورد نظر یافت نشد.',
      });
      return;
    }

    res.status(200).json({
      success: true,
      source: 'catalog',
      data: product,
    });
  } catch (error) {
    next(error);
  }
}

export async function getProductReviews(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const productId = extractParamId(req.params.id);
    if (!productId) {
      res.status(400).json({
        success: false,
        message: 'شناسه محصول الزامی است.',
      });
      return;
    }

    if (isDatabaseConnected()) {
      const reviews = await Review.find({ productId })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean();
      res.status(200).json({
        success: true,
        data: reviews,
      });
      return;
    }

    const reviews = runtimeStore.reviews
      .filter((r) => r.productId === productId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    res.status(200).json({
      success: true,
      data: reviews,
    });
  } catch (error) {
    next(error);
  }
}

export async function createProductReview(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.authUser) {
      res.status(401).json({
        success: false,
        message: 'برای ثبت دیدگاه ابتدا وارد حساب کاربری خود شوید.',
      });
      return;
    }

    const productId = extractParamId(req.params.id);
    const rating = Number(req.body?.rating);
    const rawComment = req.body?.comment;

    if (!productId) {
      res.status(400).json({
        success: false,
        message: 'شناسه محصول الزامی است.',
      });
      return;
    }

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      res.status(400).json({
        success: false,
        message: 'لطفاً امتیازی بین ۱ تا ۵ ستاره انتخاب کنید.',
      });
      return;
    }

    if (typeof rawComment !== 'string') {
      res.status(400).json({
        success: false,
        message: 'متن دیدگاه الزامی است.',
      });
      return;
    }

    const comment = rawComment.replace(/[\u0000-\u001F\u007F]/g, ' ').trim();
    if (comment.length < 5 || comment.length > 600) {
      res.status(400).json({
        success: false,
        message: 'متن دیدگاه باید بین ۵ تا ۶۰۰ کاراکتر باشد.',
      });
      return;
    }

    if (isDatabaseConnected()) {
      if (!mongoose.Types.ObjectId.isValid(productId)) {
        res.status(400).json({
          success: false,
          message: 'شناسه محصول معتبر نیست.',
        });
        return;
      }

      const product = await Product.findById(productId);
      if (!product) {
        res.status(404).json({
          success: false,
          message: 'محصول مورد نظر یافت نشد.',
        });
        return;
      }

      const created = await Review.create({
        productId,
        userId: req.authUser.id,
        userName: req.authUser.name,
        rating,
        comment,
      });

      const allReviews = await Review.find({ productId }).select('rating').lean();
      const reviewCount = allReviews.length;
      const avg =
        reviewCount > 0
          ? Number(
              (
                allReviews.reduce((sum, item) => sum + item.rating, 0) /
                reviewCount
              ).toFixed(1)
            )
          : rating;

      product.averageRating = avg;
      product.reviewCount = reviewCount;
      await product.save();

      res.status(201).json({
        success: true,
        data: created,
        summary: { averageRating: avg, reviewCount },
      });
      return;
    }

    const product = runtimeStore.products.find((p) => p._id === productId);
    if (!product) {
      res.status(404).json({
        success: false,
        message: 'محصول مورد نظر یافت نشد.',
      });
      return;
    }

    const newReview = {
      _id: `rev-${crypto.randomUUID().slice(0, 8)}`,
      productId,
      userId: req.authUser.id,
      userName: req.authUser.name,
      rating,
      comment,
      createdAt: new Date().toISOString(),
    };

    runtimeStore.reviews.unshift(newReview);

    const productReviews = runtimeStore.reviews.filter(
      (r) => r.productId === productId
    );
    const reviewCount = productReviews.length;
    const avg = Number(
      (
        productReviews.reduce((sum, r) => sum + r.rating, 0) /
        Math.max(1, reviewCount)
      ).toFixed(1)
    );
    product.averageRating = avg;
    product.reviewCount = reviewCount;

    res.status(201).json({
      success: true,
      data: newReview,
      summary: { averageRating: avg, reviewCount },
    });
  } catch (error) {
    next(error);
  }
}
