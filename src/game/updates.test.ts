import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  LATEST_UPDATE_VERSION,
  PROMO_HIDE_DURATION_MS,
  PROMO_V23_BANNER_URL,
  PROMO_V23_HIDE_UNTIL_KEY,
  PROMO_V24_BANNER_URL,
  PROMO_V24_HIDE_UNTIL_KEY,
  PROMO_V25_HIDE_UNTIL_KEY,
  UPDATE_NOTES,
  UPDATE_SEEN_STORAGE_KEY,
  UPDATE_V25_BANNER_URL,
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

test('v2.5 is latest with optimized /update-v25-banner.jpg (<= 350KB) and 3 structured sections while preserving v2.4 and v2.3 history', () => {
  assert.equal(LATEST_UPDATE_VERSION, 'v2.5');
  assert.equal(UPDATE_V25_BANNER_URL, '/update-v25-banner.jpg');
  assert.equal(PROMO_V24_BANNER_URL, '/promo-v24.jpg');

  const bannerDiskPath = path.resolve(process.cwd(), 'public/update-v25-banner.jpg');
  assert.equal(fs.existsSync(bannerDiskPath), true);
  const bannerStat = fs.statSync(bannerDiskPath);
  assert.ok(
    bannerStat.size > 50_000 && bannerStat.size <= 350 * 1024,
    `update-v25-banner.jpg must be <= 350KB, got ${bannerStat.size} bytes`
  );

  assert.deepEqual(
    UPDATE_NOTES.map((entry) => entry.version),
    ['v2.5', 'v2.4', 'v2.3', 'v2.2', 'v2.1']
  );

  const latest = UPDATE_NOTES[0];
  assert.equal(latest.version, 'v2.5');
  assert.equal(latest.badge, 'NEW');
  assert.equal(latest.bannerImage, UPDATE_V25_BANNER_URL);
  assert.equal(
    latest.title,
    'v2.5 연말 결산 업데이트 — 손책 파죽지세 · 삼국 도감 · 2027 새 시즌'
  );
  assert.deepEqual(latest.previewPortraits, ['sunce', 'sunjian', 'yuanshao']);
  assert.equal(latest.sections?.length, 3);
  assert.equal(latest.jumpScenarioId, 'warlords_195');

  const v24 = UPDATE_NOTES[1];
  assert.equal(v24.version, 'v2.4');
  assert.equal(v24.badge, undefined);
  assert.equal(v24.bannerImage, PROMO_V24_BANNER_URL);
  assert.equal(
    fs.existsSync(path.resolve(process.cwd(), 'public/promo-v24.jpg')),
    true
  );
  assert.equal(v24.sections?.length, 3);

  const v23 = UPDATE_NOTES[2];
  assert.equal(v23.version, 'v2.3');
  assert.equal(v23.badge, undefined);
  assert.equal(v23.bannerImage, PROMO_V23_BANNER_URL);
  assert.equal(v23.jumpScenarioId, 'if_chaos');
});

test('hasUnreadUpdates re-lights NEW indicator for users who previously read v2.4 and clears on markUpdatesSeen', () => {
  const storage = createMemoryStorage();

  // Brand-new visitor sees unread indicator
  assert.equal(getSeenUpdateVersion(storage), null);
  assert.equal(hasUnreadUpdates(storage), true);

  // Returning player who had already read v2.4 also sees unread indicator for v2.5
  storage.setItem(UPDATE_SEEN_STORAGE_KEY, 'v2.4');
  assert.equal(getSeenUpdateVersion(storage), 'v2.4');
  assert.equal(hasUnreadUpdates(storage), true);

  // Opening UpdatesModal marks v2.5 as seen
  markUpdatesSeen(storage);
  assert.equal(getSeenUpdateVersion(storage), 'v2.5');
  assert.equal(hasUnreadUpdates(storage), false);
});

test('isPromoBannerHidden and hidePromoBannerForToday use ddalkkak_hide_promo_v25_until and do not suppress v2.5 when v2.3/v2.4 were hidden', () => {
  const storage = createMemoryStorage();
  const baseNow = 1_700_000_000_000;

  // Fresh visit: v2.5 popup is shown
  assert.equal(isPromoBannerHidden(baseNow, storage), false);

  // Returning user who had hidden v2.3 or v2.4 still sees the new v2.5 popup
  storage.setItem(PROMO_V23_HIDE_UNTIL_KEY, String(baseNow + PROMO_HIDE_DURATION_MS));
  storage.setItem(PROMO_V24_HIDE_UNTIL_KEY, String(baseNow + PROMO_HIDE_DURATION_MS));
  assert.equal(isPromoBannerHidden(baseNow, storage), false);

  // Clicking "오늘 하루 보지 않기" stores 24h expiry under exact v2.5 key
  const until = hidePromoBannerForToday(baseNow, storage);
  assert.equal(until, baseNow + PROMO_HIDE_DURATION_MS);
  assert.equal(storage.raw.get(PROMO_V25_HIDE_UNTIL_KEY), String(until));

  // Hidden immediately and 23h 59m later
  assert.equal(isPromoBannerHidden(baseNow + 1000, storage), true);
  assert.equal(isPromoBannerHidden(baseNow + PROMO_HIDE_DURATION_MS - 1, storage), true);

  // Shown again once 24h has elapsed
  assert.equal(isPromoBannerHidden(baseNow + PROMO_HIDE_DURATION_MS, storage), false);
  assert.equal(isPromoBannerHidden(baseNow + PROMO_HIDE_DURATION_MS + 60_000, storage), false);

  // Corrupt values safely default to visible
  storage.setItem(PROMO_V25_HIDE_UNTIL_KEY, 'not-a-timestamp');
  assert.equal(isPromoBannerHidden(baseNow, storage), false);
});
