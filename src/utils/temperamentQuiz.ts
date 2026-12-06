import type { Product } from '../types/shop.ts';

export type MizajKey = 'safra' | 'dam' | 'balgham' | 'soda';

export interface QuizOption {
  id: string;
  label: string;
  scores: Partial<Record<MizajKey, number>>;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: QuizOption[];
}

export interface MizajProfile {
  key: MizajKey;
  title: string;
  temperamentLabel: string;
  summary: string;
  dailyAdvice: string;
  balancingTemperaments: string[];
  preferredBenefits: string[];
}

export const MIZAJ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'thermal',
    prompt: '۱. واکنش بدن شما به دمای محیط چگونه است؟',
    options: [
      {
        id: 't1',
        label: 'معمولاً احساس گرما می‌کنم و هوای خنک را ترجیح می‌دهم',
        scores: { safra: 2, dam: 2 },
      },
      {
        id: 't2',
        label: 'دست و پاهایم زود سرد می‌شود و گرما برایم مطبوع‌تر است',
        scores: { balgham: 2, soda: 2 },
      },
      {
        id: 't3',
        label: 'در گرما سریع کلافه می‌شوم و پوستم خشک می‌شود',
        scores: { safra: 3 },
      },
      {
        id: 't4',
        label: 'در هوای سرد و مرطوب احساس سنگینی و کسالت می‌کنم',
        scores: { balgham: 3 },
      },
    ],
  },
  {
    id: 'sleep',
    prompt: '۲. کیفیت خواب شبانه شما بیشتر به کدام الگو نزدیک است؟',
    options: [
      {
        id: 's1',
        label: 'خواب سبک و گاهی همراه با بی‌قراری یا بیدارشدن‌های مکرر',
        scores: { safra: 2, soda: 2 },
      },
      {
        id: 's2',
        label: 'خواب سنگین و طولانی، با احساس خواب‌آلودگی صبحگاهی',
        scores: { balgham: 3 },
      },
      {
        id: 's3',
        label: 'معمولاً سریع به خواب می‌روم و خوابم عمیق و راحت است',
        scores: { dam: 3 },
      },
      {
        id: 's4',
        label: 'افکار زیاد پیش از خواب مانع استراحت عمیقم می‌شود',
        scores: { soda: 3 },
      },
    ],
  },
  {
    id: 'digestion',
    prompt: '۳. وضعیت گوارش و اشتهای روزانه شما چگونه است؟',
    options: [
      {
        id: 'd1',
        label: 'هضم سریع دارم اما گاهی احساس تشنگی یا تلخی دهان می‌کنم',
        scores: { safra: 3 },
      },
      {
        id: 'd2',
        label: 'اشتهای خوب و قوی دارم و به غذاهای متنوع علاقه‌مندم',
        scores: { dam: 3 },
      },
      {
        id: 'd3',
        label: 'پس از خوردن لبنیات یا غذاهای سرد دچار نفخ و سنگینی می‌شوم',
        scores: { balgham: 3 },
      },
      {
        id: 'd4',
        label: 'اشتهای نامنظم دارم و معده‌ام با استرس سریع واکنش نشان می‌دهد',
        scores: { soda: 3 },
      },
    ],
  },
  {
    id: 'energy',
    prompt: '۴. سطح انرژی و حال روحی غالب شما در طول هفته چیست؟',
    options: [
      {
        id: 'e1',
        label: 'پرتحرک، سریع و گاهی زودعصبانی یا کم‌حوصله',
        scores: { safra: 3 },
      },
      {
        id: 'e2',
        label: 'خوش‌اخلاق، اجتماعی و دارای انرژی متعادل و رو به بالا',
        scores: { dam: 3 },
      },
      {
        id: 'e3',
        label: 'آرام، صبور، اما گاهی دچار کم‌انرژی‌شدن و کندی',
        scores: { balgham: 3 },
      },
      {
        id: 'e4',
        label: 'دقیق، تحلیل‌گر، اما مستعد تنش ذهنی و خستگی اعصاب',
        scores: { soda: 3 },
      },
    ],
  },
  {
    id: 'goal',
    prompt: '۵. مهم‌ترین هدف فعلی شما از انتخاب گیاهان دارویی چیست؟',
    options: [
      {
        id: 'g1',
        label: 'کاهش حرارت بدن، پاکسازی کبد و ایجاد خنکی درونی',
        scores: { safra: 2, dam: 1 },
      },
      {
        id: 'g2',
        label: 'آرامش اعصاب، کاهش تنش روزانه و خواب شبانه عمیق',
        scores: { soda: 2, dam: 1 },
      },
      {
        id: 'g3',
        label: 'تقویت سیستم تنفسی، رفع سردی معده و افزایش گرمی و انرژی',
        scores: { balgham: 2 },
      },
      {
        id: 'g4',
        label: 'افزایش نشاط روزانه، تمرکز ذهنی و شادابی پوست',
        scores: { dam: 2, soda: 1 },
      },
    ],
  },
];

export const MIZAJ_PROFILES: Record<MizajKey, MizajProfile> = {
  safra: {
    key: 'safra',
    title: 'مزاج صفراوی',
    temperamentLabel: 'گرم و خشک',
    summary:
      'بدن شما دارای گرمی و خشکی غالب است؛ عرقیات خنک و گیاهان ملایم به تعدیل حرارت درونی، پاکسازی کبد و آرامش ذهنی شما کمک می‌کنند.',
    dailyAdvice:
      'از مصرف مداوم ادویه‌های بسیار تند بپرهیزید و روزانه نوشیدنی‌های خنک طبیعی مانند عرق کاسنی و شاهتره یا گلاب رقیق‌شده را در برنامه قرار دهید.',
    balancingTemperaments: ['سرد و تر', 'سرد', 'گرم و تر', 'معتدل'],
    preferredBenefits: ['پاکسازی کبد', 'کاهش حرارت بدن', 'آرامش قلب'],
  },
  dam: {
    key: 'dam',
    title: 'مزاج دموی',
    temperamentLabel: 'گرم و تر',
    summary:
      'شما از نشاط و بنیه طبیعی بالایی برخوردارید؛ گیاهان پاکسازی‌کننده خون و دمنوش‌های متعادل‌کننده گرمی، شادابی و تعادل بدن شما را حفظ می‌کنند.',
    dailyAdvice:
      'مصرف میوه‌ها و عرقیات معتدل تا خنک به همراه دمنوش‌های آرام‌بخش عصرگاهی بهترین همراه سبک زندگی شماست.',
    balancingTemperaments: ['سرد و تر', 'سرد و خشک', 'معتدل', 'گرم و تر'],
    preferredBenefits: ['تصفیه خون', 'آرامش قلب', 'پاکسازی کبد'],
  },
  balgham: {
    key: 'balgham',
    title: 'مزاج بلغمی',
    temperamentLabel: 'سرد و تر',
    summary:
      'بدن شما به گیاهان گرم و خشک نیاز دارد تا سردی معده و سنگینی روزانه برطرف شود و سطح انرژی و ایمنی تنفسی شما تقویت گردد.',
    dailyAdvice:
      'دمنوش‌های گرم مانند آویشن شیرازی، بابونه و زعفران را به‌ویژه پس از وعده‌های غذایی و در فصول خنک در برنامه روزانه بگنجانید.',
    balancingTemperaments: ['گرم و خشک', 'گرم'],
    preferredBenefits: ['تقویت تنفس', 'بهبود هضم', 'شادی‌بخش'],
  },
  soda: {
    key: 'soda',
    title: 'مزاج سوداوی',
    temperamentLabel: 'سرد و خشک',
    summary:
      'گیاهان گرم و تر با طبع لطیف و آرام‌بخش، بهترین مصلح برای کاهش تنش عصبی، بهبود کیفیت خواب و ایجاد نشاط در مزاج سوداوی هستند.',
    dailyAdvice:
      'نوشیدن منظم دمنوش گل‌گاوزبان، گلاب سنتی و بابونه پیش از خواب به آرامش ذهن و رفع خشکی بدن کمک چشمگیری می‌کند.',
    balancingTemperaments: ['گرم و تر', 'گرم و خشک'],
    preferredBenefits: ['کاهش استرس', 'آرام‌بخش اعصاب', 'نشاط‌آور', 'بهبود خواب'],
  },
};

export function evaluateMizajQuiz(
  answers: Record<string, string>
): MizajProfile {
  const totals: Record<MizajKey, number> = {
    safra: 0,
    dam: 0,
    balgham: 0,
    soda: 0,
  };

  for (const question of MIZAJ_QUESTIONS) {
    const selectedId = answers[question.id];
    const opt = question.options.find((o) => o.id === selectedId);
    if (!opt) continue;
    for (const key of Object.keys(opt.scores) as MizajKey[]) {
      totals[key] += opt.scores[key] || 0;
    }
  }

  let winner: MizajKey = 'soda';
  let highest = -1;
  for (const key of ['safra', 'dam', 'balgham', 'soda'] as MizajKey[]) {
    if (totals[key] > highest) {
      highest = totals[key];
      winner = key;
    }
  }

  return MIZAJ_PROFILES[winner];
}

export function recommendProductsForMizaj(
  profile: MizajProfile,
  catalog: Product[],
  limit = 3
): Product[] {
  const available = catalog.filter((p) => p.stock > 0);
  const scored = available.map((product) => {
    let score = 0;
    const tempIdx = profile.balancingTemperaments.indexOf(product.temperament);
    if (tempIdx !== -1) {
      score += 10 - tempIdx * 2;
    }
    for (const benefit of product.benefits) {
      if (
        profile.preferredBenefits.some((pref) =>
          benefit.includes(pref) || pref.includes(benefit)
        )
      ) {
        score += 4;
      }
    }
    return { product, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.product);
}
