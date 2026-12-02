import type { NextFunction, Request, Response } from 'express';
import { getProvincesList, IRAN_CITIES } from '../data/iranCities.ts';
import {
  getOriginCity,
  getPostexShippingQuotes,
  isPostexLiveConfigured,
} from '../services/postexService.ts';

export function listShippingCities(_req: Request, res: Response): void {
  res.status(200).json({
    success: true,
    originCity: getOriginCity(),
    postexLiveConfigured: isPostexLiveConfigured(),
    provinces: getProvincesList(),
    cities: IRAN_CITIES,
  });
}

export async function calculateShippingQuote(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const destinationCityCode = Number(req.body?.destinationCityCode);
    const weightGrams = Number(req.body?.weightGrams);
    const parcelValueToman = Number(req.body?.parcelValueToman ?? 0);

    if (!Number.isInteger(destinationCityCode) || destinationCityCode <= 0) {
      res.status(400).json({
        success: false,
        message: 'کد شهر مقصد معتبر نیست.',
      });
      return;
    }

    if (!Number.isFinite(weightGrams) || weightGrams <= 0 || weightGrams > 30000) {
      res.status(400).json({
        success: false,
        message: 'وزن مرسوله باید بین ۱ تا ۳۰٬۰۰۰ گرم باشد.',
      });
      return;
    }

    const result = await getPostexShippingQuotes({
      destinationCityCode,
      weightGrams,
      parcelValueToman: Number.isFinite(parcelValueToman) ? parcelValueToman : 0,
    });

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('شهر مقصد')) {
      res.status(400).json({ success: false, message: error.message });
      return;
    }
    next(error);
  }
}
