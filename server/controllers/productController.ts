import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { isDatabaseConnected } from '../config/database.ts';
import { runtimeStore } from '../data/runtimeStore.ts';
import Product from '../models/Product.ts';
import {
  buildMongoProductFilter,
  filterProductsInMemory,
} from '../utils/productFilter.ts';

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
    const rawId = req.params.id;
    const id = Array.isArray(rawId) ? rawId[0] : rawId;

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
