import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACHIEVEMENT_TITLES,
  ACHIEVEMENT_TITLE_ORDER,
  CODEX_RELIC_ORDER,
  RELIC_UNLOCK_CONDITIONS,
  decodeCodexBackupCode,
  encodeCodexBackupCode,
  evaluateMatchVictoryTitles,
  getEquippedTitleId,
  getLastHofNickname,
  getUnlockedRelicCount,
  importCodexBackupCode,
  loadCodexState,
  recordRelicsUnlocked,
  recordVictoryAchievements,
  saveEquippedTitleId,
  saveLastHofNickname,
} from './codex';
import { SCENARIO_ORDER } from './scenarios';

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

test('CODEX_RELIC_ORDER covers all 15 relics with unlock hints and auto-awards 수집가 when all 15 are unlocked', () => {
  assert.equal(CODEX_RELIC_ORDER.length, 15);
  for (const relicId of CODEX_RELIC_ORDER) {
    assert.ok(RELIC_UNLOCK_CONDITIONS[relicId].includes('격파 시 해금'));
  }

  const storage = createMemoryStorage();
  const firstBatch = recordRelicsUnlocked(['lubu', 'yuanshu', 'lubu'], storage);
  assert.equal(getUnlockedRelicCount(firstBatch.state), 2);
  assert.equal(firstBatch.state.relicCounts.lubu, 2);
  assert.equal(firstBatch.state.relicCounts.yuanshu, 1);
  assert.deepEqual(firstBatch.newlyUnlockedRelics, ['lubu', 'yuanshu']);
  assert.ok(!firstBatch.state.unlockedTitles.includes('collector'));

  const finalBatch = recordRelicsUnlocked(CODEX_RELIC_ORDER, storage);
  assert.equal(getUnlockedRelicCount(finalBatch.state), 15);
  assert.equal(finalBatch.state.relicCounts.lubu, 3);
  assert.ok(finalBatch.state.unlockedTitles.includes('collector'));
  assert.ok(finalBatch.newlyUnlockedTitles.includes('collector'));
});

test('7 slim 2~4 char achievement titles evaluate accurately and auto-award 천하무쌍 after 5 SS scenarios', () => {
  assert.equal(ACHIEVEMENT_TITLE_ORDER.length, 7);
  for (const tid of ACHIEVEMENT_TITLE_ORDER) {
    const label = ACHIEVEMENT_TITLES[tid].label;
    assert.ok(label.length >= 2 && label.length <= 4, `${label} must be 2~4 chars`);
  }

  // Direct single-match checks
  assert.deepEqual(
    evaluateMatchVictoryTitles({
      scenarioId: 'if_chaos',
      turn: 11,
      rank: 'SS',
      firesUsed: 0,
      citiesLost: 0,
      lubuDefeated: true,
    }),
    ['blitz', 'flawless', 'frontal', 'imperial_breaker']
  );

  assert.deepEqual(
    evaluateMatchVictoryTitles({
      scenarioId: 'three_kingdoms',
      turn: 18,
      rank: 'S',
      firesUsed: 4,
      citiesLost: 2,
      lubuDefeated: false,
    }),
    ['fire_god']
  );

  // Auto-award 천하무쌍 across all 5 scenarios at SS rank
  const storage = createMemoryStorage();
  for (let i = 0; i < SCENARIO_ORDER.length; i++) {
    const sid = SCENARIO_ORDER[i];
    const res = recordVictoryAchievements(
      {
        scenarioId: sid,
        turn: 14,
        rank: 'SS',
        firesUsed: 1,
        citiesLost: 1,
        lubuDefeated: false,
      },
      storage
    );
    if (i < SCENARIO_ORDER.length - 1) {
      assert.ok(!res.state.unlockedTitles.includes('peerless'));
    } else {
      assert.ok(res.state.unlockedTitles.includes('peerless'));
      assert.ok(res.newlyUnlockedTitles.includes('peerless'));
    }
  }
});

test('Codex backup code encodes, merges cumulatively across devices, and rejects tampered checksums', () => {
  const deviceA = createMemoryStorage();
  recordRelicsUnlocked(['lubu', 'lubu', 'sunce'], deviceA);
  recordVictoryAchievements(
    {
      scenarioId: 'warlords_195',
      turn: 12,
      rank: 'SS',
      firesUsed: 0,
      citiesLost: 0,
      lubuDefeated: true,
    },
    deviceA
  );

  const exportedCode = encodeCodexBackupCode(loadCodexState(deviceA));
  assert.ok(exportedCode.startsWith('TK25-'));
  assert.ok(!exportedCode.includes('\n'));

  const decoded = decodeCodexBackupCode(exportedCode);
  assert.equal(decoded.ok, true);
  if (decoded.ok) {
    assert.equal(decoded.state.relicCounts.lubu, 2);
    assert.equal(decoded.state.relicCounts.sunce, 1);
    assert.ok(decoded.state.unlockedTitles.includes('blitz'));
    assert.ok(decoded.state.unlockedTitles.includes('flawless'));
    assert.ok(decoded.state.unlockedTitles.includes('frontal'));
  }

  // Tampering with payload or checksum must be rejected
  const tampered = `${exportedCode.slice(0, -2)}ZZ`;
  const tamperedRes = decodeCodexBackupCode(tampered);
  assert.equal(tamperedRes.ok, false);

  // Cumulative merge onto Device B preserves higher relic counts & unions titles
  const deviceB = createMemoryStorage();
  recordRelicsUnlocked(['lubu', 'lubu', 'lubu', 'luxun'], deviceB);
  recordVictoryAchievements(
    {
      scenarioId: 'late_three_kingdoms',
      turn: 17,
      rank: 'S',
      firesUsed: 5,
      citiesLost: 1,
      lubuDefeated: false,
    },
    deviceB
  );

  const merged = importCodexBackupCode(exportedCode, 'merge', deviceB);
  assert.equal(merged.ok, true);
  if (merged.ok) {
    assert.equal(merged.state.relicCounts.lubu, 3); // max(3, 2)
    assert.equal(merged.state.relicCounts.sunce, 1);
    assert.equal(merged.state.relicCounts.luxun, 1);
    assert.ok(merged.state.unlockedTitles.includes('fire_god'));
    assert.ok(merged.state.unlockedTitles.includes('blitz'));
    assert.deepEqual(merged.state.ssScenarios, ['warlords_195']);
  }
});

test('Last nickname auto-fill and anti-spoofing equipped title helper enforce unlock ownership', () => {
  const storage = createMemoryStorage();
  assert.equal(getLastHofNickname(storage), '');
  saveLastHofNickname('  강동소패왕  ', storage);
  assert.equal(getLastHofNickname(storage), '강동소패왕');

  // Cannot equip locked title
  assert.equal(saveEquippedTitleId('blitz', storage), null);
  assert.equal(getEquippedTitleId(storage), null);

  // Unlocking blitz allows equipping and unequipping
  recordVictoryAchievements(
    {
      scenarioId: 'warlords_195',
      turn: 10,
      rank: 'SS',
      firesUsed: 1,
      citiesLost: 1,
      lubuDefeated: false,
    },
    storage
  );
  assert.equal(saveEquippedTitleId('blitz', storage), 'blitz');
  assert.equal(getEquippedTitleId(storage), 'blitz');
  assert.equal(saveEquippedTitleId(null, storage), null);
  assert.equal(getEquippedTitleId(storage), null);
});
