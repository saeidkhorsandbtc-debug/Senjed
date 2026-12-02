export type ShippingZone = 'same-city' | 'adjacent' | 'national';

export interface IranCity {
  code: number;
  name: string;
  province: string;
  zoneFromTehran: ShippingZone;
}

export const IRAN_CITIES: IranCity[] = [
  { code: 1, name: 'تهران', province: 'تهران', zoneFromTehran: 'same-city' },
  { code: 102, name: 'اسلامشهر', province: 'تهران', zoneFromTehran: 'adjacent' },
  { code: 103, name: 'شهریار', province: 'تهران', zoneFromTehran: 'adjacent' },
  { code: 104, name: 'ورامین', province: 'تهران', zoneFromTehran: 'adjacent' },
  { code: 26, name: 'کرج', province: 'البرز', zoneFromTehran: 'adjacent' },
  { code: 261, name: 'فردیس', province: 'البرز', zoneFromTehran: 'adjacent' },
  { code: 25, name: 'قم', province: 'قم', zoneFromTehran: 'adjacent' },
  { code: 28, name: 'قزوین', province: 'قزوین', zoneFromTehran: 'adjacent' },
  { code: 23, name: 'سمنان', province: 'سمنان', zoneFromTehran: 'adjacent' },
  { code: 86, name: 'اراک', province: 'مرکزی', zoneFromTehran: 'adjacent' },
  { code: 11, name: 'ساری', province: 'مازندران', zoneFromTehran: 'adjacent' },
  { code: 112, name: 'بابل', province: 'مازندران', zoneFromTehran: 'adjacent' },
  { code: 113, name: 'آمل', province: 'مازندران', zoneFromTehran: 'adjacent' },
  { code: 13, name: 'رشت', province: 'گیلان', zoneFromTehran: 'national' },
  { code: 132, name: 'لاهیجان', province: 'گیلان', zoneFromTehran: 'national' },
  { code: 180, name: 'اصفهان', province: 'اصفهان', zoneFromTehran: 'national' },
  { code: 181, name: 'کاشان', province: 'اصفهان', zoneFromTehran: 'adjacent' },
  { code: 71, name: 'شیراز', province: 'فارس', zoneFromTehran: 'national' },
  { code: 51, name: 'مشهد', province: 'خراسان رضوی', zoneFromTehran: 'national' },
  { code: 512, name: 'نیشابور', province: 'خراسان رضوی', zoneFromTehran: 'national' },
  { code: 41, name: 'تبریز', province: 'آذربایجان شرقی', zoneFromTehran: 'national' },
  { code: 44, name: 'ارومیه', province: 'آذربایجان غربی', zoneFromTehran: 'national' },
  { code: 61, name: 'اهواز', province: 'خوزستان', zoneFromTehran: 'national' },
  { code: 35, name: 'یزد', province: 'یزد', zoneFromTehran: 'national' },
  { code: 34, name: 'کرمان', province: 'کرمان', zoneFromTehran: 'national' },
  { code: 83, name: 'کرمانشاه', province: 'کرمانشاه', zoneFromTehran: 'national' },
  { code: 81, name: 'همدان', province: 'همدان', zoneFromTehran: 'adjacent' },
  { code: 24, name: 'زنجان', province: 'زنجان', zoneFromTehran: 'adjacent' },
  { code: 17, name: 'گرگان', province: 'گلستان', zoneFromTehran: 'national' },
  { code: 45, name: 'اردبیل', province: 'اردبیل', zoneFromTehran: 'national' },
  { code: 76, name: 'بندرعباس', province: 'هرمزگان', zoneFromTehran: 'national' },
  { code: 77, name: 'بوشهر', province: 'بوشهر', zoneFromTehran: 'national' },
  { code: 87, name: 'سنندج', province: 'کردستان', zoneFromTehran: 'national' },
  { code: 66, name: 'خرم‌آباد', province: 'لرستان', zoneFromTehran: 'national' },
  { code: 56, name: 'بیرجند', province: 'خراسان جنوبی', zoneFromTehran: 'national' },
  { code: 54, name: 'زاهدان', province: 'سیستان و بلوچستان', zoneFromTehran: 'national' },
];

export function findIranCityByCode(code: number): IranCity | undefined {
  return IRAN_CITIES.find((c) => c.code === code);
}

export function getProvincesList(): string[] {
  return Array.from(new Set(IRAN_CITIES.map((c) => c.province)));
}
