import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LATEST_UPDATE_VERSION,
  PROMO_HIDE_DURATION_MS,
  PROMO_V23_BANNER_URL,
  PROMO_V23_HIDE_UNTIL_KEY,
  PROMO_V24_BANNER_URL,
  PROMO_V24_HIDE_UNTIL_KEY,
  UPDATE_NOTES,
  UPDATE_SEEN_STORAGE_KEY,
  getSeenUpdateVersion,
  hasUnreadUpdates,
  hidePromoBannerForToday,
  isPromoBannerHidden,
  markUpdatesSeen,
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

test('v2.4 is latest with /promo-v24.jpg and 3 structured sections while preserving v2.3 /promo-v23.jpg history', () => {
  assert.equal(LATEST_UPDATE_VERSION, 'v2.4');
  assert.deepEqual(
    UPDATE_NOTES.map((entry) => entry.version),
    ['v2.4', 'v2.3', 'v2.2', 'v2.1']
  );

  const latest = UPDATE_NOTES[0];
  assert.equal(latest.version, 'v2.4');
  assert.equal(latest.badge, 'NEW');
  assert.equal(latest.bannerImage, PROMO_V24_BANNER_URL);
  assert.equal(latest.title, '15인 군웅 풀 보이스 & 유산 계승 · 밸런스 대개편');
  assert.deepEqual(latest.previewPortraits, [
    'yuanshao',
    'simayi',
    'shu',
    'yellow_turban',
    'luzhi',
  ]);
  assert.equal(latest.sections?.length, 3);

  const v23 = UPDATE_NOTES[1];
  assert.equal(v23.version, 'v2.3');
  assert.equal(v23.badge, undefined);
  assert.equal(v23.bannerImage, PROMO_V23_BANNER_URL);
  assert.equal(v23.jumpScenarioId, 'if_chaos');
});

test('hasUnreadUpdates re-lights NEW indicator for users who previously read v2.3 and clears on markUpdatesSeen', () => {
  const storage = createMemoryStorage();

  // Brand-new visitor sees unread indicator
  assert.equal(getSeenUpdateVersion(storage), null);
  assert.equal(hasUnreadUpdates(storage), true);

  // Returning player who had already read v2.3 also sees unread indicator for v2.4
  storage.setItem(UPDATE_SEEN_STORAGE_KEY, 'v2.3');
  assert.equal(getSeenUpdateVersion(storage), 'v2.3');
  assert.equal(hasUnreadUpdates(storage), true);

  // Opening UpdatesModal marks v2.4 as seen
  markUpdatesSeen(storage);
  assert.equal(getSeenUpdateVersion(storage), 'v2.4');
  assert.equal(hasUnreadUpdates(storage), false);
});

test('isPromoBannerHidden and hidePromoBannerForToday use ddalkkak_hide_promo_v24_until and do not suppress v2.4 when v2.3 was hidden', () => {
  const storage = createMemoryStorage();
  const baseNow = 1_700_000_000_000;

  // Fresh visit: v2.4 popup is shown
  assert.equal(isPromoBannerHidden(baseNow, storage), false);

  // Returning user who had hidden v2.3 still sees the new v2.4 popup
  storage.setItem(PROMO_V23_HIDE_UNTIL_KEY, String(baseNow + PROMO_HIDE_DURATION_MS));
  assert.equal(isPromoBannerHidden(baseNow, storage), false);

  // Clicking "오늘 하루 보지 않기" stores 24h expiry under exact v2.4 key
  const until = hidePromoBannerForToday(baseNow, storage);
  assert.equal(until, baseNow + PROMO_HIDE_DURATION_MS);
  assert.equal(storage.raw.get(PROMO_V24_HIDE_UNTIL_KEY), String(until));

  // Hidden immediately and 23h 59m later
  assert.equal(isPromoBannerHidden(baseNow + 1000, storage), true);
  assert.equal(isPromoBannerHidden(baseNow + PROMO_HIDE_DURATION_MS - 1, storage), true);

  // Shown again once 24h has elapsed
  assert.equal(isPromoBannerHidden(baseNow + PROMO_HIDE_DURATION_MS, storage), false);
  assert.equal(isPromoBannerHidden(baseNow + PROMO_HIDE_DURATION_MS + 60_000, storage), false);

  // Corrupt values safely default to visible
  storage.setItem(PROMO_V24_HIDE_UNTIL_KEY, 'not-a-timestamp');
  assert.equal(isPromoBannerHidden(baseNow, storage), false);
});
