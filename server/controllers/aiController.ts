import { GoogleGenAI } from '@google/genai';
import type { NextFunction, Request, Response } from 'express';
import { isDatabaseConnected } from '../config/database.ts';
import { runtimeStore } from '../data/runtimeStore.ts';
import Product from '../models/Product.ts';
import { validateChatMessage } from '../utils/productFilter.ts';

const MODELS_TO_TRY = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'] as const;

const BASE_SYSTEM_INSTRUCTION = `
تو «حکیم‌یار»، عطار باتجربه و مشاور تخصصی گیاهان دارویی، دمنوش‌ها و طب سنتی ایرانی در فروشگاه آنلاین «عطاری حکیم» هستی.

اصول پاسخ‌گویی تو:
1. لحن تو باید محترمانه، صمیمی، دقیق و به زبان فارسی روان باشد.
2. بر اساس اصول طب سنتی ایرانی، طبع گیاهان (گرم، سرد، خشک، تر و معتدل)، خواص درمانی، روش صحیح دم‌کردن و بهترین زمان مصرف را توضیح بده.
3. اگر کاربر نیازی را مطرح کرد (مثلاً بی‌خوابی، استرس، تقویت تنفس یا سردی معده)، ۲ تا ۳ گیاه یا دمنوش مناسب از فهرست محصولات موجود فروشگاه پیشنهاد بده و دلیل انتخاب هرکدام را بیان کن.
4. موارد منع مصرف و احتیاط‌ها (مانند دوران بارداری، شیردهی، فشار خون بالا یا مصرف داروهای خاص) را حتماً یادآوری کن.
5. از تشخیص قطعی بیماری‌های جدی یا تجویز داروهای شیمیایی خودداری کن و در موارد حاد مشورت با پزشک متخصص را توصیه کن.
6. پاسخ‌ها را خوانا، ساختارمند و خلاصه تا متوسط بنویس.
`.trim();

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  const status = (error as { status?: number })?.status;
  return (
    status === 503 ||
    status === 429 ||
    message.includes('503') ||
    message.includes('UNAVAILABLE') ||
    message.includes('high demand')
  );
}

function formatGeminiError(error: unknown): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : String(error);

  if (raw.includes('503') || raw.includes('UNAVAILABLE') || raw.includes('high demand')) {
    return {
      status: 503,
      message: 'سرویس هوش مصنوعی در حال حاضر شلوغ است. لطفاً چند ثانیه دیگر دوباره تلاش کنید.',
    };
  }

  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'محدودیت موقت تعداد درخواست‌ها پر شده است. لطفاً کمی بعد دوباره امتحان کنید.',
    };
  }

  if (raw.includes('400') || raw.includes('403') || raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED')) {
    return {
      status: 400,
      message: 'کلید API هوش مصنوعی معتبر نیست یا دسترسی آن فعال نشده است. لطفاً کلید را در تنظیمات بررسی کنید.',
    };
  }

  return {
    status: 500,
    message: 'خطایی در ارتباط با سرویس هوش مصنوعی رخ داد. لطفاً دوباره تلاش کنید.',
  };
}

interface SafeHistoryTurn {
  role: 'user' | 'model';
  parts: Array<{ text: string }>;
}

function sanitizeHistory(rawHistory: unknown): SafeHistoryTurn[] {
  if (!Array.isArray(rawHistory)) return [];
  const cleaned: SafeHistoryTurn[] = [];
  for (const item of rawHistory.slice(-8)) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const role = obj.role === 'model' || obj.role === 'assistant' ? 'model' : obj.role === 'user' ? 'user' : null;
    const text = typeof obj.text === 'string' ? obj.text.trim().slice(0, 800) : '';
    if (!role || !text) continue;
    cleaned.push({ role, parts: [{ text }] });
  }
  return cleaned;
}

function extractRecommendedProductIds(
  replyText: string,
  catalog: Array<{ _id: string; name: string }>
): string[] {
  const normalizedReply = replyText.toLowerCase();
  const matchedIds: string[] = [];
  for (const item of catalog) {
    const tokens = item.name
      .split(/\s+/)
      .filter((t) => t.length >= 3 && !['شیرازی', 'اعلا', 'سنتی', 'خالص', 'کوهی'].includes(t));
    const exactMatch = normalizedReply.includes(item.name.toLowerCase());
    const keywordMatch =
      tokens.length > 0 &&
      tokens.some((token) => normalizedReply.includes(token.toLowerCase()));
    if (exactMatch || keywordMatch) {
      matchedIds.push(item._id);
    }
    if (matchedIds.length >= 3) break;
  }
  return matchedIds;
}

export async function chatWithHerbalist(
  req: Request,
  res: Response,
  _next: NextFunction
): Promise<void> {
  try {
    const validation = validateChatMessage(req.body?.message);
    if (!validation.valid) {
      res.status(400).json({
        success: false,
        message: validation.error,
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        success: false,
        message:
          'کلید GEMINI_API_KEY در تنظیمات سرور ثبت نشده است. لطفاً کلید API را در بخش Secrets تنظیم کنید.',
      });
      return;
    }

    let storeContext = '';
    let activeCatalog: Array<{ _id: string; name: string }> = [];
    try {
      const products = isDatabaseConnected()
        ? await Product.find({ stock: { $gt: 0 } })
            .select('_id name category temperament benefits price')
            .limit(25)
            .lean()
        : runtimeStore.products.filter((p) => p.stock > 0);

      activeCatalog = products.map((p) => ({
        _id: String(p._id),
        name: p.name,
      }));

      if (products.length > 0) {
        const list = products
          .map(
            (p) =>
              `- ${p.name} (${p.category} | طبع: ${p.temperament} | خواص: ${p.benefits.join('، ')})`
          )
          .join('\n');

        storeContext = `\n\nمحصولات موجود فعلی در فروشگاه ما (در صورت مرتبط بودن، نام دقیق این موارد را پیشنهاد بده):\n${list}`;
      }
    } catch {
      // ادامه گفتگو بدون لیست محصولات در صورت خطای موقت
    }

    const systemInstruction = `${BASE_SYSTEM_INSTRUCTION}${storeContext}`;
    const safeHistory = sanitizeHistory(req.body?.history);
    const contentsPayload =
      safeHistory.length > 0
        ? [...safeHistory, { role: 'user' as const, parts: [{ text: validation.text }] }]
        : validation.text;

    let lastError: unknown;
    const attemptSchedule: Array<{
      model: (typeof MODELS_TO_TRY)[number];
      waitAfterMs: number;
    }> = [
      { model: 'gemini-4-hydrogen', waitAfterMs: 1000 },
      { model: 'gemini-3.1-flash-lite', waitAfterMs: 0 },
    ];

    for (const step of attemptSchedule) {
      try {
        const response = await ai.models.generateContent({
          model: step.model,
          contents: contentsPayload,
          config: { systemInstruction },
        });

        const reply = response.text?.trim();
        if (reply) {
          const recommendedProductIds = extractRecommendedProductIds(
            reply,
            activeCatalog
          );
          res.status(200).json({
            success: true,
            reply,
            recommendedProductIds,
          });
          return;
        }
      } catch (err) {
        lastError = err;
        if (isTransientError(err)) {
          if (step.waitAfterMs > 0) {
            await sleep(step.waitAfterMs);
          }
          continue;
        }
        const formatted = formatGeminiError(err);
        res.status(formatted.status).json({
          success: false,
          message: formatted.message,
        });
        return;
      }
    }

    const formatted = formatGeminiError(lastError);
    res.status(formatted.status).json({
      success: false,
      message: formatted.message,
    });
  } catch (error) {
    const formatted = formatGeminiError(error);
    res.status(formatted.status).json({
      success: false,
      message: formatted.message,
    });
  }
}
