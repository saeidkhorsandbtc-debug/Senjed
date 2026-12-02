export interface ProductUnitOption {
  label: string;
  amount: number;
  unit: string;
  weightGrams: number;
  price: number;
}

export interface ProductRecord {
  _id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  category:
    | 'گیاهان دارویی'
    | 'دمنوش‌ها'
    | 'عرقیات گیاهی'
    | 'ادویه‌جات'
    | 'روغن‌های گیاهی'
    | 'سایر';
  temperament:
    | 'گرم'
    | 'سرد'
    | 'گرم و خشک'
    | 'گرم و تر'
    | 'سرد و خشک'
    | 'سرد و تر'
    | 'معتدل';
  benefits: string[];
  stock: number;
  unitType: string;
  unitOptions: ProductUnitOption[];
  botanicalKey?: string;
}

export const INITIAL_PRODUCTS: ProductRecord[] = [
  {
    _id: 'herb-chamomile-001',
    name: 'گل بابونه شیرازی',
    description:
      'گل‌های کامل و معطر بابونه کوهی شیراز با خشک‌کردن اصولی در سایه برای حفظ اسانس طبیعی، مناسب آرامش اعصاب، بهبود کیفیت خواب و تسکین نفخ معده.',
    price: 55000,
    image: '/images/herb_chamomile_tea_1796229459640.jpg',
    category: 'دمنوش‌ها',
    temperament: 'گرم و خشک',
    benefits: ['آرام‌بخش اعصاب', 'بهبود خواب', 'ضدالتهاب گوارش'],
    stock: 28,
    unitType: 'گرم',
    unitOptions: [
      { label: '۵۰ گرم', amount: 50, unit: 'گرم', weightGrams: 70, price: 55000 },
      { label: '۱۰۰ گرم', amount: 100, unit: 'گرم', weightGrams: 125, price: 95000 },
      { label: '۲۵۰ گرم', amount: 250, unit: 'گرم', weightGrams: 280, price: 225000 },
      { label: '۵۰۰ گرم', amount: 500, unit: 'گرم', weightGrams: 540, price: 420000 },
    ],
  },
  {
    _id: 'herb-thyme-002',
    name: 'آویشن شیرازی کوهی',
    description:
      'برگ‌های خالص آویشن وحشی کوهستان‌های فارس سرشار از تیمول طبیعی؛ گزینه‌ای مؤثر برای تقویت سیستم تنفسی، رفع سرفه و گرم‌کردن معده.',
    price: 68000,
    image: '/images/herb_thyme_shirazi_1796229460042.jpg',
    category: 'گیاهان دارویی',
    temperament: 'گرم و خشک',
    benefits: ['تقویت تنفس', 'ضدعفونی‌کننده طبیعی', 'بهبود هضم'],
    stock: 34,
    unitType: 'گرم',
    unitOptions: [
      { label: '۵۰ گرم', amount: 50, unit: 'گرم', weightGrams: 70, price: 68000 },
      { label: '۱۰۰ گرم', amount: 100, unit: 'گرم', weightGrams: 125, price: 118000 },
      { label: '۲۵۰ گرم', amount: 250, unit: 'گرم', weightGrams: 285, price: 275000 },
      { label: '۵۰۰ گرم', amount: 500, unit: 'گرم', weightGrams: 550, price: 510000 },
    ],
  },
  {
    _id: 'herb-borage-003',
    name: 'گل‌گاوزبان اعلا با لیمو عمانی',
    description:
      'ترکیب سنتی گل‌گاوزبان بنفش اعلا همراه با لیمو عمانی برای تعادل طبع؛ نشاط‌آور، کاهنده تنش روزانه و همراه همیشگی شب‌های آرام.',
    price: 92000,
    image: '/images/herb_borage_tea_1796229459710.jpg',
    category: 'دمنوش‌ها',
    temperament: 'گرم و تر',
    benefits: ['نشاط‌آور', 'کاهش استرس', 'تقویت قلب و اعصاب'],
    stock: 19,
    unitType: 'گرم',
    unitOptions: [
      { label: '۵۰ گرم', amount: 50, unit: 'گرم', weightGrams: 75, price: 92000 },
      { label: '۱۰۰ گرم', amount: 100, unit: 'گرم', weightGrams: 130, price: 165000 },
      { label: '۲۵۰ گرم', amount: 250, unit: 'گرم', weightGrams: 290, price: 390000 },
      { label: '۵۰۰ گرم', amount: 500, unit: 'گرم', weightGrams: 560, price: 740000 },
    ],
  },
  {
    _id: 'herb-rosewater-004',
    name: 'گلاب دوآتشه سنتی کاشان',
    description:
      'تقطیر شده از گل محمدی تازه باغ‌های قمصر در دیگ‌های مسی سنتی بدون اسانس افزوده؛ شفاف‌کننده پوست، آرامش‌بخش قلب و خوش‌عطرکننده دمنوش‌ها.',
    price: 85000,
    image: '/images/herb_rosewater_botanical_1796229459503.jpg',
    category: 'عرقیات گیاهی',
    temperament: 'گرم و تر',
    benefits: ['آرامش قلب', 'شادابی پوست', 'رفع خستگی'],
    stock: 22,
    unitType: 'لیتر',
    unitOptions: [
      { label: '۵۰۰ میلی‌لیتر', amount: 500, unit: 'میلی‌لیتر', weightGrams: 620, price: 85000 },
      { label: '۱ لیتر', amount: 1, unit: 'لیتر', weightGrams: 1150, price: 145000 },
      { label: '۲ لیتر', amount: 2, unit: 'لیتر', weightGrams: 2250, price: 275000 },
    ],
  },
  {
    _id: 'herb-chicory-005',
    name: 'عرق کاسنی و شاهتره خالص',
    description:
      'ترکیب متوازن دو عرق سرد برای پاکسازی کبد، کاهش حرارت بدن و تعدیل مزاج‌های گرم در فصول گرم سال.',
    price: 65000,
    image: '/images/herb_chicory_distillate_1796236177609.jpg',
    botanicalKey: 'chicory',
    category: 'عرقیات گیاهی',
    temperament: 'سرد و تر',
    benefits: ['پاکسازی کبد', 'کاهش حرارت بدن', 'تصفیه خون'],
    stock: 16,
    unitType: 'لیتر',
    unitOptions: [
      { label: '۵۰۰ میلی‌لیتر', amount: 500, unit: 'میلی‌لیتر', weightGrams: 620, price: 65000 },
      { label: '۱ لیتر', amount: 1, unit: 'لیتر', weightGrams: 1150, price: 112000 },
      { label: '۲ لیتر', amount: 2, unit: 'لیتر', weightGrams: 2250, price: 210000 },
    ],
  },
  {
    _id: 'herb-saffron-006',
    name: 'زعفران سرگل قائنات',
    description:
      'رشته‌های تمام‌قرمز زعفران اصیل خراسان جنوبی با عطر و رنگ‌دهی بالا؛ تقویت‌کننده روحیه، ضدافسردگی طبیعی و ادویه‌ای ارزشمند در طب ایرانی.',
    price: 115000,
    image: '/images/herb_saffron_qaenat_1796236178289.jpg',
    botanicalKey: 'saffron',
    category: 'ادویه‌جات',
    temperament: 'گرم و خشک',
    benefits: ['شادی‌بخش', 'تقویت حافظه', 'آنتی‌اکسیدان قوی'],
    stock: 11,
    unitType: 'مثقال',
    unitOptions: [
      { label: '۱ گرم', amount: 1, unit: 'گرم', weightGrams: 35, price: 115000 },
      { label: 'نیم مثقال (۲.۳ گرم)', amount: 0.5, unit: 'مثقال', weightGrams: 45, price: 225000 },
      { label: '۱ مثقال (۴.۶ گرم)', amount: 1, unit: 'مثقال', weightGrams: 60, price: 420000 },
      { label: '۲ مثقال (۹.۲ گرم)', amount: 2, unit: 'مثقال', weightGrams: 85, price: 810000 },
    ],
  },
];
