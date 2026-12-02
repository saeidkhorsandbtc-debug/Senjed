import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import { connectDB, isDatabaseConnected } from './server/config/database.ts';
import productRoutes from './server/routes/productRoutes.ts';
import aiRoutes from './server/routes/aiRoutes.ts';
import authRoutes from './server/routes/authRoutes.ts';
import orderRoutes from './server/routes/orderRoutes.ts';
import adminRoutes from './server/routes/adminRoutes.ts';
import shippingRoutes from './server/routes/shippingRoutes.ts';
import { chatWithHerbalist } from './server/controllers/aiController.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const distPath = path.resolve(__dirname, 'dist');
const hasBuiltDist = fs.existsSync(path.join(distPath, 'index.html'));
const isProduction =
  process.env.NODE_ENV === 'production' ||
  (process.env.NODE_ENV !== 'development' &&
    (Boolean(process.env.K_SERVICE) || hasBuiltDist));

// ۱. میدلورهای پایه و CORS امن (بدون wildcard برای مسیرهای احراز هویت‌شده)
const configuredClientOrigin = process.env.CLIENT_URL?.trim();
const configuredAppOrigin = process.env.APP_URL?.trim();

function isAllowedCorsOrigin(origin: string): boolean {
  if (configuredClientOrigin && origin === configuredClientOrigin) return true;
  if (configuredAppOrigin && origin === configuredAppOrigin) return true;

  try {
    const parsed = new URL(origin);
    if (
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      parsed.hostname.endsWith('.run.app') ||
      parsed.hostname.endsWith('.onrender.com')
    ) {
      return true;
    }
  } catch {
    return false;
  }

  return false;
}

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) {
        callback(null, false);
        return;
      }
      callback(null, isAllowedCorsOrigin(origin) ? origin : false);
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// ۲. مسیرهای سلامت و API
app.get(['/api/health', '/healthz'], (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    database: isDatabaseConnected() ? 'connected' : 'catalog-fallback',
    message: 'سرور فروشگاه عطاری حکیم فعال است.',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/shipping', shippingRoutes);
app.use('/api/ai', aiRoutes);
app.post('/api/chat', chatWithHerbalist);

// مدیریت مسیرهای نامعتبر API
app.use('/api/*', (_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: 'مسیر API درخواستی یافت نشد.',
  });
});

// ۳. سرو کردن فرانت‌اند (Vite در توسعه و پوشه dist در پروداکشن)
async function setupFrontend() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    return;
  }

  app.use(express.static(distPath));
  app.get('*', (_req: Request, res: Response) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

// ۴. مدیریت سراسری خطاها
app.use((err: Error & { statusCode?: number }, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Server Error:', err);
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || 'خطای داخلی سرور رخ داد.',
  });
});

// ۵. راه‌اندازی سریع HTTP سرور و اتصال غیرمسدودکننده به دیتابیس
async function startServer() {
  await setupFrontend();

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 سرور روی آدرس http://0.0.0.0:${PORT} در حال اجراست (${isProduction ? 'production' : 'development'})`);
  });

  void connectDB();
}

startServer().catch((err) => {
  console.error('❌ خطا در راه‌اندازی سرور:', err);
  process.exit(1);
});
