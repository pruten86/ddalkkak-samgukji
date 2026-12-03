import {
  ALL_CITY_IDS,
  BASE_FIRE_LOSS_RATE,
  BASE_MAX_FIRE_USES,
  BASE_RECRUIT_TROOPS,
  DONGZHUO_PLUNDER_TROOPS,
  FACTIONS,
  FIRE_GREAT_LOSS_RATE,
  FIRE_MINOR_LOSS_RATE,
  FIRE_NORMAL_LOSS_RATE,
  FIRE_NORMAL_MINOR_THRESHOLD,
  FIRE_WIND_GREAT_THRESHOLD,
  INITIAL_CITIES,
  LUOYANG_DEFENSE_BONUS,
  LUOYANG_TURN_BONUS,
  LUXUN_AI_DEFENSE_BONUS,
  LUXUN_FIRED_CITY_ATTACK_BONUS,
  LUXUN_FIRE_GREAT_LOSS_RATE,
  LUXUN_FIRE_GREAT_THRESHOLD,
  LUXUN_FIRE_NORMAL_LOSS_RATE,
  MAX_AP,
  MENGHUO_FIRE_VULNERABILITY_MULT,
  MIN_GARRISON_TROOPS,
  NEUTRAL_REPLENISH_TROOPS,
  NEUTRAL_TROOP_CAP,
  SIMAYI_WIN_LOSS_REDUCTION,
  SOUTHEAST_WIND_FIRE_BONUS,
  SOUTHEAST_WIND_MAX_FIRE_USES,
  SUNJIAN_MIN_GARRISON_TROOPS,
  YUANSHAO_TURN_CITY_BONUS,
  YUANSHU_TURN_CAPITAL_BONUS,
  getStartingCityForFaction,
} from './data';
import { DEFAULT_SCENARIO_ID, getScenarioConfig } from './scenarios';
import type {
  AchievementScoreBreakdown,
  AmbushFactionId,
  BattleResult,
  CityId,
  CityState,
  FactionId,
  FireResultGrade,
  ForecastLevel,
  GameEventModalData,
  GamePhase,
  GameState,
  MarchRatio,
  PlayableFactionId,
  ScenarioId,
  VictoryRank,
} from './types';

export type RngFn = () => number;

export function createInitialCities(
  scenarioId: ScenarioId = DEFAULT_SCENARIO_ID
): Record<CityId, CityState> {
  const scenario = getScenarioConfig(scenarioId);
  const cities = {} as Record<CityId, CityState>;

  for (const def of INITIAL_CITIES) {
    const override = scenario.startingCities[def.id];
    cities[def.id] = {
      id: def.id,
      name: def.name,
      x: def.x,
      y: def.y,
      owner: override ? override.owner : 'neutral',
      troops: override ? override.troops : (def.neutralTroops ?? def.initialTroops),
      adjacent: [...def.adjacent],
      isImperial: scenario.capitalCityIds.includes(def.id),
    };
  }
  return cities;
}

export function cloneCities(cities: Record<CityId, CityState>): Record<CityId, CityState> {
  const next = {} as Record<CityId, CityState>;
  for (const id of ALL_CITY_IDS) {
    const c = cities[id];
    next[id] = {
      ...c,
      adjacent: [...c.adjacent],
    };
  }
  return next;
}

export function createInitialGameState(
  playerFaction: PlayableFactionId = 'shu',
  initialPhase: GamePhase = 'splash',
  scenarioId: ScenarioId = DEFAULT_SCENARIO_ID
): GameState {
  const scenario = getScenarioConfig(scenarioId);
  const validPlayerFaction = scenario.majorFactions.includes(playerFaction)
    ? playerFaction
    : scenario.defaultFaction;

  const cities = createInitialCities(scenario.id);
  const ownedStartCities = ALL_CITY_IDS.filter((id) => cities[id].owner === validPlayerFaction);
  const preferredStart = getStartingCityForFaction(validPlayerFaction);
  const startCity = ownedStartCities.includes(preferredStart)
    ? preferredStart
    : (ownedStartCities[0] ?? preferredStart);
  const factionInfo = FACTIONS[validPlayerFaction];

  return {
    scenarioId: scenario.id,
    phase: initialPhase,
    playerFaction: validPlayerFaction,
    turn: 1,
    ap: MAX_AP,
    maxAp: MAX_AP,
    turnMaxAp: MAX_AP,
    nextTurnBonusAp: 0,
    victoryApBonusActive: false,
    fireUsesThisTurn: 0,
    maxFireUsesThisTurn: BASE_MAX_FIRE_USES,
    fireBonusRateThisTurn: 0,
    freeTransportUsedThisTurn: false,
    firedCitiesThisTurn: [],
    cities,
    selectedCityId: startCity,
    commandMode: 'idle',
    marchRatio: 0.8,
    lubuSpawned: false,
    lubuDefeated: false,
    lubuTargetFaction: null,
    isAiTurn: false,
    activeAiFaction: null,
    pendingEvent: null,
    chronicle: [
      {
        id: 'init-1',
        turn: 1,
        text: `[${scenario.name}] ${factionInfo.name} 세력으로 천하통일의 대업을 시작했습니다.`,
        faction: validPlayerFaction,
        highlight: 'normal',
      },
    ],
    stats: {
      battlesWon: 0,
      battlesFought: 0,
      firesUsed: 0,
      peakTerritories: 2,
    },
  };
}

export interface CombatContextOptions {
  playerFaction?: PlayableFactionId;
  firedCitiesThisTurn?: readonly CityId[];
  scenarioId?: ScenarioId;
}

export function getRecruitAmount(faction: FactionId): number {
  return Math.round(BASE_RECRUIT_TROOPS * FACTIONS[faction].recruitMult);
}

export function getAttackMultiplier(
  faction: FactionId,
  options?: { targetFiredThisTurn?: boolean }
): number {
  const base = FACTIONS[faction].attackMult;
  if (faction === 'luxun' && options?.targetFiredThisTurn) {
    return Number((base + LUXUN_FIRED_CITY_ATTACK_BONUS).toFixed(4));
  }
  return base;
}

export function getDefenseMultiplier(
  faction: FactionId,
  isImperial: boolean,
  isAiControlled = false,
  capitalDefenseBonus = LUOYANG_DEFENSE_BONUS
): number {
  const aiBonus = faction === 'luxun' && isAiControlled ? LUXUN_AI_DEFENSE_BONUS : 0;
  return Number(
    (FACTIONS[faction].defenseMult + (isImperial ? capitalDefenseBonus : 0) + aiBonus).toFixed(4)
  );
}

export function getMinGarrisonTroops(faction?: FactionId): number {
  return faction === 'sunjian' ? SUNJIAN_MIN_GARRISON_TROOPS : MIN_GARRISON_TROOPS;
}

/**
 * Returns the AP cost of transporting troops to an adjacent allied city.
 * Zhuge Liang's [목우] passive makes the first allied transport each turn cost 0 AP.
 */
export function getTransportApCost(
  faction: FactionId,
  freeTransportUsedThisTurn: boolean
): number {
  return faction === 'zhugeliang' && !freeTransportUsedThisTurn ? 0 : 1;
}

/**
 * Checks whether the player currently has Zhuge Liang's 0 AP first allied transport
 * ready from the selected city (requires troops > minGarrison and at least 1 adjacent ally).
 */
export function canUseFreeTransport(
  faction: FactionId,
  freeTransportUsedThisTurn: boolean,
  cities: Record<CityId, CityState>,
  selectedCityId: CityId | null
): boolean {
  if (faction !== 'zhugeliang' || freeTransportUsedThisTurn || !selectedCityId) return false;
  const city = cities[selectedCityId];
  if (!city || city.owner !== faction) return false;
  if (city.troops <= getMinGarrisonTroops(faction)) return false;
  return city.adjacent.some((adjId) => cities[adjId]?.owner === faction);
}

/**
 * Returns the AP cost of the next fire attack for the given faction.
 * Wu's first fire attack each turn (fireUsesThisTurn === 0) costs 0 AP; subsequent uses cost 1 AP.
 * All other factions (including Lu Xun, Sun Ce, and Sun Jian) pay 1 AP.
 */
export function getFireApCost(faction: FactionId, fireUsesThisTurn: number): number {
  return faction === 'wu' && fireUsesThisTurn === 0 ? 0 : 1;
}

/**
 * Checks whether the faction can perform another fire attack this turn given remaining AP and uses.
 */
export function canUseFireAttack(
  faction: FactionId,
  ap: number,
  fireUsesThisTurn: number,
  maxFireUsesThisTurn: number
): boolean {
  if (fireUsesThisTurn >= maxFireUsesThisTurn) return false;
  return ap >= getFireApCost(faction, fireUsesThisTurn);
}

/**
 * Computes effective baseline fire attack troop loss rate (0.30 base + bonus rate such as 0.10 Southeast Wind = 0.40).
 */
export function getFireLossRate(faction: FactionId, fireBonusRate = 0): number {
  const bonus = Math.max(0, fireBonusRate);
  const base = faction === 'luxun' ? LUXUN_FIRE_NORMAL_LOSS_RATE : BASE_FIRE_LOSS_RATE;
  return Math.min(0.8, Number((base + bonus).toFixed(2)));
}

/**
 * Returns the min/max damage range for fire attacks on the current turn.
 * - Lu Xun [이릉]: normal turn 35% ~ 50% (normal 35%, great 50%); Southeast Wind 45% ~ 60%
 * - Standard factions: normal turn 20% ~ 30% (minor 20%, normal 30%); Southeast Wind 40% ~ 55%
 */
export function getFireDamageRange(
  fireBonusRate = 0,
  attackerFaction?: FactionId
): {
  minRate: number;
  maxRate: number;
  minPct: number;
  maxPct: number;
} {
  const bonus = Math.max(0, fireBonusRate);
  if (attackerFaction === 'luxun') {
    const minRate = Math.min(0.8, Number((LUXUN_FIRE_NORMAL_LOSS_RATE + bonus).toFixed(2)));
    const maxRate = Math.min(0.8, Number((LUXUN_FIRE_GREAT_LOSS_RATE + bonus).toFixed(2)));
    return {
      minRate,
      maxRate,
      minPct: Math.round(minRate * 100),
      maxPct: Math.round(maxRate * 100),
    };
  }
  if (bonus > 0) {
    const minRate = Math.min(0.8, Number((FIRE_NORMAL_LOSS_RATE + bonus).toFixed(2)));
    const maxRate = Math.min(0.8, Number((FIRE_GREAT_LOSS_RATE + bonus).toFixed(2)));
    return {
      minRate,
      maxRate,
      minPct: Math.round(minRate * 100),
      maxPct: Math.round(maxRate * 100),
    };
  }
  return {
    minRate: FIRE_MINOR_LOSS_RATE,
    maxRate: FIRE_NORMAL_LOSS_RATE,
    minPct: Math.round(FIRE_MINOR_LOSS_RATE * 100),
    maxPct: Math.round(FIRE_NORMAL_LOSS_RATE * 100),
  };
}

/**
 * Rolls a fire attack outcome:
 * - Lu Xun [이릉]: no minor; normal (70% -> 35%, wind 45%), great (30% -> 50%, wind 60%)
 * - Standard factions:
 *   * Normal turn: minor (30% -> 20%), normal (70% -> 30%), great (0% — excluded)
 *   * Southeast Wind (fireBonusRate > 0): minor (0% — excluded), normal (70% -> 40%), great (30% -> 55%)
 */
export function rollFireOutcome(
  fireBonusRate = 0,
  rng: RngFn = Math.random,
  attackerFaction?: FactionId
): {
  grade: FireResultGrade;
  lossRate: number;
} {
  const bonus = Math.max(0, fireBonusRate);
  const roll = rng();

  if (attackerFaction === 'luxun') {
    if (roll < LUXUN_FIRE_GREAT_THRESHOLD) {
      return {
        grade: 'normal',
        lossRate: Math.min(0.8, Number((LUXUN_FIRE_NORMAL_LOSS_RATE + bonus).toFixed(2))),
      };
    }
    return {
      grade: 'great',
      lossRate: Math.min(0.8, Number((LUXUN_FIRE_GREAT_LOSS_RATE + bonus).toFixed(2))),
    };
  }

  if (bonus > 0) {
    if (roll < FIRE_WIND_GREAT_THRESHOLD) {
      return {
        grade: 'normal',
        lossRate: Math.min(0.8, Number((FIRE_NORMAL_LOSS_RATE + bonus).toFixed(2))),
      };
    }
    return {
      grade: 'great',
      lossRate: Math.min(0.8, Number((FIRE_GREAT_LOSS_RATE + bonus).toFixed(2))),
    };
  }

  if (roll < FIRE_NORMAL_MINOR_THRESHOLD) {
    return {
      grade: 'minor',
      lossRate: FIRE_MINOR_LOSS_RATE,
    };
  }
  return {
    grade: 'normal',
    lossRate: FIRE_NORMAL_LOSS_RATE,
  };
}

export function getSendTroops(
  sourceTroops: number,
  ratio: MarchRatio,
  faction?: FactionId
): number {
  const minGarrison = getMinGarrisonTroops(faction);
  if (sourceTroops <= minGarrison) return 0;
  const maxSendable = sourceTroops - minGarrison;
  const desired = Math.floor(sourceTroops * ratio);
  return Math.max(1, Math.min(maxSendable, desired));
}

export function getExpectedPowerRatio(
  attackerFaction: FactionId,
  sendTroops: number,
  defenderCity: CityState,
  options?: CombatContextOptions
): number {
  if (sendTroops <= 0) return 0;
  const targetFiredThisTurn = Boolean(options?.firedCitiesThisTurn?.includes(defenderCity.id));
  const isDefenderAi =
    options?.playerFaction !== undefined && defenderCity.owner !== options.playerFaction;
  const scenario = options?.scenarioId ? getScenarioConfig(options.scenarioId) : null;
  const isCapital = scenario
    ? scenario.capitalCityIds.includes(defenderCity.id)
    : defenderCity.isImperial;
  const capitalDefenseBonus = scenario ? scenario.capitalDefenseBonus : LUOYANG_DEFENSE_BONUS;
  const expectedAtk = sendTroops * getAttackMultiplier(attackerFaction, { targetFiredThisTurn });
  const expectedDef = Math.max(
    1,
    defenderCity.troops *
      getDefenseMultiplier(defenderCity.owner, isCapital, isDefenderAi, capitalDefenseBonus)
  );
  return expectedAtk / expectedDef;
}

export function getCombatForecast(
  sourceCity: CityState,
  targetCity: CityState,
  ratio: MarchRatio,
  options?: CombatContextOptions
): ForecastLevel {
  const sendTroops = getSendTroops(sourceCity.troops, ratio, sourceCity.owner);
  const powerRatio = getExpectedPowerRatio(sourceCity.owner, sendTroops, targetCity, options);
  if (powerRatio >= 1.15) return '우세';
  if (powerRatio >= 0.88) return '박빙';
  return '열세';
}

export function resolveCombat(
  fromId: CityId,
  attackerFaction: FactionId,
  sendTroops: number,
  defenderCity: CityState,
  rng: RngFn = Math.random,
  options?: CombatContextOptions
): BattleResult {
  const randomFactor = 0.95 + rng() * 0.1;
  const targetFiredThisTurn = Boolean(options?.firedCitiesThisTurn?.includes(defenderCity.id));
  const fireBonusApplied = attackerFaction === 'luxun' && targetFiredThisTurn;
  const isDefenderAi =
    options?.playerFaction !== undefined && defenderCity.owner !== options.playerFaction;
  const scenario = options?.scenarioId ? getScenarioConfig(options.scenarioId) : null;
  const isCapital = scenario
    ? scenario.capitalCityIds.includes(defenderCity.id)
    : defenderCity.isImperial;
  const capitalDefenseBonus = scenario ? scenario.capitalDefenseBonus : LUOYANG_DEFENSE_BONUS;
  const attackPower =
    sendTroops * getAttackMultiplier(attackerFaction, { targetFiredThisTurn }) * randomFactor;
  const defensePower =
    defenderCity.troops *
    getDefenseMultiplier(defenderCity.owner, isCapital, isDefenderAi, capitalDefenseBonus);

  const attackerWon = attackPower > defensePower;
  let remainingTroops: number;
  let lossSaved: number | undefined;

  if (attackerWon) {
    const ratioLeft = (attackPower - defensePower) / Math.max(attackPower, 0.0001);
    const baseRemaining = Math.max(1, Math.round(sendTroops * ratioLeft));
    if (attackerFaction === 'simayi') {
      const baseLosses = Math.max(0, sendTroops - baseRemaining);
      const reducedLosses = Math.round(baseLosses * (1 - SIMAYI_WIN_LOSS_REDUCTION));
      remainingTroops = Math.min(sendTroops, Math.max(1, sendTroops - reducedLosses));
      const saved = remainingTroops - baseRemaining;
      if (saved > 0) {
        lossSaved = saved;
      }
    } else {
      remainingTroops = baseRemaining;
    }
  } else {
    const ratioLeft = (defensePower - attackPower) / Math.max(defensePower, 0.0001);
    remainingTroops = Math.max(1, Math.round(defenderCity.troops * ratioLeft));
  }

  return {
    fromId,
    toId: defenderCity.id,
    attackerFaction,
    defenderFaction: defenderCity.owner,
    sentTroops: sendTroops,
    defenderInitialTroops: defenderCity.troops,
    attackPower,
    defensePower,
    attackerWon,
    remainingTroops,
    ...(lossSaved ? { lossSaved } : {}),
    ...(fireBonusApplied ? { fireBonusApplied: true } : {}),
  };
}

export function executeRecruit(
  cities: Record<CityId, CityState>,
  cityId: CityId
): { cities: Record<CityId, CityState>; gained: number } {
  const next = cloneCities(cities);
  const target = next[cityId];
  const gained = getRecruitAmount(target.owner);
  target.troops += gained;
  return { cities: next, gained };
}

export function executeMarchOrTransport(
  cities: Record<CityId, CityState>,
  fromId: CityId,
  toId: CityId,
  ratio: MarchRatio,
  rng: RngFn = Math.random,
  options?: CombatContextOptions
): {
  cities: Record<CityId, CityState>;
  kind: 'transport' | 'battle';
  sentTroops: number;
  battle?: BattleResult;
} | null {
  const source = cities[fromId];
  const target = cities[toId];
  if (!source || !target) return null;
  if (!source.adjacent.includes(toId)) return null;

  const sentTroops = getSendTroops(source.troops, ratio, source.owner);
  if (sentTroops <= 0) return null;

  const next = cloneCities(cities);
  next[fromId].troops -= sentTroops;

  if (source.owner === target.owner) {
    next[toId].troops += sentTroops;
    return {
      cities: next,
      kind: 'transport',
      sentTroops,
    };
  }

  const battle = resolveCombat(fromId, source.owner, sentTroops, target, rng, options);

  if (battle.attackerWon) {
    const plunderBonus = source.owner === 'dongzhuo' ? DONGZHUO_PLUNDER_TROOPS : 0;
    if (plunderBonus > 0) {
      battle.plunderBonus = plunderBonus;
    }
    next[toId].owner = source.owner;
    next[toId].troops = battle.remainingTroops + plunderBonus;
  } else {
    next[toId].troops = battle.remainingTroops;
  }

  return {
    cities: next,
    kind: 'battle',
    sentTroops,
    battle,
  };
}

export function executeFireAttack(
  cities: Record<CityId, CityState>,
  fromId: CityId,
  toId: CityId,
  fireBonusRate = 0,
  rng: RngFn = Math.random
): {
  cities: Record<CityId, CityState>;
  troopsLost: number;
  lossRate: number;
  grade: FireResultGrade;
  vineArmorAmplified: boolean;
} | null {
  const source = cities[fromId];
  const target = cities[toId];
  if (!source || !target) return null;
  if (!source.adjacent.includes(toId)) return null;
  if (source.owner === target.owner) return null;

  const next = cloneCities(cities);
  const { grade, lossRate: baseLossRate } = rollFireOutcome(fireBonusRate, rng, source.owner);
  const vineArmorAmplified = target.owner === 'menghuo';
  const lossRate = vineArmorAmplified
    ? Math.min(0.8, Number((baseLossRate * MENGHUO_FIRE_VULNERABILITY_MULT).toFixed(4)))
    : baseLossRate;
  const rawLoss = Math.max(1, Math.round(target.troops * lossRate));
  const actualRemaining = Math.max(1, target.troops - rawLoss);
  const troopsLost = target.troops - actualRemaining;
  next[toId].troops = actualRemaining;

  return {
    cities: next,
    troopsLost,
    lossRate,
    grade,
    vineArmorAmplified,
  };
}

export function countTerritories(cities: Record<CityId, CityState>): Record<FactionId, number> {
  const counts: Record<FactionId, number> = {
    shu: 0,
    wei: 0,
    wu: 0,
    dongzhuo: 0,
    yuanshao: 0,
    sunjian: 0,
    sunce: 0,
    zhugeliang: 0,
    simayi: 0,
    luxun: 0,
    neutral: 0,
    lubu: 0,
    yellow_turban: 0,
    yuanshu: 0,
    menghuo: 0,
  };
  for (const id of ALL_CITY_IDS) {
    counts[cities[id].owner] += 1;
  }
  return counts;
}

export function countTotalTroops(cities: Record<CityId, CityState>, faction: FactionId): number {
  let total = 0;
  for (const id of ALL_CITY_IDS) {
    if (cities[id].owner === faction) {
      total += cities[id].troops;
    }
  }
  return total;
}

export function getOwnedCities(cities: Record<CityId, CityState>, faction: FactionId): CityState[] {
  return ALL_CITY_IDS.map((id) => cities[id]).filter((c) => c.owner === faction);
}

export function applyEndOfRoundGrowth(
  cities: Record<CityId, CityState>,
  scenarioId: ScenarioId = DEFAULT_SCENARIO_ID
): {
  cities: Record<CityId, CityState>;
  luoyangBonusRecipient: FactionId | null;
  capitalBonusCities: Array<{ cityId: CityId; owner: FactionId; amount: number }>;
  yuanshaoBonusCities: CityId[];
  yuanshuBonusCityId: CityId | null;
} {
  const scenario = getScenarioConfig(scenarioId);
  const next = cloneCities(cities);
  let luoyangBonusRecipient: FactionId | null = null;
  const capitalBonusCities: Array<{ cityId: CityId; owner: FactionId; amount: number }> = [];
  const yuanshaoBonusCities: CityId[] = [];
  let yuanshuBestCity: CityState | null = null;

  for (const id of ALL_CITY_IDS) {
    const city = next[id];
    if (city.owner === 'neutral') {
      if (city.troops < NEUTRAL_TROOP_CAP) {
        city.troops = Math.min(NEUTRAL_TROOP_CAP, city.troops + NEUTRAL_REPLENISH_TROOPS);
      }
    }
    if (scenario.capitalCityIds.includes(id) && city.owner !== 'neutral') {
      city.troops += scenario.capitalSupplyPerTurn;
      capitalBonusCities.push({
        cityId: id,
        owner: city.owner,
        amount: scenario.capitalSupplyPerTurn,
      });
      if (id === 'luoyang') {
        luoyangBonusRecipient = city.owner;
      }
    }
    if (city.owner === 'yuanshao') {
      city.troops += YUANSHAO_TURN_CITY_BONUS;
      yuanshaoBonusCities.push(city.id);
    }
    if (city.owner === 'yuanshu') {
      if (!yuanshuBestCity || city.troops > yuanshuBestCity.troops) {
        yuanshuBestCity = city;
      }
    }
  }

  let yuanshuBonusCityId: CityId | null = null;
  if (yuanshuBestCity) {
    yuanshuBestCity.troops += YUANSHU_TURN_CAPITAL_BONUS;
    yuanshuBonusCityId = yuanshuBestCity.id;
  }

  return {
    cities: next,
    luoyangBonusRecipient,
    capitalBonusCities,
    yuanshaoBonusCities,
    yuanshuBonusCityId,
  };
}

export interface AmbushTriggerResult {
  triggered: boolean;
  cities: Record<CityId, CityState>;
  ambushFaction?: AmbushFactionId;
  betrayedCityId?: CityId;
  betrayedCityIds?: CityId[];
  victimFaction?: PlayableFactionId;
  initialTroops?: number;
  eventModal?: GameEventModalData;
}

export type LuBuTriggerResult = AmbushTriggerResult;

export function checkAmbushAppearance(
  cities: Record<CityId, CityState>,
  turn: number,
  ambushAlreadySpawned: boolean,
  playerFaction: PlayableFactionId,
  scenarioId: ScenarioId = DEFAULT_SCENARIO_ID,
  rng: RngFn = Math.random
): AmbushTriggerResult {
  if (ambushAlreadySpawned || turn < 5) {
    return { triggered: false, cities };
  }

  const scenario = getScenarioConfig(scenarioId);
  const ambushFaction = scenario.ambushFaction;
  const counts = countTerritories(cities);
  const majorStandings = scenario.majorFactions
    .map((f) => ({
      faction: f,
      count: counts[f],
    }))
    .sort((a, b) => b.count - a.count);

  const leader = majorStandings[0];
  const second = majorStandings[1];

  if (!leader || !second || leader.count < 6 || leader.count > 11) {
    return { triggered: false, cities };
  }

  if (leader.count - second.count < 3) {
    return { triggered: false, cities };
  }

  const probability = leader.count >= 8 ? 1.0 : 0.65;
  if (rng() >= probability) {
    return { triggered: false, cities };
  }

  const leaderCities = getOwnedCities(cities, leader.faction);
  if (leaderCities.length === 0) {
    return { triggered: false, cities };
  }

  // Priority 1: Rear cities with no adjacent enemies, sorted by lowest troops
  const rearCities = leaderCities
    .filter((city) => city.adjacent.every((adjId) => cities[adjId].owner === leader.faction))
    .sort((a, b) => a.troops - b.troops);
  const frontCities = leaderCities
    .filter((city) => !rearCities.some((r) => r.id === city.id))
    .sort((a, b) => a.troops - b.troops);

  const avgLeaderTroops =
    leaderCities.reduce((sum, c) => sum + c.troops, 0) / leaderCities.length;

  const next = cloneCities(cities);
  const victimIsPlayer = leader.faction === playerFaction;
  const leaderName = FACTIONS[leader.faction].name;

  if (ambushFaction === 'yellow_turban') {
    const orderedCandidates = [...rearCities, ...frontCities];
    const targetCities = orderedCandidates.slice(0, Math.min(2, orderedCandidates.length));
    const initialTroops = Math.round(Math.max(55, avgLeaderTroops * 0.9));

    for (const city of targetCities) {
      next[city.id].owner = 'yellow_turban';
      next[city.id].troops = initialTroops;
    }

    const betrayedCityIds = targetCities.map((c) => c.id);
    const cityNames = targetCities.map((c) => `「${c.name}」`).join('·');

    const eventModal: GameEventModalData = victimIsPlayer
      ? {
          type: 'lubu_appearance',
          title: '황건적의 대봉기! 창천이사 황천당립',
          subtitle: `취약 거점 ${cityNames} 동시 봉기`,
          description: `아군의 급격한 팽창 속 민심이 동요하며 ${cityNames}에서 황건적이 동시에 궐기했습니다! 압도적인 징병력으로 아군 영토를 사방에서 위협합니다.`,
          effectSummary: `${targetCities.map((c) => c.name).join('·')} 황건적 봉기 (각 병력 ${initialTroops}) · 봉기 [공격 -15% / 방어 -15% / 징병 +40%]`,
          accentColor: FACTIONS.yellow_turban.color,
          isLuBu: true,
          ambushFaction: 'yellow_turban',
          victimIsPlayer: true,
          targetCityId: betrayedCityIds[0],
          targetCityIds: betrayedCityIds,
        }
      : {
          type: 'lubu_appearance',
          title: '천하대란! 황건적 대봉기',
          subtitle: `${leaderName} 치하 ${cityNames} 민란`,
          description: `선두를 독주하던 ${leaderName}의 치하에서 백성들이 노란 두건을 두르고 ${cityNames}에서 동시 봉기했습니다! 선두 세력의 후방이 양면에서 흔들립니다.`,
          effectSummary: `${targetCities.map((c) => c.name).join('·')} 황건적 봉기 (각 병력 ${initialTroops}) · 황건적이 ${leaderName}을(를) 최우선 공격`,
          accentColor: FACTIONS.yellow_turban.color,
          isLuBu: true,
          ambushFaction: 'yellow_turban',
          victimIsPlayer: false,
          targetCityId: betrayedCityIds[0],
          targetCityIds: betrayedCityIds,
        };

    return {
      triggered: true,
      cities: next,
      ambushFaction: 'yellow_turban',
      betrayedCityId: betrayedCityIds[0],
      betrayedCityIds,
      victimFaction: leader.faction,
      initialTroops,
      eventModal,
    };
  }

  const candidatePool = rearCities.length > 0 ? rearCities : frontCities;
  const betrayedCity = candidatePool[0];

  if (ambushFaction === 'yuanshu') {
    const initialTroops = Math.round(Math.max(85, avgLeaderTroops * 1.25));
    next[betrayedCity.id].owner = 'yuanshu';
    next[betrayedCity.id].troops = initialTroops;

    const eventModal: GameEventModalData = victimIsPlayer
      ? {
          type: 'lubu_appearance',
          title: '원술의 황제 참칭! 중나라 건국 선포',
          subtitle: `후방 거점 「${betrayedCity.name}」 독립`,
          description: `전국옥새를 손에 넣은 원술이 아군의 허점을 틈타 「${betrayedCity.name}」에서 스스로 황제를 칭했습니다! 철벽 수비와 매 턴 본진 보충으로 아군을 압박합니다.`,
          effectSummary: `${betrayedCity.name} 원술군 독립 (병력 ${initialTroops}) · 옥새 [방어 +20% / 매 턴 본진 +20]`,
          accentColor: FACTIONS.yuanshu.color,
          isLuBu: true,
          ambushFaction: 'yuanshu',
          victimIsPlayer: true,
          targetCityId: betrayedCity.id,
          targetCityIds: [betrayedCity.id],
        }
      : {
          type: 'lubu_appearance',
          title: '천하대란! 원술의 황제 참칭',
          subtitle: `${leaderName} 휘하 「${betrayedCity.name}」 거병`,
          description: `전국옥새를 앞세운 원술이 선두 ${leaderName}의 후방 「${betrayedCity.name}」을(를) 장악하고 황제를 참칭했습니다! 선두 세력이 큰 혼란에 빠집니다.`,
          effectSummary: `${betrayedCity.name} 원술군 독립 (병력 ${initialTroops}) · 원술군이 ${leaderName}을(를) 최우선 공격`,
          accentColor: FACTIONS.yuanshu.color,
          isLuBu: true,
          ambushFaction: 'yuanshu',
          victimIsPlayer: false,
          targetCityId: betrayedCity.id,
          targetCityIds: [betrayedCity.id],
        };

    return {
      triggered: true,
      cities: next,
      ambushFaction: 'yuanshu',
      betrayedCityId: betrayedCity.id,
      betrayedCityIds: [betrayedCity.id],
      victimFaction: leader.faction,
      initialTroops,
      eventModal,
    };
  }

  if (ambushFaction === 'menghuo') {
    // Strictly exclude all scenario capitals (chengdu, xuchang, jianye) from Meng Huo spawning.
    const nonCapitalLeaderCities = leaderCities.filter(
      (city) => !scenario.capitalCityIds.includes(city.id)
    );
    if (nonCapitalLeaderCities.length === 0) {
      // Defer rebellion if leader holds only capital cities; never spawn on a capital.
      return { triggered: false, cities };
    }
    const nonCapRearCities = nonCapitalLeaderCities
      .filter((city) => city.adjacent.every((adjId) => cities[adjId].owner === leader.faction))
      .sort((a, b) => a.troops - b.troops);
    const nonCapFrontCities = nonCapitalLeaderCities
      .filter((city) => !nonCapRearCities.some((r) => r.id === city.id))
      .sort((a, b) => a.troops - b.troops);
    const menghuoBetrayedCity =
      nonCapRearCities.length > 0 ? nonCapRearCities[0] : nonCapFrontCities[0];

    const initialTroops = Math.max(90, Math.round(avgLeaderTroops * 1.35));
    next[menghuoBetrayedCity.id].owner = 'menghuo';
    next[menghuoBetrayedCity.id].troops = initialTroops;

    const eventModal: GameEventModalData = victimIsPlayer
      ? {
          type: 'lubu_appearance',
          title: '남만왕 맹획의 봉기! 무적 등갑군 출현',
          subtitle: `후방 거점 「${menghuoBetrayedCity.name}」 독립`,
          description: `아군의 배후를 노린 남만왕 맹획이 등갑군을 이끌고 「${menghuoBetrayedCity.name}」에서 봉기했습니다! 철벽같은 등갑 방어를 갖췄으나 불길에는 치명적으로 취약합니다.`,
          effectSummary: `${menghuoBetrayedCity.name} 남만군 독립 (병력 ${initialTroops}) · 등갑 [방어 +35% / 공격 +15% / 화공 피해 1.5배]`,
          accentColor: FACTIONS.menghuo.color,
          isLuBu: true,
          ambushFaction: 'menghuo',
          victimIsPlayer: true,
          targetCityId: menghuoBetrayedCity.id,
          targetCityIds: [menghuoBetrayedCity.id],
        }
      : {
          type: 'lubu_appearance',
          title: '천하대란! 남만왕 맹획의 봉기',
          subtitle: `${leaderName} 후방 「${menghuoBetrayedCity.name}」 봉기`,
          description: `등갑군을 앞세운 남만왕 맹획이 선두 ${leaderName}의 후방 「${menghuoBetrayedCity.name}」을(를) 점거하고 봉기했습니다! 등갑군의 철벽 방어에 선두 세력이 흔들립니다.`,
          effectSummary: `${menghuoBetrayedCity.name} 남만군 독립 (병력 ${initialTroops}) · 남만군이 ${leaderName}을(를) 최우선 공격`,
          accentColor: FACTIONS.menghuo.color,
          isLuBu: true,
          ambushFaction: 'menghuo',
          victimIsPlayer: false,
          targetCityId: menghuoBetrayedCity.id,
          targetCityIds: [menghuoBetrayedCity.id],
        };

    return {
      triggered: true,
      cities: next,
      ambushFaction: 'menghuo',
      betrayedCityId: menghuoBetrayedCity.id,
      betrayedCityIds: [menghuoBetrayedCity.id],
      victimFaction: leader.faction,
      initialTroops,
      eventModal,
    };
  }

  // Default: Lu Bu ('lubu') in 208 Three Kingdoms
  const initialTroops = Math.round(Math.max(95, avgLeaderTroops * 1.45));
  next[betrayedCity.id].owner = 'lubu';
  next[betrayedCity.id].troops = initialTroops;

  const eventModal: GameEventModalData = victimIsPlayer
    ? {
        type: 'lubu_appearance',
        title: '여포의 반란! 천하무쌍 봉선 출현',
        subtitle: `후방 거점 「${betrayedCity.name}」 반란`,
        description: `아군의 파죽지세를 틈타 여포가 방심한 「${betrayedCity.name}」에서 반기를 들었습니다! 적토마와 방천화극을 앞세운 여포군이 곧바로 아군 인접 성지를 노립니다.`,
        effectSummary: `${betrayedCity.name} 여포군 독립 (병력 ${initialTroops}) · 무쌍 [공격 +35% / 방어 +10% / 징병 +15%]`,
        accentColor: FACTIONS.lubu.color,
        isLuBu: true,
        ambushFaction: 'lubu',
        victimIsPlayer: true,
        targetCityId: betrayedCity.id,
        targetCityIds: [betrayedCity.id],
      }
    : {
        type: 'lubu_appearance',
        title: '천하대란! 여포군 기습 독립',
        subtitle: `${leaderName} 휘하 「${betrayedCity.name}」 배신`,
        description: `선두를 독주하던 ${leaderName}의 허점을 노려 여포가 「${betrayedCity.name}」을(를) 탈취하고 독립 세력을 선포했습니다! 선두 세력의 후방이 크게 흔들립니다.`,
        effectSummary: `${betrayedCity.name} 여포군 독립 (병력 ${initialTroops}) · 여포군이 ${leaderName}을(를) 최우선 공격`,
        accentColor: FACTIONS.lubu.color,
        isLuBu: true,
        ambushFaction: 'lubu',
        victimIsPlayer: false,
        targetCityId: betrayedCity.id,
        targetCityIds: [betrayedCity.id],
      };

  return {
    triggered: true,
    cities: next,
    ambushFaction: 'lubu',
    betrayedCityId: betrayedCity.id,
    betrayedCityIds: [betrayedCity.id],
    victimFaction: leader.faction,
    initialTroops,
    eventModal,
  };
}

export function checkLuBuAppearance(
  cities: Record<CityId, CityState>,
  turn: number,
  lubuAlreadySpawned: boolean,
  playerFaction: PlayableFactionId,
  rng: RngFn = Math.random
): LuBuTriggerResult {
  return checkAmbushAppearance(cities, turn, lubuAlreadySpawned, playerFaction, 'three_kingdoms', rng);
}

export interface RandomEventResult {
  cities: Record<CityId, CityState>;
  eventModal: GameEventModalData;
  bonusAp: number;
  maxFireUsesThisTurn: number;
  fireBonusRateThisTurn: number;
  targetCityId?: CityId;
}

export function triggerThreeTurnEvent(
  cities: Record<CityId, CityState>,
  playerFaction: PlayableFactionId,
  rng: RngFn = Math.random,
  scenarioId: ScenarioId = DEFAULT_SCENARIO_ID
): RandomEventResult {
  const roll = Math.floor(rng() * 5);
  const next = cloneCities(cities);
  const scenario = getScenarioConfig(scenarioId);

  if (roll === 0) {
    // 풍년: All non-neutral cities gain +14 troops
    for (const id of ALL_CITY_IDS) {
      if (next[id].owner !== 'neutral') {
        next[id].troops += 14;
      }
    }
    const majorNames = scenario.majorFactions.map((f) => FACTIONS[f].shortName).join('·');
    const ambushName = FACTIONS[scenario.ambushFaction].shortName;
    return {
      cities: next,
      bonusAp: 0,
      maxFireUsesThisTurn: BASE_MAX_FIRE_USES,
      fireBonusRateThisTurn: 0,
      eventModal: {
        type: 'harvest',
        title: '중원 대풍년',
        subtitle: '3턴 주기 돌발 사건',
        description: '황하와 장강 유역에 유례없는 풍년이 들어 군량이 가득 쌓였습니다. 각 세력의 병력이 대거 충원됩니다.',
        effectSummary: `${majorNames}(및 ${ambushName}) 모든 성지 병력 +14`,
        accentColor: '#2e7d4f',
      },
    };
  }

  if (roll === 1) {
    // 적벽의 동남풍: AP +1, maxFireUsesThisTurn = 2, 소규모 제외 + 각 +10%p (기본 40%/55%, 육손 45%/60%)
    const range = getFireDamageRange(SOUTHEAST_WIND_FIRE_BONUS, playerFaction);
    return {
      cities: next,
      bonusAp: 1,
      maxFireUsesThisTurn: SOUTHEAST_WIND_MAX_FIRE_USES,
      fireBonusRateThisTurn: SOUTHEAST_WIND_FIRE_BONUS,
      eventModal: {
        type: 'southeast_wind',
        title: '적벽의 동남풍',
        subtitle: '3턴 주기 돌발 사건',
        description: `순풍이 불어옵니다! 이번 턴 행동력 +1, 화공 2회 사용 가능! 소규모 판정이 제외되어 성공(-${range.minPct}%) 또는 대화재(-${range.maxPct}%)가 발동합니다!`,
        effectSummary:
          playerFaction === 'wu'
            ? `행동력 +1 · 화공 2회 (1타 0 AP / 2타 1 AP) · 피해 -${range.minPct}~${range.maxPct}%`
            : `행동력 +1 · 화공 2회 (회당 1 AP) · 피해 -${range.minPct}~${range.maxPct}%`,
        accentColor: '#b5382a',
      },
    };
  }

  if (roll === 2) {
    // 역병: Highest troop city across non-neutral (or any) loses 22% troops
    const populated = ALL_CITY_IDS.map((id) => next[id]).sort((a, b) => b.troops - a.troops);
    const hitCity = populated[0];
    const lost = Math.max(5, Math.round(hitCity.troops * 0.22));
    hitCity.troops = Math.max(10, hitCity.troops - lost);
    return {
      cities: next,
      bonusAp: 0,
      maxFireUsesThisTurn: BASE_MAX_FIRE_USES,
      fireBonusRateThisTurn: 0,
      targetCityId: hitCity.id,
      eventModal: {
        type: 'plague',
        title: '전선 역병 창궐',
        subtitle: `「${hitCity.name}」 일대 전염병 확산`,
        description: `대군이 밀집한 「${hitCity.name}」(${FACTIONS[hitCity.owner].shortName})에 역병이 돌아 많은 병사가 쓰러졌습니다.`,
        effectSummary: `${hitCity.name} 병력 -${lost} 손실`,
        accentColor: '#6c584c',
        targetCityId: hitCity.id,
      },
    };
  }

  if (roll === 3) {
    // 재야 명장 투항: Player's frontline city (or first owned city) gains +35 troops
    const playerCities = getOwnedCities(next, playerFaction);
    const frontline = playerCities.filter((c) =>
      c.adjacent.some((adjId) => next[adjId].owner !== playerFaction)
    );
    const chosen = (frontline.length > 0 ? frontline : playerCities).sort(
      (a, b) => a.troops - b.troops
    )[0];

    if (chosen) {
      chosen.troops += 35;
      return {
        cities: next,
        bonusAp: 0,
        maxFireUsesThisTurn: BASE_MAX_FIRE_USES,
        fireBonusRateThisTurn: 0,
        targetCityId: chosen.id,
        eventModal: {
          type: 'renowned_general',
          title: '재야 명장의 투항',
          subtitle: `「${chosen.name}」 정예병 합류`,
          description: `난세를 평정할 영웅을 찾던 재야의 명장이 정예 의용군을 이끌고 「${chosen.name}」 성문을 두드렸습니다.`,
          effectSummary: `아군 「${chosen.name}」 병력 +35 합류`,
          accentColor: FACTIONS[playerFaction].color,
          targetCityId: chosen.id,
        },
      };
    }
  }

  // 군벌 내분: Strongest enemy faction loses 20% troops in its strongest city
  const enemyCities = ALL_CITY_IDS.map((id) => next[id])
    .filter((c) => c.owner !== playerFaction && c.owner !== 'neutral')
    .sort((a, b) => b.troops - a.troops);
  const target = enemyCities[0] ?? ALL_CITY_IDS.map((id) => next[id]).sort((a, b) => b.troops - a.troops)[0];
  const lost = Math.max(8, Math.round(target.troops * 0.2));
  target.troops = Math.max(10, target.troops - lost);

  return {
    cities: next,
    bonusAp: 0,
    maxFireUsesThisTurn: BASE_MAX_FIRE_USES,
    fireBonusRateThisTurn: 0,
    targetCityId: target.id,
    eventModal: {
      type: 'warlord_infighting',
      title: '적진 군벌 내분',
      subtitle: `${FACTIONS[target.owner].name} 내부 갈등`,
      description: `전리품 분배를 둘러싸고 ${FACTIONS[target.owner].name} 진영의 「${target.name}」 수비대 내부에서 내분이 벌어졌습니다.`,
      effectSummary: `${target.name}(${FACTIONS[target.owner].shortName}) 병력 -${lost}`,
      accentColor: '#8d5b1f',
      targetCityId: target.id,
    },
  };
}

export type AiActionPlan =
  | {
      type: 'attack';
      fromId: CityId;
      toId: CityId;
      ratio: MarchRatio;
    }
  | {
      type: 'transport';
      fromId: CityId;
      toId: CityId;
      ratio: MarchRatio;
    }
  | {
      type: 'recruit';
      cityId: CityId;
    };

export function planAiAction(
  cities: Record<CityId, CityState>,
  aiFaction: FactionId,
  ambushTargetFaction: PlayableFactionId | null,
  playerFaction?: PlayableFactionId,
  scenarioId?: ScenarioId
): AiActionPlan | null {
  const owned = getOwnedCities(cities, aiFaction);
  if (owned.length === 0) return null;

  const scenario = scenarioId ? getScenarioConfig(scenarioId) : null;
  const isAmbush =
    aiFaction === 'lubu' ||
    aiFaction === 'yellow_turban' ||
    aiFaction === 'yuanshu' ||
    aiFaction === 'menghuo';
  const minPowerRatio =
    aiFaction === 'lubu'
      ? 0.9
      : aiFaction === 'yellow_turban'
        ? 0.95
        : aiFaction === 'yuanshu' || aiFaction === 'menghuo'
          ? 1.0
          : 1.12;
  const marchRatio: MarchRatio = 0.8;
  const minAttackCityTroops = aiFaction === 'sunjian' ? 10 : 18;

  let bestAttack: { fromId: CityId; toId: CityId; score: number } | null = null;

  for (const city of owned) {
    if (city.troops <= minAttackCityTroops) continue;
    const sendTroops = getSendTroops(city.troops, marchRatio, aiFaction);
    if (sendTroops <= 0) continue;

    for (const adjId of city.adjacent) {
      const target = cities[adjId];
      if (target.owner === aiFaction) continue;

      const powerRatio = getExpectedPowerRatio(
        aiFaction,
        sendTroops,
        target,
        playerFaction || scenarioId ? { playerFaction, scenarioId } : undefined
      );
      if (powerRatio < minPowerRatio) continue;

      const isCapitalTarget = scenario
        ? scenario.capitalCityIds.includes(target.id)
        : target.isImperial;
      let score = powerRatio;
      if (isCapitalTarget) score += 0.45;
      if (target.owner === 'neutral') score += 0.12;
      if (isAmbush && ambushTargetFaction && target.owner === ambushTargetFaction) {
        score += 3.0; // Ambush factions relentlessly prioritize the betrayed leader!
      }

      if (!bestAttack || score > bestAttack.score) {
        bestAttack = { fromId: city.id, toId: target.id, score };
      }
    }
  }

  if (bestAttack) {
    return {
      type: 'attack',
      fromId: bestAttack.fromId,
      toId: bestAttack.toId,
      ratio: marchRatio,
    };
  }

  // Try reinforcing frontline from a safe rear city with surplus troops
  for (const city of owned) {
    const isRear = city.adjacent.every((adjId) => cities[adjId].owner === aiFaction);
    if (!isRear || city.troops < 42) continue;

    const frontlineNeighbor = city.adjacent
      .map((adjId) => cities[adjId])
      .filter((n) => n.owner === aiFaction && n.adjacent.some((x) => cities[x].owner !== aiFaction))
      .sort((a, b) => a.troops - b.troops)[0];

    if (frontlineNeighbor) {
      return {
        type: 'transport',
        fromId: city.id,
        toId: frontlineNeighbor.id,
        ratio: 0.8,
      };
    }
  }

  // Otherwise recruit at the frontline city with fewest troops (or lowest troop city)
  const frontlineCities = owned.filter((c) =>
    c.adjacent.some((adjId) => cities[adjId].owner !== aiFaction)
  );
  const recruitTarget = (frontlineCities.length > 0 ? frontlineCities : owned).sort(
    (a, b) => a.troops - b.troops
  )[0];

  return {
    type: 'recruit',
    cityId: recruitTarget.id,
  };
}

export function calculateVictoryRank(turns: number): {
  rank: VictoryRank;
  title: string;
  comment: string;
} {
  if (turns <= 15) {
    return {
      rank: 'SS',
      title: '전설의 신군',
      comment: '신화적인 지략과 전광석화 같은 결단력으로 순식간에 중원을 평정했습니다!',
    };
  }
  if (turns <= 20) {
    return {
      rank: 'S',
      title: '천하무적 패왕',
      comment: '압도적인 용병술과 기세로 천하의 패권을 손에 쥐었습니다!',
    };
  }
  if (turns <= 25) {
    return {
      rank: 'A',
      title: '난세의 영웅',
      comment: '탁월한 전략과 균형 잡힌 운영으로 천하를 호령했습니다.',
    };
  }
  if (turns <= 30) {
    return {
      rank: 'B',
      title: '지략의 패자',
      comment: '치밀한 공방과 기민한 판단으로 중원의 주인이 되었습니다.',
    };
  }
  if (turns <= 35) {
    return {
      rank: 'C',
      title: '불굴의 명장',
      comment: '수많은 격전을 돌파하며 끝내 천하를 하나로 아울렀습니다.',
    };
  }
  if (turns <= 40) {
    return {
      rank: 'D',
      title: '노련한 제후',
      comment: '끈질긴 항전과 노련한 수성 끝에 대업을 완수했습니다.',
    };
  }
  return {
    rank: 'E',
    title: '백전노장',
    comment: '길고 험난한 대장정 끝에 마침내 태평성대를 열었습니다.',
  };
}

export function checkOutcome(
  cities: Record<CityId, CityState>,
  playerFaction: PlayableFactionId
): 'victory' | 'defeat' | null {
  const counts = countTerritories(cities);
  if (counts[playerFaction] === ALL_CITY_IDS.length) return 'victory';
  if (counts[playerFaction] === 0) return 'defeat';
  return null;
}

export function hasDefeatedAmbush(
  ambushSpawned: boolean,
  cities: Record<CityId, CityState>,
  ambushFaction: AmbushFactionId = 'lubu'
): boolean {
  if (!ambushSpawned) return false;
  return countTerritories(cities)[ambushFaction] === 0;
}

export function hasDefeatedLuBu(
  lubuSpawned: boolean,
  cities: Record<CityId, CityState>
): boolean {
  return hasDefeatedAmbush(lubuSpawned, cities, 'lubu');
}

/**
 * Checks whether capturing a city eliminated an ambush faction or a rival playable lord.
 * Excludes neutral cities and AI-on-AI eliminations.
 */
export function isMajorEliminationReward(
  attackerFaction: FactionId,
  defenderFaction: FactionId,
  playerFaction: PlayableFactionId,
  citiesAfterBattle: Record<CityId, CityState>
): boolean {
  if (attackerFaction !== playerFaction) return false;
  if (defenderFaction === 'neutral' || defenderFaction === playerFaction) return false;
  return countTerritories(citiesAfterBattle)[defenderFaction] === 0;
}

/**
 * Reserves +1 next-turn AP bonus on elimination (capped at +1 even if 2 factions fall in one turn).
 */
export function reserveVictoryBonusAp(
  currentNextTurnBonusAp: number,
  eliminatedMajorFaction: boolean
): number {
  if (eliminatedMajorFaction) return 1;
  return currentNextTurnBonusAp > 0 ? 1 : 0;
}

/**
 * Computes AP values for the start of the next player turn and resets nextTurnBonusAp to 0.
 * Any event bonus AP (e.g. Southeast Wind) stacks on top of turnMaxAp.
 */
export function resolveNextPlayerTurnAp(
  baseMaxAp: number,
  nextTurnBonusAp: number,
  eventBonusAp = 0
): {
  turnMaxAp: number;
  ap: number;
  nextTurnBonusAp: number;
  victoryApBonusActive: boolean;
} {
  const appliedVictoryBonus = nextTurnBonusAp > 0 ? 1 : 0;
  const turnMaxAp = baseMaxAp + appliedVictoryBonus;
  const ap = turnMaxAp + Math.max(0, eventBonusAp);
  return {
    turnMaxAp,
    ap,
    nextTurnBonusAp: 0,
    victoryApBonusActive: appliedVictoryBonus > 0,
  };
}

export function formatEliminationRewardMessage(eliminatedFaction: FactionId): string {
  if (eliminatedFaction === 'lubu') {
    return '🏆 여포군 토벌 완료! 승전의 기세로 다음 턴 행동력 +1 (3회 행동)';
  }
  if (eliminatedFaction === 'yellow_turban') {
    return '🏆 황건적 토벌 완료! 승전의 기세로 다음 턴 행동력 +1 (3회 행동)';
  }
  if (eliminatedFaction === 'yuanshu') {
    return '🏆 원술군 토벌 완료! 승전의 기세로 다음 턴 행동력 +1 (3회 행동)';
  }
  if (eliminatedFaction === 'menghuo') {
    return '🏆 남만군 토벌 완료! 승전의 기세로 다음 턴 행동력 +1 (3회 행동)';
  }
  const f = FACTIONS[eliminatedFaction];
  if (f.ruler === f.shortName) {
    return `🏆 ${f.name} 멸망! 다음 턴 행동력 +1 획득!`;
  }
  return `🏆 ${f.ruler}(${f.shortName}) 멸망! 다음 턴 행동력 +1 획득!`;
}

export function calculateAchievementScore(
  turns: number,
  totalTroops: number,
  lubuDefeated: boolean
): AchievementScoreBreakdown {
  const baseScore = Math.max(500, 10000 - turns * 150);
  const lubuBonus = lubuDefeated ? 1500 : 0;
  const troopBonus = Math.min(1500, Math.max(0, Math.round(totalTroops)));
  const totalScore = Math.min(15000, baseScore + lubuBonus + troopBonus);
  return {
    baseScore,
    lubuBonus,
    troopBonus,
    totalScore,
  };
}
