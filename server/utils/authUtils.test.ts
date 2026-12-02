import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateOrderAmounts,
  hashPassword,
  normalizeDigits,
  parseIdentifier,
  parseLoginIdentifier,
  signAuthToken,
  verifyAuthToken,
  verifyPassword,
} from './authUtils.ts';

test('normalizeDigits converts Persian and Arabic numerals to ASCII digits', () => {
  assert.equal(normalizeDigits('۰۹۱۲۳۴۵۶۷۸۹'), '09123456789');
  assert.equal(normalizeDigits('٠٩١٢٣٤٥٦٧٨٩'), '09123456789');
});

test('parseIdentifier accepts valid emails and Iranian/international phone numbers', () => {
  assert.deepEqual(parseIdentifier('  User.Test@Example.COM '), {
    valid: true,
    type: 'email',
    email: 'user.test@example.com',
  });

  assert.deepEqual(parseIdentifier('۰۹۱۲-۳۴۵-۶۷۸۹'), {
    valid: true,
    type: 'phone',
    phone: '09123456789',
  });

  assert.deepEqual(parseIdentifier('+989121112233'), {
    valid: true,
    type: 'phone',
    phone: '09121112233',
  });

  assert.deepEqual(parseIdentifier('00989351112233'), {
    valid: true,
    type: 'phone',
    phone: '09351112233',
  });

  assert.equal(parseIdentifier('').valid, false);
  assert.equal(parseIdentifier('invalid-email@').valid, false);
  assert.equal(parseIdentifier('12345').valid, false);
});

test('parseLoginIdentifier supports admin username as well as email and phone', () => {
  assert.deepEqual(parseLoginIdentifier('Hakim_Admin'), {
    valid: true,
    type: 'username',
    value: 'hakim_admin',
  });

  assert.deepEqual(parseLoginIdentifier('admin@golestan.ir'), {
    valid: true,
    type: 'email',
    value: 'admin@golestan.ir',
  });

  assert.deepEqual(parseLoginIdentifier('۰۹۱۲۳۴۵۶۷۸۹'), {
    valid: true,
    type: 'phone',
    value: '09123456789',
  });

  assert.equal(parseLoginIdentifier('ab').valid, false);
  assert.equal(parseLoginIdentifier('bad user!').valid, false);
});

test('hashPassword and verifyPassword verify matching and reject wrong passwords', () => {
  const stored = hashPassword('Attari@1404');
  assert.ok(stored.includes(':'));
  assert.equal(verifyPassword('Attari@1404', stored), true);
  assert.equal(verifyPassword('WrongPass', stored), false);
  assert.equal(verifyPassword('Attari@1404', 'malformed'), false);
});

test('signAuthToken and verifyAuthToken issue, verify, and reject tampered tokens', () => {
  const token = signAuthToken({ userId: 'usr-123', role: 'admin' });
  const verified = verifyAuthToken(token);
  assert.ok(verified);
  assert.equal(verified.userId, 'usr-123');
  assert.equal(verified.role, 'admin');

  const parts = token.split('.');
  const tampered = `${parts[0]}.${parts[1]}.invalidSig`;
  assert.equal(verifyAuthToken(tampered), null);
});

test('calculateOrderAmounts calculates shipping threshold correctly', () => {
  assert.deepEqual(calculateOrderAmounts([{ price: 100000, quantity: 2 }]), {
    subtotal: 200000,
    shippingFee: 45000,
    totalAmount: 245000,
  });

  assert.deepEqual(calculateOrderAmounts([{ price: 200000, quantity: 2 }]), {
    subtotal: 400000,
    shippingFee: 0,
    totalAmount: 400000,
  });

  assert.deepEqual(calculateOrderAmounts([]), {
    subtotal: 0,
    shippingFee: 0,
    totalAmount: 0,
  });
});
