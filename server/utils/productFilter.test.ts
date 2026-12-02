import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_PRODUCTS } from '../data/seedProducts.ts';
import {
  buildMongoProductFilter,
  escapeRegex,
  filterProductsInMemory,
  validateChatMessage,
} from './productFilter.ts';

test('escapeRegex escapes special regex metacharacters safely', () => {
  assert.equal(escapeRegex('بابونه (شیراز).*+?'), 'بابونه \\(شیراز\\)\\.\\*\\+\\?');
});

test('buildMongoProductFilter builds safe filters and ignores non-string NoSQL injection objects', () => {
  const safeFilter = buildMongoProductFilter({
    category: 'دمنوش‌ها',
    temperament: 'گرم و خشک',
    search: 'بابونه',
    inStock: 'true',
  });

  assert.equal(safeFilter.category, 'دمنوش‌ها');
  assert.equal(safeFilter.temperament, 'گرم و خشک');
  assert.deepEqual(safeFilter.stock, { $gt: 0 });
  assert.ok(Array.isArray(safeFilter.$or));

  const injectionAttempt = buildMongoProductFilter({
    category: { $ne: '' },
    temperament: { $gt: '' },
    search: { $regex: '.*' },
  });

  assert.deepEqual(injectionAttempt, {});
});

test('filterProductsInMemory filters by category, temperament, and search text', () => {
  const warmTeas = filterProductsInMemory(INITIAL_PRODUCTS, {
    category: 'دمنوش‌ها',
    temperament: 'گرم و خشک',
  });
  assert.equal(warmTeas.length, 1);
  assert.equal(warmTeas[0]._id, 'herb-chamomile-001');

  const sleepSearch = filterProductsInMemory(INITIAL_PRODUCTS, {
    search: 'خواب',
  });
  assert.ok(sleepSearch.some((p) => p._id === 'herb-chamomile-001'));
});

test('validateChatMessage enforces non-empty string within length limit', () => {
  assert.deepEqual(validateChatMessage('   '), {
    valid: false,
    error: 'لطفاً سوال یا پیام خود را وارد کنید.',
  });
  assert.deepEqual(validateChatMessage({ text: 'hack' }), {
    valid: false,
    error: 'لطفاً سوال یا پیام خود را وارد کنید.',
  });
  assert.equal(validateChatMessage('ا'.repeat(1001)).valid, false);
  assert.deepEqual(validateChatMessage('  خواص بابونه چیست؟  '), {
    valid: true,
    text: 'خواص بابونه چیست؟',
  });
});
