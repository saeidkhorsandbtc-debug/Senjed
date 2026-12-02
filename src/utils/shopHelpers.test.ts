import test from 'node:test';
import assert from 'node:assert/strict';
import type { Product, ProductUnitOption } from '../types/shop.ts';
import {
  addToCartState,
  buildCartItemKey,
  calculateCartTotals,
  formatWeight,
  syncCartWithProducts,
  updateCartQtyState,
} from './shopHelpers.ts';

const opt50g: ProductUnitOption = {
  label: '۵۰ گرم',
  amount: 50,
  unit: 'گرم',
  weightGrams: 50,
  price: 55000,
};

const opt250g: ProductUnitOption = {
  label: '۲۵۰ گرم',
  amount: 250,
  unit: 'گرم',
  weightGrams: 250,
  price: 225000,
};

const sampleHerb: Product = {
  _id: 'herb-1',
  name: 'گل بابونه شیرازی',
  description: 'بابونه کوهی',
  price: 55000,
  image: '/images/chamomile.jpg',
  category: 'دمنوش‌ها',
  temperament: 'گرم و خشک',
  benefits: ['آرام‌بخش'],
  stock: 3,
  unitType: 'گرم',
  unitOptions: [opt50g, opt250g],
};

test('addToCartState separates unit options and enforces aggregate product stock', () => {
  let cart = addToCartState([], sampleHerb, opt50g, 2);
  assert.equal(cart.length, 1);
  assert.equal(cart[0].key, buildCartItemKey('herb-1', '۵۰ گرم'));
  assert.equal(cart[0].quantity, 2);

  // فقط ۱ واحد از موجودی کل محصول باقی مانده است؛ افزودن ۲ عدد از بسته ۲۵۰ گرمی باید به ۱ عدد محدود شود
  cart = addToCartState(cart, sampleHerb, opt250g, 2);
  assert.equal(cart.length, 2);
  assert.equal(cart[1].selectedOption.label, '۲۵۰ گرم');
  assert.equal(cart[1].quantity, 1);

  // ظرفیت پر شده است
  cart = addToCartState(cart, sampleHerb, opt50g, 1);
  assert.equal(cart[0].quantity, 2);
  assert.equal(cart[1].quantity, 1);
});

test('updateCartQtyState updates by cart key and removes item at zero', () => {
  const initial = addToCartState([], sampleHerb, opt250g, 2);
  const key = initial[0].key;

  const updated = updateCartQtyState(initial, key, 1);
  assert.equal(updated.length, 1);
  assert.equal(updated[0].quantity, 1);

  const removed = updateCartQtyState(updated, key, 0);
  assert.equal(removed.length, 0);
});

test('calculateCartTotals computes subtotal, weight, and Postex custom shipping fee', () => {
  let cart = addToCartState([], sampleHerb, opt50g, 1);
  cart = addToCartState(cart, sampleHerb, opt250g, 2);

  const withPostex = calculateCartTotals(cart, 78500);
  assert.equal(withPostex.totalCount, 3);
  assert.equal(withPostex.subtotal, 55000 + 225000 * 2);
  assert.equal(withPostex.totalWeightGrams, 50 + 250 * 2);
  assert.equal(withPostex.shippingFee, 78500);
  assert.equal(withPostex.grandTotal, 505000 + 78500);

  const emptyTotals = calculateCartTotals([], 78500);
  assert.equal(emptyTotals.shippingFee, 0);
  assert.equal(emptyTotals.grandTotal, 0);
});

test('syncCartWithProducts updates selected option price when catalog changes', () => {
  const initial = addToCartState([], sampleHerb, opt250g, 1);
  const updatedCatalog: Product[] = [
    {
      ...sampleHerb,
      unitOptions: [opt50g, { ...opt250g, price: 240000 }],
    },
  ];
  const synced = syncCartWithProducts(initial, updatedCatalog);
  assert.equal(synced.length, 1);
  assert.equal(synced[0].selectedOption.price, 240000);
});

test('formatWeight formats grams and kilograms in Persian locale', () => {
  assert.ok(formatWeight(250).includes('گرم'));
  assert.ok(formatWeight(1250).includes('کیلوگرم'));
});
