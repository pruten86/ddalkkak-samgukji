import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_CITIES, FACTIONS, ALL_CITY_IDS } from './data';
import {
  applyEndOfRoundGrowth,
  calculateAchievementScore,
  calculateVictoryRank,
  canUseFireAttack,
  canUseFreeTransport,
  checkAmbushAppearance,
  checkLuBuAppearance,
  countTerritories,
  createInitialCities,
  createInitialGameState,
  executeFireAttack,
  executeMarchOrTransport,
  executeRecruit,
  formatEliminationRewardMessage,
  getAttackMultiplier,
  getCombatForecast,
  getDefenseMultiplier,
  getFireApCost,
  getFireDamageRange,
  getFireLossRate,
  getMinGarrisonTroops,
  getRecruitAmount,
  getSendTroops,
  getTransportApCost,
  hasDefeatedAmbush,
  hasDefeatedLuBu,
  isMajorEliminationReward,
  planAiAction,
  reserveVictoryBonusAp,
  resolveCombat,
  resolveNextPlayerTurnAp,
  rollFireOutcome,
  triggerThreeTurnEvent,
} from './engine';
import { SCENARIO_ORDER, getScenarioConfig } from './scenarios';
import type { CityId } from './types';

test('15 cities data matches exact count, coordinates, and symmetric adjacency', () => {
  assert.equal(INITIAL_CITIES.length, 15);
  assert.equal(ALL_CITY_IDS.length, 15);

  const cities = createInitialCities();
  for (const id of ALL_CITY_IDS) {
    const city = cities[id];
    assert.ok(city, `City ${id} exists`);
    for (const adjId of city.adjacent) {
      assert.ok(
        cities[adjId].adjacent.includes(id),
        `Adjacency must be symmetric between ${id} and ${adjId}`
      );
    }
  }

  // Spot check key coordinates and starting setups
  assert.deepEqual([cities.chengdu.x, cities.chengdu.y, cities.chengdu.owner, cities.chengdu.troops], [150, 390, 'shu', 70]);
  assert.deepEqual([cities.xuchang.x, cities.xuchang.y, cities.xuchang.owner, cities.xuchang.troops], [490, 255, 'wei', 70]);
  assert.deepEqual([cities.jianye.x, cities.jianye.y, cities.jianye.owner, cities.jianye.troops], [665, 345, 'wu', 70]);
  assert.equal(cities.luoyang.isImperial, true);
  assert.equal(cities.changsha.y, 465);
  assert.equal(cities.kuaiji.y, 455);
});

test('faction traits apply properly to recruit, attack, defense, and Luoyang imperial bonus', () => {
  assert.equal(getRecruitAmount('shu'), 44); // 35 * 1.25 = 43.75 -> 44
  assert.equal(getRecruitAmount('wei'), 35);
  assert.equal(getRecruitAmount('wu'), 35);
  assert.equal(getRecruitAmount('lubu'), 40); // 35 * 1.15 = 40.25 -> 40

  assert.equal(FACTIONS.wei.attackMult, 1.15);
  assert.equal(FACTIONS.wu.defenseMult, 1.2);
  assert.equal(FACTIONS.lubu.attackMult, 1.35);
  assert.equal(FACTIONS.lubu.defenseMult, 1.1);

  // Luoyang adds +10% defense (Wu +20% + Luoyang +10% = +30%)
  assert.ok(Math.abs(getDefenseMultiplier('wu', false) - 1.2) < 1e-6);
  assert.ok(Math.abs(getDefenseMultiplier('wu', true) - 1.3) < 1e-6);
  assert.ok(Math.abs(getDefenseMultiplier('neutral', true) - 1.1) < 1e-6);

  const cities = createInitialCities();
  const rec = executeRecruit(cities, 'chengdu');
  assert.equal(rec.gained, 44);
  assert.equal(rec.cities.chengdu.troops, 114);
});

test('march enforces minimum 5 remaining troops and ratio toggles', () => {
  assert.equal(getSendTroops(5, 0.95), 0);
  assert.equal(getSendTroops(6, 0.5), 1); // 6 - 5 = 1 max
  assert.equal(getSendTroops(100, 0.5), 50);
  assert.equal(getSendTroops(100, 0.8), 80);
  assert.equal(getSendTroops(100, 0.95), 95);
  assert.equal(getSendTroops(20, 0.95), 15); // 20 - 5 = 15 max

  const cities = createInitialCities();
  const transport = executeMarchOrTransport(cities, 'chengdu', 'jiangling', 0.5);
  assert.ok(transport);
  assert.equal(transport.kind, 'transport');
  assert.equal(transport.sentTroops, 35);
  assert.equal(transport.cities.chengdu.troops, 35);
  assert.equal(transport.cities.jiangling.troops, 90);
});

test('combat formula and forecast work deterministically', () => {
  const cities = createInitialCities();
  // Wei attacks neutral luoyang with 100 troops (expected atk 115 vs def 75*1.1=82.5 -> ratio ~1.39 => 우세)
  cities.xuchang.troops = 125;
  assert.equal(getCombatForecast(cities.xuchang, cities.luoyang, 0.8), '우세');

  // With rng() = 0.5 -> randomFactor = 1.0
  const result = resolveCombat('xuchang', 'wei', 100, cities.luoyang, () => 0.5);
  assert.equal(result.attackerWon, true);
  assert.ok(Math.abs(result.attackPower - 115) < 1e-6);
  assert.ok(Math.abs(result.defensePower - 82.5) < 1e-6);
  assert.equal(result.remainingTroops, Math.round(100 * ((115 - 82.5) / 115)));

  // Weak attack loses
  const loss = resolveCombat('xuchang', 'shu', 40, cities.luoyang, () => 0.5);
  assert.equal(loss.attackerWon, false);
  assert.ok(loss.remainingTroops >= 1 && loss.remainingTroops < 75);
});

test('Fire attack rolls minor (30%, -20%) / normal (70%, -30%) with no great fire on normal turns, and normal (70%, -40%) / great (30%, -55%) during Southeast Wind', () => {
  // Damage range helper
  assert.deepEqual(getFireDamageRange(0), { minRate: 0.2, maxRate: 0.3, minPct: 20, maxPct: 30 });
  assert.deepEqual(getFireDamageRange(0.1), { minRate: 0.4, maxRate: 0.55, minPct: 40, maxPct: 55 });

  // Normal turn exact boundary checks: [0, 0.30) minor 20%, [0.30, 1) normal 30% (great never triggers)
  assert.deepEqual(rollFireOutcome(0, () => 0.0), { grade: 'minor', lossRate: 0.2 });
  assert.deepEqual(rollFireOutcome(0, () => 0.2999), { grade: 'minor', lossRate: 0.2 });
  assert.deepEqual(rollFireOutcome(0, () => 0.3), { grade: 'normal', lossRate: 0.3 });
  assert.deepEqual(rollFireOutcome(0, () => 0.8), { grade: 'normal', lossRate: 0.3 });
  assert.deepEqual(rollFireOutcome(0, () => 0.9999), { grade: 'normal', lossRate: 0.3 });

  // Southeast Wind (+10%p): minor excluded (0%), [0, 0.70) normal 40%, [0.70, 1) great 55%
  assert.deepEqual(rollFireOutcome(0.1, () => 0.0), { grade: 'normal', lossRate: 0.4 });
  assert.deepEqual(rollFireOutcome(0.1, () => 0.01), { grade: 'normal', lossRate: 0.4 });
  assert.deepEqual(rollFireOutcome(0.1, () => 0.6999), { grade: 'normal', lossRate: 0.4 });
  assert.deepEqual(rollFireOutcome(0.1, () => 0.7), { grade: 'great', lossRate: 0.55 });
  assert.deepEqual(rollFireOutcome(0.1, () => 0.9999), { grade: 'great', lossRate: 0.55 });

  // executeFireAttack applies rolled grade & troop loss accurately (hanzhong = 50 troops)
  const cities = createInitialCities();

  const minorRes = executeFireAttack(cities, 'chengdu', 'hanzhong', 0, () => 0.1);
  assert.ok(minorRes);
  assert.equal(minorRes.grade, 'minor');
  assert.equal(minorRes.lossRate, 0.2);
  assert.equal(minorRes.troopsLost, 10); // round(50 * 0.20) = 10
  assert.equal(minorRes.cities.hanzhong.troops, 40);

  const normalRes = executeFireAttack(cities, 'chengdu', 'hanzhong', 0, () => 0.5);
  assert.ok(normalRes);
  assert.equal(normalRes.grade, 'normal');
  assert.equal(normalRes.lossRate, 0.3);
  assert.equal(normalRes.troopsLost, 15); // round(50 * 0.30) = 15
  assert.equal(normalRes.cities.hanzhong.troops, 35);

  // Even near 1.0 (0.999) on a normal turn, great fire never triggers — stays normal 30%
  const highNormalRes = executeFireAttack(cities, 'chengdu', 'hanzhong', 0, () => 0.999);
  assert.ok(highNormalRes);
  assert.equal(highNormalRes.grade, 'normal');
  assert.equal(highNormalRes.lossRate, 0.3);
  assert.equal(highNormalRes.troopsLost, 15);
  assert.equal(highNormalRes.cities.hanzhong.troops, 35);

  // Southeast Wind with rng near 0.0 -> never minor, yields normal 40%
  const windNormal = executeFireAttack(cities, 'chengdu', 'hanzhong', 0.1, () => 0.001);
  assert.ok(windNormal);
  assert.equal(windNormal.grade, 'normal');
  assert.equal(windNormal.lossRate, 0.4);
  assert.equal(windNormal.troopsLost, 20); // round(50 * 0.40) = 20
  assert.equal(windNormal.cities.hanzhong.troops, 30);

  // Southeast Wind with rng >= 0.7 -> great 55%
  const windGreat = executeFireAttack(cities, 'chengdu', 'hanzhong', 0.1, () => 0.75);
  assert.ok(windGreat);
  assert.equal(windGreat.grade, 'great');
  assert.equal(windGreat.lossRate, 0.55);
  assert.equal(windGreat.troopsLost, 28); // round(50 * 0.55) = 28
  assert.equal(windGreat.cities.hanzhong.troops, 22);

  // Cannot fire attack friendly city
  assert.equal(executeFireAttack(cities, 'chengdu', 'jiangling', 0, () => 0.5), null);
});

test('end of round growth grants +20 at Luoyang for non-neutral owner and small neutral replenish', () => {
  const cities = createInitialCities();
  cities.luoyang.owner = 'shu';
  cities.luoyang.troops = 50;
  cities.beiping.troops = 45;

  const { cities: next, luoyangBonusRecipient } = applyEndOfRoundGrowth(cities);
  assert.equal(luoyangBonusRecipient, 'shu');
  assert.equal(next.luoyang.troops, 70);
  assert.equal(next.beiping.troops, 49);
});

test('Lu Bu appearance respects turn >= 5, territory 6..11, lead >= 3, probability, and rear city priority', () => {
  const cities = createInitialCities();
  // Give Shu 7 cities including rear city chengdu (neighbors hanzhong & jiangling both Shu!)
  const shuCities: CityId[] = ['chengdu', 'hanzhong', 'jiangling', 'changan', 'xiangyang', 'changsha', 'luoyang'];
  for (const id of shuCities) {
    cities[id].owner = 'shu';
    cities[id].troops = 80;
  }
  // Make chengdu safe rear city with lowest troops (30), while changsha is frontline with 20
  cities.chengdu.troops = 30;
  cities.changsha.troops = 20;

  // Turn 4 -> must NOT trigger
  const t4 = checkLuBuAppearance(cities, 4, false, 'shu', () => 0.1);
  assert.equal(t4.triggered, false);

  // Turn 5 with 7 cities (lead 7 vs wei 2 = 5 >= 3): 65% prob -> rng 0.70 fails
  const t5Fail = checkLuBuAppearance(cities, 5, false, 'shu', () => 0.7);
  assert.equal(t5Fail.triggered, false);

  // Turn 5 with rng 0.60 succeeds, MUST pick rear city 'chengdu' over frontline 'changsha'!
  const t5Hit = checkLuBuAppearance(cities, 5, false, 'shu', () => 0.6);
  assert.equal(t5Hit.triggered, true);
  assert.equal(t5Hit.betrayedCityId, 'chengdu');
  assert.equal(t5Hit.cities.chengdu.owner, 'lubu');
  assert.equal(t5Hit.eventModal?.victimIsPlayer, true);

  // Verify initial troops = round(max(95, avg * 1.45))
  const avg = (30 + 20 + 80 * 5) / 7; // 450 / 7 = 64.2857 -> *1.45 = 93.21 -> max(95, ...) = 95
  assert.equal(t5Hit.initialTroops, Math.round(Math.max(95, avg * 1.45)));
  assert.equal(t5Hit.initialTroops, 95);

  // When leader has 8 cities -> 100% probability even at rng 0.99
  cities.ye.owner = 'shu';
  cities.ye.troops = 120;
  const t6Hundred = checkLuBuAppearance(cities, 6, false, 'wei', () => 0.99);
  assert.equal(t6Hundred.triggered, true);
  assert.equal(t6Hundred.eventModal?.victimIsPlayer, false);

  // Already spawned -> never triggers twice
  const twice = checkLuBuAppearance(cities, 7, true, 'shu', () => 0.0);
  assert.equal(twice.triggered, false);
});

test('Lu Bu AI targets betrayed leader aggressively at >= 0.9 power ratio', () => {
  const cities = createInitialCities();
  cities.chengdu.owner = 'lubu';
  cities.chengdu.troops = 80; // sends 64 * 1.35 = 86.4 atk
  cities.hanzhong.owner = 'shu';
  cities.hanzhong.troops = 92; // 86.4 / 92 = 0.939 >= 0.90!
  cities.jiangling.owner = 'neutral';
  cities.jiangling.troops = 30; // easy neutral, but Shu is betrayed target!

  const plan = planAiAction(cities, 'lubu', 'shu');
  assert.ok(plan);
  assert.equal(plan.type, 'attack');
  if (plan.type === 'attack') {
    assert.equal(plan.toId, 'hanzhong');
  }
});

test('3-turn random events produce valid states and victory ranks match exact cutoffs', () => {
  const cities = createInitialCities();
  for (let i = 0; i < 5; i++) {
    const res = triggerThreeTurnEvent(cities, 'shu', () => i / 5 + 0.01);
    assert.ok(res.eventModal.title.length > 0);
    assert.equal(Object.keys(countTerritories(res.cities)).length, 15);
  }

  assert.equal(calculateVictoryRank(1).rank, 'SS');
  assert.equal(calculateVictoryRank(15).rank, 'SS');
  assert.equal(calculateVictoryRank(16).rank, 'S');
  assert.equal(calculateVictoryRank(20).rank, 'S');
  assert.equal(calculateVictoryRank(21).rank, 'A');
  assert.equal(calculateVictoryRank(25).rank, 'A');
  assert.equal(calculateVictoryRank(26).rank, 'B');
  assert.equal(calculateVictoryRank(30).rank, 'B');
  assert.equal(calculateVictoryRank(31).rank, 'C');
  assert.equal(calculateVictoryRank(35).rank, 'C');
  assert.equal(calculateVictoryRank(36).rank, 'D');
  assert.equal(calculateVictoryRank(40).rank, 'D');
  assert.equal(calculateVictoryRank(41).rank, 'E');
  assert.equal(calculateVictoryRank(60).rank, 'E');
});

test('achievement score formula calculates base, Lu Bu bonus, troop bonus, floor, and 15000 cap', () => {
  // Standard S-rank unification with Lu Bu defeated
  const s1 = calculateAchievementScore(15, 820, true);
  assert.equal(s1.baseScore, 7750); // 10000 - 15*150
  assert.equal(s1.lubuBonus, 1500);
  assert.equal(s1.troopBonus, 820);
  assert.equal(s1.totalScore, 10070);

  // Without Lu Bu defeated, troop bonus capped at 1500
  const s2 = calculateAchievementScore(20, 2400, false);
  assert.equal(s2.baseScore, 7000);
  assert.equal(s2.lubuBonus, 0);
  assert.equal(s2.troopBonus, 1500);
  assert.equal(s2.totalScore, 8500);

  // Very high turns hits 500 base floor
  const s3 = calculateAchievementScore(80, 120, false);
  assert.equal(s3.baseScore, 500);
  assert.equal(s3.totalScore, 620);

  // Theoretical maximum cannot exceed 15000
  const sMax = calculateAchievementScore(0, 9999, true);
  assert.equal(sMax.baseScore, 10000);
  assert.equal(sMax.lubuBonus, 1500);
  assert.equal(sMax.troopBonus, 1500);
  assert.equal(sMax.totalScore, 13000);
});

test('hasDefeatedLuBu returns true only if Lu Bu spawned and now owns 0 cities', () => {
  const cities = createInitialCities();
  // Never spawned -> false even though lubu owns 0 cities
  assert.equal(hasDefeatedLuBu(false, cities), false);

  // Spawned and still holds a city -> false
  cities.chengdu.owner = 'lubu';
  assert.equal(hasDefeatedLuBu(true, cities), false);

  // Spawned and wiped out -> true!
  cities.chengdu.owner = 'shu';
  assert.equal(hasDefeatedLuBu(true, cities), true);
});

test('eliminating Lu Bu or a rival major lord grants 3 AP next turn, then returns to 2 AP on the following turn', () => {
  const initial = createInitialGameState('shu', 'playing');
  assert.equal(initial.maxAp, 2);
  assert.equal(initial.turnMaxAp, 2);
  assert.equal(initial.nextTurnBonusAp, 0);
  assert.equal(initial.victoryApBonusActive, false);

  // Case A: Player (shu) captures Lu Bu's last city (hanzhong)
  const citiesLuBu = createInitialCities();
  citiesLuBu.chengdu.owner = 'shu';
  citiesLuBu.chengdu.troops = 140;
  citiesLuBu.hanzhong.owner = 'lubu';
  citiesLuBu.hanzhong.troops = 20;

  const resLuBu = executeMarchOrTransport(citiesLuBu, 'chengdu', 'hanzhong', 0.8, () => 0.5);
  assert.ok(resLuBu?.battle?.attackerWon);
  const lubuEliminated = isMajorEliminationReward(
    'shu',
    resLuBu.battle.defenderFaction,
    'shu',
    resLuBu.cities
  );
  assert.equal(lubuEliminated, true);
  assert.ok(formatEliminationRewardMessage('lubu').includes('다음 턴 행동력 +1'));

  const reservedAfterLuBu = reserveVictoryBonusAp(initial.nextTurnBonusAp, lubuEliminated);
  assert.equal(reservedAfterLuBu, 1);

  // Next turn -> AP becomes 3 (turnMaxAp = 3), nextTurnBonusAp resets to 0
  const nextTurnAfterLuBu = resolveNextPlayerTurnAp(initial.maxAp, reservedAfterLuBu, 0);
  assert.equal(nextTurnAfterLuBu.turnMaxAp, 3);
  assert.equal(nextTurnAfterLuBu.ap, 3);
  assert.equal(nextTurnAfterLuBu.nextTurnBonusAp, 0);
  assert.equal(nextTurnAfterLuBu.victoryApBonusActive, true);

  // Following turn (no new elimination) -> AP returns to 2 (turnMaxAp = 2)
  const followingTurn = resolveNextPlayerTurnAp(initial.maxAp, nextTurnAfterLuBu.nextTurnBonusAp, 0);
  assert.equal(followingTurn.turnMaxAp, 2);
  assert.equal(followingTurn.ap, 2);
  assert.equal(followingTurn.nextTurnBonusAp, 0);
  assert.equal(followingTurn.victoryApBonusActive, false);

  // Case B: Player (shu) eliminates rival major lord Wei's last remaining city (xuchang)
  const citiesWei = createInitialCities();
  citiesWei.xiapi.owner = 'shu'; // Leave Wei with only xuchang
  citiesWei.xiangyang.owner = 'shu';
  citiesWei.xiangyang.troops = 150;
  citiesWei.xuchang.owner = 'wei';
  citiesWei.xuchang.troops = 20;

  const resWei = executeMarchOrTransport(citiesWei, 'xiangyang', 'xuchang', 0.8, () => 0.5);
  assert.ok(resWei?.battle?.attackerWon);
  const weiEliminated = isMajorEliminationReward(
    'shu',
    resWei.battle.defenderFaction,
    'shu',
    resWei.cities
  );
  assert.equal(weiEliminated, true);
  assert.equal(formatEliminationRewardMessage('wei'), '🏆 조조(위) 멸망! 다음 턴 행동력 +1 획득!');

  // Even if two major factions fall in the same turn, bonus stays capped at +1 (total 3)
  const doubleReserved = reserveVictoryBonusAp(reservedAfterLuBu, weiEliminated);
  assert.equal(doubleReserved, 1);
  const turnWithSoutheastWind = resolveNextPlayerTurnAp(initial.maxAp, doubleReserved, 1);
  assert.equal(turnWithSoutheastWind.turnMaxAp, 3);
  assert.equal(turnWithSoutheastWind.ap, 4); // 3 base+victory + 1 southeast wind
  assert.equal(turnWithSoutheastWind.victoryApBonusActive, true);

  // Exclusions: neutral capture or AI eliminating another AI must NOT trigger reward
  const citiesNeutral = createInitialCities();
  for (const id of ALL_CITY_IDS) {
    if (citiesNeutral[id].owner === 'neutral') citiesNeutral[id].owner = 'shu';
  }
  assert.equal(isMajorEliminationReward('shu', 'neutral', 'shu', citiesNeutral), false);
  assert.equal(isMajorEliminationReward('wu', 'wei', 'shu', resWei.cities), false);
});

test('Wu [수성] passive: +20% defense (+30% at Luoyang), 0 AP first fire (even at 0 AP), 1-use cap, and AI Wu never uses fire', () => {
  const initial = createInitialGameState('wu', 'playing');
  assert.equal(FACTIONS.wu.traitName, '수성');
  assert.equal(FACTIONS.wu.traitSummary, '방어 +20% · 화공 0 AP');
  assert.equal(FACTIONS.wu.defenseMult, 1.2);
  assert.ok(Math.abs(getDefenseMultiplier('wu', false) - 1.2) < 1e-6);
  assert.ok(Math.abs(getDefenseMultiplier('wu', true) - 1.3) < 1e-6);
  assert.equal(initial.fireUsesThisTurn, 0);
  assert.equal(initial.maxFireUsesThisTurn, 1);
  assert.equal(initial.fireBonusRateThisTurn, 0);

  // First fire for Wu costs 0 AP and is allowed even when AP is 0
  assert.equal(getFireApCost('wu', 0), 0);
  assert.equal(canUseFireAttack('wu', 0, 0, 1), true);
  // Non-Wu cannot fire at 0 AP
  assert.equal(getFireApCost('shu', 0), 1);
  assert.equal(canUseFireAttack('shu', 0, 0, 1), false);
  assert.equal(canUseFireAttack('wei', 0, 0, 1), false);

  // Execute Wu's 0 AP fire attack with deterministic RNG:
  // minor (< 0.30) -> 20%, and even near 1.0 (0.999) -> normal 30% (never great on normal turn)
  const cities = createInitialCities();
  cities.hefei.owner = 'wei';
  cities.hefei.troops = 100;
  const wuMinorRes = executeFireAttack(cities, 'jianye', 'hefei', 0, () => 0.29);
  assert.ok(wuMinorRes);
  assert.equal(wuMinorRes.grade, 'minor');
  assert.ok(Math.abs(wuMinorRes.lossRate - 0.2) < 1e-6);
  assert.equal(wuMinorRes.troopsLost, 20);
  assert.equal(wuMinorRes.cities.hefei.troops, 80);

  const fireRes = executeFireAttack(cities, 'jianye', 'hefei', 0, () => 0.999);
  assert.ok(fireRes);
  assert.equal(fireRes.grade, 'normal');
  assert.ok(Math.abs(fireRes.lossRate - 0.3) < 1e-6);
  assert.equal(fireRes.troopsLost, 30);
  assert.equal(fireRes.cities.hefei.troops, 70);

  // AP remains unchanged (0 AP cost), and 2nd fire is blocked on a normal turn (maxFireUsesThisTurn = 1)
  const apAfterFirst = 0 - getFireApCost('wu', 0);
  assert.equal(apAfterFirst, 0);
  assert.equal(canUseFireAttack('wu', 2, 1, 1), false);

  // AI-controlled Wu never plans a fire attack (only attack / transport / recruit)
  const aiPlan = planAiAction(cities, 'wu', null);
  assert.ok(aiPlan);
  assert.ok(['attack', 'transport', 'recruit'].includes(aiPlan.type));
});

test('Southeast Wind event grants +1 AP, 2 fire uses (Wu: 1st 0 AP / 2nd 1 AP), excludes minor, and boosts fire to 40%/55%', () => {
  const cities = createInitialCities();
  cities.hefei.owner = 'wei';
  cities.hefei.troops = 100;
  cities.xiapi.owner = 'wei';
  cities.xiapi.troops = 100;

  // roll = floor(0.25 * 5) = 1 -> southeast_wind
  const evWu = triggerThreeTurnEvent(cities, 'wu', () => 0.25);
  assert.equal(evWu.eventModal.type, 'southeast_wind');
  assert.equal(
    evWu.eventModal.description,
    '순풍이 불어옵니다! 이번 턴 행동력 +1, 화공 2회 사용 가능! 소규모 판정이 제외되어 성공(-40%) 또는 대화재(-55%)가 발동합니다!'
  );
  assert.ok(evWu.eventModal.effectSummary.includes('-40~55%'));
  assert.equal(evWu.bonusAp, 1);
  assert.equal(evWu.maxFireUsesThisTurn, 2);
  assert.ok(Math.abs(evWu.fireBonusRateThisTurn - 0.1) < 1e-6);

  // AP roll includes +1 bonus AP from Southeast Wind (2 base + 1 event = 3 AP)
  const apTurn = resolveNextPlayerTurnAp(2, 0, evWu.bonusAp);
  assert.equal(apTurn.ap, 3);

  // All factions share the exact 40~55% damage range during Southeast Wind
  const windRange = getFireDamageRange(evWu.fireBonusRateThisTurn);
  assert.equal(windRange.minPct, 40);
  assert.equal(windRange.maxPct, 55);
  assert.ok(Math.abs(windRange.minRate - 0.4) < 1e-6);
  assert.ok(Math.abs(windRange.maxRate - 0.55) < 1e-6);

  // Wu 1st shot: 0 AP cost, works even if AP=0; even roll=0.0 never triggers minor -> normal 40%
  assert.equal(getFireApCost('wu', 0), 0);
  assert.equal(canUseFireAttack('wu', 0, 0, evWu.maxFireUsesThisTurn), true);
  const wuShot1 = executeFireAttack(cities, 'jianye', 'hefei', evWu.fireBonusRateThisTurn, () => 0.0);
  assert.ok(wuShot1);
  assert.equal(wuShot1.grade, 'normal');
  assert.ok(Math.abs(wuShot1.lossRate - 0.4) < 1e-6);
  assert.equal(wuShot1.troopsLost, 40);
  assert.equal(wuShot1.cities.hefei.troops, 60);

  let wuAp = apTurn.ap - getFireApCost('wu', 0);
  assert.equal(wuAp, 3); // 1st shot was free

  // Wu 2nd shot: 1 AP cost, blocked if AP=0, allowed if AP>=1; roll=0.85 -> great 55%
  assert.equal(getFireApCost('wu', 1), 1);
  assert.equal(canUseFireAttack('wu', 0, 1, evWu.maxFireUsesThisTurn), false);
  assert.equal(canUseFireAttack('wu', wuAp, 1, evWu.maxFireUsesThisTurn), true);
  const wuShot2 = executeFireAttack(
    wuShot1.cities,
    'jianye',
    'xiapi',
    evWu.fireBonusRateThisTurn,
    () => 0.85
  );
  assert.ok(wuShot2);
  assert.equal(wuShot2.grade, 'great');
  assert.ok(Math.abs(wuShot2.lossRate - 0.55) < 1e-6);
  assert.equal(wuShot2.troopsLost, 55);
  assert.equal(wuShot2.cities.xiapi.troops, 45);

  wuAp -= getFireApCost('wu', 1);
  assert.equal(wuAp, 2); // 2nd shot spent 1 AP

  // 3rd shot blocked (max 2 uses)
  assert.equal(canUseFireAttack('wu', wuAp, 2, evWu.maxFireUsesThisTurn), false);

  // Shu/Wei pay 1 AP on both 1st and 2nd fire shots during Southeast Wind
  assert.equal(getFireApCost('wei', 0), 1);
  assert.equal(getFireApCost('wei', 1), 1);
  assert.equal(canUseFireAttack('wei', 2, 0, evWu.maxFireUsesThisTurn), true);
  assert.equal(canUseFireAttack('wei', 1, 1, evWu.maxFireUsesThisTurn), true);
  assert.equal(canUseFireAttack('wei', 1, 2, evWu.maxFireUsesThisTurn), false);
});

test('all 4 scenarios initialize with 3 major factions (2 cities each: 70 & 55) + 9 neutral cities = 15 total', () => {
  for (const scenarioId of SCENARIO_ORDER) {
    const scenario = getScenarioConfig(scenarioId);
    const cities = createInitialCities(scenarioId);
    const counts = countTerritories(cities);

    assert.equal(counts.neutral, 9, `${scenarioId} must have 9 neutral cities`);
    if (scenarioId === 'late_three_kingdoms') {
      assert.equal(cities.luoyang.owner, 'simayi', '228 Luoyang starts owned by Sima Yi');
      assert.equal(cities.luoyang.troops, 55, '228 Luoyang starts with 55 troops');
    } else {
      assert.equal(cities.luoyang.owner, 'neutral', `${scenarioId} Luoyang starts neutral`);
      assert.equal(cities.luoyang.troops, 75, `${scenarioId} Luoyang starts with 75 troops`);
    }

    let majorTotal = 0;
    for (const f of scenario.majorFactions) {
      assert.equal(counts[f], 2, `${scenarioId} faction ${f} starts with 2 cities`);
      majorTotal += counts[f];
    }
    assert.equal(majorTotal + counts.neutral, 15);
  }

  // Spot-check 190 Anti-Dong Zhuo placements
  const cities190 = createInitialCities('anti_dongzhuo');
  assert.deepEqual([cities190.changan.owner, cities190.changan.troops], ['dongzhuo', 70]);
  assert.deepEqual([cities190.hanzhong.owner, cities190.hanzhong.troops], ['dongzhuo', 55]);
  assert.deepEqual([cities190.ye.owner, cities190.ye.troops], ['yuanshao', 70]);
  assert.deepEqual([cities190.beiping.owner, cities190.beiping.troops], ['yuanshao', 55]);
  assert.deepEqual([cities190.changsha.owner, cities190.changsha.troops], ['sunjian', 70]);
  assert.deepEqual([cities190.chaisang.owner, cities190.chaisang.troops], ['sunjian', 55]);

  // Spot-check 195 Warlords placements
  const cities195 = createInitialCities('warlords_195');
  assert.deepEqual([cities195.ye.owner, cities195.ye.troops], ['yuanshao', 70]);
  assert.deepEqual([cities195.beiping.owner, cities195.beiping.troops], ['yuanshao', 55]);
  assert.deepEqual([cities195.xuchang.owner, cities195.xuchang.troops], ['wei', 70]);
  assert.deepEqual([cities195.xiapi.owner, cities195.xiapi.troops], ['wei', 55]);
  assert.deepEqual([cities195.jianye.owner, cities195.jianye.troops], ['sunce', 70]);
  assert.deepEqual([cities195.kuaiji.owner, cities195.kuaiji.troops], ['sunce', 55]);
});

test('new playable faction passives: Dong Zhuo plunder & recruit -15%, Yuan Shao +6/city, Sun Jian 1 garrison, Sun Ce +25% atk / -15% def / 1 AP fire', () => {
  // 1. Dong Zhuo [폭정]: atk 1.20, def 1.0, rec 0.85 (30 troops), +15 plunder on capture
  assert.equal(getAttackMultiplier('dongzhuo'), 1.2);
  assert.equal(getDefenseMultiplier('dongzhuo', false), 1.0);
  assert.equal(getRecruitAmount('dongzhuo'), 30); // round(35 * 0.85) = 30

  const citiesDz = createInitialCities('anti_dongzhuo');
  citiesDz.changan.troops = 140;
  citiesDz.luoyang.troops = 40;
  const dzAttack = executeMarchOrTransport(citiesDz, 'changan', 'luoyang', 0.8, () => 0.5);
  assert.ok(dzAttack?.battle?.attackerWon);
  assert.equal(dzAttack.battle.plunderBonus, 15);
  assert.equal(dzAttack.cities.luoyang.owner, 'dongzhuo');
  assert.equal(dzAttack.cities.luoyang.troops, dzAttack.battle.remainingTroops + 15);

  // 2. Yuan Shao [명문]: every owned city gains +6 troops at end of round
  const citiesYs = createInitialCities('anti_dongzhuo');
  citiesYs.xuchang.owner = 'yuanshao';
  citiesYs.xuchang.troops = 40;
  const ysGrowth = applyEndOfRoundGrowth(citiesYs);
  assert.equal(ysGrowth.cities.ye.troops, 76);
  assert.equal(ysGrowth.cities.beiping.troops, 61);
  assert.equal(ysGrowth.cities.xuchang.troops, 46);
  assert.equal(ysGrowth.yuanshaoBonusCities.length, 3);

  // 3. Sun Jian [맹호]: atk 1.15, minimum garrison 1 instead of 5
  assert.equal(getAttackMultiplier('sunjian'), 1.15);
  assert.equal(getMinGarrisonTroops('sunjian'), 1);
  assert.equal(getMinGarrisonTroops('wei'), 5);
  assert.equal(getSendTroops(5, 0.8, 'sunjian'), 4); // leaves 1
  assert.equal(getSendTroops(2, 0.95, 'sunjian'), 1); // leaves 1
  assert.equal(getSendTroops(1, 0.95, 'sunjian'), 0); // cannot empty city
  assert.equal(getSendTroops(5, 0.8, 'wei'), 0);

  const citiesSj = createInitialCities('anti_dongzhuo');
  citiesSj.changsha.troops = 5;
  const sjTransport = executeMarchOrTransport(citiesSj, 'changsha', 'chaisang', 0.8);
  assert.ok(sjTransport);
  assert.equal(sjTransport.sentTroops, 4);
  assert.equal(sjTransport.cities.changsha.troops, 1);
  assert.equal(sjTransport.cities.chaisang.troops, 59);

  // 4. Sun Ce [강습]: atk 1.25, def 0.85, fire costs 1 AP (0 AP remains Wu-exclusive)
  assert.equal(getAttackMultiplier('sunce'), 1.25);
  assert.equal(getDefenseMultiplier('sunce', false), 0.85);
  assert.ok(Math.abs(getDefenseMultiplier('sunce', true) - 0.95) < 1e-6);
  assert.equal(getFireApCost('sunce', 0), 1);
  assert.equal(canUseFireAttack('sunce', 0, 0, 1), false);
  assert.equal(canUseFireAttack('sunce', 1, 0, 1), true);
});

test('190 Yellow Turban ambush spawns in up to 2 vulnerable cities simultaneously with -15% atk/def and +40% recruit', () => {
  assert.equal(getAttackMultiplier('yellow_turban'), 0.85);
  assert.equal(getDefenseMultiplier('yellow_turban', false), 0.85);
  assert.equal(getRecruitAmount('yellow_turban'), 49); // round(35 * 1.4) = 49

  const cities = createInitialCities('anti_dongzhuo');
  // Give Dong Zhuo 7 cities including rear cities changan & hanzhong
  const dzCities: CityId[] = [
    'changan',
    'hanzhong',
    'chengdu',
    'luoyang',
    'xiangyang',
    'jiangling',
    'xuchang',
  ];
  for (const id of dzCities) {
    cities[id].owner = 'dongzhuo';
    cities[id].troops = 80;
  }
  cities.changan.troops = 30; // rear, lowest
  cities.hanzhong.troops = 40; // rear, 2nd lowest

  const trigger = checkAmbushAppearance(cities, 5, false, 'dongzhuo', 'anti_dongzhuo', () => 0.1);
  assert.equal(trigger.triggered, true);
  assert.equal(trigger.ambushFaction, 'yellow_turban');
  assert.equal(trigger.betrayedCityIds?.length, 2);
  assert.deepEqual(trigger.betrayedCityIds, ['changan', 'hanzhong']);
  assert.equal(trigger.cities.changan.owner, 'yellow_turban');
  assert.equal(trigger.cities.hanzhong.owner, 'yellow_turban');

  const avg = (30 + 40 + 80 * 5) / 7;
  const expectedTroops = Math.round(Math.max(55, avg * 0.9));
  assert.equal(trigger.cities.changan.troops, expectedTroops);
  assert.equal(trigger.cities.hanzhong.troops, expectedTroops);
  assert.equal(hasDefeatedAmbush(true, trigger.cities, 'yellow_turban'), false);

  // Clearing both cities marks Yellow Turban defeated
  trigger.cities.changan.owner = 'dongzhuo';
  trigger.cities.hanzhong.owner = 'dongzhuo';
  assert.equal(hasDefeatedAmbush(true, trigger.cities, 'yellow_turban'), true);
});

test('195 Yuan Shu ambush spawns in 1 rear city with +20% def and +20 main city growth every turn regardless of Luoyang', () => {
  assert.equal(getAttackMultiplier('yuanshu'), 1.0);
  assert.equal(getDefenseMultiplier('yuanshu', false), 1.2);
  assert.ok(Math.abs(getDefenseMultiplier('yuanshu', true) - 1.3) < 1e-6);

  const cities = createInitialCities('warlords_195');
  const weiCities: CityId[] = ['xuchang', 'xiapi', 'hefei', 'luoyang', 'xiangyang', 'ye', 'beiping'];
  for (const id of weiCities) {
    cities[id].owner = 'wei';
    cities[id].troops = 80;
  }
  cities.beiping.troops = 25; // rear city (only adj ye, which is wei)

  const trigger = checkAmbushAppearance(cities, 6, false, 'wei', 'warlords_195', () => 0.1);
  assert.equal(trigger.triggered, true);
  assert.equal(trigger.ambushFaction, 'yuanshu');
  assert.deepEqual(trigger.betrayedCityIds, ['beiping']);
  assert.equal(trigger.cities.beiping.owner, 'yuanshu');
  const avg = (25 + 80 * 6) / 7;
  assert.equal(trigger.cities.beiping.troops, Math.round(Math.max(85, avg * 1.25)));

  // Add a 2nd weaker Yuan Shu city — only the highest-troop city gets +20 regardless of Luoyang
  trigger.cities.ye.owner = 'yuanshu';
  trigger.cities.ye.troops = 40;
  const beipingBefore = trigger.cities.beiping.troops;
  const growth = applyEndOfRoundGrowth(trigger.cities);
  assert.equal(growth.yuanshuBonusCityId, 'beiping');
  assert.equal(growth.cities.beiping.troops, beipingBefore + 20);
  assert.equal(growth.cities.ye.troops, 40);
});

test('228 late_three_kingdoms scenario initializes 3 major factions (2 cities each: 70/55) + 9 neutral cities', () => {
  assert.equal(SCENARIO_ORDER.length, 4);
  assert.ok(SCENARIO_ORDER.includes('late_three_kingdoms'));

  const cfg = getScenarioConfig('late_three_kingdoms');
  assert.equal(cfg.name, '228 삼국 명장전');
  assert.equal(cfg.tabLabel, '228 삼국 명장전');
  assert.equal(cfg.filterLabel, '삼국 명장전');
  assert.deepEqual(cfg.majorFactions, ['zhugeliang', 'simayi', 'luxun']);
  assert.equal(cfg.ambushFaction, 'menghuo');
  assert.deepEqual(cfg.capitalCityIds, ['chengdu', 'xuchang', 'jianye']);
  assert.equal(cfg.capitalSupplyPerTurn, 15);
  assert.equal(cfg.capitalDefenseBonus, 0.1);

  const cities = createInitialCities('late_three_kingdoms');
  const counts = countTerritories(cities);
  assert.equal(counts.zhugeliang, 2);
  assert.equal(counts.simayi, 2);
  assert.equal(counts.luxun, 2);
  assert.equal(counts.neutral, 9);
  assert.equal(counts.menghuo, 0);

  assert.equal(cities.chengdu.owner, 'zhugeliang');
  assert.equal(cities.chengdu.troops, 70);
  assert.equal(cities.hanzhong.owner, 'zhugeliang');
  assert.equal(cities.hanzhong.troops, 55);

  assert.equal(cities.xuchang.owner, 'simayi');
  assert.equal(cities.xuchang.troops, 70);
  assert.equal(cities.luoyang.owner, 'simayi');
  assert.equal(cities.luoyang.troops, 55);

  assert.equal(cities.jianye.owner, 'luxun');
  assert.equal(cities.jianye.troops, 70);
  assert.equal(cities.chaisang.owner, 'luxun');
  assert.equal(cities.chaisang.troops, 55);

  // Remaining 9 cities start neutral
  const expectedNeutral: CityId[] = [
    'beiping',
    'ye',
    'changan',
    'xiapi',
    'xiangyang',
    'jiangling',
    'hefei',
    'changsha',
    'kuaiji',
  ];
  for (const nid of expectedNeutral) {
    assert.equal(cities[nid].owner, 'neutral', `${nid} should start neutral`);
  }

  // Capital flags: chengdu, xuchang, jianye are capitals; luoyang is NOT
  assert.equal(cities.chengdu.isImperial, true);
  assert.equal(cities.xuchang.isImperial, true);
  assert.equal(cities.jianye.isImperial, true);
  assert.equal(cities.luoyang.isImperial, false);

  const zglInit = createInitialGameState('zhugeliang', 'playing', 'late_three_kingdoms');
  assert.equal(zglInit.selectedCityId, 'chengdu');
  assert.equal(zglInit.freeTransportUsedThisTurn, false);
  assert.deepEqual(zglInit.firedCitiesThisTurn, []);

  const simayiInit = createInitialGameState('simayi', 'playing', 'late_three_kingdoms');
  assert.equal(simayiInit.selectedCityId, 'xuchang');
});

test('228 Zhuge Liang [목우] grants 0 AP on first allied transport per turn and +10% attack', () => {
  assert.equal(getAttackMultiplier('zhugeliang'), 1.1);
  assert.equal(getDefenseMultiplier('zhugeliang', false), 1.0);
  assert.equal(getTransportApCost('zhugeliang', false), 0);
  assert.equal(getTransportApCost('zhugeliang', true), 1);
  assert.equal(getTransportApCost('simayi', false), 1);

  const cities = createInitialCities('late_three_kingdoms');
  // chengdu is adjacent to hanzhong (both owned by zhugeliang)
  assert.equal(canUseFreeTransport('zhugeliang', false, cities, 'chengdu'), true);
  assert.equal(canUseFreeTransport('zhugeliang', true, cities, 'chengdu'), false);
  assert.equal(canUseFreeTransport('simayi', false, cities, 'xuchang'), false);

  // If garrison <= 5, cannot transport
  cities.chengdu.troops = 5;
  assert.equal(canUseFreeTransport('zhugeliang', false, cities, 'chengdu'), false);
});

test('228 Sima Yi [낭고] grants +15% defense and reduces attacker losses by 30% on victorious attack', () => {
  assert.equal(getAttackMultiplier('simayi'), 1.0);
  assert.equal(getDefenseMultiplier('simayi', false), 1.15);
  assert.ok(Math.abs(getDefenseMultiplier('simayi', true) - 1.25) < 1e-6);

  const cities = createInitialCities('late_three_kingdoms');
  const target = { ...cities.luoyang, owner: 'neutral' as const, isImperial: false, troops: 40 };

  // Compare Sima Yi vs standard 1.0-atk faction (shu) with identical deterministic rng = 0.5 (randomFactor = 1.0)
  const simayiBattle = resolveCombat('xuchang', 'simayi', 100, target, () => 0.5, {
    scenarioId: 'late_three_kingdoms',
  });
  const standardBattle = resolveCombat('xuchang', 'shu', 100, target, () => 0.5, {
    scenarioId: 'late_three_kingdoms',
  });

  assert.equal(simayiBattle.attackerWon, true);
  assert.equal(standardBattle.attackerWon, true);
  // Standard: ratioLeft = (100-40)/100 = 0.6 -> baseRemaining = 60 -> baseLosses = 40
  // Sima Yi: reducedLosses = round(40 * 0.7) = 28 -> remainingTroops = 72 -> lossSaved = 12
  assert.equal(standardBattle.remainingTroops, 60);
  assert.equal(simayiBattle.remainingTroops, 72);
  assert.equal(simayiBattle.lossSaved, 12);

  // On defeat, Sima Yi does not receive lossSaved
  const strongTarget = { ...target, troops: 200 };
  const simayiLoss = resolveCombat('xuchang', 'simayi', 60, strongTarget, () => 0.5, {
    scenarioId: 'late_three_kingdoms',
  });
  assert.equal(simayiLoss.attackerWon, false);
  assert.equal(simayiLoss.lossSaved, undefined);
});

test('228 Lu Xun [이릉] uses enhanced fire (-35%/-50% normal, -45%/-60% wind), +20% attack on fired city, and AI +10% defense', () => {
  assert.equal(getFireApCost('luxun', 0), 1);
  assert.deepEqual(getFireDamageRange(0, 'luxun'), {
    minRate: 0.35,
    maxRate: 0.5,
    minPct: 35,
    maxPct: 50,
  });
  assert.deepEqual(getFireDamageRange(0.1, 'luxun'), {
    minRate: 0.45,
    maxRate: 0.6,
    minPct: 45,
    maxPct: 60,
  });

  // Lu Xun fire never rolls minor: <0.7 normal (-35%), >=0.7 great (-50%)
  assert.deepEqual(rollFireOutcome(0, () => 0.0, 'luxun'), { grade: 'normal', lossRate: 0.35 });
  assert.deepEqual(rollFireOutcome(0, () => 0.69, 'luxun'), { grade: 'normal', lossRate: 0.35 });
  assert.deepEqual(rollFireOutcome(0, () => 0.7, 'luxun'), { grade: 'great', lossRate: 0.5 });

  // Southeast Wind (+10%p): -45% normal, -60% great
  assert.deepEqual(rollFireOutcome(0.1, () => 0.5, 'luxun'), { grade: 'normal', lossRate: 0.45 });
  assert.deepEqual(rollFireOutcome(0.1, () => 0.8, 'luxun'), { grade: 'great', lossRate: 0.6 });

  // +20% attack against city hit by fire this turn
  assert.equal(getAttackMultiplier('luxun', { targetFiredThisTurn: false }), 1.0);
  assert.equal(getAttackMultiplier('luxun', { targetFiredThisTurn: true }), 1.2);

  const cities = createInitialCities('late_three_kingdoms');
  const enemyCity = { ...cities.hefei, owner: 'neutral' as const, troops: 60 };
  const normalAttack = resolveCombat('jianye', 'luxun', 60, enemyCity, () => 0.5, {
    playerFaction: 'luxun',
    firedCitiesThisTurn: [],
    scenarioId: 'late_three_kingdoms',
  });
  const firedAttack = resolveCombat('jianye', 'luxun', 60, enemyCity, () => 0.5, {
    playerFaction: 'luxun',
    firedCitiesThisTurn: ['hefei'],
    scenarioId: 'late_three_kingdoms',
  });
  assert.equal(normalAttack.fireBonusApplied, undefined);
  assert.equal(firedAttack.fireBonusApplied, true);
  assert.ok(firedAttack.attackPower > normalAttack.attackPower * 1.19);

  // AI-controlled Lu Xun gets +10% defense; player-controlled Lu Xun gets 0%
  assert.equal(getDefenseMultiplier('luxun', false, false), 1.0);
  assert.equal(getDefenseMultiplier('luxun', false, true), 1.1);
  assert.ok(Math.abs(getDefenseMultiplier('luxun', true, true) - 1.2) < 1e-6);

  // When player is zhugeliang, defending luxun is AI -> 1.1 defense on non-capital chaisang
  const luxunCity = { ...cities.chaisang, owner: 'luxun' as const, troops: 50 };
  const vsAiLuxun = resolveCombat('changsha', 'zhugeliang', 50, luxunCity, () => 0.5, {
    playerFaction: 'zhugeliang',
    scenarioId: 'late_three_kingdoms',
  });
  assert.ok(Math.abs(vsAiLuxun.defensePower - 55) < 1e-6);
});

test('228 multi-capital supply (+15/turn cumulative, excludes neutral) and +10% defense while Luoyang gets neither', () => {
  const cities = createInitialCities('late_three_kingdoms');
  // zhugeliang holds chengdu (70) & hanzhong (55); simayi holds xuchang (70) & luoyang (55); luxun holds jianye (70) & chaisang (55)
  const g1 = applyEndOfRoundGrowth(cities, 'late_three_kingdoms');
  assert.equal(g1.cities.chengdu.troops, 85); // 70 + 15
  assert.equal(g1.cities.hanzhong.troops, 55); // non-capital: +0
  assert.equal(g1.cities.xuchang.troops, 85); // 70 + 15
  assert.equal(g1.cities.luoyang.troops, 55); // NOT a capital in 228: +0!
  assert.equal(g1.cities.jianye.troops, 85); // 70 + 15
  assert.equal(g1.cities.chaisang.troops, 55); // non-capital: +0
  assert.equal(g1.luoyangBonusRecipient, null);
  assert.equal(g1.capitalBonusCities.length, 3);

  // Cumulative supply when one faction holds 2 capitals, and Meng Huo holds 3rd capital; neutral capital gets no +15
  const custom = createInitialCities('late_three_kingdoms');
  custom.chengdu.owner = 'zhugeliang';
  custom.chengdu.troops = 50;
  custom.xuchang.owner = 'zhugeliang';
  custom.xuchang.troops = 60;
  custom.jianye.owner = 'menghuo';
  custom.jianye.troops = 90;
  custom.luoyang.owner = 'zhugeliang';
  custom.luoyang.troops = 40;
  const g2 = applyEndOfRoundGrowth(custom, 'late_three_kingdoms');
  assert.equal(g2.cities.chengdu.troops, 65); // +15
  assert.equal(g2.cities.xuchang.troops, 75); // +15 (cumulative for zhugeliang)
  assert.equal(g2.cities.jianye.troops, 105); // +15 (applies to menghuo too)
  assert.equal(g2.cities.luoyang.troops, 40); // no supply on luoyang

  // Neutral-held capital does not receive +15 capital supply (only standard +4 neutral replenish up to cap)
  const neutralCap = createInitialCities('late_three_kingdoms');
  neutralCap.chengdu.owner = 'neutral';
  neutralCap.chengdu.troops = 60;
  const g3 = applyEndOfRoundGrowth(neutralCap, 'late_three_kingdoms');
  assert.equal(g3.cities.chengdu.troops, 64); // +4 neutral replenish, NOT +15 capital supply
  assert.ok(!g3.capitalBonusCities.some((item) => item.cityId === 'chengdu'));

  // Combat defense: +10% on chengdu/xuchang/jianye, +0% on luoyang in 228
  const baseDef = createInitialCities('late_three_kingdoms');
  const luoyangDef = resolveCombat(
    'changan',
    'zhugeliang',
    50,
    { ...baseDef.luoyang, owner: 'neutral', troops: 50 },
    () => 0.5,
    { scenarioId: 'late_three_kingdoms' }
  );
  assert.ok(Math.abs(luoyangDef.defensePower - 50) < 1e-6);

  for (const capId of ['chengdu', 'xuchang', 'jianye'] as const) {
    const capDef = resolveCombat(
      'changan',
      'zhugeliang',
      50,
      { ...baseDef[capId], owner: 'neutral', troops: 50 },
      () => 0.5,
      { scenarioId: 'late_three_kingdoms' }
    );
    assert.ok(Math.abs(capDef.defensePower - 55) < 1e-6, `${capId} should have +10% defense`);
  }
});

test('228 Meng Huo [등갑] ambush excludes capitals (chengdu/xuchang/jianye), has +35% def, +15% atk, 1.5x fire vulnerability capped at 80%, and elimination reward', () => {
  assert.equal(getAttackMultiplier('menghuo'), 1.15);
  assert.equal(getDefenseMultiplier('menghuo', false), 1.35);
  assert.ok(Math.abs(getDefenseMultiplier('menghuo', true) - 1.45) < 1e-6);

  const cities = createInitialCities('late_three_kingdoms');
  // Give zhugeliang 7 cities including ALL 3 capitals (chengdu, xuchang, jianye) with ultra-low troops (1) in rear/front!
  // Also make hanzhong a rear city (adj: chengdu, changan — both owned by zhugeliang) with 25 troops.
  const zglCities: CityId[] = [
    'chengdu',
    'hanzhong',
    'changan',
    'jiangling',
    'xiangyang',
    'xuchang',
    'jianye',
  ];
  for (const id of zglCities) {
    cities[id].owner = 'zhugeliang';
    cities[id].troops = 80;
  }
  // Capitals have only 1 troop (and chengdu is a pure rear city!), yet Meng Huo MUST NEVER spawn on them
  cities.chengdu.troops = 1;
  cities.xuchang.troops = 1;
  cities.jianye.troops = 1;
  cities.hanzhong.troops = 25; // lowest rear non-capital (adj: chengdu & changan both zhugeliang)

  const trigger = checkAmbushAppearance(cities, 6, false, 'zhugeliang', 'late_three_kingdoms', () => 0.1);
  assert.equal(trigger.triggered, true);
  assert.equal(trigger.ambushFaction, 'menghuo');
  assert.deepEqual(trigger.betrayedCityIds, ['hanzhong']);
  assert.equal(trigger.cities.chengdu.owner, 'zhugeliang');
  assert.equal(trigger.cities.xuchang.owner, 'zhugeliang');
  assert.equal(trigger.cities.jianye.owner, 'zhugeliang');
  assert.equal(trigger.cities.hanzhong.owner, 'menghuo');
  const avg = (1 + 1 + 1 + 25 + 80 * 3) / 7;
  assert.equal(trigger.cities.hanzhong.troops, Math.max(90, Math.round(avg * 1.35)));

  // Standard faction normal fire (30%) -> 1.5x = 45% against Meng Huo
  trigger.cities.hanzhong.troops = 100;
  const stdFire = executeFireAttack(trigger.cities, 'chengdu', 'hanzhong', 0, () => 0.5);
  assert.ok(stdFire);
  assert.equal(stdFire.vineArmorAmplified, true);
  assert.equal(stdFire.lossRate, 0.45);
  assert.equal(stdFire.troopsLost, 45);

  // Lu Xun Southeast Wind great fire (60%) -> 1.5x = 90%, capped at 80% against Meng Huo
  trigger.cities.chengdu.owner = 'luxun';
  const luxunWindFire = executeFireAttack(trigger.cities, 'chengdu', 'hanzhong', 0.1, () => 0.9);
  assert.ok(luxunWindFire);
  assert.equal(luxunWindFire.grade, 'great');
  assert.equal(luxunWindFire.vineArmorAmplified, true);
  assert.equal(luxunWindFire.lossRate, 0.8);
  assert.equal(luxunWindFire.troopsLost, 80);

  // Elimination message & defeat check
  assert.ok(formatEliminationRewardMessage('menghuo').includes('남만군'));
  trigger.cities.hanzhong.owner = 'zhugeliang';
  assert.equal(hasDefeatedAmbush(true, trigger.cities, 'menghuo'), true);
});

test('Original 3 scenarios preserve single imperial capital Luoyang (+20/turn, +10% defense) and non-capital chengdu/xuchang/jianye', () => {
  for (const sid of ['three_kingdoms', 'anti_dongzhuo', 'warlords_195'] as const) {
    const cfg = getScenarioConfig(sid);
    assert.deepEqual(cfg.capitalCityIds, ['luoyang']);
    assert.equal(cfg.capitalSupplyPerTurn, 20);
    assert.equal(cfg.capitalDefenseBonus, 0.1);

    const cities = createInitialCities(sid);
    assert.equal(cities.luoyang.isImperial, true);
    assert.equal(cities.chengdu.isImperial, false);
    assert.equal(cities.xuchang.isImperial, false);
    assert.equal(cities.jianye.isImperial, false);

    // Give a non-neutral faction luoyang, chengdu, xuchang, jianye
    const holder = cfg.majorFactions[0];
    cities.luoyang.owner = holder;
    cities.luoyang.troops = 50;
    cities.chengdu.owner = holder;
    cities.chengdu.troops = 50;
    cities.xuchang.owner = holder;
    cities.xuchang.troops = 50;
    cities.jianye.owner = holder;
    cities.jianye.troops = 50;

    const growth = applyEndOfRoundGrowth(cities, sid);
    // Only luoyang receives +20 capital supply (account for yuanshao +6 in anti_dongzhuo if holder === 'yuanshao')
    const extraPerCity = holder === 'yuanshao' ? 6 : 0;
    assert.equal(growth.cities.luoyang.troops, 50 + 20 + extraPerCity);
    assert.equal(growth.cities.chengdu.troops, 50 + extraPerCity);
    assert.equal(growth.cities.xuchang.troops, 50 + extraPerCity);
    assert.equal(growth.cities.jianye.troops, 50 + extraPerCity);
    assert.equal(growth.luoyangBonusRecipient, holder);
    assert.deepEqual(growth.capitalBonusCities, [
      { cityId: 'luoyang', owner: holder, amount: 20 },
    ]);

    // Defense: luoyang +10%, chengdu +0%
    const luoyangDef = resolveCombat(
      'changan',
      'shu',
      50,
      { ...cities.luoyang, owner: 'neutral', troops: 50 },
      () => 0.5,
      { scenarioId: sid }
    );
    const chengduDef = resolveCombat(
      'hanzhong',
      'shu',
      50,
      { ...cities.chengdu, owner: 'neutral', troops: 50 },
      () => 0.5,
      { scenarioId: sid }
    );
    assert.ok(Math.abs(luoyangDef.defensePower - 55) < 1e-6);
    assert.ok(Math.abs(chengduDef.defensePower - 50) < 1e-6);
  }
});
