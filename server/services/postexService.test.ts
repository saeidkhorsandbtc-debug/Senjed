import test from 'node:test';
import assert from 'node:assert/strict';
import { findIranCityByCode } from '../data/iranCities.ts';
import {
  computePostexTariffQuotes,
  getPostexShippingQuotes,
  resolveShippingZone,
} from './postexService.ts';

test('resolveShippingZone distinguishes same-city, adjacent, and national routes', () => {
  const tehran = findIranCityByCode(1)!;
  const karaj = findIranCityByCode(26)!;
  const isfahan = findIranCityByCode(180)!;

  assert.equal(resolveShippingZone(tehran, tehran), 'same-city');
  assert.equal(resolveShippingZone(tehran, karaj), 'adjacent');
  assert.equal(resolveShippingZone(tehran, isfahan), 'national');
});

test('computePostexTariffQuotes increases fee with distance and parcel weight', () => {
  const tehran = findIranCityByCode(1)!;
  const shiraz = findIranCityByCode(71)!;

  const lightTehran = computePostexTariffQuotes({
    origin: tehran,
    destination: tehran,
    weightGrams: 200,
    parcelValueToman: 100000,
  });
  const heavyTehran = computePostexTariffQuotes({
    origin: tehran,
    destination: tehran,
    weightGrams: 2500,
    parcelValueToman: 100000,
  });
  const lightShiraz = computePostexTariffQuotes({
    origin: tehran,
    destination: shiraz,
    weightGrams: 200,
    parcelValueToman: 100000,
  });

  assert.equal(lightTehran.length, 3);
  assert.ok(heavyTehran[0].priceToman > lightTehran[0].priceToman);
  assert.ok(lightShiraz[0].priceToman > lightTehran[0].priceToman);
  assert.ok(lightShiraz[1].priceToman > lightShiraz[0].priceToman);
});

test('getPostexShippingQuotes rejects invalid destination city code', async () => {
  await assert.rejects(
    () =>
      getPostexShippingQuotes({
        destinationCityCode: 999999,
        weightGrams: 500,
      }),
    /شهر مقصد/
  );
});
