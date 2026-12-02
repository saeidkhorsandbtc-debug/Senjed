import mongoose from 'mongoose';
import Product from '../models/Product.ts';
import { INITIAL_PRODUCTS } from '../data/seedProducts.ts';

let dbConnected = false;

export function isDatabaseConnected(): boolean {
  return dbConnected && mongoose.connection.readyState === 1;
}

export async function connectDB(): Promise<boolean> {
  const mongoUri = process.env.MONGO_URI?.trim();

  if (!mongoUri) {
    console.warn(
      'ℹ️ MONGO_URI تنظیم نشده است؛ کاتالوگ اولیه محصولات در حافظه سرو می‌شود تا زمانی که MongoDB متصل شود.'
    );
    dbConnected = false;
    return false;
  }

  try {
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000,
    });
    dbConnected = true;
    console.log(`✅ اتصال به MongoDB برقرار شد: ${conn.connection.host}`);

    mongoose.connection.on('error', (err) => {
      console.error(`❌ خطای دیتابیس MongoDB: ${err.message}`);
    });

    mongoose.connection.on('disconnected', () => {
      dbConnected = false;
      console.warn('⚠️ ارتباط با دیتابیس MongoDB قطع شد.');
    });

    // سید اولیه محصولات در صورت خالی بودن کالکشن
    const existingCount = await Product.countDocuments();
    if (existingCount === 0) {
      const seedDocs = INITIAL_PRODUCTS.map(({ _id: _omit, ...rest }) => rest);
      await Product.insertMany(seedDocs);
      console.log(`🌱 ${seedDocs.length} محصول اولیه عطاری در MongoDB ثبت شد.`);
    }

    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`❌ خطا در اتصال به MongoDB: ${message}`);
    dbConnected = false;
    return false;
  }
}
