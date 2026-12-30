import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ABSORBED_SUNJIAN_ATTACK_LOSS_REDUCTION,
  ABSORBED_SUNJIAN_MILITIA_FLOOR,
  ALL_CITY_IDS,
  AUTO_RECRUIT_CITY_CAP,
  FACTIONS,
  INITIAL_CITIES,
  LUZHI_CITY_TROOP_CAP,
  LUZHI_MAIN_TROOPS,
  LUZHI_VANGUARD_TROOPS,
  SUNJIAN_ATTACK_LOSS_REDUCTION,
  SUNJIAN_MILITIA_FLOOR,
  getHallOfFameFactionLabel,
  getScenarioFactionColor,
  getScenarioFactionLabel,
  getScenarioFactionShortLabel,
  getScenarioFactionStats,
} from './data';
import {
  getLobbyFactionCardTitle,
  getLobbyStartButtonLabel,
} from '../components/LobbyScreen';
import {
  advanceWolfGlanceTurn,
  applyEndOfRoundGrowth,
  calculateAchievementScore,
  calculateVictoryRank,
  canUseFireAttack,
  canUseFreeTransport,
  checkAmbushAppearance,
  checkLuBuAppearance,
  countTerritories,
  countTotalTroops,
  createGreatFireMasteryModal,
  createImperialSealModal,
  createInitialCities,
  createInitialGameState,
  createRedHareHalberdModal,
  distributeCappedCityBonus,
  estimatePostCaptureTroops,
  executeFireAttack,
  executeLuzhiAiFire,
  executeMarchOrTransport,
  executeRecruit,
  formatEliminationRewardMessage,
  formatGreatFireMasteryAiLog,
  formatLuzhiDefeatSurrenderLog,
  formatRedHareHalberdAiLog,
  formatTaipingTomeAiLog,
  formatYellowTurbanDefeatSurrenderLog,
  getAiMaxActions,
  getAttackLossReduction,
  getAttackMultiplier,
  getBaseTurnAp,
  getCombatForecast,
  getDefenseMultiplier,
  getExpectedPowerRatio,
  getFireApCost,
  getFireDamageRange,
  getFireLossRate,
  getMinGarrisonTroops,
  getRecruitAmount,
  getSendTroops,
  getSunceAttackBonus,
  getTigerDefenseMilitia,
  getTigerMilitiaFloor,
  getTransportApCost,
  hasAbsorbedTrait,
  hasDefeatedAmbush,
  hasDefeatedLuBu,
  hasWolfGlance,
  isGrandOffensiveTurn,
  isMajorEliminationReward,
  planAiAction,
  recordConquestGrowthOnCapture,
  recordWolfGlanceBattleLoss,
  reserveVictoryBonusAp,
  resolveAssaultPostActionAp,
  resolveCombat,
  resolveImperialSealInheritance,
  resolveLuzhiDefeatSurrender,
  resolveMajorLegacyAbsorption,
  resolveMengHuoDefeatMastery,
  resolveNextPlayerTurnAp,
  resolveRedHareHalberdInheritance,
  resolveTaipingTomeInheritance,
  resolveYellowTurbanDefeat,
  rollFireOutcome,
  triggerThreeTurnEvent,
} from './engine';
import { MAJOR_LEGACY_FACTION_IDS, RELIC_DEFINITIONS, formatLegacyAbsorptionLog } from './relics';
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
  assert.equal(FACTIONS.lubu.attackMult, 1.2);
  assert.equal(getAttackMultiplier('lubu', { hasRedHareHalberd: true }), 1.35);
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

  const plan = planAiAction(cities, 'lubu', 'shu', undefined, 'three_kingdoms', null, 'lubu');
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
    assert.equal(Object.keys(countTerritories(res.cities)).length, 16);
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

test('all 4 classic scenarios initialize with 3 major factions (2 cities each: 70 & 55) + 9 neutral cities = 15 total', () => {
  const classicScenarios = SCENARIO_ORDER.filter((id) => id !== 'if_chaos');
  assert.equal(classicScenarios.length, 4);

  for (const scenarioId of classicScenarios) {
    const scenario = getScenarioConfig(scenarioId);
    const cities = createInitialCities(scenarioId);
    const counts = countTerritories(cities);

    assert.equal(counts.neutral, 9, `${scenarioId} must have 9 neutral cities`);
    if (scenarioId === 'late_three_kingdoms') {
      assert.equal(cities.luoyang.owner, 'simayi', '228 Luoyang starts owned by Sima Yi');
      assert.equal(cities.luoyang.troops, 55, '228 Luoyang starts with 55 troops');
    } else if (scenarioId === 'warlords_195') {
      assert.equal(cities.luoyang.owner, 'neutral', '195 Luoyang starts neutral');
      assert.equal(cities.luoyang.troops, 40, '195 Luoyang starts with 40 troops');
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

  // Spot-check 195 Warlords placements (Wei: xuchang + hefei; xiapi neutral 50; luoyang neutral 65)
  const cities195 = createInitialCities('warlords_195');
  assert.deepEqual([cities195.ye.owner, cities195.ye.troops], ['yuanshao', 70]);
  assert.deepEqual([cities195.beiping.owner, cities195.beiping.troops], ['yuanshao', 55]);
  assert.deepEqual([cities195.xuchang.owner, cities195.xuchang.troops], ['wei', 70]);
  assert.deepEqual([cities195.hefei.owner, cities195.hefei.troops], ['wei', 55]);
  assert.deepEqual([cities195.jianye.owner, cities195.jianye.troops], ['sunce', 70]);
  assert.deepEqual([cities195.kuaiji.owner, cities195.kuaiji.troops], ['sunce', 55]);
  assert.deepEqual([cities195.xiapi.owner, cities195.xiapi.troops], ['neutral', 50]);
  assert.deepEqual([cities195.luoyang.owner, cities195.luoyang.troops], ['neutral', 40]);

  // Regression check: other 3 scenarios keep their original Luoyang initial ownership & troop counts
  const reg208 = createInitialCities('three_kingdoms');
  const reg190 = createInitialCities('anti_dongzhuo');
  const reg228 = createInitialCities('late_three_kingdoms');
  assert.deepEqual([reg208.luoyang.owner, reg208.luoyang.troops], ['neutral', 75]);
  assert.deepEqual([reg190.luoyang.owner, reg190.luoyang.troops], ['neutral', 75]);
  assert.deepEqual([reg228.luoyang.owner, reg228.luoyang.troops], ['simayi', 55]);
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
  assert.equal(dzAttack.battle.pioneerBonus, 10);
  assert.equal(dzAttack.cities.luoyang.owner, 'dongzhuo');
  assert.equal(dzAttack.cities.luoyang.troops, dzAttack.battle.remainingTroops + 15 + 10);

  // 2. Yuan Shao [명문]: owned cities below AUTO_RECRUIT_CITY_CAP gain +5 troops at end of round (capped at +40 total)
  const citiesYs = createInitialCities('anti_dongzhuo');
  citiesYs.ye.troops = 30;
  citiesYs.beiping.troops = 35;
  citiesYs.xuchang.owner = 'yuanshao';
  citiesYs.xuchang.troops = 40;
  citiesYs.xiapi.owner = 'yuanshao';
  citiesYs.xiapi.troops = AUTO_RECRUIT_CITY_CAP + 7; // owned city above cap -> +0 auto-recruit
  const ysGrowth = applyEndOfRoundGrowth(citiesYs);
  assert.equal(ysGrowth.cities.ye.troops, 35);
  assert.equal(ysGrowth.cities.beiping.troops, 40);
  assert.equal(ysGrowth.cities.xuchang.troops, 45);
  assert.equal(ysGrowth.cities.xiapi.troops, AUTO_RECRUIT_CITY_CAP + 7);
  assert.equal(ysGrowth.yuanshaoBonusCities.length, 3);

  // 3. Sun Jian [맹호]: atk 1.15 vs rivals, 1.25 (+25%) vs neutral cities, minimum garrison 1 instead of 5
  assert.equal(getAttackMultiplier('sunjian'), 1.15);
  assert.equal(getAttackMultiplier('sunjian', { targetOwner: 'dongzhuo' }), 1.15);
  assert.equal(getAttackMultiplier('sunjian', { targetOwner: 'neutral' }), 1.25);
  assert.equal(getMinGarrisonTroops('sunjian'), 1);
  assert.equal(getMinGarrisonTroops('wei'), 5);
  assert.equal(getSendTroops(5, 0.8, 'sunjian'), 4); // leaves 1
  assert.equal(getSendTroops(2, 0.95, 'sunjian'), 1); // leaves 1
  assert.equal(getSendTroops(1, 0.95, 'sunjian'), 0); // cannot empty city
  assert.equal(getSendTroops(5, 0.8, 'wei'), 0);

  const citiesSj = createInitialCities('anti_dongzhuo');
  // Combat & forecast both apply 1.25 vs neutral and 1.15 vs rival
  const sjVsNeutral = resolveCombat(
    'changsha',
    'sunjian',
    100,
    { ...citiesSj.jiangling, owner: 'neutral', troops: 60 },
    () => 0.5,
    { scenarioId: 'anti_dongzhuo' }
  );
  const sjVsRival = resolveCombat(
    'changsha',
    'sunjian',
    100,
    { ...citiesSj.jiangling, owner: 'dongzhuo', troops: 60 },
    () => 0.5,
    { scenarioId: 'anti_dongzhuo' }
  );
  assert.ok(Math.abs(sjVsNeutral.attackPower - 125) < 1e-6);
  assert.ok(Math.abs(sjVsRival.attackPower - 115) < 1e-6);

  // Forecast: 100 troops (50% send = 50) vs 55 troops:
  // neutral: 50 * 1.25 / 55 = 1.136 -> 박빙, whereas 54 troops -> 50 * 1.25 / 54 = 1.157 -> 우세
  // rival:   50 * 1.15 / 54 = 1.064 -> 박빙
  const sjForecastNeutral = getCombatForecast(
    { ...citiesSj.changsha, troops: 100 },
    { ...citiesSj.jiangling, owner: 'neutral', troops: 54 },
    0.5,
    { scenarioId: 'anti_dongzhuo' }
  );
  const sjForecastRival = getCombatForecast(
    { ...citiesSj.changsha, troops: 100 },
    { ...citiesSj.jiangling, owner: 'dongzhuo', troops: 54 },
    0.5,
    { scenarioId: 'anti_dongzhuo' }
  );
  assert.equal(sjForecastNeutral, '우세');
  assert.equal(sjForecastRival, '박빙');

  // AI Sun Jian prioritizes neutral expansion (-10 effective defender discount) over equal rival
  const sjAiCities = createInitialCities('anti_dongzhuo');
  sjAiCities.changsha.troops = 100;
  sjAiCities.chaisang.troops = 10;
  sjAiCities.jiangling.owner = 'neutral';
  sjAiCities.jiangling.troops = 50;
  sjAiCities.kuaiji.owner = 'yuanshao';
  sjAiCities.kuaiji.troops = 50;
  const sjPlan = planAiAction(sjAiCities, 'sunjian', null, 'dongzhuo', 'anti_dongzhuo');
  assert.equal(sjPlan?.type, 'attack');
  if (sjPlan?.type === 'attack') {
    assert.equal(sjPlan.toId, 'jiangling');
  }

  citiesSj.changsha.troops = 5;
  const sjTransport = executeMarchOrTransport(citiesSj, 'changsha', 'chaisang', 0.8);
  assert.ok(sjTransport);
  assert.equal(sjTransport.sentTroops, 4);
  assert.equal(sjTransport.cities.changsha.troops, 1);
  assert.equal(sjTransport.cities.chaisang.troops, 59);

  // 4. Sun Ce [강습]: base atk 1.0, base def 1.0 (glass-cannon -10% removed), min garrison 5, +4% per capture up to +28%
  assert.equal(getAttackMultiplier('sunce'), 1.0);
  assert.equal(
    getAttackMultiplier('sunce', {
      scenarioId: 'warlords_195',
      conquestGrowthStacks: { sunce: 3 },
    }),
    1.12
  );
  assert.equal(
    getAttackMultiplier('sunce', {
      scenarioId: 'warlords_195',
      conquestGrowthStacks: { sunce: 9 },
    }),
    1.28
  );
  assert.equal(getMinGarrisonTroops('sunce', 'warlords_195'), 5);
  assert.equal(getDefenseMultiplier('sunce', false), 1.0);
  assert.ok(Math.abs(getDefenseMultiplier('sunce', true) - 1.1) < 1e-6);
  assert.ok(Math.abs(getDefenseMultiplier('sunce', false, false, 0.1, true) - 1.1) < 1e-6);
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

test('195 Yuan Shu spawns deterministically on turn === 3 in mid/south neutral priority order with 85 troops, 1.0/1.0/1.0 stats, no pioneer bonus, and balanced AI (1.10 threshold & 85 recruit cap)', () => {
  // Base stats for Yuan Shu are cleanly 1.0/1.0/1.0; [옥새] bonus (+10% def, +12 main city) is dynamic via imperialSealHolder
  assert.equal(FACTIONS.yuanshu.attackMult, 1.0);
  assert.equal(FACTIONS.yuanshu.defenseMult, 1.0);
  assert.equal(FACTIONS.yuanshu.recruitMult, 1.0);
  assert.equal(getAttackMultiplier('yuanshu'), 1.0);
  assert.equal(getRecruitAmount('yuanshu'), 35);
  assert.equal(getDefenseMultiplier('yuanshu', false, false, 0.1, false), 1.0);
  assert.ok(Math.abs(getDefenseMultiplier('yuanshu', false, false, 0.1, true) - 1.1) < 1e-6);
  assert.ok(Math.abs(getDefenseMultiplier('yuanshu', true, false, 0.1, true) - 1.2) < 1e-6);

  // Initial game state starts with imperialSealHolder = null
  const init195 = createInitialGameState('wei', 'playing', 'warlords_195');
  assert.equal(init195.imperialSealHolder, null);

  // Does not spawn on turn 2 or turn 4
  const baseCities = createInitialCities('warlords_195');
  assert.equal(
    checkAmbushAppearance(baseCities, 2, false, 'wei', 'warlords_195', () => 0.0).triggered,
    false
  );
  assert.equal(
    checkAmbushAppearance(baseCities, 4, false, 'wei', 'warlords_195', () => 0.0).triggered,
    false
  );

  // Turn === 3 spawns deterministically (even rng = 0.999) on first neutral in priority order ['chaisang', 'xiangyang', ...]
  const turn3Hit = checkAmbushAppearance(baseCities, 3, false, 'wei', 'warlords_195', () => 0.999);
  assert.equal(turn3Hit.triggered, true);
  assert.equal(turn3Hit.ambushFaction, 'yuanshu');
  assert.deepEqual(turn3Hit.betrayedCityIds, ['chaisang']);
  assert.equal(turn3Hit.cities.chaisang.owner, 'yuanshu');
  assert.equal(turn3Hit.cities.chaisang.troops, 85);
  assert.equal(turn3Hit.imperialSealHolder, 'yuanshu');

  // If chaisang is already taken, picks next in priority order ('xiangyang'), even if changsha has fewer troops
  const nextPriorityCities = createInitialCities('warlords_195');
  nextPriorityCities.chaisang.owner = 'sunce';
  nextPriorityCities.changsha.troops = 10;
  nextPriorityCities.xiangyang.troops = 60;
  const turn3Next = checkAmbushAppearance(
    nextPriorityCities,
    3,
    false,
    'sunce',
    'warlords_195',
    () => 0.99
  );
  assert.equal(turn3Next.triggered, true);
  assert.deepEqual(turn3Next.betrayedCityIds, ['xiangyang']);
  assert.equal(turn3Next.cities.xiangyang.troops, 85);

  // Falls back to lowest-troop remaining neutral city (e.g. xiapi) if all 8 priority cities are occupied
  const fallbackCities = createInitialCities('warlords_195');
  for (const cid of [
    'chaisang',
    'xiangyang',
    'changsha',
    'jiangling',
    'hanzhong',
    'chengdu',
    'luoyang',
    'changan',
  ] as CityId[]) {
    fallbackCities[cid].owner = 'wei';
  }
  const turn3Fallback = checkAmbushAppearance(
    fallbackCities,
    3,
    false,
    'wei',
    'warlords_195',
    () => 0.5
  );
  assert.equal(turn3Fallback.triggered, true);
  assert.deepEqual(turn3Fallback.betrayedCityIds, ['xiapi']);
  assert.equal(turn3Fallback.cities.xiapi.owner, 'yuanshu');
  assert.equal(turn3Fallback.cities.xiapi.troops, 85);

  // Skipped completely if 0 neutral cities remain on turn 3
  const noNeutralCities = createInitialCities('warlords_195');
  for (const id of ALL_CITY_IDS) {
    if (noNeutralCities[id].owner === 'neutral') {
      noNeutralCities[id].owner = 'wei';
    }
  }
  const skipped = checkAmbushAppearance(
    noNeutralCities,
    3,
    false,
    'wei',
    'warlords_195',
    () => 0.0
  );
  assert.equal(skipped.triggered, false);

  // Yuan Shu does NOT receive pioneer supply (+10) when capturing a neutral city
  const ysNeutralCap = createInitialCities('warlords_195');
  ysNeutralCap.chaisang.owner = 'yuanshu';
  ysNeutralCap.chaisang.troops = 100;
  ysNeutralCap.changsha.owner = 'neutral';
  ysNeutralCap.changsha.troops = 20;
  const ysCap = executeMarchOrTransport(ysNeutralCap, 'chaisang', 'changsha', 0.8, () => 0.5, {
    playerFaction: 'wei',
    scenarioId: 'warlords_195',
    imperialSealHolder: 'yuanshu',
  });
  assert.ok(ysCap?.battle?.attackerWon);
  assert.equal(ysCap.battle.pioneerBonus, undefined);
  assert.equal(ysCap.cities.changsha.troops, ysCap.battle.remainingTroops);

  // Yuan Shu AI recruits when < 85 troops, stops recruiting at >= 85 (grows via [옥새] +12/turn), and attacks at >= 1.10 ratio
  const ysAiCities = createInitialCities('warlords_195');
  for (const id of ALL_CITY_IDS) {
    ysAiCities[id].owner = 'wei';
    ysAiCities[id].troops = 65;
  }
  ysAiCities.chaisang.owner = 'yuanshu';
  ysAiCities.chaisang.troops = 84; // 80% send = 67 vs 65 wei (ratio 1.031 < 1.10) and 84 < 85 -> recruits
  const ysRecruitPlan = planAiAction(ysAiCities, 'yuanshu', null, 'wei', 'warlords_195', 'yuanshu');
  assert.equal(ysRecruitPlan?.type, 'recruit');

  ysAiCities.chaisang.troops = 85; // 80% send = 68 vs 65 wei (ratio 1.046 < 1.10) and 85 >= 85 -> holds (null)
  const ysHold85 = planAiAction(ysAiCities, 'yuanshu', null, 'wei', 'warlords_195', 'yuanshu');
  assert.equal(ysHold85, null);

  // After [옥새] end-of-round growth (+12), Yuan Shu reaches 97 troops (80% send = 77 vs 65 wei -> ratio 1.185 >= 1.10) -> attacks!
  const ysGrown = applyEndOfRoundGrowth(ysAiCities, 'warlords_195', 'yuanshu');
  assert.equal(ysGrown.cities.chaisang.troops, 97);
  const ysAttackAfterGrowth = planAiAction(
    ysGrown.cities,
    'yuanshu',
    null,
    'wei',
    'warlords_195',
    'yuanshu'
  );
  assert.equal(ysAttackAfterGrowth?.type, 'attack');

  // Even right at 85 troops, Yuan Shu attacks an adjacent weaker neutral/rival city when ratio >= 1.10 (68 / 60 = 1.133)
  ysAiCities.changsha.owner = 'neutral';
  ysAiCities.changsha.troops = 60;
  const ysAttackWeak = planAiAction(ysAiCities, 'yuanshu', null, 'wei', 'warlords_195', 'yuanshu');
  assert.equal(ysAttackWeak?.type, 'attack');
  if (ysAttackWeak?.type === 'attack') {
    assert.equal(ysAttackWeak.toId, 'changsha');
  }
});

test('195 Imperial Seal permanently transfers on holder elimination (player or AI) and stacks +10% def & +12 main-city growth with Luoyang', () => {
  // 1. Player (Sun Ce) eliminates Yuan Shu -> inherits Imperial Seal (+10% def offsets Sun Ce -10% def cleanly!)
  const cities = createInitialCities('warlords_195');
  cities.chaisang.owner = 'yuanshu';
  cities.chaisang.troops = 15;
  cities.jianye.owner = 'sunce';
  cities.jianye.troops = 120;

  const killYuanShu = executeMarchOrTransport(cities, 'jianye', 'chaisang', 0.8, () => 0.5, {
    playerFaction: 'sunce',
    scenarioId: 'warlords_195',
    imperialSealHolder: 'yuanshu',
  });
  assert.ok(killYuanShu?.battle?.attackerWon);
  assert.equal(countTerritories(killYuanShu.cities).yuanshu, 0);

  const playerSeal = resolveImperialSealInheritance(
    'yuanshu',
    'sunce',
    'yuanshu',
    killYuanShu.cities
  );
  assert.equal(playerSeal.transferred, true);
  assert.equal(playerSeal.previousHolder, 'yuanshu');
  assert.equal(playerSeal.nextSealHolder, 'sunce');
  const modal = createImperialSealModal('yuanshu');
  assert.equal(modal.type, 'imperial_seal');
  assert.ok(modal.description.includes('방어 +10%'));
  assert.ok(modal.description.includes('본진 병력 +12'));

  // Victory +1 AP bonus still triggers when eliminating Yuan Shu
  assert.equal(
    isMajorEliminationReward('sunce', 'yuanshu', 'sunce', killYuanShu.cities),
    true
  );

  // 2. Seal holder gets +10% defense in combat (Wei Luoyang: 1.0 + 0.10 + 0.10 = 1.20) & +12 main-city growth stacking with Luoyang +20
  const weiLuoyang = { ...killYuanShu.cities.luoyang, owner: 'wei' as const, troops: 100 };
  const combatWithSeal = resolveCombat('changan', 'sunce', 100, weiLuoyang, () => 0.5, {
    playerFaction: 'wei',
    scenarioId: 'warlords_195',
    imperialSealHolder: 'wei',
  });
  // Wei base def 1.0 + Luoyang +0.10 + Imperial Seal +0.10 = 1.20 -> defensePower = 120
  assert.ok(Math.abs(combatWithSeal.defensePower - 120) < 1e-6);

  // Sun Ce with Imperial Seal on non-capital city: 1.00 + 0.10 = 1.10 defense!
  const sunceCity = { ...killYuanShu.cities.jianye, owner: 'sunce' as const, troops: 100 };
  const sunceSealDef = resolveCombat('hefei', 'wei', 100, sunceCity, () => 0.5, {
    playerFaction: 'sunce',
    scenarioId: 'warlords_195',
    imperialSealHolder: 'sunce',
  });
  assert.ok(Math.abs(sunceSealDef.defensePower - 110) < 1e-6);

  const growthCities = createInitialCities('warlords_195');
  growthCities.luoyang.owner = 'wei';
  growthCities.luoyang.troops = 90; // highest-troop Wei city AND Luoyang
  growthCities.xuchang.owner = 'wei';
  growthCities.xuchang.troops = 50;
  const gStack = applyEndOfRoundGrowth(growthCities, 'warlords_195', 'wei');
  assert.equal(gStack.imperialSealBonusCityId, 'luoyang');
  assert.equal(gStack.imperialSealBonusHolder, 'wei');
  // Luoyang gets +20 (imperial) + +12 (seal) = +32 -> 122
  assert.equal(gStack.cities.luoyang.troops, 122);
  assert.equal(gStack.cities.xuchang.troops, 50);

  // 3. Re-inheritance chain: AI (yuanshao) holds seal, then Sun Ce eliminates yuanshao -> seal moves to sunce
  const chainCities = createInitialCities('warlords_195');
  for (const id of ALL_CITY_IDS) {
    chainCities[id].owner = 'sunce';
    chainCities[id].troops = 80;
  }
  chainCities.ye.owner = 'yuanshao';
  chainCities.ye.troops = 10;
  const sunceKill = executeMarchOrTransport(chainCities, 'xuchang', 'ye', 0.8, () => 0.5, {
    playerFaction: 'wei',
    scenarioId: 'warlords_195',
    imperialSealHolder: 'yuanshao',
  });
  assert.ok(sunceKill?.battle?.attackerWon);
  const reInherit = resolveImperialSealInheritance(
    'yuanshao',
    'sunce',
    'yuanshao',
    sunceKill.cities
  );
  assert.equal(reInherit.transferred, true);
  assert.equal(reInherit.previousHolder, 'yuanshao');
  assert.equal(reInherit.nextSealHolder, 'sunce');
});

test('Universal pioneer supply grants immediate +10 on neutral capture across all 4 scenarios for major lords only (excluded for all ambush factions), and 195 AI retains neutral priority', () => {
  // 1. All 4 scenarios grant +10 pioneerBonus when any major lord captures a neutral city
  for (const sid of [
    'three_kingdoms',
    'anti_dongzhuo',
    'warlords_195',
    'late_three_kingdoms',
  ] as const) {
    const scenario = getScenarioConfig(sid);
    const majorLord = scenario.majorFactions[0];
    const c = createInitialCities(sid);
    c.xuchang.owner = majorLord;
    c.xuchang.troops = 100;
    c.xiangyang.owner = 'neutral';
    c.xiangyang.troops = 25;
    const capNeutral = executeMarchOrTransport(c, 'xuchang', 'xiangyang', 0.8, () => 0.5, {
      playerFaction: majorLord,
      scenarioId: sid,
    });
    assert.ok(capNeutral?.battle?.attackerWon, `${sid} major lord wins neutral capture`);
    assert.equal(capNeutral.battle.pioneerBonus, 10, `${sid} major lord gets +10 pioneerBonus`);
    const extraPlunder = majorLord === 'dongzhuo' ? 15 : 0;
    assert.equal(
      capNeutral.cities.xiangyang.troops,
      capNeutral.battle.remainingTroops + extraPlunder + 10
    );
  }

  // 2. All 4 ambush factions (lubu, yellow_turban, yuanshu, menghuo) do NOT receive pioneer supply
  for (const ambush of ['lubu', 'yellow_turban', 'yuanshu', 'menghuo'] as const) {
    const c = createInitialCities('warlords_195');
    c.xuchang.owner = ambush;
    c.xuchang.troops = 120;
    c.xiangyang.owner = 'neutral';
    c.xiangyang.troops = 20;
    const capAmbush = executeMarchOrTransport(c, 'xuchang', 'xiangyang', 0.8, () => 0.5, {
      playerFaction: 'wei',
      scenarioId: 'warlords_195',
    });
    assert.ok(capAmbush?.battle?.attackerWon, `${ambush} wins neutral capture`);
    assert.equal(capAmbush.battle.pioneerBonus, undefined, `${ambush} must not get pioneerBonus`);
    assert.equal(capAmbush.cities.xiangyang.troops, capAmbush.battle.remainingTroops);
  }

  // 3. Non-neutral capture does NOT grant pioneerBonus
  const enemyCap195 = createInitialCities('warlords_195');
  enemyCap195.xuchang.troops = 100;
  enemyCap195.ye.owner = 'yuanshao';
  enemyCap195.ye.troops = 20;
  const vsEnemy = executeMarchOrTransport(enemyCap195, 'xuchang', 'ye', 0.8, () => 0.5, {
    playerFaction: 'wei',
    scenarioId: 'warlords_195',
  });
  assert.ok(vsEnemy?.battle?.attackerWon);
  assert.equal(vsEnemy.battle.pioneerBonus, undefined);

  // 4. Major AI in warlords_195 prioritizes neutral expansion (-25 effective defender discount) over rival clash
  const aiCities = createInitialCities('warlords_195');
  aiCities.xuchang.troops = 100;
  aiCities.ye.troops = 45;
  aiCities.xiangyang.troops = 55;
  aiCities.luoyang.owner = 'wei';
  aiCities.xiapi.owner = 'sunce';
  aiCities.xiapi.troops = 80;
  aiCities.hefei.owner = 'sunce';
  aiCities.hefei.troops = 80;
  const pioneerPlan = planAiAction(aiCities, 'wei', null, 'sunce', 'warlords_195', null);
  assert.equal(pioneerPlan?.type, 'attack');
  if (pioneerPlan?.type === 'attack') {
    assert.equal(pioneerPlan.toId, 'xiangyang');
  }

  // 5. When an adjacent target holds the Imperial Seal and is beatable, major AI still prioritizes hunting the seal holder
  const sealHuntCities = createInitialCities('warlords_195');
  sealHuntCities.hefei.owner = 'wei';
  sealHuntCities.hefei.troops = 100;
  sealHuntCities.xuchang.troops = 10;
  sealHuntCities.chaisang.owner = 'yuanshu';
  sealHuntCities.chaisang.troops = 55;
  sealHuntCities.xiapi.owner = 'neutral';
  sealHuntCities.xiapi.troops = 50;
  const huntPlan = planAiAction(sealHuntCities, 'wei', null, 'sunce', 'warlords_195', 'yuanshu');
  assert.equal(huntPlan?.type, 'attack');
  if (huntPlan?.type === 'attack') {
    assert.equal(huntPlan.toId, 'chaisang');
  }
});

test('228 late_three_kingdoms scenario initializes 3 major factions (2 cities each: 70/55) + 9 neutral cities', () => {
  assert.equal(SCENARIO_ORDER.length, 5);
  assert.ok(SCENARIO_ORDER.includes('late_three_kingdoms'));

  const cfg = getScenarioConfig('late_three_kingdoms');
  assert.equal(cfg.name, '228 삼국 명장전');
  assert.equal(cfg.tabLabel, '228 삼국 명장전');
  assert.equal(cfg.filterLabel, '삼국 명장전');
  assert.deepEqual(cfg.majorFactions, ['zhugeliang', 'simayi', 'luxun']);
  assert.equal(cfg.ambushFaction, 'menghuo');
  assert.ok(cfg.description.includes('촉 승상 제갈량, 위 태위 사마의, 오 대도독 육손'));
  assert.equal(FACTIONS.zhugeliang.traitName, '북벌');
  assert.equal(FACTIONS.simayi.traitName, '낭고');
  assert.equal(FACTIONS.luxun.traitName, '화계');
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

test('228 Zhuge Liang [북벌] grants 0 AP on first allied transport per turn and +10% attack', () => {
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

test('228 Lu Xun [화계] uses enhanced fire (-35%/-50% normal, -45%/-60% wind), +20% attack on fired city, and AI +10% defense', () => {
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
    cities.luoyang.troops = 20;
    cities.chengdu.owner = holder;
    cities.chengdu.troops = 20;
    cities.xuchang.owner = holder;
    cities.xuchang.troops = 20;
    cities.jianye.owner = holder;
    cities.jianye.troops = 20;

    const growth = applyEndOfRoundGrowth(cities, sid);
    // Only luoyang receives +20 capital supply (account for yuanshao +5 if holder === 'yuanshao')
    const extraPerCity = holder === 'yuanshao' ? 5 : 0;
    assert.equal(growth.cities.luoyang.troops, 20 + 20 + extraPerCity);
    assert.equal(growth.cities.chengdu.troops, 20 + extraPerCity);
    assert.equal(growth.cities.xuchang.troops, 20 + extraPerCity);
    assert.equal(growth.cities.jianye.troops, 20 + extraPerCity);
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

test('190 anti_dongzhuo Yellow Turban final city defeat reserves yellowTurbanDefeatedBy and pendingYellowTurbanSurrender for player or AI', () => {
  const initState = createInitialGameState('sunjian', 'playing', 'anti_dongzhuo');
  assert.equal(initState.yellowTurbanDefeatedBy, null);
  assert.equal(initState.pendingYellowTurbanSurrender, false);

  // 1. Partial capture (1 of 2 Yellow Turban cities remains) must NOT trigger reservation yet
  const partialCities = createInitialCities('anti_dongzhuo');
  partialCities.changsha.owner = 'sunjian';
  partialCities.changsha.troops = 100;
  partialCities.jiangling.owner = 'yellow_turban';
  partialCities.jiangling.troops = 15;
  partialCities.xiangyang.owner = 'yellow_turban';
  partialCities.xiangyang.troops = 40;

  const firstCap = executeMarchOrTransport(partialCities, 'changsha', 'jiangling', 0.8, () => 0.5, {
    playerFaction: 'sunjian',
    scenarioId: 'anti_dongzhuo',
  });
  assert.ok(firstCap?.battle?.attackerWon);
  const partialCheck = resolveYellowTurbanDefeat(
    'anti_dongzhuo',
    'sunjian',
    'yellow_turban',
    firstCap.cities,
    null
  );
  assert.equal(partialCheck.defeatedNow, false);
  assert.equal(partialCheck.yellowTurbanDefeatedBy, null);
  assert.equal(partialCheck.pendingYellowTurbanSurrender, false);

  // 2. Final Yellow Turban city capture by player sets yellowTurbanDefeatedBy & pendingYellowTurbanSurrender === true
  const playerFinalCities = createInitialCities('anti_dongzhuo');
  playerFinalCities.changsha.owner = 'sunjian';
  playerFinalCities.changsha.troops = 120;
  playerFinalCities.jiangling.owner = 'yellow_turban';
  playerFinalCities.jiangling.troops = 15;

  const playerFinish = executeMarchOrTransport(
    playerFinalCities,
    'changsha',
    'jiangling',
    0.8,
    () => 0.5,
    { playerFaction: 'sunjian', scenarioId: 'anti_dongzhuo' }
  );
  assert.ok(playerFinish?.battle?.attackerWon);
  const playerRes = resolveYellowTurbanDefeat(
    'anti_dongzhuo',
    'sunjian',
    'yellow_turban',
    playerFinish.cities,
    null
  );
  assert.equal(playerRes.defeatedNow, true);
  assert.equal(playerRes.yellowTurbanDefeatedBy, 'sunjian');
  assert.equal(playerRes.pendingYellowTurbanSurrender, true);
  assert.equal(
    formatYellowTurbanDefeatSurrenderLog('sunjian', 'sunjian'),
    '🏆 황건적 토벌 완료! [태평요술서] 노획 및 다음 정기 이벤트 시 잔당이 투항하여 병력을 충원합니다.'
  );
  // Existing player +1 AP elimination bonus remains intact
  assert.equal(
    isMajorEliminationReward('sunjian', 'yellow_turban', 'sunjian', playerFinish.cities),
    true
  );

  // 3. Final Yellow Turban city capture by AI major lord (dongzhuo) reserves for dongzhuo
  const aiFinalCities = createInitialCities('anti_dongzhuo');
  aiFinalCities.changan.owner = 'dongzhuo';
  aiFinalCities.changan.troops = 120;
  aiFinalCities.luoyang.owner = 'yellow_turban';
  aiFinalCities.luoyang.troops = 15;

  const aiFinish = executeMarchOrTransport(aiFinalCities, 'changan', 'luoyang', 0.8, () => 0.5, {
    playerFaction: 'sunjian',
    scenarioId: 'anti_dongzhuo',
  });
  assert.ok(aiFinish?.battle?.attackerWon);
  const aiRes = resolveYellowTurbanDefeat(
    'anti_dongzhuo',
    'dongzhuo',
    'yellow_turban',
    aiFinish.cities,
    null
  );
  assert.equal(aiRes.defeatedNow, true);
  assert.equal(aiRes.yellowTurbanDefeatedBy, 'dongzhuo');
  assert.equal(aiRes.pendingYellowTurbanSurrender, true);
  assert.equal(
    formatYellowTurbanDefeatSurrenderLog('dongzhuo', 'sunjian'),
    '🏆 동탁이(가) 황건적을 토벌하고 [태평요술서]를 노획했습니다! 다음 정기 이벤트 시 잔당이 동탁에게 투항합니다.'
  );
});

test('190 Yellow Turban surrender special event deterministically overrides next 3-turn event, grants +20 to all conqueror cities, and does not re-trigger', () => {
  // 1. Player conqueror (sunjian) gets +20 across all owned cities, other factions unchanged
  const cities = createInitialCities('anti_dongzhuo');
  cities.changsha.owner = 'sunjian';
  cities.changsha.troops = 60;
  cities.chaisang.owner = 'sunjian';
  cities.chaisang.troops = 45;
  cities.kuaiji.owner = 'sunjian';
  cities.kuaiji.troops = 30;
  const dongzhuoBefore = cities.changan.troops;
  const yuanshaoBefore = cities.ye.troops;

  // Even when rng() would pick plague/harvest/etc., pendingYellowTurbanSurrender overrides deterministically
  const ev = triggerThreeTurnEvent(cities, 'sunjian', () => 0.5, 'anti_dongzhuo', {
    pendingYellowTurbanSurrender: true,
    yellowTurbanDefeatedBy: 'sunjian',
  });
  assert.equal(ev.eventModal.type, 'yellow_turban_surrender');
  assert.equal(ev.eventModal.title, '🏳️ 특별 이벤트: 황건적 잔당의 투항');
  assert.equal(
    ev.eventModal.description,
    '황건적 토벌의 위세에 눌린 잔당들이 대거 항복해 귀순했습니다! 아군 모든 성지에 정예 귀순병 +20이 충원됩니다.'
  );
  assert.equal(ev.consumedYellowTurbanSurrender, true);
  assert.equal(ev.cities.changsha.troops, 80);
  assert.equal(ev.cities.chaisang.troops, 65);
  assert.equal(ev.cities.kuaiji.troops, 50);
  assert.equal(ev.cities.changan.troops, dongzhuoBefore);
  assert.equal(ev.cities.ye.troops, yuanshaoBefore);
  assert.deepEqual(ev.affectedCityIds?.sort(), ['chaisang', 'changsha', 'kuaiji']);

  // 2. After consuming (pendingYellowTurbanSurrender = false), the following 3-turn cycle runs normal random event
  const nextCycle = triggerThreeTurnEvent(ev.cities, 'sunjian', () => 0.0, 'anti_dongzhuo', {
    pendingYellowTurbanSurrender: false,
    yellowTurbanDefeatedBy: 'sunjian',
  });
  assert.equal(nextCycle.eventModal.type, 'harvest');
  assert.equal(nextCycle.consumedYellowTurbanSurrender, undefined);

  // 3. AI conqueror (yuanshao) copy & +20 troop boost across all AI-owned cities
  const aiCities = createInitialCities('anti_dongzhuo');
  aiCities.ye.troops = 70;
  aiCities.beiping.troops = 55;
  const aiEv = triggerThreeTurnEvent(aiCities, 'sunjian', () => 0.9, 'anti_dongzhuo', {
    pendingYellowTurbanSurrender: true,
    yellowTurbanDefeatedBy: 'yuanshao',
  });
  assert.equal(aiEv.eventModal.type, 'yellow_turban_surrender');
  assert.equal(
    aiEv.eventModal.description,
    '황건적을 토벌한 원소의 세력에 황건적 잔당들이 대거 항복했습니다! 원소의 모든 성지에 병력 +20이 충원됩니다.'
  );
  assert.equal(aiEv.cities.ye.troops, 90);
  assert.equal(aiEv.cities.beiping.troops, 75);
  assert.equal(aiEv.cities.changsha.troops, aiCities.changsha.troops);
});

test('190 Yellow Turban surrender safely falls back to normal event without error if conqueror was eliminated beforehand', () => {
  const cities = createInitialCities('anti_dongzhuo');
  // Eliminate yuanshao completely (0 cities)
  cities.ye.owner = 'dongzhuo';
  cities.beiping.owner = 'dongzhuo';
  assert.equal(countTerritories(cities).yuanshao, 0);

  const fallbackEv = triggerThreeTurnEvent(cities, 'sunjian', () => 0.25, 'anti_dongzhuo', {
    pendingYellowTurbanSurrender: true,
    yellowTurbanDefeatedBy: 'yuanshao',
  });
  // roll = floor(0.25 * 5) = 1 -> southeast_wind normal event, and pending flag is consumed
  assert.equal(fallbackEv.eventModal.type, 'southeast_wind');
  assert.equal(fallbackEv.consumedYellowTurbanSurrender, true);
  assert.equal(fallbackEv.bonusAp, 1);
});

test('getHallOfFameFactionLabel covers all 4 scenarios, all factions, and legacy empty scenarioId', () => {
  // 208 three_kingdoms + legacy empty/null/undefined
  assert.equal(getHallOfFameFactionLabel('wei', 'three_kingdoms'), '위(조조)');
  assert.equal(getHallOfFameFactionLabel('shu', 'three_kingdoms'), '촉(유비)');
  assert.equal(getHallOfFameFactionLabel('wu', 'three_kingdoms'), '오(손권)');
  assert.equal(getHallOfFameFactionLabel('wei', undefined), '위(조조)');
  assert.equal(getHallOfFameFactionLabel('wei', null), '위(조조)');
  assert.equal(getHallOfFameFactionLabel('wei', ''), '위(조조)');

  // 228 late_three_kingdoms
  assert.equal(getHallOfFameFactionLabel('simayi', 'late_three_kingdoms'), '위(사마의)');
  assert.equal(getHallOfFameFactionLabel('zhugeliang', 'late_three_kingdoms'), '촉(제갈량)');
  assert.equal(getHallOfFameFactionLabel('luxun', 'late_three_kingdoms'), '오(육손)');

  // 195 warlords_195
  assert.equal(getHallOfFameFactionLabel('wei', 'warlords_195'), '조조군');
  assert.equal(getHallOfFameFactionLabel('yuanshao', 'warlords_195'), '원소군');
  assert.equal(getHallOfFameFactionLabel('sunce', 'warlords_195'), '손책군');

  // 190 anti_dongzhuo
  assert.equal(getHallOfFameFactionLabel('dongzhuo', 'anti_dongzhuo'), '동탁군');
  assert.equal(getHallOfFameFactionLabel('yuanshao', 'anti_dongzhuo'), '원소군');
  assert.equal(getHallOfFameFactionLabel('sunjian', 'anti_dongzhuo'), '손견군');
});

test('getScenarioFactionLabel and warlords_195 engine logs render wei as 조조군 while preserving 위 (조조) in three_kingdoms', () => {
  // 1) Scenario label helpers
  assert.equal(getScenarioFactionLabel('wei', 'warlords_195'), '조조군');
  assert.equal(getScenarioFactionShortLabel('wei', 'warlords_195'), '조조군');
  assert.equal(getScenarioFactionLabel('wei', 'three_kingdoms'), '위 (조조)');
  assert.equal(getScenarioFactionShortLabel('wei', 'three_kingdoms'), '위');
  assert.equal(getScenarioFactionLabel('shu', 'three_kingdoms'), '촉 (유비)');
  assert.equal(getScenarioFactionLabel('wu', 'three_kingdoms'), '오 (손권)');

  // 2) Initial chronicle log
  const state195 = createInitialGameState('wei', 'playing', 'warlords_195');
  assert.ok(state195.chronicle[0].text.includes('조조군'));
  assert.ok(!state195.chronicle[0].text.includes('위 (조조)'));

  const state208 = createInitialGameState('wei', 'playing', 'three_kingdoms');
  assert.ok(state208.chronicle[0].text.includes('위 (조조)'));

  // 3) Elimination reward & Imperial Seal modal in 195 vs 208
  assert.equal(
    formatEliminationRewardMessage('wei', 'warlords_195'),
    '🏆 조조군 멸망! 다음 턴 행동력 +1 획득!'
  );
  assert.equal(
    formatEliminationRewardMessage('wei', 'three_kingdoms'),
    '🏆 조조(위) 멸망! 다음 턴 행동력 +1 획득!'
  );
  const seal195Modal = createImperialSealModal('wei', 'warlords_195');
  assert.ok(seal195Modal.subtitle.includes('조조군'));
  assert.ok(!seal195Modal.subtitle.includes('위 (조조)'));

  // 4) Harvest & Infighting 3-turn events in 195 never leak 위 for wei
  const harvest195 = triggerThreeTurnEvent(state195.cities, 'wei', () => 0.0, 'warlords_195');
  assert.ok(harvest195.eventModal.effectSummary.includes('조조군'));
  assert.ok(!harvest195.eventModal.effectSummary.includes('원소·위·'));

  const infightingCities = createInitialCities('warlords_195');
  infightingCities.xuchang.troops = 200; // make wei strongest enemy for sunce
  const infighting195 = triggerThreeTurnEvent(infightingCities, 'sunce', () => 0.9, 'warlords_195');
  assert.equal(infighting195.eventModal.type, 'warlord_infighting');
  assert.ok(infighting195.eventModal.subtitle.includes('조조군'));
  assert.ok(infighting195.eventModal.description.includes('조조군'));
  assert.ok(infighting195.eventModal.effectSummary.includes('(조조군)'));
  assert.ok(!infighting195.eventModal.description.includes('위 (조조)'));
});

test('LobbyScreen renders 조조군 (조조) card title and {ruler} 세력으로 출정하기 CTA in warlords_195 without altering other labels', () => {
  // 195 warlords_195 lobby card titles match uniform "세력군 (군주)" pattern
  assert.equal(getLobbyFactionCardTitle('wei', 'warlords_195'), '조조군 (조조)');
  assert.equal(getLobbyFactionCardTitle('yuanshao', 'warlords_195'), '원소군 (원소)');
  assert.equal(getLobbyFactionCardTitle('sunce', 'warlords_195'), '손책군 (손책)');

  // 208, 190, 228 lobby card titles remain untouched
  assert.equal(getLobbyFactionCardTitle('wei', 'three_kingdoms'), '위 (조조)');
  assert.equal(getLobbyFactionCardTitle('shu', 'three_kingdoms'), '촉 (유비)');
  assert.equal(getLobbyFactionCardTitle('wu', 'three_kingdoms'), '오 (손권)');
  assert.equal(getLobbyFactionCardTitle('dongzhuo', 'anti_dongzhuo'), '동탁군 (동탁)');
  assert.equal(getLobbyFactionCardTitle('simayi', 'late_three_kingdoms'), '위 (사마의)');

  // In-game and Hall of Fame labels for wei in warlords_195 remain 조조군
  assert.equal(getScenarioFactionLabel('wei', 'warlords_195'), '조조군');
  assert.equal(getScenarioFactionShortLabel('wei', 'warlords_195'), '조조군');
  assert.equal(getHallOfFameFactionLabel('wei', 'warlords_195'), '조조군');

  // Lobby start CTA uses uniform "{군주명} 세력으로 출정하기" for every major faction
  assert.equal(getLobbyStartButtonLabel('wei'), '조조 세력으로 출정하기');
  assert.equal(getLobbyStartButtonLabel('yuanshao'), '원소 세력으로 출정하기');
  assert.equal(getLobbyStartButtonLabel('sunce'), '손책 세력으로 출정하기');
  assert.equal(getLobbyStartButtonLabel('shu'), '유비 세력으로 출정하기');
  assert.equal(getLobbyStartButtonLabel('wu'), '손권 세력으로 출정하기');
  assert.equal(getLobbyStartButtonLabel('dongzhuo'), '동탁 세력으로 출정하기');
  assert.equal(getLobbyStartButtonLabel('sunjian'), '손견 세력으로 출정하기');
  assert.equal(getLobbyStartButtonLabel('zhugeliang'), '제갈량 세력으로 출정하기');
  assert.equal(getLobbyStartButtonLabel('simayi'), '사마의 세력으로 출정하기');
  assert.equal(getLobbyStartButtonLabel('luxun'), '육손 세력으로 출정하기');
});

test('208 Lu Bu defeat grants [적토·화극] (+15% atk), avoids Lu Bu double-counting, applies to combat & forecast, and re-inherits on elimination', () => {
  // 1) Initial game state has null holder
  const initial = createInitialGameState('shu', 'playing', 'three_kingdoms');
  assert.equal(initial.redHareHalberdHolder, null);

  // 2) Lu Bu spawn sets redHareHalberdHolder = 'lubu', yielding exact 1.35x total attack (1.20 base + 0.15 halberd)
  const spawnCities = createInitialCities('three_kingdoms');
  const shuCities: CityId[] = [
    'chengdu',
    'hanzhong',
    'jiangling',
    'changan',
    'xiangyang',
    'changsha',
    'luoyang',
    'ye',
  ];
  for (const id of shuCities) {
    spawnCities[id].owner = 'shu';
    spawnCities[id].troops = 80;
  }
  const spawned = checkAmbushAppearance(
    spawnCities,
    5,
    false,
    'shu',
    'three_kingdoms',
    () => 0.0
  );
  assert.equal(spawned.triggered, true);
  assert.equal(spawned.redHareHalberdHolder, 'lubu');
  assert.equal(FACTIONS.lubu.attackMult, 1.2);
  assert.equal(getAttackMultiplier('lubu', { hasRedHareHalberd: true }), 1.35);
  assert.equal(FACTIONS.lubu.defenseMult, 1.1);
  assert.equal(FACTIONS.lubu.recruitMult, 1.15);

  // Lu Bu combat power with redHareHalberdHolder: 'lubu' uses 1.35x (NOT 1.50x)
  const lubuDuelCities = createInitialCities('three_kingdoms');
  lubuDuelCities.hanzhong.owner = 'neutral';
  lubuDuelCities.hanzhong.troops = 50;
  const lubuBattle = resolveCombat(
    'chengdu',
    'lubu',
    100,
    lubuDuelCities.hanzhong,
    () => 0.5,
    { redHareHalberdHolder: 'lubu' }
  );
  assert.ok(Math.abs(lubuBattle.attackPower - 135) < 1e-6);

  // 3) Partial capture (Lu Bu still owns 1 city) does NOT transfer [적토·화극]
  const partialCities = createInitialCities('three_kingdoms');
  partialCities.hanzhong.owner = 'lubu';
  partialCities.hanzhong.troops = 20;
  partialCities.changan.owner = 'lubu';
  partialCities.changan.troops = 50;
  partialCities.chengdu.owner = 'shu';
  partialCities.chengdu.troops = 140;
  const partialRes = executeMarchOrTransport(
    partialCities,
    'chengdu',
    'hanzhong',
    0.8,
    () => 0.5,
    { redHareHalberdHolder: 'lubu' }
  );
  assert.ok(partialRes?.battle?.attackerWon);
  const partialInherit = resolveRedHareHalberdInheritance('lubu', 'shu', 'lubu', partialRes.cities);
  assert.equal(partialInherit.transferred, false);
  assert.equal(partialInherit.nextHolder, 'lubu');

  // 4) Eliminating Lu Bu's last city transfers [적토·화극] to player ('shu') & preserves +1 AP victory bonus
  const elimCities = createInitialCities('three_kingdoms');
  elimCities.hanzhong.owner = 'lubu';
  elimCities.hanzhong.troops = 20;
  elimCities.chengdu.owner = 'shu';
  elimCities.chengdu.troops = 140;
  const elimRes = executeMarchOrTransport(elimCities, 'chengdu', 'hanzhong', 0.8, () => 0.5, {
    redHareHalberdHolder: 'lubu',
  });
  assert.ok(elimRes?.battle?.attackerWon);
  assert.equal(isMajorEliminationReward('shu', 'lubu', 'shu', elimRes.cities), true);
  const shuInherit = resolveRedHareHalberdInheritance('lubu', 'shu', 'lubu', elimRes.cities);
  assert.equal(shuInherit.transferred, true);
  assert.equal(shuInherit.previousHolder, 'lubu');
  assert.equal(shuInherit.nextHolder, 'shu');

  const modal = createRedHareHalberdModal('lubu', 'three_kingdoms');
  assert.equal(modal.type, 'red_hare_halberd');
  assert.equal(
    modal.description,
    '🐎 적토마·방천화극 획득! [적토·화극] 공격력 +15% 영구 보너스를 얻었습니다!'
  );

  // 5) +15% attack bonus applies to both resolveCombat AND getExpectedPowerRatio / getCombatForecast
  const testCities = createInitialCities('three_kingdoms');
  testCities.chengdu.owner = 'shu';
  testCities.chengdu.troops = 125; // sends 100 at 80%
  testCities.hanzhong.owner = 'neutral';
  testCities.hanzhong.troops = 95; // 100/95 = 1.052 (박빙) vs 115/95 = 1.210 (우세)!

  const ratioWithout = getExpectedPowerRatio('shu', 100, testCities.hanzhong);
  const ratioWith = getExpectedPowerRatio('shu', 100, testCities.hanzhong, {
    redHareHalberdHolder: 'shu',
  });
  assert.ok(Math.abs(ratioWithout - 100 / 95) < 1e-6);
  assert.ok(Math.abs(ratioWith - 115 / 95) < 1e-6);
  assert.equal(getCombatForecast(testCities.chengdu, testCities.hanzhong, 0.8), '박빙');
  assert.equal(
    getCombatForecast(testCities.chengdu, testCities.hanzhong, 0.8, {
      redHareHalberdHolder: 'shu',
    }),
    '우세'
  );

  // Wei (base 1.15) with [적토·화극] reaches 1.30x attack power
  const weiBattle = resolveCombat('xuchang', 'wei', 100, testCities.hanzhong, () => 0.5, {
    redHareHalberdHolder: 'wei',
  });
  assert.ok(Math.abs(weiBattle.attackPower - 130) < 1e-6);

  // 6) AI inheritance & re-inheritance: AI 'wei' kills Lu Bu -> gets item, then 'wu' eliminates 'wei' -> re-inherits!
  const aiCities = createInitialCities('three_kingdoms');
  aiCities.xuchang.owner = 'wei';
  aiCities.xuchang.troops = 100;
  aiCities.xiapi.owner = 'wu'; // leave Wei with only xuchang
  aiCities.hefei.owner = 'wu';
  aiCities.hefei.troops = 180;
  aiCities.luoyang.owner = 'lubu';
  aiCities.luoyang.troops = 15;

  const weiKillsLuBu = executeMarchOrTransport(aiCities, 'xuchang', 'luoyang', 0.8, () => 0.5, {
    redHareHalberdHolder: 'lubu',
  });
  assert.ok(weiKillsLuBu?.battle?.attackerWon);
  const weiInherit = resolveRedHareHalberdInheritance(
    'lubu',
    'wei',
    'lubu',
    weiKillsLuBu.cities
  );
  assert.equal(weiInherit.transferred, true);
  assert.equal(weiInherit.nextHolder, 'wei');
  assert.equal(
    formatRedHareHalberdAiLog('wei', 'lubu', 'three_kingdoms'),
    '🐎 [적토·화극] 조조이(가) 여포군을(를) 토벌하고 적토마와 방천화극을 손에 넣었습니다!'
  );

  // Now wipe out Wei's remaining cities (xuchang & luoyang) so Wu eliminates Wei
  const reInheritCities = weiKillsLuBu.cities;
  reInheritCities.luoyang.owner = 'wu'; // Wei now only has xuchang
  reInheritCities.xuchang.troops = 15;
  const wuKillsWei = executeMarchOrTransport(
    reInheritCities,
    'hefei',
    'xuchang',
    0.8,
    () => 0.5,
    { redHareHalberdHolder: 'wei' }
  );
  assert.ok(wuKillsWei?.battle?.attackerWon);
  const wuReInherit = resolveRedHareHalberdInheritance(
    'wei',
    'wu',
    'wei',
    wuKillsWei.cities
  );
  assert.equal(wuReInherit.transferred, true);
  assert.equal(wuReInherit.previousHolder, 'wei');
  assert.equal(wuReInherit.nextHolder, 'wu');
  assert.equal(
    formatRedHareHalberdAiLog('wu', 'wei', 'three_kingdoms'),
    '🐎 [적토·화극] 손권이(가) 위 (조조)을(를) 토벌하고 적토마와 방천화극을 손에 넣었습니다!'
  );
});

test('228 Meng Huo defeat unlocks [남만 등갑과 화유통] (+15% Defense + 100% Great Fire), preserves Lu Xun -50%/-60%, and re-inherits on holder elimination', () => {
  // 1) Initial state starts with null
  const initial = createInitialGameState('zhugeliang', 'playing', 'late_three_kingdoms');
  assert.equal(initial.guaranteedGreatFireFaction, null);

  // 2) Eliminating Meng Huo in late_three_kingdoms grants mastery to zhugeliang/simayi/luxun
  const cities = createInitialCities('late_three_kingdoms');
  cities.chengdu.owner = 'zhugeliang';
  cities.chengdu.troops = 150;
  cities.jiangling.owner = 'menghuo';
  cities.jiangling.troops = 15;

  const win = executeMarchOrTransport(cities, 'chengdu', 'jiangling', 0.8, () => 0.5, {
    scenarioId: 'late_three_kingdoms',
  });
  assert.ok(win?.battle?.attackerWon);
  assert.equal(isMajorEliminationReward('zhugeliang', 'menghuo', 'zhugeliang', win.cities), true);

  const mastery = resolveMengHuoDefeatMastery(
    'late_three_kingdoms',
    'zhugeliang',
    'menghuo',
    win.cities,
    null
  );
  assert.equal(mastery.acquiredNow, true);
  assert.equal(mastery.nextMasteryFaction, 'zhugeliang');
  assert.equal(mastery.previousHolder, 'menghuo');

  // Exact player modal & AI log text + +15% defense multiplier without fire vulnerability
  const modal = createGreatFireMasteryModal();
  assert.equal(modal.type, 'great_fire_mastery');
  assert.equal(
    modal.description,
    '🔥 등갑 방어술과 대화계 극의 체득! 모든 성지 방어력 +15%와 함께 이후 모든 화공이 100% 대화재로 발동합니다!'
  );
  assert.equal(
    formatGreatFireMasteryAiLog('simayi'),
    '🔥 [등갑·대화계] 사마의이(가) 남만군 (맹획)을(를) 격파하고 등갑 방어술과 대화계 극의를 체득했습니다!'
  );
  assert.equal(
    getDefenseMultiplier('zhugeliang', false, false, 0.1, false, 'late_three_kingdoms', {
      hasMengHuoRelic: true,
    }),
    Number((getScenarioFactionStats('zhugeliang', 'late_three_kingdoms').defenseMult + 0.15).toFixed(4))
  );

  // 3) Re-inherits when the current holder of [남만 등갑과 화유통] is eliminated
  const simayiEliminatesZhuge = createInitialCities('late_three_kingdoms');
  for (const id of ALL_CITY_IDS) {
    if (simayiEliminatesZhuge[id].owner === 'zhugeliang') {
      simayiEliminatesZhuge[id].owner = 'simayi';
    }
  }
  const reInherited = resolveMengHuoDefeatMastery(
    'late_three_kingdoms',
    'simayi',
    'zhugeliang',
    simayiEliminatesZhuge,
    'zhugeliang'
  );
  assert.equal(reInherited.acquiredNow, true);
  assert.equal(reInherited.nextMasteryFaction, 'simayi');
  assert.equal(reInherited.previousHolder, 'zhugeliang');

  // 4) Non-late_three_kingdoms scenario never grants [대화계]
  const wrongScenario = resolveMengHuoDefeatMastery(
    'three_kingdoms',
    'zhugeliang',
    'menghuo',
    win.cities,
    null
  );
  assert.equal(wrongScenario.acquiredNow, false);
  assert.equal(wrongScenario.nextMasteryFaction, null);

  // 5) rollFireOutcome & executeFireAttack deterministically produce 'great' across rng 0.0 / 0.5 / 0.99
  const rngSamples = [0.0, 0.5, 0.99];

  // Zhuge Liang & Sima Yi: normal turn 45%, Southeast Wind 55%
  for (const strategist of ['zhugeliang', 'simayi'] as const) {
    assert.deepEqual(getFireDamageRange(0, strategist, true), {
      minRate: 0.45,
      maxRate: 0.45,
      minPct: 45,
      maxPct: 45,
    });
    assert.deepEqual(getFireDamageRange(0.1, strategist, true), {
      minRate: 0.55,
      maxRate: 0.55,
      minPct: 55,
      maxPct: 55,
    });
    for (const r of rngSamples) {
      assert.deepEqual(rollFireOutcome(0, () => r, strategist, true), {
        grade: 'great',
        lossRate: 0.45,
      });
      assert.deepEqual(rollFireOutcome(0.1, () => r, strategist, true), {
        grade: 'great',
        lossRate: 0.55,
      });
    }
  }

  // Lu Xun [화계]: normal turn 50%, Southeast Wind 60%
  assert.deepEqual(getFireDamageRange(0, 'luxun', true), {
    minRate: 0.5,
    maxRate: 0.5,
    minPct: 50,
    maxPct: 50,
  });
  assert.deepEqual(getFireDamageRange(0.1, 'luxun', true), {
    minRate: 0.6,
    maxRate: 0.6,
    minPct: 60,
    maxPct: 60,
  });
  for (const r of rngSamples) {
    assert.deepEqual(rollFireOutcome(0, () => r, 'luxun', true), {
      grade: 'great',
      lossRate: 0.5,
    });
    assert.deepEqual(rollFireOutcome(0.1, () => r, 'luxun', true), {
      grade: 'great',
      lossRate: 0.6,
    });
  }

  // executeFireAttack end-to-end verification (100 troops target)
  const fireCities = createInitialCities('late_three_kingdoms');
  fireCities.chengdu.owner = 'zhugeliang';
  fireCities.jiangling.owner = 'neutral';
  fireCities.jiangling.troops = 100;
  for (const r of rngSamples) {
    const zhugeNormal = executeFireAttack(
      fireCities,
      'chengdu',
      'jiangling',
      0,
      () => r,
      'zhugeliang'
    );
    assert.ok(zhugeNormal);
    assert.equal(zhugeNormal.grade, 'great');
    assert.equal(zhugeNormal.lossRate, 0.45);
    assert.equal(zhugeNormal.troopsLost, 45);
    assert.equal(zhugeNormal.cities.jiangling.troops, 55);

    const zhugeWind = executeFireAttack(
      fireCities,
      'chengdu',
      'jiangling',
      0.1,
      () => r,
      'zhugeliang'
    );
    assert.ok(zhugeWind);
    assert.equal(zhugeWind.grade, 'great');
    assert.equal(zhugeWind.lossRate, 0.55);
    assert.equal(zhugeWind.troopsLost, 55);
  }

  // Lu Xun executeFireAttack + fired-city +20% attack bonus preserved
  fireCities.jianye.owner = 'luxun';
  fireCities.hefei.owner = 'neutral';
  fireCities.hefei.troops = 100;
  for (const r of rngSamples) {
    const luxunNormal = executeFireAttack(fireCities, 'jianye', 'hefei', 0, () => r, 'luxun');
    assert.ok(luxunNormal);
    assert.equal(luxunNormal.grade, 'great');
    assert.equal(luxunNormal.lossRate, 0.5);
    assert.equal(luxunNormal.troopsLost, 50);

    const luxunWind = executeFireAttack(fireCities, 'jianye', 'hefei', 0.1, () => r, 'luxun');
    assert.ok(luxunWind);
    assert.equal(luxunWind.grade, 'great');
    assert.equal(luxunWind.lossRate, 0.6);
    assert.equal(luxunWind.troopsLost, 60);
  }
  assert.equal(getAttackMultiplier('luxun', { targetFiredThisTurn: true }), 1.2);

  // Non-holder faction still rolls normal rules even if another faction holds [대화계]
  const nonHolderFire = executeFireAttack(
    fireCities,
    'chengdu',
    'jiangling',
    0,
    () => 0.1,
    'luxun'
  );
  assert.ok(nonHolderFire);
  assert.equal(nonHolderFire.grade, 'minor');
  assert.equal(nonHolderFire.lossRate, 0.2);

  // Southeast Wind 3-turn event copy reflects guaranteed damage when player holds [대화계]
  const windEvZhuge = triggerThreeTurnEvent(
    fireCities,
    'zhugeliang',
    () => 0.25,
    'late_three_kingdoms',
    { guaranteedGreatFireFaction: 'zhugeliang' }
  );
  assert.equal(windEvZhuge.eventModal.type, 'southeast_wind');
  assert.ok(windEvZhuge.eventModal.effectSummary.includes('-55% 확정!'));

  const windEvLuxun = triggerThreeTurnEvent(
    fireCities,
    'luxun',
    () => 0.25,
    'late_three_kingdoms',
    { guaranteedGreatFireFaction: 'luxun' }
  );
  assert.equal(windEvLuxun.eventModal.type, 'southeast_wind');
  assert.ok(windEvLuxun.eventModal.effectSummary.includes('-60% 확정!'));
});

test('if_chaos initializes 4 non-adjacent corner rebel factions, relic holders, scenario-only colors & stats, and preserves classic scenarios', () => {
  assert.equal(SCENARIO_ORDER.length, 5);
  assert.equal(SCENARIO_ORDER[4], 'if_chaos');

  const cfg = getScenarioConfig('if_chaos');
  assert.equal(cfg.name, 'IF · 천하대란');
  assert.equal(cfg.difficultyTag, '고난도 ★');
  assert.deepEqual(cfg.majorFactions, ['lubu', 'yellow_turban', 'yuanshu', 'menghuo']);
  assert.equal(cfg.ambushFaction, 'luzhi');

  const cities = createInitialCities('if_chaos');
  const counts = countTerritories(cities);
  assert.equal(counts.yellow_turban, 2);
  assert.equal(counts.lubu, 2);
  assert.equal(counts.yuanshu, 2);
  assert.equal(counts.menghuo, 2);
  assert.equal(counts.neutral, 7);
  assert.equal(counts.luzhi, 0);

  // Exact starting territories & troops
  assert.deepEqual([cities.ye.owner, cities.ye.troops], ['yellow_turban', 70]);
  assert.deepEqual([cities.beiping.owner, cities.beiping.troops], ['yellow_turban', 55]);
  assert.deepEqual([cities.changan.owner, cities.changan.troops], ['lubu', 70]);
  assert.deepEqual([cities.hanzhong.owner, cities.hanzhong.troops], ['lubu', 55]);
  assert.deepEqual([cities.jianye.owner, cities.jianye.troops], ['yuanshu', 70]);
  assert.deepEqual([cities.hefei.owner, cities.hefei.troops], ['yuanshu', 55]);
  assert.deepEqual([cities.jiangling.owner, cities.jiangling.troops], ['menghuo', 70]);
  assert.deepEqual([cities.changsha.owner, cities.changsha.troops], ['menghuo', 55]);
  assert.deepEqual([cities.luoyang.owner, cities.luoyang.troops, cities.luoyang.isImperial], ['neutral', 85, true]);

  // Turn-1 non-adjacent guarantee: no two different rebel factions start adjacent
  for (const id of ALL_CITY_IDS) {
    const c = cities[id];
    if (c.owner === 'neutral') continue;
    for (const adjId of c.adjacent) {
      const adj = cities[adjId];
      assert.ok(
        adj.owner === 'neutral' || adj.owner === c.owner,
        `if_chaos Turn 1 non-adjacent violated: ${c.id}(${c.owner}) touches ${adj.id}(${adj.owner})`
      );
    }
  }

  // Starting relic holders in createInitialGameState
  const initState = createInitialGameState('yellow_turban', 'playing', 'if_chaos');
  assert.equal(initState.redHareHalberdHolder, 'lubu');
  assert.equal(initState.imperialSealHolder, 'yuanshu');
  assert.equal(initState.taipingTomeHolder, 'yellow_turban');
  assert.equal(initState.selectedCityId, 'ye');
  assert.equal(initState.ap, 2);
  assert.equal(initState.turnMaxAp, 2);

  // Scenario-only color overrides (classic scenarios stay untouched)
  assert.equal(getScenarioFactionColor('yellow_turban', 'if_chaos').color, '#facc15');
  assert.equal(getScenarioFactionColor('yellow_turban', 'if_chaos').textColor, '#261900');
  assert.equal(getScenarioFactionColor('yellow_turban', 'if_chaos').darkColor, '#854d0e');
  assert.equal(getScenarioFactionColor('luzhi', 'if_chaos').color, '#c27803');
  assert.equal(getScenarioFactionColor('luzhi', 'if_chaos').isImperialGold, true);
  assert.equal(getScenarioFactionColor('lubu', 'if_chaos').color, '#b91c1c');
  assert.equal(getScenarioFactionColor('yuanshu', 'if_chaos').color, '#7e22ce');
  assert.equal(getScenarioFactionColor('menghuo', 'if_chaos').color, '#15803d');
  // Classic scenario colors remain untouched
  assert.equal(getScenarioFactionColor('yellow_turban', 'anti_dongzhuo').color, FACTIONS.yellow_turban.color);
  assert.equal(getScenarioFactionColor('lubu', 'three_kingdoms').color, FACTIONS.lubu.color);
  assert.equal(getScenarioFactionColor('yuanshu', 'warlords_195').color, FACTIONS.yuanshu.color);
  assert.equal(getScenarioFactionColor('menghuo', 'late_three_kingdoms').color, FACTIONS.menghuo.color);

  // Scenario-only rebel stat overrides
  const lubuStats = getScenarioFactionStats('lubu', 'if_chaos');
  assert.equal(lubuStats.attackMult, 1.2);
  assert.equal(lubuStats.defenseMult, 1.0);
  assert.equal(lubuStats.recruitMult, 0.8);
  assert.equal(
    getAttackMultiplier('lubu', { scenarioId: 'if_chaos', hasRedHareHalberd: true }),
    1.35
  );
  const yuanshuStats = getScenarioFactionStats('yuanshu', 'if_chaos');
  assert.equal(yuanshuStats.attackMult, 1.0);
  assert.equal(yuanshuStats.defenseMult, 1.05);
  assert.equal(yuanshuStats.recruitMult, 0.85);
  assert.equal(
    getDefenseMultiplier('yuanshu', false, false, 0.1, true, 'if_chaos'),
    1.15
  );
  // End-to-end combat power ratio verifies redHareHalberdHolder (1.35) vs imperialSealHolder (1.15)
  const ratioLubuVsYuanshu = getExpectedPowerRatio(
    'lubu',
    100,
    { ...cities.jianye, troops: 100 },
    { scenarioId: 'if_chaos', redHareHalberdHolder: 'lubu', imperialSealHolder: 'yuanshu' }
  );
  assert.ok(Math.abs(ratioLubuVsYuanshu - 1.35 / 1.15) < 0.001);
  const ytStats = getScenarioFactionStats('yellow_turban', 'if_chaos');
  assert.equal(ytStats.attackMult, 0.9);
  assert.equal(ytStats.defenseMult, 0.9);
  assert.equal(ytStats.recruitMult, 1.45);
  const mhStats = getScenarioFactionStats('menghuo', 'if_chaos');
  assert.equal(mhStats.attackMult, 1.1);
  assert.equal(mhStats.defenseMult, 1.3);
  assert.equal(mhStats.recruitMult, 0.85);
  const lzStats = getScenarioFactionStats('luzhi', 'if_chaos');
  assert.equal(lzStats.attackMult, 1.35);
  assert.equal(lzStats.defenseMult, 1.4);
  assert.equal(lzStats.recruitMult, 1.2);

  // Relic inheritance & absorption works in if_chaos when a rival rebel loses their last city
  const lubuDefeatedCities = createInitialCities('if_chaos');
  lubuDefeatedCities.changan.owner = 'yellow_turban';
  lubuDefeatedCities.hanzhong.owner = 'yellow_turban';
  const rhRes = resolveRedHareHalberdInheritance('lubu', 'yellow_turban', 'lubu', lubuDefeatedCities);
  assert.equal(rhRes.transferred, true);
  assert.equal(rhRes.nextHolder, 'yellow_turban');

  const ysDefeatedCities = createInitialCities('if_chaos');
  ysDefeatedCities.jianye.owner = 'lubu';
  ysDefeatedCities.hefei.owner = 'lubu';
  const sealRes = resolveImperialSealInheritance('yuanshu', 'lubu', 'yuanshu', ysDefeatedCities);
  assert.equal(sealRes.transferred, true);
  assert.equal(sealRes.nextSealHolder, 'lubu');

  const mhDefeatedCities = createInitialCities('if_chaos');
  mhDefeatedCities.jiangling.owner = 'yuanshu';
  mhDefeatedCities.changsha.owner = 'yuanshu';
  const mhMastery = resolveMengHuoDefeatMastery('if_chaos', 'yuanshu', 'menghuo', mhDefeatedCities, null);
  assert.equal(mhMastery.acquiredNow, true);
  assert.equal(mhMastery.nextMasteryFaction, 'yuanshu');

  const ytDefeatedCities = createInitialCities('if_chaos');
  ytDefeatedCities.ye.owner = 'lubu';
  ytDefeatedCities.beiping.owner = 'lubu';
  const ytSurrender = resolveYellowTurbanDefeat('if_chaos', 'lubu', 'yellow_turban', ytDefeatedCities, null);
  assert.equal(ytSurrender.defeatedNow, true);
  assert.equal(ytSurrender.yellowTurbanDefeatedBy, 'lubu');
  assert.equal(ytSurrender.pendingYellowTurbanSurrender, true);

  // Hall of fame & faction labels for if_chaos
  assert.equal(getHallOfFameFactionLabel('yellow_turban', 'if_chaos'), '황건군');
  assert.equal(getScenarioFactionLabel('luzhi', 'if_chaos'), '한실 토벌군 (노식)');
});

test('if_chaos 3-turn Grand Offensive AP cycle gives 3 AP on turns 3, 6, 9 and stacks cleanly with victory bonus AP', () => {
  assert.equal(isGrandOffensiveTurn('if_chaos', 1), false);
  assert.equal(isGrandOffensiveTurn('if_chaos', 2), false);
  assert.equal(isGrandOffensiveTurn('if_chaos', 3), true);
  assert.equal(isGrandOffensiveTurn('if_chaos', 4), false);
  assert.equal(isGrandOffensiveTurn('if_chaos', 5), false);
  assert.equal(isGrandOffensiveTurn('if_chaos', 6), true);
  assert.equal(isGrandOffensiveTurn('if_chaos', 9), true);

  assert.equal(getBaseTurnAp('if_chaos', 1), 2);
  assert.equal(getBaseTurnAp('if_chaos', 2), 2);
  assert.equal(getBaseTurnAp('if_chaos', 3), 3);
  assert.equal(getBaseTurnAp('if_chaos', 6), 3);
  // Classic scenarios stay 2 AP on turn 3
  assert.equal(isGrandOffensiveTurn('three_kingdoms', 3), false);
  assert.equal(getBaseTurnAp('three_kingdoms', 3), 2);

  // Stacks with elimination nextTurnBonusAp (+1) -> 4 AP on Grand Offensive turn
  const stacked = resolveNextPlayerTurnAp(getBaseTurnAp('if_chaos', 3), 1, 0);
  assert.equal(stacked.turnMaxAp, 4);
  assert.equal(stacked.ap, 4);
  assert.equal(stacked.victoryApBonusActive, true);
});

test('if_chaos Lu Zhi guaranteed Turn 5 (or early Turn 4 with >=6 cities) descent, 50% Luoyang retreat, +15/200 cap growth, and Phalanx fire halving vs Great Fire pierce', () => {
  // Does not descend on Turn 4 if no rebel has >=6 cities
  const normalT4 = createInitialCities('if_chaos');
  const t4NoTrigger = checkAmbushAppearance(normalT4, 4, false, 'yellow_turban', 'if_chaos');
  assert.equal(t4NoTrigger.triggered, false);

  // Early Turn 4 descent if any rebel owns >=6 cities
  const snowballT4 = createInitialCities('if_chaos');
  snowballT4.xiapi.owner = 'yellow_turban';
  snowballT4.xuchang.owner = 'yellow_turban';
  snowballT4.luoyang.owner = 'yellow_turban';
  snowballT4.luoyang.troops = 80;
  snowballT4.xiangyang.owner = 'yellow_turban'; // 6 cities total
  const earlyT4 = checkAmbushAppearance(snowballT4, 4, false, 'yellow_turban', 'if_chaos');
  assert.equal(earlyT4.triggered, true);
  assert.equal(earlyT4.ambushFaction, 'luzhi');
  assert.equal(earlyT4.cities.luoyang.owner, 'luzhi');
  assert.equal(earlyT4.cities.luoyang.troops, LUZHI_MAIN_TROOPS);
  assert.equal(earlyT4.betrayedCityIds?.length, 2);
  // 50% of Luoyang's 80 troops (=40) retreated to weakest adjacent yellow_turban city (ye/xuchang/xiangyang)
  const retreatedSum =
    earlyT4.cities.ye.troops +
    earlyT4.cities.xuchang.troops +
    earlyT4.cities.xiangyang.troops;
  const origAdjacentSum =
    snowballT4.ye.troops + snowballT4.xuchang.troops + snowballT4.xiangyang.troops;
  assert.ok(
    retreatedSum >= origAdjacentSum + 40 - 105,
    'Luoyang previous garrison retreats 50% to an adjacent allied city'
  );

  // Guaranteed Turn 5 descent: vanguard takes #1 rebel's weakest city while retaining >=1 city
  const t5Cities = createInitialCities('if_chaos');
  t5Cities.xuchang.owner = 'lubu';
  t5Cities.xuchang.troops = 40; // Lu Bu has 3 cities -> #1 rebel; xuchang is weakest
  const t5Res = checkAmbushAppearance(t5Cities, 5, false, 'yellow_turban', 'if_chaos');
  assert.equal(t5Res.triggered, true);
  assert.equal(t5Res.ambushFaction, 'luzhi');
  assert.equal(t5Res.cities.luoyang.owner, 'luzhi');
  assert.equal(t5Res.cities.luoyang.troops, 135);
  assert.equal(t5Res.cities.xuchang.owner, 'luzhi');
  assert.equal(t5Res.cities.xuchang.troops, LUZHI_VANGUARD_TROOPS);
  assert.equal(countTerritories(t5Res.cities).lubu, 2);

  // Fallback: if all rebels only have 1 city each, vanguard takes a Luoyang-adjacent neutral city
  const oneCityEach = createInitialCities('if_chaos');
  oneCityEach.beiping.owner = 'neutral';
  oneCityEach.hanzhong.owner = 'neutral';
  oneCityEach.hefei.owner = 'neutral';
  oneCityEach.changsha.owner = 'neutral';
  const fallbackRes = checkAmbushAppearance(oneCityEach, 5, false, 'yellow_turban', 'if_chaos');
  assert.equal(fallbackRes.triggered, true);
  assert.equal(fallbackRes.betrayedCityIds?.length, 2);
  const secondBase = fallbackRes.betrayedCityIds![1];
  assert.ok(oneCityEach.luoyang.adjacent.includes(secondBase));
  assert.equal(fallbackRes.cities[secondBase].owner, 'luzhi');
  assert.equal(fallbackRes.cities[secondBase].troops, 105);

  // End-of-round growth: Yellow Turban +4/city, Lu Zhi +15 capped at 200
  const growCities = createInitialCities('if_chaos');
  growCities.luoyang.owner = 'luzhi';
  growCities.luoyang.troops = 190;
  growCities.xuchang.owner = 'luzhi';
  growCities.xuchang.troops = 120;
  const grown = applyEndOfRoundGrowth(growCities, 'if_chaos', 'yuanshu').cities;
  // Luoyang gets +20 (imperial) + 15 (luzhi max-troop city) -> clamped to LUZHI_CITY_TROOP_CAP (200)
  assert.equal(grown.luoyang.troops, LUZHI_CITY_TROOP_CAP);
  // Yellow Turban cities get +4 each
  assert.equal(grown.ye.troops, growCities.ye.troops + 4);
  assert.equal(grown.beiping.troops, growCities.beiping.troops + 4);

  // Imperial Guard Phalanx fire halving (50%) vs [대화계] full 100% pierce
  const fireTestCities = createInitialCities('if_chaos');
  fireTestCities.luoyang.owner = 'luzhi';
  fireTestCities.luoyang.troops = 100;
  fireTestCities.ye.owner = 'yellow_turban';
  fireTestCities.ye.troops = 80;
  // Standard normal fire (30%) is halved against Lu Zhi -> 15% (15 troops lost)
  const halvedFire = executeFireAttack(
    fireTestCities,
    'ye',
    'luoyang',
    0,
    () => 0.95,
    null
  );
  assert.ok(halvedFire);
  assert.equal(halvedFire.luzhiFireHalved, true);
  assert.equal(halvedFire.luzhiFirePierced, false);
  assert.equal(halvedFire.lossRate, 0.15);
  assert.equal(halvedFire.troopsLost, 15);

  // Southeast Wind great fire (55%) without [대화계] is also halved -> 27.5% (28 troops lost)
  const halvedWindFire = executeFireAttack(
    fireTestCities,
    'ye',
    'luoyang',
    0.1,
    () => 0.95,
    null
  );
  assert.ok(halvedWindFire);
  assert.equal(halvedWindFire.luzhiFireHalved, true);
  assert.equal(halvedWindFire.lossRate, 0.275);
  assert.equal(halvedWindFire.troopsLost, 28);

  // [대화계] holder bypasses Lu Zhi's Phalanx halving for full 45% (and 55% with Southeast Wind)
  const piercedFire = executeFireAttack(
    fireTestCities,
    'ye',
    'luoyang',
    0,
    () => 0.1,
    'yellow_turban'
  );
  assert.ok(piercedFire);
  assert.equal(piercedFire.luzhiFireHalved, false);
  assert.equal(piercedFire.luzhiFirePierced, true);
  assert.equal(piercedFire.lossRate, 0.45);
  assert.equal(piercedFire.troopsLost, 45);

  const piercedWindFire = executeFireAttack(
    fireTestCities,
    'ye',
    'luoyang',
    0.1,
    () => 0.1,
    'yellow_turban'
  );
  assert.ok(piercedWindFire);
  assert.equal(piercedWindFire.luzhiFireHalved, false);
  assert.equal(piercedWindFire.luzhiFirePierced, true);
  assert.equal(piercedWindFire.lossRate, 0.55);
  assert.equal(piercedWindFire.troopsLost, 55);
});

test('if_chaos Lu Zhi 3-AP AI prioritizes fire on adjacent >=75 rebel city (max 1/turn, 25% base / 38% vs Meng Huo), marches aggressively, and respects 200 recruit cap', () => {
  assert.equal(getAiMaxActions('luzhi'), 3);
  assert.equal(getAiMaxActions('lubu'), 2);
  assert.equal(getAiMaxActions('yellow_turban'), 2);

  // 1. Prioritizes fire attack when adjacent rebel city has >= 75 troops and fire not yet used
  const aiCities = createInitialCities('if_chaos');
  aiCities.luoyang.owner = 'luzhi';
  aiCities.luoyang.troops = 135;
  aiCities.ye.owner = 'yellow_turban';
  aiCities.ye.troops = 90;
  aiCities.changan.owner = 'lubu';
  aiCities.changan.troops = 60;

  const firePlan = planAiAction(
    aiCities,
    'luzhi',
    'yellow_turban',
    'yellow_turban',
    'if_chaos',
    'yuanshu',
    'lubu',
    false
  );
  assert.ok(firePlan);
  assert.equal(firePlan.type, 'fire');
  if (firePlan.type === 'fire') {
    assert.equal(firePlan.fromId, 'luoyang');
    assert.equal(firePlan.toId, 'ye');
  }

  // Execute Lu Zhi fire on normal rebel (25%) vs Meng Huo (37.5% -> 38%)
  const normalBurn = executeLuzhiAiFire(aiCities, 'luoyang', 'ye');
  assert.ok(normalBurn);
  assert.equal(normalBurn.vineArmorAmplified, false);
  assert.equal(normalBurn.lossRate, 0.25);
  assert.equal(normalBurn.troopsLost, 23);

  aiCities.changan.owner = 'menghuo';
  aiCities.changan.troops = 100;
  const mhBurn = executeLuzhiAiFire(aiCities, 'luoyang', 'changan');
  assert.ok(mhBurn);
  assert.equal(mhBurn.vineArmorAmplified, true);
  assert.equal(mhBurn.lossRate, 0.375);
  assert.equal(mhBurn.troopsLost, 38);

  // 2. Once fire is already used this turn, Lu Zhi switches to aggressive march (not fire)
  const secondPlan = planAiAction(
    aiCities,
    'luzhi',
    'yellow_turban',
    'yellow_turban',
    'if_chaos',
    'yuanshu',
    'lubu',
    true
  );
  assert.ok(secondPlan);
  assert.equal(secondPlan.type, 'attack');

  // 3. Recruit respects LUZHI_CITY_TROOP_CAP (200)
  const capCities = createInitialCities('if_chaos');
  capCities.luoyang.owner = 'luzhi';
  capCities.luoyang.troops = 195;
  const recruited = executeRecruit(capCities, 'luoyang', 'if_chaos');
  assert.equal(recruited.cities.luoyang.troops, LUZHI_CITY_TROOP_CAP);
  assert.equal(recruited.gained, 5);
});

test('Yuan Shao [명문] +5/city with +40 total cap distributes floor(40/count) and +1 remainder to lowest-troop cities', () => {
  // 8 cities: every city receives exact +5 (= 40 total)
  const eightCities = createInitialCities('anti_dongzhuo');
  const ys8Ids: CityId[] = [
    'beiping',
    'ye',
    'xiapi',
    'xuchang',
    'hefei',
    'jianye',
    'kuaiji',
    'chaisang',
  ];
  for (const id of ALL_CITY_IDS) {
    eightCities[id].owner = ys8Ids.includes(id) ? 'yuanshao' : 'neutral';
    eightCities[id].troops = 30;
  }
  const res8 = distributeCappedCityBonus(eightCities, 'yuanshao', 5, 40);
  assert.equal(res8.length, 8);
  assert.equal(
    res8.reduce((sum, e) => sum + e.amount, 0),
    40
  );
  for (const id of ys8Ids) {
    assert.equal(eightCities[id].troops, 35);
  }

  // 11 non-capital cities below cap: floor(40 / 11) = 3, remainder 7 -> 7 lowest-troop cities get +4, 4 highest get +3 (= 40 total)
  const elevenCities = createInitialCities('anti_dongzhuo');
  const nonCapitalIds = ALL_CITY_IDS.filter((id) => id !== 'luoyang');
  const ys11Ids = nonCapitalIds.slice(0, 11);
  for (const id of ALL_CITY_IDS) {
    elevenCities[id].owner = 'neutral';
    elevenCities[id].troops = 40;
  }
  for (let i = 0; i < ys11Ids.length; i += 1) {
    const id = ys11Ids[i];
    elevenCities[id].owner = 'yuanshao';
    elevenCities[id].troops = 10 + i * 3; // 10..40, strictly ascending and well below AUTO_RECRUIT_CITY_CAP
  }
  const growth11 = applyEndOfRoundGrowth(elevenCities, 'anti_dongzhuo');
  const ysEntries11 = growth11.yuanshaoCityBonuses.filter((e) => !e.isAbsorbed);
  assert.equal(ysEntries11.length, 11);
  assert.equal(
    ysEntries11.reduce((sum, e) => sum + e.amount, 0),
    40
  );
  for (let i = 0; i < 11; i += 1) {
    const id = ys11Ids[i];
    const expectedBonus = i < 7 ? 4 : 3;
    assert.equal(
      growth11.cities[id].troops,
      10 + i * 3 + expectedBonus,
      `City index ${i} (${id}) expected +${expectedBonus}`
    );
  }

  // 15 cities below cap: floor(40 / 15) = 2, remainder 10 -> total added by [명문] is exact 40
  const fifteenCities = createInitialCities('warlords_195');
  for (let i = 0; i < ALL_CITY_IDS.length; i += 1) {
    const id = ALL_CITY_IDS[i];
    fifteenCities[id].owner = 'yuanshao';
    fifteenCities[id].troops = 40 - i; // 40..26, all < AUTO_RECRUIT_CITY_CAP
  }
  const res15 = distributeCappedCityBonus(fifteenCities, 'yuanshao', 5, 40);
  assert.equal(res15.length, 15);
  assert.equal(
    res15.reduce((sum, e) => sum + e.amount, 0),
    40
  );
});

test('Sima Yi [낭고] & absorbed [+낭고] 2-turn unbroken defense triggers 3 AP counter-offensive, resets on battle loss, and stacks with elimination +1 AP', () => {
  assert.equal(hasWolfGlance('simayi', 'late_three_kingdoms'), true);
  assert.equal(hasWolfGlance('zhugeliang', 'late_three_kingdoms'), false);
  assert.equal(
    hasWolfGlance('zhugeliang', 'late_three_kingdoms', { zhugeliang: ['simayi'] }),
    true
  );
  // Excluded in if_chaos
  assert.equal(hasWolfGlance('lubu', 'if_chaos', { lubu: ['simayi'] }), false);

  let streak: Record<string, number> = {};
  let lost: Record<string, boolean> = {};

  // Turn 1 start does not advance streak
  const t1 = advanceWolfGlanceTurn('simayi', 1, 'late_three_kingdoms', {}, streak, lost);
  assert.equal(t1.triggered, false);
  assert.equal(t1.streakAfter, 0);

  // Turn 2 start after unbroken Turn 1 -> streak 1/2
  const t2 = advanceWolfGlanceTurn('simayi', 2, 'late_three_kingdoms', {}, t1.unbrokenDefenseStreak, t1.lostCitySinceLastTurn);
  assert.equal(t2.triggered, false);
  assert.equal(t2.streakAfter, 1);

  // Turn 3 start after unbroken Turn 2 -> streak hits 2/2 -> triggers 3 AP and resets streak to 0
  const t3 = advanceWolfGlanceTurn('simayi', 3, 'late_three_kingdoms', {}, t2.unbrokenDefenseStreak, t2.lostCitySinceLastTurn);
  assert.equal(t3.triggered, true);
  assert.equal(t3.streakAfter, 0);

  // Stacks with elimination nextTurnBonusAp (+1) -> 3 + 1 = 4 AP!
  const apWithElim = resolveNextPlayerTurnAp(t3.triggered ? 3 : 2, 1, 0);
  assert.equal(apWithElim.turnMaxAp, 4);
  assert.equal(apWithElim.ap, 4);
  assert.equal(apWithElim.victoryApBonusActive, true);

  // AI Wolf-Glance gets 3 actions instead of 2
  assert.equal(getAiMaxActions('simayi', false), 2);
  assert.equal(getAiMaxActions('simayi', true), 3);

  // Battle city loss immediately resets streak to 0 and blocks next turn increment
  streak = { simayi: 1 };
  lost = { simayi: false };
  const afterLoss = recordWolfGlanceBattleLoss(streak, lost, 'simayi');
  assert.equal(afterLoss.unbrokenDefenseStreak.simayi, 0);
  assert.equal(afterLoss.lostCitySinceLastTurn.simayi, true);

  const nextAfterLoss = advanceWolfGlanceTurn(
    'simayi',
    4,
    'late_three_kingdoms',
    {},
    afterLoss.unbrokenDefenseStreak,
    afterLoss.lostCitySinceLastTurn
  );
  assert.equal(nextAfterLoss.triggered, false);
  assert.equal(nextAfterLoss.streakAfter, 0);
  assert.equal(nextAfterLoss.lostCitySinceLastTurn.simayi, false);

  // Absorbed [+낭고] on Shu/Zhuge Liang also triggers 2-turn unbroken 3 AP
  const absorbedMap = { zhugeliang: ['simayi'] };
  const zT2 = advanceWolfGlanceTurn('zhugeliang', 2, 'late_three_kingdoms', absorbedMap, {}, {});
  assert.equal(zT2.streakAfter, 1);
  const zT3 = advanceWolfGlanceTurn(
    'zhugeliang',
    3,
    'late_three_kingdoms',
    absorbedMap,
    zT2.unbrokenDefenseStreak,
    zT2.lostCitySinceLastTurn
  );
  assert.equal(zT3.triggered, true);
});

test('[태평요술서] normalizes <1.0 recruitMult to 1.0 (35 troops), adds 0 to >=1.0 lords, and re-inherits on holder elimination', () => {
  // 190 Dong Zhuo: base recruitMult 0.85 (30) -> normalized to 1.0 (35) with Taiping Tome
  assert.equal(getRecruitAmount('dongzhuo', 'anti_dongzhuo'), 30);
  assert.equal(
    getRecruitAmount('dongzhuo', 'anti_dongzhuo', { taipingTomeHolder: 'dongzhuo' }),
    35
  );
  // 190 Yuan Shao (1.0 -> 35) & Sun Jian (1.0 -> 35) gain 0 extra from Taiping Tome
  assert.equal(
    getRecruitAmount('yuanshao', 'anti_dongzhuo', { taipingTomeHolder: 'yuanshao' }),
    35
  );
  assert.equal(
    getRecruitAmount('sunjian', 'anti_dongzhuo', { taipingTomeHolder: 'sunjian' }),
    35
  );

  // if_chaos rebels (<1.0): Lu Bu (0.8 -> 28), Yuan Shu (0.85 -> 30), Meng Huo (0.85 -> 30) all normalize to 35
  assert.equal(getRecruitAmount('lubu', 'if_chaos'), 28);
  assert.equal(getRecruitAmount('lubu', 'if_chaos', { taipingTomeHolder: 'lubu' }), 35);
  assert.equal(getRecruitAmount('yuanshu', 'if_chaos'), 30);
  assert.equal(getRecruitAmount('yuanshu', 'if_chaos', { taipingTomeHolder: 'yuanshu' }), 35);
  assert.equal(getRecruitAmount('menghuo', 'if_chaos'), 30);
  assert.equal(getRecruitAmount('menghuo', 'if_chaos', { taipingTomeHolder: 'menghuo' }), 35);
  // Yellow Turban (1.45 -> 51) unchanged
  assert.equal(
    getRecruitAmount('yellow_turban', 'if_chaos', { taipingTomeHolder: 'yellow_turban' }),
    51
  );

  // Re-inheritance: Yellow Turban -> Dong Zhuo -> Sun Jian
  const cities1 = createInitialCities('anti_dongzhuo');
  for (const id of ALL_CITY_IDS) {
    if (cities1[id].owner === 'yellow_turban') cities1[id].owner = 'dongzhuo';
  }
  const firstTransfer = resolveTaipingTomeInheritance('yellow_turban', 'dongzhuo', 'yellow_turban', cities1);
  assert.equal(firstTransfer.transferred, true);
  assert.equal(firstTransfer.nextHolder, 'dongzhuo');
  assert.equal(firstTransfer.previousHolder, 'yellow_turban');

  for (const id of ALL_CITY_IDS) {
    if (cities1[id].owner === 'dongzhuo') cities1[id].owner = 'sunjian';
  }
  const secondTransfer = resolveTaipingTomeInheritance('dongzhuo', 'sunjian', 'dongzhuo', cities1);
  assert.equal(secondTransfer.transferred, true);
  assert.equal(secondTransfer.nextHolder, 'sunjian');
  assert.equal(secondTransfer.previousHolder, 'dongzhuo');
  assert.ok(formatTaipingTomeAiLog('sunjian', 'dongzhuo', 'anti_dongzhuo').includes('태평요술서'));
});

test('if_chaos Lu Zhi defeat [한실 대장군 병부] grants instant +15 troops to every conqueror city (including 15th-city unification score)', () => {
  const cities = createInitialCities('if_chaos');
  // Simulate 15th-city unification capture where Lu Bu just took Lu Zhi's final city (kuaiji)
  for (const id of ALL_CITY_IDS) {
    cities[id].owner = 'lubu';
    cities[id].troops = 60;
  }
  const beforeTotal = countTotalTroops(cities, 'lubu');
  assert.equal(beforeTotal, 900);

  const surrender = resolveLuzhiDefeatSurrender('if_chaos', 'lubu', 'luzhi', cities, false);
  assert.equal(surrender.triggered, true);
  assert.equal(surrender.bonusPerCity, 15);
  assert.equal(surrender.affectedCityIds.length, 15);

  const afterTotal = countTotalTroops(surrender.cities, 'lubu');
  assert.equal(afterTotal, 900 + 15 * 15); // +225 troops across all 15 cities!

  const scoreBefore = calculateAchievementScore(12, beforeTotal, true);
  const scoreAfter = calculateAchievementScore(12, afterTotal, true);
  assert.equal(scoreAfter.totalScore - scoreBefore.totalScore, 225);

  // Never triggers twice or in classic scenarios
  const duplicate = resolveLuzhiDefeatSurrender('if_chaos', 'lubu', 'luzhi', surrender.cities, true);
  assert.equal(duplicate.triggered, false);
  const wrongScenario = resolveLuzhiDefeatSurrender('three_kingdoms', 'wei', 'luzhi', surrender.cities, false);
  assert.equal(wrongScenario.triggered, false);
  assert.ok(formatLuzhiDefeatSurrenderLog('lubu', 'lubu', 15).includes('+15명씩 즉시 편입'));
});

test('4 historical scenarios major warlord legacy absorption transfers all 10 traits, chains/deduplicates, excludes self & if_chaos, and defines all 15 relics', () => {
  // All 15 relics exist with complete non-empty metadata and exact 5/2/4/4 categoryBadge taxonomy
  assert.equal(Object.keys(RELIC_DEFINITIONS).length, 15);
  assert.equal(MAJOR_LEGACY_FACTION_IDS.length, 10);
  const allDefs = Object.values(RELIC_DEFINITIONS);
  for (const relic of allDefs) {
    assert.ok(relic.name.length > 0);
    assert.ok(relic.categoryBadge.length > 0);
    assert.ok(relic.flavorQuote.length > 0);
    assert.ok(relic.effectSummary.length > 0);
  }
  assert.equal(
    allDefs.filter((r) => r.categoryBadge === '📜 역사 보물 노획').length,
    5
  );
  assert.equal(
    allDefs.filter((r) => r.categoryBadge === '👑 명분 · 문벌 계승').length,
    2
  );
  assert.equal(
    allDefs.filter((r) => r.categoryBadge === '⚔️ 정예 군세 편입').length,
    4
  );
  assert.equal(
    allDefs.filter((r) => r.categoryBadge === '🔥 병략 · 비기 체득').length,
    4
  );

  // Chain absorption in three_kingdoms: Wu eliminates Wei (gets 'wei'), then Shu eliminates Wu (gets 'wu' + 'wei')
  const tkCities = createInitialCities('three_kingdoms');
  for (const id of ALL_CITY_IDS) {
    if (tkCities[id].owner === 'wei') tkCities[id].owner = 'wu';
  }
  const step1 = resolveMajorLegacyAbsorption('three_kingdoms', 'wu', 'wei', tkCities, {});
  assert.equal(step1.absorbedNow, true);
  assert.deepEqual(step1.newlyAcquired, ['wei']);
  assert.deepEqual(step1.nextAbsorbedTraits.wu, ['wei']);

  for (const id of ALL_CITY_IDS) {
    if (tkCities[id].owner === 'wu') tkCities[id].owner = 'shu';
  }
  const step2 = resolveMajorLegacyAbsorption(
    'three_kingdoms',
    'shu',
    'wu',
    tkCities,
    step1.nextAbsorbedTraits
  );
  assert.equal(step2.absorbedNow, true);
  assert.deepEqual(step2.newlyAcquired, ['wu', 'wei']);
  assert.deepEqual(step2.nextAbsorbedTraits.shu, ['wu', 'wei']);
  assert.ok(
    formatLegacyAbsorptionLog('shu', 'wu', step2.newlyAcquired, 'three_kingdoms', 'shu').includes(
      '「강동 수군과 화공 선단」·「맹덕신서」'
    )
  );

  // Self-ID exclusion & deduplication
  assert.equal(hasAbsorbedTrait('shu', 'shu', 'three_kingdoms', { shu: ['shu'] }), false);

  // Excluded in if_chaos
  const chaosCities = createInitialCities('if_chaos');
  chaosCities.changan.owner = 'yellow_turban';
  chaosCities.hanzhong.owner = 'yellow_turban';
  const chaosNoLegacy = resolveMajorLegacyAbsorption('if_chaos', 'yellow_turban', 'lubu', chaosCities, {});
  assert.equal(chaosNoLegacy.absorbedNow, false);
  assert.deepEqual(chaosNoLegacy.newlyAcquired, []);

  // Verify all 10 absorbed trait mechanical effects:
  // 1) [+명문] yuanshao: +4/city capped at +32 (for cities below AUTO_RECRUIT_CITY_CAP)
  const dzWithYs = createInitialCities('anti_dongzhuo');
  for (let i = 0; i < 10; i += 1) {
    dzWithYs[ALL_CITY_IDS[i]].owner = 'dongzhuo';
    dzWithYs[ALL_CITY_IDS[i]].troops = 20;
  }
  for (let i = 10; i < 15; i += 1) {
    dzWithYs[ALL_CITY_IDS[i]].owner = 'sunjian';
  }
  const dzGrowth = applyEndOfRoundGrowth(dzWithYs, 'anti_dongzhuo', null, {
    dongzhuo: ['yuanshao'],
  });
  const absorbedBonuses = dzGrowth.yuanshaoCityBonuses.filter(
    (e) => e.owner === 'dongzhuo' && e.isAbsorbed
  );
  assert.equal(absorbedBonuses.length, 10);
  assert.equal(
    absorbedBonuses.reduce((s, e) => s + e.amount, 0),
    32
  );

  // 2) [+폭정] dongzhuo: +10% attack & +10 plunder on capture
  assert.equal(
    getAttackMultiplier('sunjian', {
      scenarioId: 'anti_dongzhuo',
      absorbedTraits: { sunjian: ['dongzhuo'] },
    }),
    1.25
  );
  const sjPlunderCities = createInitialCities('anti_dongzhuo');
  sjPlunderCities.changsha.owner = 'sunjian';
  sjPlunderCities.changsha.troops = 120;
  sjPlunderCities.jiangling.owner = 'yuanshao';
  sjPlunderCities.jiangling.troops = 20;
  const sjCapture = executeMarchOrTransport(
    sjPlunderCities,
    'changsha',
    'jiangling',
    0.8,
    () => 0.5,
    {
      scenarioId: 'anti_dongzhuo',
      absorbedTraits: { sunjian: ['dongzhuo'] },
    }
  );
  assert.ok(sjCapture?.battle?.attackerWon);
  assert.equal(sjCapture.battle.plunderBonus, 10);

  // 3) [+맹호] sunjian: +10% attack & minimum garrison 1
  assert.equal(
    getAttackMultiplier('yuanshao', {
      scenarioId: 'anti_dongzhuo',
      absorbedTraits: { yuanshao: ['sunjian'] },
    }),
    1.1
  );
  assert.equal(
    getMinGarrisonTroops('yuanshao', 'anti_dongzhuo', { yuanshao: ['sunjian'] }),
    1
  );
  assert.equal(
    getSendTroops(5, 0.8, 'yuanshao', 'anti_dongzhuo', { yuanshao: ['sunjian'] }),
    4
  );

  // 4) [+패도] wei (+10% atk) & 5) [+강습] sunce (+2% atk per capture up to +14%)
  assert.equal(
    getAttackMultiplier('shu', {
      scenarioId: 'three_kingdoms',
      absorbedTraits: { shu: ['wei'] },
    }),
    1.1
  );
  assert.equal(
    getAttackMultiplier('wei', {
      scenarioId: 'warlords_195',
      absorbedTraits: { wei: ['sunce'] },
      conquestGrowthStacks: { wei: 0 },
    }),
    1.15
  );
  assert.equal(
    getAttackMultiplier('wei', {
      scenarioId: 'warlords_195',
      absorbedTraits: { wei: ['sunce'] },
      conquestGrowthStacks: { wei: 7 },
    }),
    1.29
  );

  // 6) [+인덕] shu (+20% recruit: Wei 1.0 -> 1.2 => 42 troops)
  assert.equal(
    getRecruitAmount('wei', 'three_kingdoms', { absorbedTraits: { wei: ['shu'] } }),
    42
  );

  // 7) [+화공] wu (+10% defense & 1st fire 0 AP)
  assert.equal(
    getDefenseMultiplier('shu', false, false, 0.1, false, 'three_kingdoms', {
      absorbedTraits: { shu: ['wu'] },
    }),
    1.1
  );
  assert.equal(getFireApCost('shu', 0, 'three_kingdoms', { shu: ['wu'] }), 0);
  assert.equal(getFireApCost('shu', 1, 'three_kingdoms', { shu: ['wu'] }), 1);
  assert.equal(canUseFireAttack('shu', 0, 0, 1, 'three_kingdoms', { shu: ['wu'] }), true);

  // 8) [+북벌] zhugeliang (1st friendly transport 0 AP)
  assert.equal(
    getTransportApCost('simayi', false, 'late_three_kingdoms', { simayi: ['zhugeliang'] }),
    0
  );
  assert.equal(
    getTransportApCost('simayi', true, 'late_three_kingdoms', { simayi: ['zhugeliang'] }),
    1
  );
  const ltkCities = createInitialCities('late_three_kingdoms');
  assert.equal(
    canUseFreeTransport('simayi', false, ltkCities, 'luoyang', 'late_three_kingdoms', {
      simayi: ['zhugeliang'],
    }),
    true
  );

  // 9) [+낭고] simayi (+10% defense) & 10) [+화계] luxun (+20% atk vs fired city this turn)
  assert.equal(
    getDefenseMultiplier('zhugeliang', false, false, 0.1, false, 'late_three_kingdoms', {
      absorbedTraits: { zhugeliang: ['simayi'] },
    }),
    1.1
  );
  assert.equal(
    getAttackMultiplier('zhugeliang', {
      scenarioId: 'late_three_kingdoms',
      targetFiredThisTurn: true,
      absorbedTraits: { zhugeliang: ['luxun'] },
    }),
    1.3
  );
});

test('Sun Jian [맹호] victorious march attack loss reduction (40%) keeps 100% surviving troops in captured city with zero rearguard return', () => {
  assert.equal(getAttackLossReduction('sunjian', 'anti_dongzhuo'), SUNJIAN_ATTACK_LOSS_REDUCTION);
  assert.equal(getAttackLossReduction('dongzhuo', 'anti_dongzhuo'), 0);

  // 1) Successful neutral capture at 95% total offensive:
  // 100% of surviving troops stay in conquered city (+10 neutral pioneer bonus), origin keeps exact unsent troops (no rearguard return)
  const citiesWin = createInitialCities('anti_dongzhuo');
  citiesWin.changsha.owner = 'sunjian';
  citiesWin.changsha.troops = 70; // 95% sends 66, leaves 4
  citiesWin.jiangling.owner = 'neutral';
  citiesWin.jiangling.troops = 40;

  // Baseline without loss reduction: sent=66, atk=66*1.25=82.5, def=40 => rawLoss = round(66 * 40 / 82.5) = 32
  // With 40% reduction: losses = round(32 * 0.6) = 19 (saved 13 troops), remaining = 47, captured city = 47 + 10 = 57
  const winRes = executeMarchOrTransport(
    citiesWin,
    'changsha',
    'jiangling',
    0.95,
    () => 0.5,
    { scenarioId: 'anti_dongzhuo' }
  );
  assert.ok(winRes && winRes.kind === 'battle' && winRes.battle?.attackerWon);
  assert.equal(winRes.sentTroops, 66);
  assert.equal(winRes.sentTroops - winRes.battle.remainingTroops, 19);
  assert.equal(winRes.battle.lossSaved, 13);
  assert.equal(winRes.battle.remainingTroops, 47);
  assert.equal('rearguardReturnTroops' in winRes.battle, false);
  assert.equal(winRes.cities.changsha.troops, 4); // exact 70 - 66 = 4 (no rearguard return)
  assert.equal(winRes.cities.jiangling.owner, 'sunjian');
  assert.equal(winRes.cities.jiangling.troops, 57); // 47 surviving + 10 pioneer bonus

  // When origin has 20 troops and sends 95% (19 sent, 1 left), origin stays at 1 real troop
  const citiesAllIn = createInitialCities('anti_dongzhuo');
  citiesAllIn.changsha.owner = 'sunjian';
  citiesAllIn.changsha.troops = 20; // 95% sends 19, leaves 1
  citiesAllIn.jiangling.owner = 'dongzhuo';
  citiesAllIn.jiangling.troops = 10;
  const allInRes = executeMarchOrTransport(
    citiesAllIn,
    'changsha',
    'jiangling',
    0.95,
    () => 0.5,
    { scenarioId: 'anti_dongzhuo' }
  );
  assert.ok(allInRes && allInRes.battle?.attackerWon);
  assert.equal(allInRes.cities.changsha.troops, 1);
  assert.equal(allInRes.cities.jiangling.troops, allInRes.battle.remainingTroops);

  // 2) Failed attack: loss reduction does NOT trigger on defeat
  const citiesFail = createInitialCities('anti_dongzhuo');
  citiesFail.changsha.owner = 'sunjian';
  citiesFail.changsha.troops = 12; // 95% sends 11, leaves 1
  citiesFail.jiangling.owner = 'dongzhuo';
  citiesFail.jiangling.troops = 90;

  const failRes = executeMarchOrTransport(
    citiesFail,
    'changsha',
    'jiangling',
    0.95,
    () => 0.5,
    { scenarioId: 'anti_dongzhuo' }
  );
  assert.ok(failRes && failRes.kind === 'battle' && failRes.battle && !failRes.battle.attackerWon);
  assert.equal(failRes.battle.lossSaved, undefined);
  assert.equal(failRes.cities.changsha.troops, 1);

  // 3) estimatePostCaptureTroops matches deterministic victorious remaining troops (47, before +10 pioneer supply)
  const estimated = estimatePostCaptureTroops('sunjian', 66, citiesWin.jiangling, {
    scenarioId: 'anti_dongzhuo',
  });
  assert.equal(estimated, 47);
});

test('Sun Jian [맹호] non-counted defense militia floor (20) guarantees 20 defense without inflating troop totals, marchable troops, or score', () => {
  assert.equal(getTigerMilitiaFloor('sunjian', 'anti_dongzhuo'), SUNJIAN_MILITIA_FLOOR);
  assert.equal(getTigerMilitiaFloor('dongzhuo', 'anti_dongzhuo'), 0);

  const cities = createInitialCities('anti_dongzhuo');
  for (const id of ALL_CITY_IDS) {
    cities[id].owner = 'neutral';
    cities[id].troops = 40;
  }
  cities.changsha.owner = 'sunjian';
  cities.changsha.troops = 1; // 1 real troop -> 19 non-counted militia (= 20 defense)
  cities.chaisang.owner = 'sunjian';
  cities.chaisang.troops = 12; // 12 real troops -> 8 non-counted militia (= 20 defense)
  cities.kuaiji.owner = 'sunjian';
  cities.kuaiji.troops = 20; // >= 20 real troops -> 0 militia

  assert.equal(getTigerDefenseMilitia(cities.changsha, 'anti_dongzhuo'), 19);
  assert.equal(getTigerDefenseMilitia(cities.chaisang, 'anti_dongzhuo'), 8);
  assert.equal(getTigerDefenseMilitia(cities.kuaiji, 'anti_dongzhuo'), 0);

  // Non-counted militia NEVER inflate total faction troops, marchable troops, or Hall of Fame score
  assert.equal(countTotalTroops(cities, 'sunjian'), 1 + 12 + 20);
  assert.equal(getSendTroops(cities.changsha.troops, 0.95, 'sunjian'), 0); // 1 real troop cannot march
  assert.equal(getSendTroops(cities.chaisang.troops, 0.95, 'sunjian'), 11); // leaves 1 real troop
  const scoreWithReal33 = calculateAchievementScore(10, countTotalTroops(cities, 'sunjian'), false);
  const scoreWithInflated60 = calculateAchievementScore(10, 60, false);
  assert.equal(scoreWithReal33.troopBonus, 33);
  assert.ok(scoreWithReal33.totalScore < scoreWithInflated60.totalScore);

  // Combat forecast reflects the 20 defense floor:
  // Yuan Shao sending 15 troops (80% of 20) vs Changsha (1 real + 19 militia = 20 defense): 15 / 20 = 0.75 -> '열세'
  cities.jiangling.owner = 'yuanshao';
  cities.jiangling.troops = 20;
  assert.equal(
    getCombatForecast(cities.jiangling, cities.changsha, 0.8, { scenarioId: 'anti_dongzhuo' }),
    '열세'
  );

  // Case A: Repelled attack against 1 real troop + 19 militia = 20 defense:
  // Attacker sends 15 -> totalDefLosses = round(20 * 15 / 20) = 15 <= 19 militia!
  // Militia absorbs all 15 casualties and vanishes after combat -> Changsha remains at exact 1 real troop!
  const repelled1 = executeMarchOrTransport(
    cities,
    'jiangling',
    'changsha',
    0.8,
    () => 0.5,
    { scenarioId: 'anti_dongzhuo' }
  );
  assert.ok(repelled1 && repelled1.battle && !repelled1.battle.attackerWon);
  assert.equal(repelled1.battle.reliefMilitiaTroops, 19);
  assert.equal(repelled1.cities.changsha.troops, 1);

  // Case B: Repelled attack against 12 real troops + 8 militia = 20 defense:
  // Attacker sends 15 -> totalDefLosses = 15 > 8 militia -> excess 7 deducted from 12 real troops -> 5 real troops remain
  cities.hefei.owner = 'yuanshao';
  cities.hefei.troops = 20; // 80% sends 15
  const repelled12 = executeMarchOrTransport(
    cities,
    'hefei',
    'chaisang',
    0.8,
    () => 0.5,
    { scenarioId: 'anti_dongzhuo' }
  );
  assert.ok(repelled12 && repelled12.battle && !repelled12.battle.attackerWon);
  assert.equal(repelled12.battle.reliefMilitiaTroops, 8);
  assert.equal(repelled12.cities.chaisang.troops, 5);
});

test('Absorbed [+맹호] (20% loss reduction & 10 militia floor) and Yuan Shao [명문]/[+명문] per-city auto-recruit cap (48) work end-to-end', () => {
  const absorbedTiger = { yuanshao: ['sunjian'] };
  assert.equal(
    getAttackLossReduction('yuanshao', 'anti_dongzhuo', absorbedTiger),
    ABSORBED_SUNJIAN_ATTACK_LOSS_REDUCTION
  );
  assert.equal(
    getTigerMilitiaFloor('yuanshao', 'anti_dongzhuo', absorbedTiger),
    ABSORBED_SUNJIAN_MILITIA_FLOOR
  );

  // 1) Absorbed [+맹호]: 20% victorious attack loss reduction & 10 non-counted defense militia floor
  const cities = createInitialCities('anti_dongzhuo');
  for (const id of ALL_CITY_IDS) {
    cities[id].owner = 'neutral';
    cities[id].troops = 40;
  }
  cities.ye.owner = 'yuanshao';
  cities.ye.troops = 60; // 95% sends 57, leaves 3
  cities.xiapi.owner = 'neutral';
  cities.xiapi.troops = 30;

  const winRes = executeMarchOrTransport(cities, 'ye', 'xiapi', 0.95, () => 0.5, {
    scenarioId: 'anti_dongzhuo',
    absorbedTraits: absorbedTiger,
  });
  assert.ok(winRes && winRes.battle?.attackerWon);
  assert.ok((winRes.battle.lossSaved ?? 0) > 0);
  assert.equal(winRes.cities.ye.troops, 3); // no rearguard return

  cities.ye.troops = 2; // 2 real + 8 militia = 10 defense floor
  assert.equal(getTigerDefenseMilitia(cities.ye, 'anti_dongzhuo', absorbedTiger), 8);
  cities.ye.troops = 10; // at floor -> 0 militia
  assert.equal(getTigerDefenseMilitia(cities.ye, 'anti_dongzhuo', absorbedTiger), 0);

  // 2) Yuan Shao [명문] & absorbed [+명문] per-city auto-recruit cap (48):
  // < 48 clamps to 48, >= 48 receives +0, while manual recruit & allied transport exceed 48 normally!
  const capCities = createInitialCities('anti_dongzhuo');
  for (const id of ALL_CITY_IDS) {
    capCities[id].owner = 'neutral';
    capCities[id].troops = 40;
  }
  capCities.beiping.owner = 'yuanshao';
  capCities.beiping.troops = AUTO_RECRUIT_CITY_CAP - 3; // 45 -> clamps at 48 (+3)
  capCities.ye.owner = 'yuanshao';
  capCities.ye.troops = AUTO_RECRUIT_CITY_CAP; // 48 -> +0
  capCities.xiapi.owner = 'yuanshao';
  capCities.xiapi.troops = AUTO_RECRUIT_CITY_CAP + 12; // 60 -> +0

  capCities.changan.owner = 'dongzhuo';
  capCities.changan.troops = AUTO_RECRUIT_CITY_CAP - 2; // 46 -> clamps at 48 (+2 via [+명문])
  capCities.hanzhong.owner = 'dongzhuo';
  capCities.hanzhong.troops = AUTO_RECRUIT_CITY_CAP + 5; // 53 -> +0

  const grown = applyEndOfRoundGrowth(capCities, 'anti_dongzhuo', null, {
    dongzhuo: ['yuanshao'],
  });
  assert.equal(grown.cities.beiping.troops, AUTO_RECRUIT_CITY_CAP);
  assert.equal(grown.cities.ye.troops, AUTO_RECRUIT_CITY_CAP);
  assert.equal(grown.cities.xiapi.troops, AUTO_RECRUIT_CITY_CAP + 12);
  assert.equal(grown.cities.changan.troops, AUTO_RECRUIT_CITY_CAP);
  assert.equal(grown.cities.hanzhong.troops, AUTO_RECRUIT_CITY_CAP + 5);

  // Manual recruit exceeds AUTO_RECRUIT_CITY_CAP normally
  const afterRecruit = executeRecruit(grown.cities, 'ye', 'anti_dongzhuo');
  assert.ok(afterRecruit.cities.ye.troops > AUTO_RECRUIT_CITY_CAP);

  // Allied transport exceeds AUTO_RECRUIT_CITY_CAP normally
  const afterTransport = executeMarchOrTransport(
    grown.cities,
    'xiapi',
    'ye',
    0.5,
    () => 0.5,
    { scenarioId: 'anti_dongzhuo' }
  );
  assert.ok(afterTransport && afterTransport.kind === 'transport');
  assert.ok(afterTransport.cities.ye.troops > AUTO_RECRUIT_CITY_CAP);

  // AI Yuan Shao naturally transports troops out of a capped rear city (beiping at 48) toward the front (ye)
  const aiRear = createInitialCities('anti_dongzhuo');
  for (const id of ALL_CITY_IDS) {
    aiRear[id].owner = 'dongzhuo';
    aiRear[id].troops = 120;
  }
  aiRear.beiping.owner = 'yuanshao';
  aiRear.beiping.troops = AUTO_RECRUIT_CITY_CAP; // 48 (pure rear: only adjacent to allied ye)
  aiRear.ye.owner = 'yuanshao';
  aiRear.ye.troops = 48; // frontline facing strong enemies -> cannot attack safely
  const rearPlan = planAiAction(aiRear, 'yuanshao', null, 'sunjian', 'anti_dongzhuo');
  assert.equal(rearPlan?.type, 'transport');
  if (rearPlan?.type === 'transport') {
    assert.equal(rearPlan.fromId, 'beiping');
    assert.equal(rearPlan.toId, 'ye');
  }
});

test('Sun Ce [강습] conquest growth (+4% up to +28%) & infinite combo AP rules, plus absorbed [+강습] (+2% up to +14% & 1st capture +1 AP) work end-to-end', () => {
  // 1) Sun Ce conquest growth stacks from 0 -> 7 (+4% each, capped at +28%)
  let stacks: Record<string, number> = {};
  for (let i = 1; i <= 9; i += 1) {
    const res = recordConquestGrowthOnCapture('sunce', 'warlords_195', {}, stacks);
    stacks = res.nextStacks;
    if (i <= 7) {
      assert.equal(res.gainedPct, 4);
      assert.equal(stacks.sunce, i);
      assert.equal(res.totalBonusPct, i * 4);
      assert.equal(res.isNativeSunce, true);
    } else {
      assert.equal(res.gainedPct, 0);
      assert.equal(stacks.sunce, 7);
      assert.equal(res.totalBonusPct, 28);
    }
  }
  assert.ok(Math.abs(getSunceAttackBonus('sunce', 'warlords_195', {}, stacks) - 0.28) < 1e-6);

  // 2-A) Pre-combo (streak === 0): 2x recruit (2 -> 1 -> 0) and pre-combo failed attack (2 -> 1) deduct 1 AP normally without forcing end-turn
  const preRecruit1 = resolveAssaultPostActionAp({
    faction: 'sunce',
    actionKind: 'non_attack',
    currentAp: 2,
    actionCost: 1,
    hadAbsorbedSunceBefore: false,
    sunceStreakThisTurn: 0,
    absorbedSunceApRecoveredThisTurn: false,
  });
  assert.equal(preRecruit1.nextAp, 1);
  assert.equal(preRecruit1.nextSunceStreak, 0);
  assert.equal(preRecruit1.forceEndTurn, false);

  const preRecruit2 = resolveAssaultPostActionAp({
    faction: 'sunce',
    actionKind: 'non_attack',
    currentAp: preRecruit1.nextAp,
    actionCost: 1,
    hadAbsorbedSunceBefore: false,
    sunceStreakThisTurn: preRecruit1.nextSunceStreak,
    absorbedSunceApRecoveredThisTurn: false,
  });
  assert.equal(preRecruit2.nextAp, 0);
  assert.equal(preRecruit2.nextSunceStreak, 0);
  assert.equal(preRecruit2.forceEndTurn, false);

  const preFailFirstAttack = resolveAssaultPostActionAp({
    faction: 'sunce',
    actionKind: 'attack_fail',
    currentAp: 2,
    actionCost: 1,
    hadAbsorbedSunceBefore: false,
    sunceStreakThisTurn: 0,
    absorbedSunceApRecoveredThisTurn: false,
  });
  assert.equal(preFailFirstAttack.nextAp, 1);
  assert.equal(preFailFirstAttack.nextSunceStreak, 0);
  assert.equal(preFailFirstAttack.forceEndTurn, false);

  // 2-B) Recruit 1x (2 -> 1) then launch infinite combo captures (1 -> 1 -> 1...), then mid-combo recruit or failed attack forces AP=0 & turn-end
  const comboStartAfterRecruit = resolveAssaultPostActionAp({
    faction: 'sunce',
    actionKind: 'attack_win',
    currentAp: preRecruit1.nextAp, // 1 AP remaining after 1st recruit
    actionCost: 1,
    hadAbsorbedSunceBefore: false,
    sunceStreakThisTurn: preRecruit1.nextSunceStreak,
    absorbedSunceApRecoveredThisTurn: false,
  });
  assert.equal(comboStartAfterRecruit.nextAp, 1); // AP preserved!
  assert.equal(comboStartAfterRecruit.nextSunceStreak, 1);
  assert.equal(comboStartAfterRecruit.forceEndTurn, false);

  const comboContinue = resolveAssaultPostActionAp({
    faction: 'sunce',
    actionKind: 'attack_win',
    currentAp: comboStartAfterRecruit.nextAp,
    actionCost: 1,
    hadAbsorbedSunceBefore: false,
    sunceStreakThisTurn: comboStartAfterRecruit.nextSunceStreak,
    absorbedSunceApRecoveredThisTurn: false,
  });
  assert.equal(comboContinue.nextAp, 1);
  assert.equal(comboContinue.nextSunceStreak, 2);
  assert.equal(comboContinue.forceEndTurn, false);

  // Mid-combo recruit immediately resets streak, zeroes AP, and forces end of turn
  const midComboRecruit = resolveAssaultPostActionAp({
    faction: 'sunce',
    actionKind: 'non_attack',
    currentAp: 2,
    actionCost: 1,
    hadAbsorbedSunceBefore: false,
    sunceStreakThisTurn: 1,
    absorbedSunceApRecoveredThisTurn: false,
  });
  assert.equal(midComboRecruit.nextAp, 0);
  assert.equal(midComboRecruit.nextSunceStreak, 0);
  assert.equal(midComboRecruit.forceEndTurn, true);

  // Mid-combo failed attack immediately resets streak, zeroes AP, and forces end of turn
  const midComboFailAttack = resolveAssaultPostActionAp({
    faction: 'sunce',
    actionKind: 'attack_fail',
    currentAp: 2,
    actionCost: 1,
    hadAbsorbedSunceBefore: false,
    sunceStreakThisTurn: 2,
    absorbedSunceApRecoveredThisTurn: false,
  });
  assert.equal(midComboFailAttack.nextAp, 0);
  assert.equal(midComboFailAttack.nextSunceStreak, 0);
  assert.equal(midComboFailAttack.forceEndTurn, true);

  // 2-C) AI Sun Ce uses full 2 AP when no >=1.15 attack exists initially (recruits on step 1, then attacks on step 2!)
  const aiCities = createInitialCities('warlords_195');
  for (const id of ALL_CITY_IDS) {
    aiCities[id].owner = 'wei';
    aiCities[id].troops = 120;
  }
  aiCities.jianye.owner = 'sunce';
  aiCities.jianye.troops = 50; // 95% sends 45 vs chaisang 50 -> 0.90 < 1.15 (cannot attack yet)
  aiCities.kuaiji.owner = 'sunce';
  aiCities.kuaiji.troops = 40;
  aiCities.chaisang.owner = 'neutral';
  aiCities.chaisang.troops = 50;

  const step1Plan = planAiAction(aiCities, 'sunce', null, 'wei', 'warlords_195');
  assert.equal(step1Plan?.type, 'recruit');
  if (step1Plan?.type === 'recruit') {
    assert.equal(step1Plan.cityId, 'jianye'); // bolsters strongest frontline city (50 + 35 = 85)
    const afterStep1Cities = executeRecruit(aiCities, step1Plan.cityId, 'warlords_195').cities;
    const step1Ap = resolveAssaultPostActionAp({
      faction: 'sunce',
      actionKind: 'non_attack',
      currentAp: 2,
      actionCost: 1,
      sunceStreakThisTurn: 0,
    });
    assert.equal(step1Ap.nextAp, 1);
    assert.equal(step1Ap.forceEndTurn, false);

    // Step 2 with 1 AP remaining: Jianye now has 85 troops (80% sends 68 vs 50 = 1.36 >= 1.15) -> attacks!
    const step2Plan = planAiAction(afterStep1Cities, 'sunce', null, 'wei', 'warlords_195');
    assert.equal(step2Plan?.type, 'attack');
  }

  // 3) Absorbed [+강습]: +2% per capture up to +14%, +1 AP on first capture each turn, and ZERO forceEndTurn penalties
  const absorbed = { wei: ['sunce'] };
  let weiStacks: Record<string, number> = {};
  for (let i = 1; i <= 8; i += 1) {
    const res = recordConquestGrowthOnCapture('wei', 'warlords_195', absorbed, weiStacks);
    weiStacks = res.nextStacks;
    if (i <= 7) {
      assert.equal(res.gainedPct, 2);
      assert.equal(res.totalBonusPct, i * 2);
      assert.equal(res.isAbsorbedSunce, true);
    } else {
      assert.equal(res.gainedPct, 0);
      assert.equal(res.totalBonusPct, 14);
    }
  }
  assert.ok(Math.abs(getSunceAttackBonus('wei', 'warlords_195', absorbed, weiStacks) - 0.14) < 1e-6);

  // First capture in a turn costs 1 AP and immediately restores +1 AP -> net 2 AP!
  const weiFirstCapture = resolveAssaultPostActionAp({
    faction: 'wei',
    actionKind: 'attack_win',
    currentAp: 2,
    actionCost: 1,
    hadAbsorbedSunceBefore: true,
    sunceStreakThisTurn: 0,
    absorbedSunceApRecoveredThisTurn: false,
  });
  assert.equal(weiFirstCapture.nextAp, 2);
  assert.equal(weiFirstCapture.recoveredAp, true);
  assert.equal(weiFirstCapture.nextAbsorbedRecovered, true);
  assert.equal(weiFirstCapture.forceEndTurn, false);

  // Second capture in same turn spends 1 AP normally (no infinite combo)
  const weiSecondCapture = resolveAssaultPostActionAp({
    faction: 'wei',
    actionKind: 'attack_win',
    currentAp: weiFirstCapture.nextAp,
    actionCost: 1,
    hadAbsorbedSunceBefore: true,
    sunceStreakThisTurn: 0,
    absorbedSunceApRecoveredThisTurn: weiFirstCapture.nextAbsorbedRecovered,
  });
  assert.equal(weiSecondCapture.nextAp, 1);
  assert.equal(weiSecondCapture.recoveredAp, false);
  assert.equal(weiSecondCapture.forceEndTurn, false);

  // Non-attack or failed attack with absorbed [+강습] NEVER forces end of turn
  const weiRecruit = resolveAssaultPostActionAp({
    faction: 'wei',
    actionKind: 'non_attack',
    currentAp: 2,
    actionCost: 1,
    hadAbsorbedSunceBefore: true,
    sunceStreakThisTurn: 0,
    absorbedSunceApRecoveredThisTurn: false,
  });
  assert.equal(weiRecruit.nextAp, 1);
  assert.equal(weiRecruit.forceEndTurn, false);
});
