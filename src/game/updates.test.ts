import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PROMO_HIDE_DURATION_MS,
  PROMO_V23_BANNER_URL,
  PROMO_V23_HIDE_UNTIL_KEY,
  UPDATE_NOTES,
  hidePromoBannerForToday,
  isPromoBannerHidden,
} from './updates';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    raw: map,
  };
}

test('v2.3 update note references /promo-v23.jpg and links directly to if_chaos', () => {
  const latest = UPDATE_NOTES[0];
  assert.equal(latest.version, 'v2.3');
  assert.equal(latest.bannerImage, PROMO_V23_BANNER_URL);
  assert.equal(latest.jumpScenarioId, 'if_chaos');
});

test('isPromoBannerHidden and hidePromoBannerForToday honor exact 24-hour localStorage window', () => {
  const storage = createMemoryStorage();
  const baseNow = 1_700_000_000_000;

  // Fresh visit: popup is shown
  assert.equal(isPromoBannerHidden(baseNow, storage), false);

  // Clicking "오늘 하루 보지 않기" stores 24h expiry under exact key
  const until = hidePromoBannerForToday(baseNow, storage);
  assert.equal(until, baseNow + PROMO_HIDE_DURATION_MS);
  assert.equal(storage.raw.get(PROMO_V23_HIDE_UNTIL_KEY), String(until));

  // Hidden immediately and 23h 59m later
  assert.equal(isPromoBannerHidden(baseNow + 1000, storage), true);
  assert.equal(isPromoBannerHidden(baseNow + PROMO_HIDE_DURATION_MS - 1, storage), true);

  // Shown again once 24h has elapsed
  assert.equal(isPromoBannerHidden(baseNow + PROMO_HIDE_DURATION_MS, storage), false);
  assert.equal(isPromoBannerHidden(baseNow + PROMO_HIDE_DURATION_MS + 60_000, storage), false);

  // Corrupt values safely default to visible
  storage.setItem(PROMO_V23_HIDE_UNTIL_KEY, 'not-a-timestamp');
  assert.equal(isPromoBannerHidden(baseNow, storage), false);
});
