import test from 'node:test';
import assert from 'node:assert/strict';
import type { Product } from '../types/shop.ts';
import {
  evaluateMizajQuiz,
  MIZAJ_QUESTIONS,
  recommendProductsForMizaj,
} from './temperamentQuiz.ts';

const mockCatalog: Product[] = [
  {
    _id: 'p1',
    name: 'عرق کاسنی و شاهتره',
    description: 'خنک و پاکسازی کبد',
    price: 75000,
    image: '/images/chicory.jpg',
    category: 'عرقیات گیاهی',
    temperament: 'سرد و تر',
    benefits: ['پاکسازی کبد', 'کاهش حرارت بدن'],
    stock: 15,
  },
  {
    _id: 'p2',
    name: 'آویشن کوهی شیرازی',
    description: 'گرم و خشک برای تنفس',
    price: 68000,
    image: '/images/thyme.jpg',
    category: 'گیاهان دارویی',
    temperament: 'گرم و خشک',
    benefits: ['تقویت تنفس', 'بهبود هضم'],
    stock: 12,
  },
  {
    _id: 'p3',
    name: 'گل گاوزبان',
    description: 'گرم و تر آرامش‌بخش',
    price: 95000,
    image: '/images/borage.jpg',
    category: 'دمنوش‌ها',
    temperament: 'گرم و تر',
    benefits: ['کاهش استرس', 'آرام‌بخش اعصاب', 'بهبود خواب'],
    stock: 20,
  },
  {
    _id: 'p4',
    name: 'کالای ناموجود',
    description: 'نباید پیشنهاد شود',
    price: 50000,
    image: '/images/out.jpg',
    category: 'دمنوش‌ها',
    temperament: 'سرد و تر',
    benefits: ['پاکسازی کبد'],
    stock: 0,
  },
];

test('MIZAJ_QUESTIONS defines 5 complete questions with options', () => {
  assert.equal(MIZAJ_QUESTIONS.length, 5);
  for (const q of MIZAJ_QUESTIONS) {
    assert.ok(q.options.length >= 4);
  }
});

test('evaluateMizajQuiz detects all 4 Persian temperaments cleanly', () => {
  const safra = evaluateMizajQuiz({
    thermal: 't3',
    sleep: 's1',
    digestion: 'd1',
    energy: 'e1',
    goal: 'g1',
  });
  assert.equal(safra.key, 'safra');

  const dam = evaluateMizajQuiz({
    thermal: 't1',
    sleep: 's3',
    digestion: 'd2',
    energy: 'e2',
    goal: 'g4',
  });
  assert.equal(dam.key, 'dam');

  const balgham = evaluateMizajQuiz({
    thermal: 't4',
    sleep: 's2',
    digestion: 'd3',
    energy: 'e3',
    goal: 'g3',
  });
  assert.equal(balgham.key, 'balgham');

  const soda = evaluateMizajQuiz({
    thermal: 't2',
    sleep: 's4',
    digestion: 'd4',
    energy: 'e4',
    goal: 'g2',
  });
  assert.equal(soda.key, 'soda');
});

test('recommendProductsForMizaj prioritizes balancing herbs and excludes out-of-stock products', () => {
  const safraProfile = evaluateMizajQuiz({
    thermal: 't3',
    sleep: 's1',
    digestion: 'd1',
    energy: 'e1',
    goal: 'g1',
  });
  const safraRecs = recommendProductsForMizaj(safraProfile, mockCatalog, 3);
  assert.equal(safraRecs[0]._id, 'p1');
  assert.ok(safraRecs.every((p) => p.stock > 0));

  const balghamProfile = evaluateMizajQuiz({
    thermal: 't4',
    sleep: 's2',
    digestion: 'd3',
    energy: 'e3',
    goal: 'g3',
  });
  const balghamRecs = recommendProductsForMizaj(balghamProfile, mockCatalog, 3);
  assert.equal(balghamRecs[0]._id, 'p2');
});
