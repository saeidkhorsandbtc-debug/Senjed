import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCustomBlendPricing,
  escapeCsvCell,
  resolveDominantTemperament,
} from './blendPricing.ts';
import type { BlendHerbInput } from './blendPricing.ts';

const chamomile: BlendHerbInput = {
  _id: 'herb-1',
  name: 'گل بابونه شیرازی',
  price: 55000,
  temperament: 'گرم و خشک',
  unitOptions: [
    { label: '۵۰ گرم', amount: 50, unit: 'گرم', weightGrams: 50, price: 55000 },
    { label: '۱۰۰ گرم', amount: 100, unit: 'گرم', weightGrams: 100, price: 100000 },
  ],
};

const borage: BlendHerbInput = {
  _id: 'herb-2',
  name: 'گل گاوزبان کوهی',
  price: 95000,
  temperament: 'گرم و تر',
  unitOptions: [
    { label: '۵۰ گرم', amount: 50, unit: 'گرم', weightGrams: 50, price: 95000 },
    { label: '۱۰۰ گرم', amount: 100, unit: 'گرم', weightGrams: 100, price: 180000 },
  ],
};

const chicory: BlendHerbInput = {
  _id: 'herb-3',
  name: 'عرق کاسنی',
  price: 75000,
  temperament: 'سرد و تر',
  unitOptions: [
    { label: '۱۰۰ گرم', amount: 100, unit: 'گرم', weightGrams: 100, price: 80000 },
  ],
};

test('calculateCustomBlendPricing applies 10% bundle discount and scales by weight', () => {
  const result = calculateCustomBlendPricing([chamomile, borage], 200);
  // 100g chamomile (100,000) + 100g borage (180,000) = 280,000 original, 28,000 discount, 252,000 final
  assert.equal(result.totalWeightGrams, 200);
  assert.equal(result.parcelWeightGrams, 245);
  assert.equal(result.originalPrice, 280000);
  assert.equal(result.discountAmount, 28000);
  assert.equal(result.finalPrice, 252000);
  assert.deepEqual(result.componentNames, ['گل بابونه شیرازی', 'گل گاوزبان کوهی']);
});

test('calculateCustomBlendPricing falls back to 200g for invalid weights', () => {
  const result = calculateCustomBlendPricing([chamomile, borage], 999);
  assert.equal(result.totalWeightGrams, 200);
});

test('resolveDominantTemperament balances warm and cold herbs accurately', () => {
  assert.equal(resolveDominantTemperament(['گرم و خشک', 'گرم و خشک']), 'گرم و خشک');
  assert.equal(resolveDominantTemperament(['گرم و خشک', 'سرد و تر']), 'معتدل و متوازن');
  assert.equal(resolveDominantTemperament([chicory.temperament, 'سرد و تر']), 'سرد و تر');
});

test('escapeCsvCell neutralizes spreadsheet formula injection and escapes quotes/newlines', () => {
  assert.equal(escapeCsvCell('=SUM(A1:A5)'), `"'=SUM(A1:A5)"`);
  assert.equal(escapeCsvCell('+cmd|"/C calc"!A0'), `"'+cmd|""/C calc""!A0"`);
  assert.equal(escapeCsvCell('-100'), `"'-100"`);
  assert.equal(escapeCsvCell('@HYPERLINK("http://evil")'), `"'@HYPERLINK(""http://evil"")"`);
  assert.equal(escapeCsvCell('خط اول\nخط دوم'), '"خط اول خط دوم"');
});
