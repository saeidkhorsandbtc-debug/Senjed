export interface ProductUnitOption {
  label: string;
  amount: number;
  unit: string;
  weightGrams: number;
  price: number;
}

export interface ProductBrewingGuide {
  waterTempC: number;
  steepMinutes: string;
  dosage: string;
  bestTime: string;
  pairingTip: string;
}

export interface ProductScientificProfile {
  botanicalName: string;
  origin: string;
  activeCompounds: string[];
  precautions: string;
}

export type TherapeuticCollection =
  | 'آرامش و خواب'
  | 'تنفس و ایمنی'
  | 'پاکسازی و کبد'
  | 'نشاط و انرژی';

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
  therapeuticCollection: TherapeuticCollection;
  brewingGuide: ProductBrewingGuide;
  scientificProfile: ProductScientificProfile;
  averageRating: number;
  reviewCount: number;
}

export interface SeedReviewRecord {
  _id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: string;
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
    therapeuticCollection: 'آرامش و خواب',
    brewingGuide: {
      waterTempC: 88,
      steepMinutes: '۷ تا ۱۰ دقیقه با درپوش قوری',
      dosage: '۱ قاشق غذاخوری سرپر برای هر لیوان (۲۵۰ میلی‌لیتر)',
      bestTime: '۴۵ دقیقه پیش از خواب یا پس از شام سبک',
      pairingTip: 'با چند قطره عسل گون و یک برگ بهارنارنج عطر و اثر آرام‌بخش آن دوچندان می‌شود.',
    },
    scientificProfile: {
      botanicalName: 'Matricaria chamomilla',
      origin: 'ارتفاعات فارس و دشت‌های اطراف شیراز',
      activeCompounds: ['آپیژنین', 'بیزابولول', 'کامازولن', 'فلاونوئیدهای طبیعی'],
      precautions: 'در افراد دارای حساسیت شدید به خانواده کاسنی و در سه‌ماهه اول بارداری با مشورت پزشک مصرف شود.',
    },
    averageRating: 4.9,
    reviewCount: 2,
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
    therapeuticCollection: 'تنفس و ایمنی',
    brewingGuide: {
      waterTempC: 92,
      steepMinutes: '۸ تا ۱۲ دقیقه با حرارت غیرمستقیم',
      dosage: '۱ قاشق مرباخوری برای هر فنجان',
      bestTime: 'عصرها یا پس از وعده‌های غذایی سنگین',
      pairingTip: 'ترکیب آویشن با کمی آب لیموترش تازه و عسل برای روزهای سرد فوق‌العاده است.',
    },
    scientificProfile: {
      botanicalName: 'Zataria multiflora',
      origin: 'دامنه‌های زاگرس جنوبی و کوهستان‌های فارس',
      activeCompounds: ['تیمول', 'کارواکرول', 'لینالول', 'رزمارینیک اسید'],
      precautions: 'مصرف زیاد در دوران بارداری و برای افراد مبتلا به فشار خون کنترل‌نشده توصیه نمی‌شود.',
    },
    averageRating: 4.8,
    reviewCount: 2,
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
    therapeuticCollection: 'آرامش و خواب',
    brewingGuide: {
      waterTempC: 90,
      steepMinutes: '۱۲ تا ۱۵ دقیقه روی بخار کتری',
      dosage: '۲ قاشق غذاخوری گل‌گاوزبان + نصف لیمو عمانی سوراخ‌شده',
      bestTime: 'عصر و شب جهت رفع خستگی عصبی روزانه',
      pairingTip: 'افزودن یک شاخه نبات زعفرانی یا دو برگ سنبل‌الطیب طبع آن را کامل‌تر می‌کند.',
    },
    scientificProfile: {
      botanicalName: 'Echium amoenum',
      origin: 'مزارع کوهپایه‌ای اشکور گیلان و قزوین',
      activeCompounds: ['آنتوسیانین‌ها', 'گاما-لینولنیک اسید', 'موسیلاژ گیاهی', 'اسید رزمارینیک'],
      precautions: 'به دلیل تأثیر ملایم بر فشار خون، افراد دارای فشار خون بالا حتماً همراه با لیمو عمانی و در حد اعتدال مصرف کنند.',
    },
    averageRating: 5.0,
    reviewCount: 2,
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
    therapeuticCollection: 'نشاط و انرژی',
    brewingGuide: {
      waterTempC: 25,
      steepMinutes: 'آماده مصرف (نیاز به جوشاندن ندارد)',
      dosage: 'نصف استکان رقیق‌شده در آب خنک یا ۲ قاشق در دمنوش گرم',
      bestTime: 'صبحگاه برای نشاط یا شبانگاه همراه با عرق بیدمشک',
      pairingTip: 'در شربت زعفران، دمنوش بابونه و به‌عنوان تونر طبیعی پوست قابل استفاده است.',
    },
    scientificProfile: {
      botanicalName: 'Rosa damascena',
      origin: 'باغ‌های گل محمدی قمصر و نیاسر کاشان',
      activeCompounds: ['سیترونلول', 'ژرانیول', 'نرول', 'ترکیبات فنولی آنتی‌اکسیدان'],
      precautions: 'در ظرف شیشه‌ای تیره و دور از نور مستقیم خورشید نگهداری شود تا عطر طبیعی آن حفظ گردد.',
    },
    averageRating: 4.9,
    reviewCount: 1,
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
    therapeuticCollection: 'پاکسازی و کبد',
    brewingGuide: {
      waterTempC: 18,
      steepMinutes: 'آماده مصرف به صورت خنک یا ولرم',
      dosage: 'یک استکان (حدود ۱۰۰ میلی‌لیتر) پیش از وعده ناهار',
      bestTime: 'ناشتا یا نیم ساعت پیش از ناهار در روزهای گرم',
      pairingTip: 'برای افراد با طبع سرد، افزودن یک قاشق چای‌خوری عسل یا خاکشیر تعادل طبع ایجاد می‌کند.',
    },
    scientificProfile: {
      botanicalName: 'Cichorium intybus & Fumaria officinalis',
      origin: 'تقطیر سنتی کاشان از گیاهان تازه صحرایی',
      activeCompounds: ['اینولین', 'سسکوئی‌ترپن لاکتون‌ها', 'فومارین', 'فلاونوئیدهای صفرابر'],
      precautions: 'افراد دارای طبع بسیار سرد و افت فشار خون در مصرف روزانه زیاده‌روی نکنند.',
    },
    averageRating: 4.7,
    reviewCount: 1,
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
    therapeuticCollection: 'نشاط و انرژی',
    brewingGuide: {
      waterTempC: 85,
      steepMinutes: '۱۵ دقیقه روی بخار ملایم (یا دم‌کردن با تکه‌های یخ)',
      dosage: '۱۰ تا ۱۵ رشته ساییده‌شده برای هر قوری دو نفره',
      bestTime: 'صبح یا نیمروز جهت افزایش تمرکز و نشاط روحی',
      pairingTip: 'ساییدن زعفران با یک حبه قند یا نبات در هاون برنجی رنگ‌دهی کروسین را به حداکثر می‌رساند.',
    },
    scientificProfile: {
      botanicalName: 'Crocus sativus',
      origin: 'مزارع سنتی قائنات در استان خراسان جنوبی',
      activeCompounds: ['کروسین (رنگ‌دهنده)', 'سافرانال (عطر)', 'پیکروکروسین (طعم)'],
      precautions: 'در دوران بارداری به‌ویژه سه‌ماهه اول از مصرف دوزهای درمانی زعفران خودداری شود.',
    },
    averageRating: 5.0,
    reviewCount: 1,
  },
];

export const INITIAL_REVIEWS: SeedReviewRecord[] = [
  {
    _id: 'rev-seed-1',
    productId: 'herb-chamomile-001',
    userId: 'seed-user-1',
    userName: 'فرزانه نادری',
    rating: 5,
    comment: 'گل‌ها کاملاً درسته و بدون ساقه اضافی بودند. عطر بابونه هنگام دم‌کشیدن فضای خانه را پر می‌کند و خواب شبم خیلی آرام‌تر شده.',
    createdAt: '2026-10-12T10:15:00.000Z',
  },
  {
    _id: 'rev-seed-2',
    productId: 'herb-chamomile-001',
    userId: 'seed-user-2',
    userName: 'امیرحسین کاظمی',
    rating: 5,
    comment: 'بسته ۲۵۰ گرمی با بسته‌بندی محکم و ارسال سریع پستکس به اصفهان رسید. کیفیتش از عطاری‌های محلی به مراتب بهتر بود.',
    createdAt: '2026-10-20T14:30:00.000Z',
  },
  {
    _id: 'rev-seed-3',
    productId: 'herb-thyme-002',
    userId: 'seed-user-3',
    userName: 'مهشید رضوانی',
    rating: 5,
    comment: 'عطر تند و واقعی آویشن کوهی شیراز را دارد. برای سرماخوردگی و گلودرد پاییزی عالی جواب داد.',
    createdAt: '2026-10-18T09:00:00.000Z',
  },
  {
    _id: 'rev-seed-4',
    productId: 'herb-thyme-002',
    userId: 'seed-user-4',
    userName: 'سعید محمدی',
    rating: 5,
    comment: 'بسیار تمیز و بدون خاک و خاشاک بود. برای دمنوش بعد از غذا واقعاً سبک‌کننده است.',
    createdAt: '2026-10-25T16:45:00.000Z',
  },
  {
    _id: 'rev-seed-5',
    productId: 'herb-borage-003',
    userId: 'seed-user-5',
    userName: 'نرگس توکلی',
    rating: 5,
    comment: 'رنگ بنفش عمیق گل‌ها نشان از تازگی برداشت امسال دارد. همراه با لیمو عمانی طعم بی‌نظیری می‌گیرد.',
    createdAt: '2026-10-22T18:20:00.000Z',
  },
  {
    _id: 'rev-seed-6',
    productId: 'herb-borage-003',
    userId: 'seed-user-6',
    userName: 'بهرام شریفی',
    rating: 5,
    comment: 'از وقتی عصرها یک فنجان می‌نوشم استرس کاری خیلی کمتر شده. بسته‌بندی هم بسیار شکیل بود.',
    createdAt: '2026-11-01T11:10:00.000Z',
  },
  {
    _id: 'rev-seed-7',
    productId: 'herb-rosewater-004',
    userId: 'seed-user-7',
    userName: 'مریم جلالی',
    rating: 5,
    comment: 'بوی گلاب کاملاً اصیل و بدون تلخی اسانس است. برای شربت و دمنوش عالیه.',
    createdAt: '2026-11-03T08:40:00.000Z',
  },
  {
    _id: 'rev-seed-8',
    productId: 'herb-chicory-005',
    userId: 'seed-user-8',
    userName: 'حسین مرادی',
    rating: 5,
    comment: 'خنک و گوارا؛ برای گرمی مزاج خیلی زود تأثیرش را حس کردم و بدون رسوب بود.',
    createdAt: '2026-11-05T13:15:00.000Z',
  },
  {
    _id: 'rev-seed-9',
    productId: 'herb-saffron-006',
    userId: 'seed-user-9',
    userName: 'الهام سلیمانی',
    rating: 5,
    comment: 'رشته‌ها یکدست و خوش‌رنگ؛ مقدار کمش هم عطر و رنگ فوق‌العاده‌ای می‌دهد.',
    createdAt: '2026-11-08T17:00:00.000Z',
  },
];
