import {
  findIranCityByCode,
  IRAN_CITIES,
} from '../data/iranCities.ts';
import type { IranCity, ShippingZone } from '../data/iranCities.ts';

export interface ShippingQuoteOption {
  serviceCode: string;
  serviceName: string;
  courierName: string;
  priceToman: number;
  deliverySla: string;
}

export interface ShippingQuoteResult {
  originCity: IranCity;
  destinationCity: IranCity;
  weightGrams: number;
  chargeableWeightGrams: number;
  source: 'postex-live' | 'postex-tariff';
  quotes: ShippingQuoteOption[];
}

const DEFAULT_ORIGIN_CITY_CODE = 1; // تهران
const PACKAGING_TARE_GRAMS = 120; // وزن کارتن و بسته‌بندی استاندارد عطاری
const ALLOWED_POSTEX_HOST = 'api.postex.ir';

export function getOriginCity(): IranCity {
  const envCode = Number(process.env.POSTEX_ORIGIN_CITY_CODE);
  if (Number.isInteger(envCode)) {
    const found = findIranCityByCode(envCode);
    if (found) return found;
  }
  return findIranCityByCode(DEFAULT_ORIGIN_CITY_CODE) || IRAN_CITIES[0];
}

export function isPostexLiveConfigured(): boolean {
  const key = process.env.POSTEX_API_KEY?.trim();
  return Boolean(key && key !== 'YOUR_POSTEX_API_KEY');
}

export function resolveShippingZone(
  origin: IranCity,
  destination: IranCity
): ShippingZone {
  if (origin.code === destination.code) return 'same-city';
  if (origin.province === destination.province) return 'adjacent';
  if (origin.code === 1) return destination.zoneFromTehran;
  return 'national';
}

export function computePostexTariffQuotes(params: {
  origin: IranCity;
  destination: IranCity;
  weightGrams: number;
  parcelValueToman: number;
}): ShippingQuoteOption[] {
  const safeWeight = Math.max(50, Math.min(30000, Math.round(params.weightGrams)));
  const totalGrams = safeWeight + PACKAGING_TARE_GRAMS;
  const zone = resolveShippingZone(params.origin, params.destination);

  // محاسبه پله‌های وزنی پستکس (تا ۵۰۰ گرم، تا ۱ کیلو، تا ۲ کیلو، و هر کیلوگرم اضافه)
  const extraKgSteps =
    totalGrams <= 500
      ? 0
      : totalGrams <= 1000
        ? 1
        : totalGrams <= 2000
          ? 2
          : 2 + Math.ceil((totalGrams - 2000) / 1000);

  // بیمه ارزش مرسوله (حدود ۰.۲٪ برای مرسولات بالای ۵۰۰ هزار تومان)
  const insuranceToman =
    params.parcelValueToman > 500000
      ? Math.round((params.parcelValueToman - 500000) * 0.002)
      : 0;

  const zoneBase = {
    'same-city': {
      pishtazBase: 48000,
      pishtazStep: 9500,
      tipaxBase: 62000,
      tipaxStep: 13000,
      expressBase: 79000,
      expressStep: 15000,
      pishtazSla: '۱ تا ۲ روز کاری',
      tipaxSla: '۲۴ تا ۴۸ ساعت',
      expressSla: 'ارسال سریع (همان‌روز / فردا)',
    },
    adjacent: {
      pishtazBase: 58000,
      pishtazStep: 12000,
      tipaxBase: 76000,
      tipaxStep: 16500,
      expressBase: 98000,
      expressStep: 19000,
      pishtazSla: '۲ تا ۳ روز کاری',
      tipaxSla: '۱ تا ۲ روز کاری',
      expressSla: '۲۴ تا ۴۸ ساعت',
    },
    national: {
      pishtazBase: 69000,
      pishtazStep: 15500,
      tipaxBase: 92000,
      tipaxStep: 21000,
      expressBase: 118000,
      expressStep: 25000,
      pishtazSla: '۳ تا ۵ روز کاری',
      tipaxSla: '۲ تا ۳ روز کاری',
      expressSla: '۱ تا ۲ روز کاری',
    },
  }[zone];

  const roundTo500 = (val: number) => Math.ceil(val / 500) * 500;

  const pishtazFee = roundTo500(
    (zoneBase.pishtazBase + extraKgSteps * zoneBase.pishtazStep + insuranceToman) *
      1.1
  );
  const tipaxFee = roundTo500(
    (zoneBase.tipaxBase + extraKgSteps * zoneBase.tipaxStep + insuranceToman) *
      1.1
  );
  const expressFee = roundTo500(
    (zoneBase.expressBase + extraKgSteps * zoneBase.expressStep + insuranceToman) *
      1.1
  );

  return [
    {
      serviceCode: 'PISHTAZ',
      serviceName: 'پست پیشتاز (پستکس)',
      courierName: 'شرکت ملی پست',
      priceToman: pishtazFee,
      deliverySla: zoneBase.pishtazSla,
    },
    {
      serviceCode: 'TIPAX',
      serviceName: 'تیپاکس (پستکس)',
      courierName: 'تیپاکس',
      priceToman: tipaxFee,
      deliverySla: zoneBase.tipaxSla,
    },
    {
      serviceCode: 'EXPRESS',
      serviceName: 'پستکس اکسپرس ویژه',
      courierName: 'پستکس اکسپرس',
      priceToman: expressFee,
      deliverySla: zoneBase.expressSla,
    },
  ];
}

function getSafePostexQuoteUrl(): string {
  const rawBase = process.env.POSTEX_BASE_URL?.trim();
  if (!rawBase) {
    return `https://${ALLOWED_POSTEX_HOST}/api/v1/shipping/quotes`;
  }

  try {
    const parsed = new URL(rawBase);
    if (
      parsed.protocol === 'https:' &&
      (parsed.hostname === ALLOWED_POSTEX_HOST ||
        parsed.hostname.endsWith('.postex.ir'))
    ) {
      const normalized = parsed.toString().replace(/\/+$/, '');
      return `${normalized}/api/v1/shipping/quotes`;
    }
  } catch {
    // بازگشت به آدرس رسمی پستکس
  }

  return `https://${ALLOWED_POSTEX_HOST}/api/v1/shipping/quotes`;
}

function parseLivePostexQuotes(payload: unknown): ShippingQuoteOption[] {
  const list = Array.isArray(payload)
    ? payload
    : Array.isArray((payload as { data?: unknown[] })?.data)
      ? (payload as { data: unknown[] }).data
      : Array.isArray((payload as { quotes?: unknown[] })?.quotes)
        ? (payload as { quotes: unknown[] }).quotes
        : [];

  const parsed: ShippingQuoteOption[] = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const rawPrice = Number(
      obj.TotalPrice ?? obj.totalPrice ?? obj.total_price ?? obj.price ?? 0
    );
    if (!Number.isFinite(rawPrice) || rawPrice <= 0) continue;

    // پستکس معمولاً مبالغ را به ریال برمی‌گرداند (Currency: IRR)
    const currency = String(obj.Currency ?? obj.currency ?? 'IRR').toUpperCase();
    const priceToman =
      currency === 'TOMAN' || currency === 'IRT'
        ? Math.round(rawPrice)
        : Math.round(rawPrice / 10);

    const serviceCode = String(
      obj.ServiceType ?? obj.serviceCode ?? obj.service_type ?? 'POSTEX'
    ).toUpperCase();
    const serviceName = String(
      obj.ServiceName ?? obj.serviceName ?? obj.service_name ?? 'ارسال پستکس'
    );
    const courierName = String(
      obj.CourierName ?? obj.courierName ?? obj.courier_name ?? 'پستکس'
    );
    const deliverySla = String(
      obj.DeliverySla ?? obj.deliverySla ?? obj.sla ?? '۲ تا ۴ روز کاری'
    );

    parsed.push({
      serviceCode,
      serviceName,
      courierName,
      priceToman,
      deliverySla,
    });
  }

  return parsed;
}

export async function getPostexShippingQuotes(params: {
  destinationCityCode: number;
  weightGrams: number;
  parcelValueToman?: number;
}): Promise<ShippingQuoteResult> {
  const origin = getOriginCity();
  const destination = findIranCityByCode(params.destinationCityCode);
  if (!destination) {
    throw new Error('شهر مقصد انتخاب‌شده معتبر نیست.');
  }

  const safeWeight = Math.max(50, Math.min(30000, Math.round(params.weightGrams)));
  const chargeableWeightGrams = safeWeight + PACKAGING_TARE_GRAMS;
  const safeValueToman = Math.max(0, Math.round(params.parcelValueToman ?? 0));

  const apiKey = process.env.POSTEX_API_KEY?.trim();
  if (apiKey && apiKey !== 'YOUR_POSTEX_API_KEY') {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);

      const response = await fetch(getSafePostexQuoteUrl(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
        },
        body: JSON.stringify({
          originCityId: origin.code,
          destinationCityId: destination.code,
          from_city_code: origin.code,
          to_city_code: destination.code,
          weight: chargeableWeightGrams,
          parcelValue: safeValueToman * 10,
          declared_value: safeValueToman * 10,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (response.ok) {
        const json = (await response.json()) as unknown;
        const liveQuotes = parseLivePostexQuotes(json);
        if (liveQuotes.length > 0) {
          return {
            originCity: origin,
            destinationCity: destination,
            weightGrams: safeWeight,
            chargeableWeightGrams,
            source: 'postex-live',
            quotes: liveQuotes,
          };
        }
      }
    } catch {
      // در صورت خطای شبکه یا در دسترس نبودن موقت سرور پستکس، از تعرفه استاندارد پستکس استفاده می‌شود
    }
  }

  return {
    originCity: origin,
    destinationCity: destination,
    weightGrams: safeWeight,
    chargeableWeightGrams,
    source: 'postex-tariff',
    quotes: computePostexTariffQuotes({
      origin,
      destination,
      weightGrams: safeWeight,
      parcelValueToman: safeValueToman,
    }),
  };
}
