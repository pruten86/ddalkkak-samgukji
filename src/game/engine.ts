import {
  ABSORBED_DONGZHUO_ATTACK_BONUS,
  ABSORBED_DONGZHUO_PLUNDER_TROOPS,
  ABSORBED_SHU_RECRUIT_BONUS,
  ABSORBED_SIMAYI_DEFENSE_BONUS,
  ABSORBED_SUNCE_CONQUEST_ATTACK_STEP,
  ABSORBED_SUNCE_CONQUEST_MAX_STACKS,
  ABSORBED_SUNJIAN_ATTACK_BONUS,
  ABSORBED_SUNJIAN_ATTACK_LOSS_REDUCTION,
  ABSORBED_SUNJIAN_MILITIA_FLOOR,
  ABSORBED_WEI_ATTACK_BONUS,
  ABSORBED_WU_DEFENSE_BONUS,
  ABSORBED_YUANSHAO_CITY_BONUS,
  ABSORBED_YUANSHAO_MAX_TOTAL_BONUS,
  ALL_CITY_IDS,
  AUTO_RECRUIT_CITY_CAP,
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
  IF_CHAOS_GRAND_OFFENSIVE_AP,
  IF_CHAOS_YELLOW_TURBAN_TURN_BONUS,
  IMPERIAL_SEAL_DEFENSE_BONUS,
  IMPERIAL_SEAL_TURN_MAIN_CITY_BONUS,
  INITIAL_CITIES,
  LUOYANG_DEFENSE_BONUS,
  LUOYANG_TURN_BONUS,
  LUXUN_AI_DEFENSE_BONUS,
  LUXUN_FIRED_CITY_ATTACK_BONUS,
  LUXUN_FIRE_GREAT_LOSS_RATE,
  LUXUN_FIRE_GREAT_THRESHOLD,
  LUXUN_FIRE_NORMAL_LOSS_RATE,
  LUZHI_AI_FIRE_LOSS_RATE,
  LUZHI_AI_FIRE_MIN_TROOPS,
  LUZHI_AI_MAX_AP,
  LUZHI_CITY_TROOP_CAP,
  LUZHI_DEFEAT_SURRENDER_TROOPS,
  LUZHI_FIRE_HALVING_MULT,
  LUZHI_MAIN_TROOPS,
  LUZHI_TURN_MAIN_CITY_BONUS,
  LUZHI_VANGUARD_TROOPS,
  MAX_AP,
  MENGHUO_FIRE_VULNERABILITY_MULT,
  MENGHUO_RELIC_DEFENSE_BONUS,
  MIN_GARRISON_TROOPS,
  NEUTRAL_PIONEER_BONUS,
  NEUTRAL_REPLENISH_TROOPS,
  NEUTRAL_TROOP_CAP,
  RED_HARE_HALBERD_ATTACK_BONUS,
  SIMAYI_WIN_LOSS_REDUCTION,
  SOUTHEAST_WIND_FIRE_BONUS,
  SOUTHEAST_WIND_MAX_FIRE_USES,
  SUNCE_CONQUEST_ATTACK_STEP,
  SUNCE_CONQUEST_MAX_STACKS,
  SUNJIAN_ATTACK_LOSS_REDUCTION,
  SUNJIAN_MILITIA_FLOOR,
  SUNJIAN_MIN_GARRISON_TROOPS,
  SUNJIAN_NEUTRAL_ATTACK_BONUS,
  WOLF_GLANCE_COUNTER_AP,
  WOLF_GLANCE_STREAK_REQUIRED,
  YUANSHAO_TURN_CITY_BONUS,
  YUANSHAO_TURN_MAX_TOTAL_BONUS,
  YUANSHU_AI_RECRUIT_TROOP_CAP,
  YUANSHU_NEUTRAL_SPAWN_TROOPS,
  YUANSHU_PRIORITY_CITIES,
  YELLOW_TURBAN_SURRENDER_TROOP_BONUS,
  getScenarioFactionColor,
  getScenarioFactionLabel,
  getScenarioFactionShortLabel,
  getScenarioFactionStats,
  getStartingCityForFaction,
} from './data';
import { isMajorLegacyFactionId, type MajorLegacyFactionId } from './relics';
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
    const neutralOverride = scenario.neutralTroopOverrides?.[def.id];
    cities[def.id] = {
      id: def.id,
      name: def.name,
      x: def.x,
      y: def.y,
      owner: override ? override.owner : 'neutral',
      troops: override
        ? override.troops
        : (neutralOverride ?? def.neutralTroops ?? def.initialTroops),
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

export function isGrandOffensiveTurn(scenarioId: ScenarioId, turn: number): boolean {
  return scenarioId === 'if_chaos' && turn > 0 && turn % 3 === 0;
}

export function getBaseTurnAp(scenarioId: ScenarioId, turn: number): number {
  return isGrandOffensiveTurn(scenarioId, turn) ? IF_CHAOS_GRAND_OFFENSIVE_AP : MAX_AP;
}

export function isHistoricalLegacyScenario(
  scenarioId: ScenarioId = DEFAULT_SCENARIO_ID
): boolean {
  return scenarioId !== 'if_chaos';
}

export function hasAbsorbedTrait(
  faction: FactionId,
  traitId: MajorLegacyFactionId,
  scenarioId: ScenarioId = DEFAULT_SCENARIO_ID,
  absorbedTraits?: Record<string, string[]>
): boolean {
  if (!absorbedTraits || !isHistoricalLegacyScenario(scenarioId)) return false;
  if (faction === traitId || faction === 'neutral') return false;
  const list = absorbedTraits[faction];
  return Array.isArray(list) && list.includes(traitId);
}

export function hasWolfGlance(
  faction: FactionId,
  scenarioId: ScenarioId = DEFAULT_SCENARIO_ID,
  absorbedTraits?: Record<string, string[]>
): boolean {
  if (faction === 'simayi') return true;
  return hasAbsorbedTrait(faction, 'simayi', scenarioId, absorbedTraits);
}

export function recordWolfGlanceBattleLoss(
  unbrokenDefenseStreak: Record<string, number>,
  lostCitySinceLastTurn: Record<string, boolean>,
  defenderFaction: FactionId
): {
  unbrokenDefenseStreak: Record<string, number>;
  lostCitySinceLastTurn: Record<string, boolean>;
} {
  if (defenderFaction === 'neutral') {
    return { unbrokenDefenseStreak, lostCitySinceLastTurn };
  }
  return {
    unbrokenDefenseStreak: {
      ...unbrokenDefenseStreak,
      [defenderFaction]: 0,
    },
    lostCitySinceLastTurn: {
      ...lostCitySinceLastTurn,
      [defenderFaction]: true,
    },
  };
}

export function advanceWolfGlanceTurn(
  faction: FactionId,
  turn: number,
  scenarioId: ScenarioId = DEFAULT_SCENARIO_ID,
  absorbedTraits?: Record<string, string[]>,
  unbrokenDefenseStreak: Record<string, number> = {},
  lostCitySinceLastTurn: Record<string, boolean> = {}
): {
  triggered: boolean;
  streakAfter: number;
  unbrokenDefenseStreak: Record<string, number>;
  lostCitySinceLastTurn: Record<string, boolean>;
} {
  if (!hasWolfGlance(faction, scenarioId, absorbedTraits)) {
    return {
      triggered: false,
      streakAfter: 0,
      unbrokenDefenseStreak,
      lostCitySinceLastTurn,
    };
  }
  if (turn <= 1) {
    return {
      triggered: false,
      streakAfter: unbrokenDefenseStreak[faction] ?? 0,
      unbrokenDefenseStreak,
      lostCitySinceLastTurn,
    };
  }

  const lostSinceLast = Boolean(lostCitySinceLastTurn[faction]);
  const nextLost = {
    ...lostCitySinceLastTurn,
    [faction]: false,
  };

  if (lostSinceLast) {
    return {
      triggered: false,
      streakAfter: 0,
      unbrokenDefenseStreak: {
        ...unbrokenDefenseStreak,
        [faction]: 0,
      },
      lostCitySinceLastTurn: nextLost,
    };
  }

  const incremented = (unbrokenDefenseStreak[faction] ?? 0) + 1;
  if (incremented >= WOLF_GLANCE_STREAK_REQUIRED) {
    return {
      triggered: true,
      streakAfter: 0,
      unbrokenDefenseStreak: {
        ...unbrokenDefenseStreak,
        [faction]: 0,
      },
      lostCitySinceLastTurn: nextLost,
    };
  }

  return {
    triggered: false,
    streakAfter: incremented,
    unbrokenDefenseStreak: {
      ...unbrokenDefenseStreak,
      [faction]: incremented,
    },
    lostCitySinceLastTurn: nextLost,
  };
}

export function getAiMaxActions(aiFaction: FactionId, wolfGlanceTriggered = false): number {
  const base = aiFaction === 'luzhi' ? LUZHI_AI_MAX_AP : MAX_AP;
  return wolfGlanceTriggered ? base + 1 : base;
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
  const playerFactionLabel = getScenarioFactionLabel(validPlayerFaction, scenario.id);
  const initialBaseAp = getBaseTurnAp(scenario.id, 1);

  return {
    scenarioId: scenario.id,
    phase: initialPhase,
    playerFaction: validPlayerFaction,
    turn: 1,
    ap: initialBaseAp,
    maxAp: MAX_AP,
    turnMaxAp: initialBaseAp,
    nextTurnBonusAp: 0,
    victoryApBonusActive: false,
    grandOffensiveActive: isGrandOffensiveTurn(scenario.id, 1),
    wolfGlanceActive: false,
    unbrokenDefenseStreak: {},
    lostCitySinceLastTurn: {},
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
    imperialSealHolder: scenario.id === 'if_chaos' ? 'yuanshu' : null,
    redHareHalberdHolder: scenario.id === 'if_chaos' ? 'lubu' : null,
    taipingTomeHolder: scenario.id === 'if_chaos' ? 'yellow_turban' : null,
    guaranteedGreatFireFaction: null,
    yellowTurbanDefeatedBy: null,
    pendingYellowTurbanSurrender: false,
    luzhiSurrenderGranted: false,
    absorbedTraits: {},
    conquestGrowthStacks: {},
    sunceStreakThisTurn: 0,
    absorbedSunceApRecoveredThisTurn: false,
    sunceAutoEndTurnPending: false,
    pendingRelics: [],
    isAiTurn: false,
    activeAiFaction: null,
    defeatedByFaction: null,
    pendingEvent: null,
    chronicle: [
      {
        id: 'init-1',
        turn: 1,
        text: `[${scenario.name}] ${playerFactionLabel} 세력으로 천하통일의 대업을 시작했습니다.`,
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
  imperialSealHolder?: FactionId | null;
  redHareHalberdHolder?: FactionId | null;
  taipingTomeHolder?: FactionId | null;
  guaranteedGreatFireFaction?: FactionId | null;
  absorbedTraits?: Record<string, string[]>;
  conquestGrowthStacks?: Record<string, number>;
  cities?: Record<CityId, CityState>;
}

export interface RecruitContextOptions {
  taipingTomeHolder?: FactionId | null;
  absorbedTraits?: Record<string, string[]>;
}

export function getRecruitAmount(
  faction: FactionId,
  scenarioId: ScenarioId = DEFAULT_SCENARIO_ID,
  options?: RecruitContextOptions
): number {
  let mult = getScenarioFactionStats(faction, scenarioId).recruitMult;
  if (options?.taipingTomeHolder === faction && mult < 1.0) {
    mult = 1.0;
  }
  if (hasAbsorbedTrait(faction, 'shu', scenarioId, options?.absorbedTraits)) {
    mult += ABSORBED_SHU_RECRUIT_BONUS;
  }
  return Math.round(BASE_RECRUIT_TROOPS * mult);
}

export function getSunceAttackBonus(
  faction: FactionId,
  scenarioId: ScenarioId = DEFAULT_SCENARIO_ID,
  absorbedTraits?: Record<string, string[]>,
  conquestGrowthStacks?: Record<string, number>
): number {
  if (faction === 'sunce') {
    const stacks = Math.min(
      SUNCE_CONQUEST_MAX_STACKS,
      Math.max(0, conquestGrowthStacks?.sunce ?? 0)
    );
    return Number((stacks * SUNCE_CONQUEST_ATTACK_STEP).toFixed(4));
  }
  if (hasAbsorbedTrait(faction, 'sunce', scenarioId, absorbedTraits)) {
    const stacks = Math.min(
      ABSORBED_SUNCE_CONQUEST_MAX_STACKS,
      Math.max(0, conquestGrowthStacks?.[faction] ?? 0)
    );
    return Number((stacks * ABSORBED_SUNCE_CONQUEST_ATTACK_STEP).toFixed(4));
  }
  return 0;
}

export function recordConquestGrowthOnCapture(
  attackerFaction: FactionId,
  scenarioId: ScenarioId = DEFAULT_SCENARIO_ID,
  absorbedTraitsBeforeCapture?: Record<string, string[]>,
  conquestGrowthStacks: Record<string, number> = {}
): {
  nextStacks: Record<string, number>;
  gainedPct: number;
  totalBonusPct: number;
  isNativeSunce: boolean;
  isAbsorbedSunce: boolean;
} {
  if (attackerFaction === 'sunce') {
    const prev = Math.min(
      SUNCE_CONQUEST_MAX_STACKS,
      Math.max(0, conquestGrowthStacks.sunce ?? 0)
    );
    const next = Math.min(SUNCE_CONQUEST_MAX_STACKS, prev + 1);
    const nextStacks = next === prev ? conquestGrowthStacks : { ...conquestGrowthStacks, sunce: next };
    return {
      nextStacks,
      gainedPct: Math.round((next - prev) * SUNCE_CONQUEST_ATTACK_STEP * 100),
      totalBonusPct: Math.round(next * SUNCE_CONQUEST_ATTACK_STEP * 100),
      isNativeSunce: true,
      isAbsorbedSunce: false,
    };
  }

  if (hasAbsorbedTrait(attackerFaction, 'sunce', scenarioId, absorbedTraitsBeforeCapture)) {
    const prev = Math.min(
      ABSORBED_SUNCE_CONQUEST_MAX_STACKS,
      Math.max(0, conquestGrowthStacks[attackerFaction] ?? 0)
    );
    const next = Math.min(ABSORBED_SUNCE_CONQUEST_MAX_STACKS, prev + 1);
    const nextStacks =
      next === prev ? conquestGrowthStacks : { ...conquestGrowthStacks, [attackerFaction]: next };
    return {
      nextStacks,
      gainedPct: Math.round((next - prev) * ABSORBED_SUNCE_CONQUEST_ATTACK_STEP * 100),
      totalBonusPct: Math.round(next * ABSORBED_SUNCE_CONQUEST_ATTACK_STEP * 100),
      isNativeSunce: false,
      isAbsorbedSunce: true,
    };
  }

  return {
    nextStacks: conquestGrowthStacks,
    gainedPct: 0,
    totalBonusPct: 0,
    isNativeSunce: false,
    isAbsorbedSunce: false,
  };
}

export function resolveAssaultPostActionAp(params: {
  faction: FactionId;
  actionKind: 'attack_win' | 'attack_fail' | 'non_attack';
  currentAp: number;
  actionCost: number;
  hadAbsorbedSunceBefore?: boolean;
  sunceStreakThisTurn?: number;
  absorbedSunceApRecoveredThisTurn?: boolean;
}): {
  nextAp: number;
  nextSunceStreak: number;
  nextAbsorbedRecovered: boolean;
  recoveredAp: boolean;
  forceEndTurn: boolean;
} {
  const streak = params.sunceStreakThisTurn ?? 0;
  const absorbedRecovered = Boolean(params.absorbedSunceApRecoveredThisTurn);

  if (params.faction === 'sunce') {
    if (params.actionKind === 'attack_win') {
      return {
        nextAp: params.currentAp,
        nextSunceStreak: streak + 1,
        nextAbsorbedRecovered: absorbedRecovered,
        recoveredAp: false,
        forceEndTurn: false,
      };
    }
    // Only force immediate AP=0 & turn-end when already inside an active bonus combo (streak > 0)
    if (streak > 0) {
      return {
        nextAp: 0,
        nextSunceStreak: 0,
        nextAbsorbedRecovered: absorbedRecovered,
        recoveredAp: false,
        forceEndTurn: true,
      };
    }
    // Pre-combo (0 captures this turn): deduct normal actionCost (e.g. 2 -> 1, 1 -> 0) without forcing turn-end
    return {
      nextAp: Math.max(0, params.currentAp - params.actionCost),
      nextSunceStreak: 0,
      nextAbsorbedRecovered: absorbedRecovered,
      recoveredAp: false,
      forceEndTurn: false,
    };
  }

  if (params.hadAbsorbedSunceBefore && params.actionKind === 'attack_win' && !absorbedRecovered) {
    return {
      nextAp: Math.max(0, params.currentAp - params.actionCost + 1),
      nextSunceStreak: streak,
      nextAbsorbedRecovered: true,
      recoveredAp: true,
      forceEndTurn: false,
    };
  }

  return {
    nextAp: Math.max(0, params.currentAp - params.actionCost),
    nextSunceStreak: streak,
    nextAbsorbedRecovered: absorbedRecovered,
    recoveredAp: false,
    forceEndTurn: false,
  };
}

export function getAttackMultiplier(
  faction: FactionId,
  options?: {
    targetFiredThisTurn?: boolean;
    targetOwner?: FactionId;
    hasRedHareHalberd?: boolean;
    scenarioId?: ScenarioId;
    absorbedTraits?: Record<string, string[]>;
    conquestGrowthStacks?: Record<string, number>;
  }
): number {
  const scenarioId = options?.scenarioId ?? DEFAULT_SCENARIO_ID;
  const absorbed = options?.absorbedTraits;
  let mult = getScenarioFactionStats(faction, scenarioId).attackMult;
  if (
    (faction === 'luxun' || hasAbsorbedTrait(faction, 'luxun', scenarioId, absorbed)) &&
    options?.targetFiredThisTurn
  ) {
    mult += LUXUN_FIRED_CITY_ATTACK_BONUS;
  }
  if (faction === 'sunjian' && options?.targetOwner === 'neutral') {
    mult += SUNJIAN_NEUTRAL_ATTACK_BONUS;
  }
  if (options?.hasRedHareHalberd) {
    mult += RED_HARE_HALBERD_ATTACK_BONUS;
  }
  if (hasAbsorbedTrait(faction, 'dongzhuo', scenarioId, absorbed)) {
    mult += ABSORBED_DONGZHUO_ATTACK_BONUS;
  }
  if (hasAbsorbedTrait(faction, 'sunjian', scenarioId, absorbed)) {
    mult += ABSORBED_SUNJIAN_ATTACK_BONUS;
  }
  if (hasAbsorbedTrait(faction, 'wei', scenarioId, absorbed)) {
    mult += ABSORBED_WEI_ATTACK_BONUS;
  }
  mult += getSunceAttackBonus(faction, scenarioId, absorbed, options?.conquestGrowthStacks);
  return Number(mult.toFixed(4));
}

export function getDefenseMultiplier(
  faction: FactionId,
  isImperial: boolean,
  isAiControlled = false,
  capitalDefenseBonus = LUOYANG_DEFENSE_BONUS,
  hasImperialSeal = false,
  scenarioId: ScenarioId = DEFAULT_SCENARIO_ID,
  extraOptions?: {
    hasMengHuoRelic?: boolean;
    absorbedTraits?: Record<string, string[]>;
  }
): number {
  const aiBonus = faction === 'luxun' && isAiControlled ? LUXUN_AI_DEFENSE_BONUS : 0;
  const sealBonus = hasImperialSeal ? IMPERIAL_SEAL_DEFENSE_BONUS : 0;
  const menghuoRelicBonus = extraOptions?.hasMengHuoRelic ? MENGHUO_RELIC_DEFENSE_BONUS : 0;
  const absorbedWuBonus = hasAbsorbedTrait(faction, 'wu', scenarioId, extraOptions?.absorbedTraits)
    ? ABSORBED_WU_DEFENSE_BONUS
    : 0;
  const absorbedSimayiBonus = hasAbsorbedTrait(
    faction,
    'simayi',
    scenarioId,
    extraOptions?.absorbedTraits
  )
    ? ABSORBED_SIMAYI_DEFENSE_BONUS
    : 0;
  return Number(
    (
      getScenarioFactionStats(faction, scenarioId).defenseMult +
      (isImperial ? capitalDefenseBonus : 0) +
      aiBonus +
      sealBonus +
      menghuoRelicBonus +
      absorbedWuBonus +
      absorbedSimayiBonus
    ).toFixed(4)
  );
}

export function getMinGarrisonTroops(
  faction?: FactionId,
  scenarioId: ScenarioId = DEFAULT_SCENARIO_ID,
  absorbedTraits?: Record<string, string[]>
): number {
  if (!faction) return MIN_GARRISON_TROOPS;
  if (faction === 'sunjian' || hasAbsorbedTrait(faction, 'sunjian', scenarioId, absorbedTraits)) {
    return SUNJIAN_MIN_GARRISON_TROOPS;
  }
  return MIN_GARRISON_TROOPS;
}

/**
 * Returns the attacker's troop loss reduction ratio on a victorious attack:
 * - Sun Jian [맹호]: SUNJIAN_ATTACK_LOSS_REDUCTION (e.g. 35%)
 * - Absorbed [+맹호]: ABSORBED_SUNJIAN_ATTACK_LOSS_REDUCTION (e.g. 20%)
 * - Sima Yi [낭고]: SIMAYI_WIN_LOSS_REDUCTION (30%)
 */
export function getAttackLossReduction(
  attackerFaction: FactionId,
  scenarioId: ScenarioId = DEFAULT_SCENARIO_ID,
  absorbedTraits?: Record<string, string[]>
): number {
  let surviveLossMult = 1.0;
  if (attackerFaction === 'simayi') {
    surviveLossMult *= 1 - SIMAYI_WIN_LOSS_REDUCTION;
  }
  if (attackerFaction === 'sunjian') {
    surviveLossMult *= 1 - SUNJIAN_ATTACK_LOSS_REDUCTION;
  } else if (hasAbsorbedTrait(attackerFaction, 'sunjian', scenarioId, absorbedTraits)) {
    surviveLossMult *= 1 - ABSORBED_SUNJIAN_ATTACK_LOSS_REDUCTION;
  }
  return Number((1 - surviveLossMult).toFixed(4));
}

/**
 * Returns the guaranteed minimum defensive troop floor provided by non-counted local militia:
 * - Native Sun Jian [맹호]: SUNJIAN_MILITIA_FLOOR (e.g. 18)
 * - Absorbed [+맹호]: ABSORBED_SUNJIAN_MILITIA_FLOOR (e.g. 10)
 * - Others: 0
 */
export function getTigerMilitiaFloor(
  faction: FactionId,
  scenarioId: ScenarioId = DEFAULT_SCENARIO_ID,
  absorbedTraits?: Record<string, string[]>
): number {
  if (faction === 'sunjian') return SUNJIAN_MILITIA_FLOOR;
  if (hasAbsorbedTrait(faction, 'sunjian', scenarioId, absorbedTraits)) {
    return ABSORBED_SUNJIAN_MILITIA_FLOOR;
  }
  return 0;
}

/**
 * Computes non-counted local defense militia filling the shortfall up to the [맹호]/[+맹호] floor
 * (`floor - defenderCity.troops` when `0 < defenderCity.troops < floor`, else `0`).
 * Never added to city.troops, faction total troops, marchable troops, or Hall of Fame score;
 * absorbs casualties first during defense and vanishes immediately when battle ends.
 */
export function getTigerDefenseMilitia(
  defenderCity: CityState,
  scenarioId: ScenarioId = DEFAULT_SCENARIO_ID,
  absorbedTraits?: Record<string, string[]>
): number {
  if (defenderCity.troops <= 0) return 0;
  const floor = getTigerMilitiaFloor(defenderCity.owner, scenarioId, absorbedTraits);
  if (floor <= 0 || defenderCity.troops >= floor) return 0;
  return floor - defenderCity.troops;
}

/**
 * Returns the AP cost of transporting troops to an adjacent allied city.
 * Zhuge Liang's [북벌] passive (or absorbed [+북벌]) makes the first allied transport each turn cost 0 AP.
 */
export function getTransportApCost(
  faction: FactionId,
  freeTransportUsedThisTurn: boolean,
  scenarioId: ScenarioId = DEFAULT_SCENARIO_ID,
  absorbedTraits?: Record<string, string[]>
): number {
  const hasFreeTransport =
    faction === 'zhugeliang' ||
    hasAbsorbedTrait(faction, 'zhugeliang', scenarioId, absorbedTraits);
  return hasFreeTransport && !freeTransportUsedThisTurn ? 0 : 1;
}

/**
 * Checks whether the player currently has Zhuge Liang's 0 AP first allied transport
 * ready from the selected city (requires troops > minGarrison and at least 1 adjacent ally).
 */
export function canUseFreeTransport(
  faction: FactionId,
  freeTransportUsedThisTurn: boolean,
  cities: Record<CityId, CityState>,
  selectedCityId: CityId | null,
  scenarioId: ScenarioId = DEFAULT_SCENARIO_ID,
  absorbedTraits?: Record<string, string[]>
): boolean {
  const hasFreeTransport =
    faction === 'zhugeliang' ||
    hasAbsorbedTrait(faction, 'zhugeliang', scenarioId, absorbedTraits);
  if (!hasFreeTransport || freeTransportUsedThisTurn || !selectedCityId) return false;
  const city = cities[selectedCityId];
  if (!city || city.owner !== faction) return false;
  if (city.troops <= getMinGarrisonTroops(faction, scenarioId, absorbedTraits)) return false;
  return city.adjacent.some((adjId) => cities[adjId]?.owner === faction);
}

/**
 * Returns the AP cost of the next fire attack for the given faction.
 * Wu's first fire attack each turn (or absorbed [+화공]) costs 0 AP; subsequent uses cost 1 AP.
 */
export function getFireApCost(
  faction: FactionId,
  fireUsesThisTurn: number,
  scenarioId: ScenarioId = DEFAULT_SCENARIO_ID,
  absorbedTraits?: Record<string, string[]>
): number {
  const hasZeroApFirstFire =
    faction === 'wu' || hasAbsorbedTrait(faction, 'wu', scenarioId, absorbedTraits);
  return hasZeroApFirstFire && fireUsesThisTurn === 0 ? 0 : 1;
}

/**
 * Checks whether the faction can perform another fire attack this turn given remaining AP and uses.
 */
export function canUseFireAttack(
  faction: FactionId,
  ap: number,
  fireUsesThisTurn: number,
  maxFireUsesThisTurn: number,
  scenarioId: ScenarioId = DEFAULT_SCENARIO_ID,
  absorbedTraits?: Record<string, string[]>
): boolean {
  if (fireUsesThisTurn >= maxFireUsesThisTurn) return false;
  return ap >= getFireApCost(faction, fireUsesThisTurn, scenarioId, absorbedTraits);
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
 * - [대화계] mastery: guaranteed 100% great fire (Lu Xun 50%/60%, others 45%/55%)
 * - Lu Xun [화계]: normal turn 35% ~ 50% (normal 35%, great 50%); Southeast Wind 45% ~ 60%
 * - Standard factions: normal turn 20% ~ 30% (minor 20%, normal 30%); Southeast Wind 40% ~ 55%
 */
export function getFireDamageRange(
  fireBonusRate = 0,
  attackerFaction?: FactionId,
  hasGreatFireMastery = false
): {
  minRate: number;
  maxRate: number;
  minPct: number;
  maxPct: number;
} {
  const bonus = Math.max(0, fireBonusRate);
  if (hasGreatFireMastery) {
    const baseGreat =
      attackerFaction === 'luxun' ? LUXUN_FIRE_GREAT_LOSS_RATE : FIRE_GREAT_LOSS_RATE;
    const guaranteedRate = Math.min(0.8, Number((baseGreat + bonus).toFixed(2)));
    const pct = Math.round(guaranteedRate * 100);
    return {
      minRate: guaranteedRate,
      maxRate: guaranteedRate,
      minPct: pct,
      maxPct: pct,
    };
  }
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
 * - [대화계] mastery: ignores RNG and always triggers 'great' (Lu Xun 50%/60%, others 45%/55%)
 * - Lu Xun [화계]: no minor; normal (70% -> 35%, wind 45%), great (30% -> 50%, wind 60%)
 * - Standard factions:
 *   * Normal turn: minor (30% -> 20%), normal (70% -> 30%), great (0% — excluded)
 *   * Southeast Wind (fireBonusRate > 0): minor (0% — excluded), normal (70% -> 40%), great (30% -> 55%)
 */
export function rollFireOutcome(
  fireBonusRate = 0,
  rng: RngFn = Math.random,
  attackerFaction?: FactionId,
  hasGreatFireMastery = false
): {
  grade: FireResultGrade;
  lossRate: number;
} {
  const bonus = Math.max(0, fireBonusRate);
  if (hasGreatFireMastery) {
    const baseGreat =
      attackerFaction === 'luxun' ? LUXUN_FIRE_GREAT_LOSS_RATE : FIRE_GREAT_LOSS_RATE;
    return {
      grade: 'great',
      lossRate: Math.min(0.8, Number((baseGreat + bonus).toFixed(2))),
    };
  }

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
  faction?: FactionId,
  scenarioId: ScenarioId = DEFAULT_SCENARIO_ID,
  absorbedTraits?: Record<string, string[]>
): number {
  const minGarrison = getMinGarrisonTroops(faction, scenarioId, absorbedTraits);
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
  const scenarioId = options?.scenarioId ?? DEFAULT_SCENARIO_ID;
  const targetFiredThisTurn = Boolean(options?.firedCitiesThisTurn?.includes(defenderCity.id));
  const isDefenderAi =
    options?.playerFaction !== undefined && defenderCity.owner !== options.playerFaction;
  const scenario = options?.scenarioId ? getScenarioConfig(options.scenarioId) : null;
  const isCapital = scenario
    ? scenario.capitalCityIds.includes(defenderCity.id)
    : defenderCity.isImperial;
  const capitalDefenseBonus = scenario ? scenario.capitalDefenseBonus : LUOYANG_DEFENSE_BONUS;
  const hasImperialSeal = Boolean(
    options?.imperialSealHolder && defenderCity.owner === options.imperialSealHolder
  );
  const hasRedHareHalberd = Boolean(
    options?.redHareHalberdHolder && attackerFaction === options.redHareHalberdHolder
  );
  const hasMengHuoRelic = Boolean(
    options?.guaranteedGreatFireFaction &&
      defenderCity.owner === options.guaranteedGreatFireFaction
  );
  const expectedAtk =
    sendTroops *
    getAttackMultiplier(attackerFaction, {
      targetFiredThisTurn,
      targetOwner: defenderCity.owner,
      hasRedHareHalberd,
      scenarioId,
      absorbedTraits: options?.absorbedTraits,
      conquestGrowthStacks: options?.conquestGrowthStacks,
    });
  const reliefMilitia = getTigerDefenseMilitia(
    defenderCity,
    scenarioId,
    options?.absorbedTraits
  );
  const effectiveDefTroops = defenderCity.troops + reliefMilitia;
  const expectedDef = Math.max(
    1,
    effectiveDefTroops *
      getDefenseMultiplier(
        defenderCity.owner,
        isCapital,
        isDefenderAi,
        capitalDefenseBonus,
        hasImperialSeal,
        scenarioId,
        {
          hasMengHuoRelic,
          absorbedTraits: options?.absorbedTraits,
        }
      )
  );
  return expectedAtk / expectedDef;
}

/**
 * Estimates surviving attacker troops in the conquered city (before pioneer/plunder bonuses),
 * accounting for defender militia floor and attacker combat loss reduction ([맹호]/[+맹호]/[낭고]).
 */
export function estimatePostCaptureTroops(
  attackerFaction: FactionId,
  sendTroops: number,
  defenderCity: CityState,
  options?: CombatContextOptions
): number {
  const powerRatio = getExpectedPowerRatio(attackerFaction, sendTroops, defenderCity, options);
  if (powerRatio <= 1.0 || sendTroops <= 0) return 0;
  const scenarioId = options?.scenarioId ?? DEFAULT_SCENARIO_ID;
  const ratioLeft = (powerRatio - 1) / powerRatio;
  const baseRemaining = Math.max(1, Math.round(sendTroops * ratioLeft));
  const lossReduction = getAttackLossReduction(
    attackerFaction,
    scenarioId,
    options?.absorbedTraits
  );
  if (lossReduction <= 0) return baseRemaining;
  const baseLosses = Math.max(0, sendTroops - baseRemaining);
  const reducedLosses = Math.round(baseLosses * (1 - lossReduction));
  return Math.min(sendTroops, Math.max(1, sendTroops - reducedLosses));
}

export function getCombatForecast(
  sourceCity: CityState,
  targetCity: CityState,
  ratio: MarchRatio,
  options?: CombatContextOptions
): ForecastLevel {
  const sendTroops = getSendTroops(
    sourceCity.troops,
    ratio,
    sourceCity.owner,
    options?.scenarioId ?? DEFAULT_SCENARIO_ID,
    options?.absorbedTraits
  );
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
  const scenarioId = options?.scenarioId ?? DEFAULT_SCENARIO_ID;
  const targetFiredThisTurn = Boolean(options?.firedCitiesThisTurn?.includes(defenderCity.id));
  const fireBonusApplied =
    (attackerFaction === 'luxun' ||
      hasAbsorbedTrait(attackerFaction, 'luxun', scenarioId, options?.absorbedTraits)) &&
    targetFiredThisTurn;
  const isDefenderAi =
    options?.playerFaction !== undefined && defenderCity.owner !== options.playerFaction;
  const scenario = options?.scenarioId ? getScenarioConfig(options.scenarioId) : null;
  const isCapital = scenario
    ? scenario.capitalCityIds.includes(defenderCity.id)
    : defenderCity.isImperial;
  const capitalDefenseBonus = scenario ? scenario.capitalDefenseBonus : LUOYANG_DEFENSE_BONUS;
  const hasImperialSeal = Boolean(
    options?.imperialSealHolder && defenderCity.owner === options.imperialSealHolder
  );
  const hasRedHareHalberd = Boolean(
    options?.redHareHalberdHolder && attackerFaction === options.redHareHalberdHolder
  );
  const hasMengHuoRelic = Boolean(
    options?.guaranteedGreatFireFaction &&
      defenderCity.owner === options.guaranteedGreatFireFaction
  );
  const attackPower =
    sendTroops *
    getAttackMultiplier(attackerFaction, {
      targetFiredThisTurn,
      targetOwner: defenderCity.owner,
      hasRedHareHalberd,
      scenarioId,
      absorbedTraits: options?.absorbedTraits,
      conquestGrowthStacks: options?.conquestGrowthStacks,
    }) *
    randomFactor;
  const reliefMilitia = getTigerDefenseMilitia(
    defenderCity,
    scenarioId,
    options?.absorbedTraits
  );
  const totalDefTroops = defenderCity.troops + reliefMilitia;
  const defensePower =
    totalDefTroops *
    getDefenseMultiplier(
      defenderCity.owner,
      isCapital,
      isDefenderAi,
      capitalDefenseBonus,
      hasImperialSeal,
      scenarioId,
      {
        hasMengHuoRelic,
        absorbedTraits: options?.absorbedTraits,
      }
    );

  const attackerWon = attackPower > defensePower;
  let remainingTroops: number;
  let lossSaved: number | undefined;

  if (attackerWon) {
    const ratioLeft = (attackPower - defensePower) / Math.max(attackPower, 0.0001);
    const baseRemaining = Math.max(1, Math.round(sendTroops * ratioLeft));
    const lossReduction = getAttackLossReduction(
      attackerFaction,
      scenarioId,
      options?.absorbedTraits
    );
    if (lossReduction > 0) {
      const baseLosses = Math.max(0, sendTroops - baseRemaining);
      const reducedLosses = Math.round(baseLosses * (1 - lossReduction));
      remainingTroops = Math.min(sendTroops, Math.max(1, sendTroops - reducedLosses));
      const saved = remainingTroops - baseRemaining;
      if (saved > 0) {
        lossSaved = saved;
      }
    } else {
      remainingTroops = baseRemaining;
    }
  } else if (reliefMilitia > 0) {
    // Non-counted local militia absorb casualties first; surviving militia vanish after combat
    const totalDefLosses = Math.round(
      totalDefTroops * (attackPower / Math.max(defensePower, 0.0001))
    );
    const excessLosses = Math.max(0, totalDefLosses - reliefMilitia);
    remainingTroops = Math.max(1, defenderCity.troops - excessLosses);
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
    ...(reliefMilitia > 0 ? { reliefMilitiaTroops: reliefMilitia } : {}),
  };
}

export function executeRecruit(
  cities: Record<CityId, CityState>,
  cityId: CityId,
  scenarioId: ScenarioId = DEFAULT_SCENARIO_ID,
  options?: RecruitContextOptions
): { cities: Record<CityId, CityState>; gained: number } {
  const next = cloneCities(cities);
  const target = next[cityId];
  const rawGain = getRecruitAmount(target.owner, scenarioId, options);
  if (target.owner === 'luzhi') {
    const prev = target.troops;
    target.troops = Math.min(LUZHI_CITY_TROOP_CAP, target.troops + rawGain);
    return { cities: next, gained: target.troops - prev };
  }
  target.troops += rawGain;
  return { cities: next, gained: rawGain };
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

  const scenarioId = options?.scenarioId ?? DEFAULT_SCENARIO_ID;
  const sentTroops = getSendTroops(
    source.troops,
    ratio,
    source.owner,
    scenarioId,
    options?.absorbedTraits
  );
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

  const battle = resolveCombat(fromId, source.owner, sentTroops, target, rng, {
    ...options,
    cities: options?.cities ?? cities,
  });

  if (battle.attackerWon) {
    const plunderBonus =
      source.owner === 'dongzhuo'
        ? DONGZHUO_PLUNDER_TROOPS
        : hasAbsorbedTrait(source.owner, 'dongzhuo', scenarioId, options?.absorbedTraits)
          ? ABSORBED_DONGZHUO_PLUNDER_TROOPS
          : 0;
    const nonClassicMajorFactions: ReadonlySet<FactionId> = new Set([
      'neutral',
      'lubu',
      'yellow_turban',
      'yuanshu',
      'menghuo',
      'luzhi',
    ]);
    const isPlayableMajorLord = options?.scenarioId
      ? getScenarioConfig(options.scenarioId).majorFactions.includes(
          source.owner as PlayableFactionId
        )
      : !nonClassicMajorFactions.has(source.owner);
    const pioneerBonus =
      target.owner === 'neutral' && isPlayableMajorLord ? NEUTRAL_PIONEER_BONUS : 0;
    if (plunderBonus > 0) {
      battle.plunderBonus = plunderBonus;
    }
    if (pioneerBonus > 0) {
      battle.pioneerBonus = pioneerBonus;
    }
    next[toId].owner = source.owner;
    next[toId].troops = battle.remainingTroops + plunderBonus + pioneerBonus;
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
  rng: RngFn = Math.random,
  guaranteedGreatFireFaction: FactionId | null = null
): {
  cities: Record<CityId, CityState>;
  troopsLost: number;
  lossRate: number;
  grade: FireResultGrade;
  vineArmorAmplified: boolean;
  luzhiFireHalved: boolean;
  luzhiFirePierced: boolean;
} | null {
  const source = cities[fromId];
  const target = cities[toId];
  if (!source || !target) return null;
  if (!source.adjacent.includes(toId)) return null;
  if (source.owner === target.owner) return null;

  const next = cloneCities(cities);
  const hasGreatFireMastery = Boolean(
    guaranteedGreatFireFaction && source.owner === guaranteedGreatFireFaction
  );
  const { grade, lossRate: baseLossRate } = rollFireOutcome(
    fireBonusRate,
    rng,
    source.owner,
    hasGreatFireMastery
  );
  const vineArmorAmplified = target.owner === 'menghuo';
  const luzhiFirePierced = target.owner === 'luzhi' && hasGreatFireMastery;
  const luzhiFireHalved = target.owner === 'luzhi' && !hasGreatFireMastery;

  let lossRate = baseLossRate;
  if (vineArmorAmplified) {
    lossRate = Math.min(0.8, Number((baseLossRate * MENGHUO_FIRE_VULNERABILITY_MULT).toFixed(4)));
  } else if (luzhiFireHalved) {
    lossRate = Number((baseLossRate * LUZHI_FIRE_HALVING_MULT).toFixed(4));
  }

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
    luzhiFireHalved,
    luzhiFirePierced,
  };
}

export function executeLuzhiAiFire(
  cities: Record<CityId, CityState>,
  fromId: CityId,
  toId: CityId
): {
  cities: Record<CityId, CityState>;
  troopsLost: number;
  lossRate: number;
  vineArmorAmplified: boolean;
} | null {
  const source = cities[fromId];
  const target = cities[toId];
  if (!source || !target) return null;
  if (source.owner !== 'luzhi') return null;
  if (!source.adjacent.includes(toId)) return null;
  if (target.owner === 'luzhi' || target.owner === 'neutral') return null;

  const next = cloneCities(cities);
  const vineArmorAmplified = target.owner === 'menghuo';
  const lossRate = vineArmorAmplified
    ? Math.min(0.8, Number((LUZHI_AI_FIRE_LOSS_RATE * MENGHUO_FIRE_VULNERABILITY_MULT).toFixed(4)))
    : LUZHI_AI_FIRE_LOSS_RATE;
  const rawLoss = Math.max(1, Math.round(target.troops * lossRate));
  const actualRemaining = Math.max(1, target.troops - rawLoss);
  const troopsLost = target.troops - actualRemaining;
  next[toId].troops = actualRemaining;

  return {
    cities: next,
    troopsLost,
    lossRate,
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
    luzhi: 0,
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

export interface YuanshaoCityBonusEntry {
  cityId: CityId;
  owner: FactionId;
  amount: number;
  isAbsorbed: boolean;
}

export function distributeCappedCityBonus(
  cities: Record<CityId, CityState>,
  faction: FactionId,
  perCityBonus: number,
  maxTotalBonus: number,
  cityTroopCap: number = AUTO_RECRUIT_CITY_CAP
): Array<{ cityId: CityId; amount: number }> {
  const eligible = ALL_CITY_IDS.map((id) => cities[id]).filter(
    (c) => c.owner === faction && c.troops < cityTroopCap
  );
  const count = eligible.length;
  if (count === 0) return [];

  if (count * perCityBonus <= maxTotalBonus) {
    const entries: Array<{ cityId: CityId; amount: number }> = [];
    for (const city of eligible) {
      const nextTroops = Math.min(cityTroopCap, city.troops + perCityBonus);
      const added = nextTroops - city.troops;
      if (added > 0) {
        city.troops = nextTroops;
        entries.push({ cityId: city.id, amount: added });
      }
    }
    return entries;
  }

  const baseEach = Math.floor(maxTotalBonus / count);
  const remainder = maxTotalBonus % count;
  const sortedLowestFirst = [...eligible].sort((a, b) => {
    if (a.troops !== b.troops) return a.troops - b.troops;
    return ALL_CITY_IDS.indexOf(a.id) - ALL_CITY_IDS.indexOf(b.id);
  });
  const remainderRecipients = new Set<CityId>(
    sortedLowestFirst.slice(0, remainder).map((c) => c.id)
  );

  const entries: Array<{ cityId: CityId; amount: number }> = [];
  for (const city of eligible) {
    const bonus = baseEach + (remainderRecipients.has(city.id) ? 1 : 0);
    if (bonus > 0) {
      const nextTroops = Math.min(cityTroopCap, city.troops + bonus);
      const added = nextTroops - city.troops;
      if (added > 0) {
        city.troops = nextTroops;
        entries.push({ cityId: city.id, amount: added });
      }
    }
  }
  return entries;
}

export function applyEndOfRoundGrowth(
  cities: Record<CityId, CityState>,
  scenarioId: ScenarioId = DEFAULT_SCENARIO_ID,
  imperialSealHolder: FactionId | null = null,
  absorbedTraits?: Record<string, string[]>
): {
  cities: Record<CityId, CityState>;
  luoyangBonusRecipient: FactionId | null;
  capitalBonusCities: Array<{ cityId: CityId; owner: FactionId; amount: number }>;
  yuanshaoBonusCities: CityId[];
  yuanshaoCityBonuses: YuanshaoCityBonusEntry[];
  yellowTurbanBonusCities: CityId[];
  luzhiBonusCityId: CityId | null;
  luzhiBonusAmount: number;
  imperialSealBonusCityId: CityId | null;
  imperialSealBonusHolder: FactionId | null;
  yuanshuBonusCityId: CityId | null;
} {
  const scenario = getScenarioConfig(scenarioId);
  const next = cloneCities(cities);
  let luoyangBonusRecipient: FactionId | null = null;
  const capitalBonusCities: Array<{ cityId: CityId; owner: FactionId; amount: number }> = [];
  const yellowTurbanBonusCities: CityId[] = [];
  let sealBestCity: CityState | null = null;
  let luzhiBestCity: CityState | null = null;

  for (const id of ALL_CITY_IDS) {
    const city = next[id];
    if (city.owner === 'neutral') {
      if (city.troops < NEUTRAL_TROOP_CAP) {
        city.troops = Math.min(NEUTRAL_TROOP_CAP, city.troops + NEUTRAL_REPLENISH_TROOPS);
      }
    }
    if (scenario.capitalCityIds.includes(id) && city.owner !== 'neutral') {
      if (city.owner === 'luzhi') {
        const before = city.troops;
        city.troops = Math.min(LUZHI_CITY_TROOP_CAP, city.troops + scenario.capitalSupplyPerTurn);
        const added = city.troops - before;
        if (added > 0) {
          capitalBonusCities.push({ cityId: id, owner: city.owner, amount: added });
          if (id === 'luoyang') luoyangBonusRecipient = city.owner;
        }
      } else {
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
    }
    if (scenarioId === 'if_chaos' && city.owner === 'yellow_turban') {
      city.troops += IF_CHAOS_YELLOW_TURBAN_TURN_BONUS;
      yellowTurbanBonusCities.push(city.id);
    }
  }

  // [1] Yuan Shao [명문]: +5 per owned city, capped at +40 total per turn
  const nativeYuanshaoEntries = distributeCappedCityBonus(
    next,
    'yuanshao',
    YUANSHAO_TURN_CITY_BONUS,
    YUANSHAO_TURN_MAX_TOTAL_BONUS
  );
  const yuanshaoBonusCities: CityId[] = nativeYuanshaoEntries.map((e) => e.cityId);
  const yuanshaoCityBonuses: YuanshaoCityBonusEntry[] = nativeYuanshaoEntries.map((e) => ({
    cityId: e.cityId,
    owner: 'yuanshao',
    amount: e.amount,
    isAbsorbed: false,
  }));

  // [4] Absorbed [+명문]: +4 per owned city, capped at +32 total per turn
  if (absorbedTraits && isHistoricalLegacyScenario(scenarioId)) {
    for (const majorFaction of scenario.majorFactions) {
      if (
        majorFaction !== 'yuanshao' &&
        hasAbsorbedTrait(majorFaction, 'yuanshao', scenarioId, absorbedTraits)
      ) {
        const absorbedEntries = distributeCappedCityBonus(
          next,
          majorFaction,
          ABSORBED_YUANSHAO_CITY_BONUS,
          ABSORBED_YUANSHAO_MAX_TOTAL_BONUS
        );
        for (const entry of absorbedEntries) {
          yuanshaoCityBonuses.push({
            cityId: entry.cityId,
            owner: majorFaction,
            amount: entry.amount,
            isAbsorbed: true,
          });
        }
      }
    }
  }

  for (const id of ALL_CITY_IDS) {
    const city = next[id];
    if (imperialSealHolder && city.owner === imperialSealHolder) {
      if (!sealBestCity || city.troops > sealBestCity.troops) {
        sealBestCity = city;
      }
    }
    if (city.owner === 'luzhi') {
      if (!luzhiBestCity || city.troops > luzhiBestCity.troops) {
        luzhiBestCity = city;
      }
    }
  }

  let imperialSealBonusCityId: CityId | null = null;
  let imperialSealBonusHolder: FactionId | null = null;
  if (sealBestCity && imperialSealHolder) {
    if (imperialSealHolder === 'luzhi') {
      const before = sealBestCity.troops;
      sealBestCity.troops = Math.min(
        LUZHI_CITY_TROOP_CAP,
        before + IMPERIAL_SEAL_TURN_MAIN_CITY_BONUS
      );
      if (sealBestCity.troops > before) {
        imperialSealBonusCityId = sealBestCity.id;
        imperialSealBonusHolder = imperialSealHolder;
      }
    } else {
      sealBestCity.troops += IMPERIAL_SEAL_TURN_MAIN_CITY_BONUS;
      imperialSealBonusCityId = sealBestCity.id;
      imperialSealBonusHolder = imperialSealHolder;
    }
  }

  let luzhiBonusCityId: CityId | null = null;
  let luzhiBonusAmount = 0;
  if (luzhiBestCity && luzhiBestCity.troops < LUZHI_CITY_TROOP_CAP) {
    const before = luzhiBestCity.troops;
    luzhiBestCity.troops = Math.min(LUZHI_CITY_TROOP_CAP, before + LUZHI_TURN_MAIN_CITY_BONUS);
    luzhiBonusAmount = luzhiBestCity.troops - before;
    if (luzhiBonusAmount > 0) {
      luzhiBonusCityId = luzhiBestCity.id;
    }
  }

  return {
    cities: next,
    luoyangBonusRecipient,
    capitalBonusCities,
    yuanshaoBonusCities,
    yuanshaoCityBonuses,
    yellowTurbanBonusCities,
    luzhiBonusCityId,
    luzhiBonusAmount,
    imperialSealBonusCityId,
    imperialSealBonusHolder,
    yuanshuBonusCityId: imperialSealHolder === 'yuanshu' ? imperialSealBonusCityId : null,
  };
}

export function resolveImperialSealInheritance(
  currentSealHolder: FactionId | null,
  attackerFaction: FactionId,
  defenderFaction: FactionId,
  citiesAfterBattle: Record<CityId, CityState>
): {
  nextSealHolder: FactionId | null;
  transferred: boolean;
  previousHolder: FactionId | null;
} {
  if (!currentSealHolder) {
    return { nextSealHolder: null, transferred: false, previousHolder: null };
  }
  if (defenderFaction !== currentSealHolder || attackerFaction === currentSealHolder) {
    return { nextSealHolder: currentSealHolder, transferred: false, previousHolder: null };
  }
  if (countTerritories(citiesAfterBattle)[currentSealHolder] === 0) {
    return {
      nextSealHolder: attackerFaction,
      transferred: true,
      previousHolder: currentSealHolder,
    };
  }
  return { nextSealHolder: currentSealHolder, transferred: false, previousHolder: null };
}

export function createImperialSealModal(
  previousHolder: FactionId,
  scenarioId: ScenarioId = DEFAULT_SCENARIO_ID
): GameEventModalData {
  const prevName = getScenarioFactionLabel(previousHolder, scenarioId);
  const defPct = Math.round(IMPERIAL_SEAL_DEFENSE_BONUS * 100);
  return {
    type: 'imperial_seal',
    title: '👑 전국옥새 탈취!',
    subtitle: `${prevName} 토벌 · [옥새] 능력 영구 계승`,
    description: `👑 전국옥새 탈취! [옥새] 방어 +${defPct}% · 매 턴 본진 병력 +${IMPERIAL_SEAL_TURN_MAIN_CITY_BONUS} 능력을 획득했습니다!`,
    effectSummary: `[옥새] 영구 보유: 아군 모든 성지 방어력 +${defPct}% · 매 턴 본진(최다 병력 성지) 병력 +${IMPERIAL_SEAL_TURN_MAIN_CITY_BONUS} 자동 충원`,
    accentColor: '#b8860b',
  };
}

export function resolveTaipingTomeInheritance(
  currentHolder: FactionId | null,
  attackerFaction: FactionId,
  defenderFaction: FactionId,
  citiesAfterBattle: Record<CityId, CityState>
): {
  nextHolder: FactionId | null;
  transferred: boolean;
  previousHolder: FactionId | null;
} {
  if (!currentHolder) {
    return { nextHolder: null, transferred: false, previousHolder: null };
  }
  if (defenderFaction !== currentHolder || attackerFaction === currentHolder) {
    return { nextHolder: currentHolder, transferred: false, previousHolder: null };
  }
  if (countTerritories(citiesAfterBattle)[currentHolder] === 0) {
    return {
      nextHolder: attackerFaction,
      transferred: true,
      previousHolder: currentHolder,
    };
  }
  return { nextHolder: currentHolder, transferred: false, previousHolder: null };
}

export function formatTaipingTomeAiLog(
  conquerorFaction: FactionId,
  previousHolder: FactionId,
  scenarioId: ScenarioId = DEFAULT_SCENARIO_ID
): string {
  const ruler = FACTIONS[conquerorFaction].ruler;
  const prevLabel = getScenarioFactionLabel(previousHolder, scenarioId);
  return `📜 [태평요술서] ${ruler}이(가) ${prevLabel}을(를) 격파하고 태평요술서를 손에 넣었습니다!`;
}

export function resolveYellowTurbanDefeat(
  scenarioId: ScenarioId,
  attackerFaction: FactionId,
  defenderFaction: FactionId,
  citiesAfterBattle: Record<CityId, CityState>,
  alreadyDefeatedBy: FactionId | null
): {
  defeatedNow: boolean;
  yellowTurbanDefeatedBy: FactionId | null;
  pendingYellowTurbanSurrender: boolean;
} {
  if (scenarioId !== 'anti_dongzhuo' && scenarioId !== 'if_chaos') {
    return {
      defeatedNow: false,
      yellowTurbanDefeatedBy: alreadyDefeatedBy,
      pendingYellowTurbanSurrender: false,
    };
  }
  if (alreadyDefeatedBy !== null || defenderFaction !== 'yellow_turban') {
    return {
      defeatedNow: false,
      yellowTurbanDefeatedBy: alreadyDefeatedBy,
      pendingYellowTurbanSurrender: false,
    };
  }
  const scenario = getScenarioConfig(scenarioId);
  if (!scenario.majorFactions.includes(attackerFaction as PlayableFactionId)) {
    return {
      defeatedNow: false,
      yellowTurbanDefeatedBy: alreadyDefeatedBy,
      pendingYellowTurbanSurrender: false,
    };
  }
  if (countTerritories(citiesAfterBattle).yellow_turban === 0) {
    return {
      defeatedNow: true,
      yellowTurbanDefeatedBy: attackerFaction,
      pendingYellowTurbanSurrender: true,
    };
  }
  return {
    defeatedNow: false,
    yellowTurbanDefeatedBy: alreadyDefeatedBy,
    pendingYellowTurbanSurrender: false,
  };
}

export function formatYellowTurbanDefeatSurrenderLog(
  conquerorFaction: FactionId,
  playerFaction: PlayableFactionId
): string {
  if (conquerorFaction === playerFaction) {
    return '🏆 황건적 토벌 완료! [태평요술서] 노획 및 다음 정기 이벤트 시 잔당이 투항하여 병력을 충원합니다.';
  }
  const ruler = FACTIONS[conquerorFaction].ruler;
  return `🏆 ${ruler}이(가) 황건적을 토벌하고 [태평요술서]를 노획했습니다! 다음 정기 이벤트 시 잔당이 ${ruler}에게 투항합니다.`;
}

export function resolveRedHareHalberdInheritance(
  currentHolder: FactionId | null,
  attackerFaction: FactionId,
  defenderFaction: FactionId,
  citiesAfterBattle: Record<CityId, CityState>
): {
  nextHolder: FactionId | null;
  transferred: boolean;
  previousHolder: FactionId | null;
} {
  if (!currentHolder) {
    return { nextHolder: null, transferred: false, previousHolder: null };
  }
  if (defenderFaction !== currentHolder || attackerFaction === currentHolder) {
    return { nextHolder: currentHolder, transferred: false, previousHolder: null };
  }
  if (countTerritories(citiesAfterBattle)[currentHolder] === 0) {
    return {
      nextHolder: attackerFaction,
      transferred: true,
      previousHolder: currentHolder,
    };
  }
  return { nextHolder: currentHolder, transferred: false, previousHolder: null };
}

export function createRedHareHalberdModal(
  previousHolder: FactionId,
  scenarioId: ScenarioId = DEFAULT_SCENARIO_ID
): GameEventModalData {
  const prevName = getScenarioFactionLabel(previousHolder, scenarioId);
  const atkPct = Math.round(RED_HARE_HALBERD_ATTACK_BONUS * 100);
  return {
    type: 'red_hare_halberd',
    title: '🐎 적토마·방천화극 획득!',
    subtitle: `${prevName} 토벌 · [적토·화극] 영구 계승`,
    description: `🐎 적토마·방천화극 획득! [적토·화극] 공격력 +${atkPct}% 영구 보너스를 얻었습니다!`,
    effectSummary: `[적토·화극] 영구 보유: 아군 모든 공격 시 전투력 +${atkPct}% 영구 가산`,
    accentColor: '#9e2a22',
  };
}

export function formatRedHareHalberdAiLog(
  conquerorFaction: FactionId,
  previousHolder: FactionId,
  scenarioId: ScenarioId = DEFAULT_SCENARIO_ID
): string {
  const ruler = FACTIONS[conquerorFaction].ruler;
  const prevLabel = getScenarioFactionLabel(previousHolder, scenarioId);
  return `🐎 [적토·화극] ${ruler}이(가) ${prevLabel}을(를) 토벌하고 적토마와 방천화극을 손에 넣었습니다!`;
}

export function resolveMengHuoDefeatMastery(
  scenarioId: ScenarioId,
  attackerFaction: FactionId,
  defenderFaction: FactionId,
  citiesAfterBattle: Record<CityId, CityState>,
  currentMasteryFaction: FactionId | null
): {
  acquiredNow: boolean;
  nextMasteryFaction: FactionId | null;
  previousHolder: FactionId | null;
} {
  if (scenarioId !== 'late_three_kingdoms' && scenarioId !== 'if_chaos') {
    return {
      acquiredNow: false,
      nextMasteryFaction: currentMasteryFaction,
      previousHolder: null,
    };
  }
  if (attackerFaction === 'neutral' || attackerFaction === defenderFaction) {
    return {
      acquiredNow: false,
      nextMasteryFaction: currentMasteryFaction,
      previousHolder: null,
    };
  }
  // Initial defeat of Meng Huo
  if (currentMasteryFaction === null) {
    if (defenderFaction === 'menghuo' && countTerritories(citiesAfterBattle).menghuo === 0) {
      return {
        acquiredNow: true,
        nextMasteryFaction: attackerFaction,
        previousHolder: 'menghuo',
      };
    }
    return {
      acquiredNow: false,
      nextMasteryFaction: null,
      previousHolder: null,
    };
  }
  // Re-inheritance when the current holder of [남만 등갑과 화유통] is eliminated
  if (
    defenderFaction === currentMasteryFaction &&
    countTerritories(citiesAfterBattle)[currentMasteryFaction] === 0
  ) {
    return {
      acquiredNow: true,
      nextMasteryFaction: attackerFaction,
      previousHolder: currentMasteryFaction,
    };
  }
  return {
    acquiredNow: false,
    nextMasteryFaction: currentMasteryFaction,
    previousHolder: null,
  };
}

export function createGreatFireMasteryModal(
  scenarioId: ScenarioId = DEFAULT_SCENARIO_ID
): GameEventModalData {
  const defPct = Math.round(MENGHUO_RELIC_DEFENSE_BONUS * 100);
  return {
    type: 'great_fire_mastery',
    title: '🔥 등갑 방어술과 대화계 극의 체득!',
    subtitle: '남만군 맹획 평정 · [등갑·대화계] 영구 계승',
    description:
      scenarioId === 'if_chaos'
        ? `🔥 등갑 방어술과 대화계 극의 체득! 모든 성지 방어력 +${defPct}%와 함께 모든 화공이 100% 대화재로 발동하며 노식의 금군 방진 반감도 관통합니다!`
        : `🔥 등갑 방어술과 대화계 극의 체득! 모든 성지 방어력 +${defPct}%와 함께 이후 모든 화공이 100% 대화재로 발동합니다!`,
    effectSummary:
      scenarioId === 'if_chaos'
        ? `[등갑·대화계] 비기 체득: 방어력 +${defPct}% · 모든 화공 100% 대화재 발동 · 노식 금군 방진 관통`
        : `[등갑·대화계] 비기 체득: 방어력 +${defPct}% · 모든 화공 100% 대화재 발동 (육손 -50%/-60%, 기타 -45%/-55%)`,
    accentColor: '#c94a16',
  };
}

export function formatGreatFireMasteryAiLog(
  conquerorFaction: FactionId,
  previousHolder: FactionId = 'menghuo',
  scenarioId: ScenarioId = DEFAULT_SCENARIO_ID
): string {
  const ruler = FACTIONS[conquerorFaction].ruler;
  const prevLabel = getScenarioFactionLabel(previousHolder, scenarioId);
  return `🔥 [등갑·대화계] ${ruler}이(가) ${prevLabel}을(를) 격파하고 등갑 방어술과 대화계 극의를 체득했습니다!`;
}

export function resolveLuzhiDefeatSurrender(
  scenarioId: ScenarioId,
  attackerFaction: FactionId,
  defenderFaction: FactionId,
  citiesAfterBattle: Record<CityId, CityState>,
  alreadyGranted: boolean
): {
  triggered: boolean;
  cities: Record<CityId, CityState>;
  affectedCityIds: CityId[];
  bonusPerCity: number;
} {
  if (
    scenarioId !== 'if_chaos' ||
    alreadyGranted ||
    defenderFaction !== 'luzhi' ||
    attackerFaction === 'luzhi' ||
    attackerFaction === 'neutral'
  ) {
    return {
      triggered: false,
      cities: citiesAfterBattle,
      affectedCityIds: [],
      bonusPerCity: 0,
    };
  }
  if (countTerritories(citiesAfterBattle).luzhi !== 0) {
    return {
      triggered: false,
      cities: citiesAfterBattle,
      affectedCityIds: [],
      bonusPerCity: 0,
    };
  }

  const next = cloneCities(citiesAfterBattle);
  const affectedCityIds: CityId[] = [];
  for (const id of ALL_CITY_IDS) {
    if (next[id].owner === attackerFaction) {
      next[id].troops += LUZHI_DEFEAT_SURRENDER_TROOPS;
      affectedCityIds.push(id);
    }
  }

  return {
    triggered: true,
    cities: next,
    affectedCityIds,
    bonusPerCity: LUZHI_DEFEAT_SURRENDER_TROOPS,
  };
}

export function formatLuzhiDefeatSurrenderLog(
  conquerorFaction: FactionId,
  playerFaction: PlayableFactionId,
  cityCount: number
): string {
  if (conquerorFaction === playerFaction) {
    return `⚔️ [한실 정예 금군의 귀순] 대장군 노식 격파! 갈 곳 잃은 한실 중앙 금군이 아군 전 성지(${cityCount}곳)에 +${LUZHI_DEFEAT_SURRENDER_TROOPS}명씩 즉시 편입되었습니다!`;
  }
  const ruler = FACTIONS[conquerorFaction].ruler;
  return `⚔️ [한실 정예 금군의 귀순] ${ruler}이(가) 대장군 노식을 격파하여 한실 정예 금군이 전 성지(${cityCount}곳)에 +${LUZHI_DEFEAT_SURRENDER_TROOPS}명씩 귀순했습니다!`;
}

export function resolveMajorLegacyAbsorption(
  scenarioId: ScenarioId,
  attackerFaction: FactionId,
  defenderFaction: FactionId,
  citiesAfterBattle: Record<CityId, CityState>,
  currentAbsorbedTraits: Record<string, string[]> = {}
): {
  absorbedNow: boolean;
  newlyAcquired: MajorLegacyFactionId[];
  nextAbsorbedTraits: Record<string, string[]>;
} {
  if (!isHistoricalLegacyScenario(scenarioId)) {
    return {
      absorbedNow: false,
      newlyAcquired: [],
      nextAbsorbedTraits: currentAbsorbedTraits,
    };
  }
  if (
    attackerFaction === 'neutral' ||
    defenderFaction === 'neutral' ||
    attackerFaction === defenderFaction
  ) {
    return {
      absorbedNow: false,
      newlyAcquired: [],
      nextAbsorbedTraits: currentAbsorbedTraits,
    };
  }
  const scenario = getScenarioConfig(scenarioId);
  const attackerIsMajor = scenario.majorFactions.includes(attackerFaction as PlayableFactionId);
  const defenderIsMajor =
    scenario.majorFactions.includes(defenderFaction as PlayableFactionId) &&
    isMajorLegacyFactionId(defenderFaction);

  if (!attackerIsMajor || !defenderIsMajor) {
    return {
      absorbedNow: false,
      newlyAcquired: [],
      nextAbsorbedTraits: currentAbsorbedTraits,
    };
  }
  if (countTerritories(citiesAfterBattle)[defenderFaction] !== 0) {
    return {
      absorbedNow: false,
      newlyAcquired: [],
      nextAbsorbedTraits: currentAbsorbedTraits,
    };
  }

  const existing = currentAbsorbedTraits[attackerFaction] ?? [];
  const inheritedFromDefender = currentAbsorbedTraits[defenderFaction] ?? [];
  const rawCandidates = [defenderFaction, ...inheritedFromDefender];

  const newlyAcquired: MajorLegacyFactionId[] = [];
  const merged = [...existing];

  for (const candidate of rawCandidates) {
    if (!isMajorLegacyFactionId(candidate)) continue;
    if (candidate === attackerFaction) continue;
    if (merged.includes(candidate)) continue;
    merged.push(candidate);
    newlyAcquired.push(candidate);
  }

  const nextAbsorbedTraits: Record<string, string[]> = {
    ...currentAbsorbedTraits,
    [attackerFaction]: merged,
    [defenderFaction]: [],
  };

  return {
    absorbedNow: newlyAcquired.length > 0,
    newlyAcquired,
    nextAbsorbedTraits,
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
  imperialSealHolder?: FactionId;
  redHareHalberdHolder?: FactionId;
  taipingTomeHolder?: FactionId;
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
  const scenario = getScenarioConfig(scenarioId);
  const ambushFaction = scenario.ambushFaction;

  // 195 Warlords: Yuan Shu deterministically rises as a bonus boss at turn === 3 in a mid/south neutral city
  if (ambushFaction === 'yuanshu') {
    if (ambushAlreadySpawned || turn !== 3) {
      return { triggered: false, cities };
    }
    const neutralCities = ALL_CITY_IDS.map((id) => cities[id]).filter(
      (c) => c.owner === 'neutral'
    );
    if (neutralCities.length === 0) {
      return { triggered: false, cities };
    }

    const firstPriorityNeutral = YUANSHU_PRIORITY_CITIES.map((id) => cities[id]).find(
      (c) => c.owner === 'neutral'
    );
    const fallbackNeutral = [...neutralCities].sort((a, b) => a.troops - b.troops);
    const spawnCity = firstPriorityNeutral ?? fallbackNeutral[0];

    const next = cloneCities(cities);
    next[spawnCity.id].owner = 'yuanshu';
    next[spawnCity.id].troops = YUANSHU_NEUTRAL_SPAWN_TROOPS;

    const sealDefPct = Math.round(IMPERIAL_SEAL_DEFENSE_BONUS * 100);
    const eventModal: GameEventModalData = {
      type: 'lubu_appearance',
      title: '원술의 황제 참칭! 중나라 건국 선포',
      subtitle: `중립 지역 성지 「${spawnCity.name}」 독립`,
      description: `중립 지역 성지 [${spawnCity.name}]에서 원술이 전국옥새를 앞세워 황제를 참칭했습니다! 원술을 토벌하면 전국옥새의 능력을 영구 계승할 수 있습니다.`,
      effectSummary: `${spawnCity.name} 원술군 독립 (병력 ${YUANSHU_NEUTRAL_SPAWN_TROOPS}) · [옥새] 방어 +${sealDefPct}% / 매 턴 본진 +${IMPERIAL_SEAL_TURN_MAIN_CITY_BONUS} (처치 시 계승)`,
      accentColor: FACTIONS.yuanshu.color,
      isLuBu: true,
      ambushFaction: 'yuanshu',
      victimIsPlayer: false,
      targetCityId: spawnCity.id,
      targetCityIds: [spawnCity.id],
    };

    return {
      triggered: true,
      cities: next,
      ambushFaction: 'yuanshu',
      betrayedCityId: spawnCity.id,
      betrayedCityIds: [spawnCity.id],
      initialTroops: YUANSHU_NEUTRAL_SPAWN_TROOPS,
      imperialSealHolder: 'yuanshu',
      eventModal,
    };
  }

  // IF · 천하대란: Imperial Grand General Lu Zhi descends on 2 bases (Turn 5 guaranteed, or Turn 4 early if any rebel >= 6 cities)
  if (ambushFaction === 'luzhi') {
    if (ambushAlreadySpawned) {
      return { triggered: false, cities };
    }
    const counts = countTerritories(cities);
    const maxMajorTerritories = Math.max(
      ...scenario.majorFactions.map((f) => counts[f])
    );
    const shouldDescend = turn >= 5 || (turn === 4 && maxMajorTerritories >= 6);
    if (!shouldDescend) {
      return { triggered: false, cities };
    }

    const next = cloneCities(cities);

    // Base 1: Imperial Capital Luoyang (135 troops); if rebel held it, 50% garrison retreats to an adjacent allied city
    const prevLuoyangOwner = cities.luoyang.owner;
    const prevLuoyangTroops = cities.luoyang.troops;
    let retreatedToName: string | null = null;
    let retreatedTroops = 0;

    if (prevLuoyangOwner !== 'neutral' && prevLuoyangOwner !== 'luzhi') {
      const retreatTargets = next.luoyang.adjacent
        .map((adjId) => next[adjId])
        .filter((c) => c.owner === prevLuoyangOwner)
        .sort((a, b) => a.troops - b.troops);
      if (retreatTargets.length > 0) {
        retreatedTroops = Math.floor(prevLuoyangTroops * 0.5);
        if (retreatedTroops > 0) {
          retreatTargets[0].troops += retreatedTroops;
          retreatedToName = retreatTargets[0].name;
        }
      }
    }
    next.luoyang.owner = 'luzhi';
    next.luoyang.troops = LUZHI_MAIN_TROOPS;

    // Base 2: Strike #1 rebel's weakest rear/non-Luoyang city (retaining >= 1 city); fallback to Luoyang-adjacent neutral city
    const standings = scenario.majorFactions
      .filter((f) => counts[f] > 0)
      .map((f) => ({
        faction: f,
        count: counts[f],
        troops: countTotalTroops(cities, f),
      }))
      .sort((a, b) => (b.count !== a.count ? b.count - a.count : b.troops - a.troops));

    const topLeader = standings[0]?.faction;
    let vanguardCity: CityState | null = null;
    let vanguardVictim: PlayableFactionId | undefined = topLeader;

    for (const st of standings) {
      const remainingOwned = getOwnedCities(next, st.faction);
      if (remainingOwned.length < 2) continue;
      const rear = remainingOwned
        .filter((c) => c.adjacent.every((adjId) => next[adjId].owner === st.faction))
        .sort((a, b) => a.troops - b.troops);
      const front = remainingOwned
        .filter((c) => !rear.some((r) => r.id === c.id))
        .sort((a, b) => a.troops - b.troops);
      vanguardCity = rear[0] ?? front[0] ?? null;
      if (vanguardCity) {
        vanguardVictim = st.faction;
        break;
      }
    }

    if (!vanguardCity) {
      const adjacentNeutrals = next.luoyang.adjacent
        .map((adjId) => next[adjId])
        .filter((c) => c.owner === 'neutral')
        .sort((a, b) => a.troops - b.troops);
      const anyNeutrals = ALL_CITY_IDS.map((id) => next[id])
        .filter((c) => c.owner === 'neutral')
        .sort((a, b) => a.troops - b.troops);
      vanguardCity = adjacentNeutrals[0] ?? anyNeutrals[0] ?? null;
    }

    if (vanguardCity) {
      next[vanguardCity.id].owner = 'luzhi';
      next[vanguardCity.id].troops = LUZHI_VANGUARD_TROOPS;
    }

    const betrayedCityIds: CityId[] = vanguardCity ? ['luoyang', vanguardCity.id] : ['luoyang'];
    const retreatNote =
      retreatedToName && retreatedTroops > 0
        ? ` (${getScenarioFactionShortLabel(prevLuoyangOwner, 'if_chaos')} 낙양 수비대 ${retreatedTroops}명은 인접 「${retreatedToName}」으로 퇴각)`
        : '';
    const vanguardNote = vanguardCity
      ? `동시에 선봉대가 「${vanguardCity.name}」(${LUZHI_VANGUARD_TROOPS})을 기습 점거했습니다.`
      : '';
    const earlyNote = turn === 4 ? '반란군의 급격한 팽창을 저지하기 위해 조기 출정했습니다! ' : '';

    const eventModal: GameEventModalData = {
      type: 'lubu_appearance',
      title: '한실 토벌군 친정! 대장군 노식 강림',
      subtitle: vanguardCity
        ? `황성 「낙양」(${LUZHI_MAIN_TROOPS}) · 선봉 「${vanguardCity.name}」(${LUZHI_VANGUARD_TROOPS}) 동시 진주`
        : `황성 「낙양」(${LUZHI_MAIN_TROOPS}) 진주`,
      description: `${earlyNote}한실의 대장군 노식이 최정예 금군을 이끌고 황성 「낙양」(${LUZHI_MAIN_TROOPS})에 친정했습니다!${retreatNote} ${vanguardNote} 턴당 3회 행동과 화공을 구사하며 일반 화공 피해는 절반으로 줄어듭니다.`,
      effectSummary: `낙양(${LUZHI_MAIN_TROOPS})${vanguardCity ? `·${vanguardCity.name}(${LUZHI_VANGUARD_TROOPS})` : ''} 진주 · [한실금군] 공+35% / 방+40% / 화공 반감 / 3회 행동`,
      accentColor: getScenarioFactionColor('luzhi', 'if_chaos').color,
      isLuBu: true,
      ambushFaction: 'luzhi',
      victimIsPlayer: vanguardVictim === playerFaction || prevLuoyangOwner === playerFaction,
      targetCityId: 'luoyang',
      targetCityIds: betrayedCityIds,
    };

    return {
      triggered: true,
      cities: next,
      ambushFaction: 'luzhi',
      betrayedCityId: 'luoyang',
      betrayedCityIds,
      victimFaction: vanguardVictim,
      initialTroops: LUZHI_MAIN_TROOPS,
      eventModal,
    };
  }

  if (ambushAlreadySpawned || turn < 5) {
    return { triggered: false, cities };
  }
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
  const leaderName = getScenarioFactionLabel(leader.faction, scenario.id);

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
      taipingTomeHolder: 'yellow_turban',
      eventModal,
    };
  }

  const candidatePool = rearCities.length > 0 ? rearCities : frontCities;
  const betrayedCity = candidatePool[0];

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
    redHareHalberdHolder: 'lubu',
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
  affectedCityIds?: CityId[];
  consumedYellowTurbanSurrender?: boolean;
}

export interface ThreeTurnEventOptions {
  pendingYellowTurbanSurrender?: boolean;
  yellowTurbanDefeatedBy?: FactionId | null;
  guaranteedGreatFireFaction?: FactionId | null;
  absorbedTraits?: Record<string, string[]>;
}

export function triggerThreeTurnEvent(
  cities: Record<CityId, CityState>,
  playerFaction: PlayableFactionId,
  rng: RngFn = Math.random,
  scenarioId: ScenarioId = DEFAULT_SCENARIO_ID,
  options?: ThreeTurnEventOptions
): RandomEventResult {
  const next = cloneCities(cities);
  const scenario = getScenarioConfig(scenarioId);
  let consumedYellowTurbanSurrender = false;

  if (options?.pendingYellowTurbanSurrender) {
    consumedYellowTurbanSurrender = true;
    const conqueror = options.yellowTurbanDefeatedBy ?? null;
    const conquerorCities = conqueror ? getOwnedCities(next, conqueror) : [];

    if (conqueror && conquerorCities.length > 0) {
      for (const city of conquerorCities) {
        city.troops += YELLOW_TURBAN_SURRENDER_TROOP_BONUS;
      }
      const isPlayerConqueror = conqueror === playerFaction;
      const rulerName = FACTIONS[conqueror].ruler;
      const affectedCityIds = conquerorCities.map((c) => c.id);

      return {
        cities: next,
        bonusAp: 0,
        maxFireUsesThisTurn: BASE_MAX_FIRE_USES,
        fireBonusRateThisTurn: 0,
        targetCityId: affectedCityIds[0],
        affectedCityIds,
        consumedYellowTurbanSurrender: true,
        eventModal: {
          type: 'yellow_turban_surrender',
          title: '🏳️ 특별 이벤트: 황건적 잔당의 투항',
          subtitle: isPlayerConqueror
            ? '황건적 토벌 보상 · 잔당 귀순'
            : `${rulerName} 세력 황건적 토벌 보상`,
          description: isPlayerConqueror
            ? `황건적 토벌의 위세에 눌린 잔당들이 대거 항복해 귀순했습니다! 아군 모든 성지에 정예 귀순병 +${YELLOW_TURBAN_SURRENDER_TROOP_BONUS}이 충원됩니다.`
            : `황건적을 토벌한 ${rulerName}의 세력에 황건적 잔당들이 대거 항복했습니다! ${rulerName}의 모든 성지에 병력 +${YELLOW_TURBAN_SURRENDER_TROOP_BONUS}이 충원됩니다.`,
          effectSummary: isPlayerConqueror
            ? `아군 모든 성지(${conquerorCities.length}곳) 정예 귀순병 +${YELLOW_TURBAN_SURRENDER_TROOP_BONUS} 충원`
            : `${getScenarioFactionLabel(conqueror, scenario.id)} 모든 성지(${conquerorCities.length}곳) 병력 +${YELLOW_TURBAN_SURRENDER_TROOP_BONUS} 충원`,
          accentColor: '#9a6c04',
          portraitFaction: 'yellow_turban',
          conquerorFaction: conqueror,
          targetCityIds: affectedCityIds,
        },
      };
    }
    // Conqueror was already eliminated before event turn -> consume flag and fall back to standard event
  }

  const roll = Math.floor(rng() * 5);

  if (roll === 0) {
    // 풍년: All non-neutral cities gain +14 troops (Lu Zhi respects 200 city cap)
    for (const id of ALL_CITY_IDS) {
      if (next[id].owner !== 'neutral') {
        next[id].troops =
          next[id].owner === 'luzhi'
            ? Math.min(LUZHI_CITY_TROOP_CAP, next[id].troops + 14)
            : next[id].troops + 14;
      }
    }
    const majorNames = scenario.majorFactions
      .map((f) => getScenarioFactionShortLabel(f, scenario.id))
      .join('·');
    const ambushName = getScenarioFactionShortLabel(scenario.ambushFaction, scenario.id);
    return {
      cities: next,
      bonusAp: 0,
      maxFireUsesThisTurn: BASE_MAX_FIRE_USES,
      fireBonusRateThisTurn: 0,
      ...(consumedYellowTurbanSurrender ? { consumedYellowTurbanSurrender: true } : {}),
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
    // 적벽의 동남풍: AP +1, maxFireUsesThisTurn = 2, 소규모 제외 + 각 +10%p (기본 40%/55%, 육손 45%/60%, [등갑·화유통] 100% 대화재)
    const playerHasGreatFire = options?.guaranteedGreatFireFaction === playerFaction;
    const playerHasZeroApFirstFire =
      playerFaction === 'wu' ||
      hasAbsorbedTrait(playerFaction, 'wu', scenarioId, options?.absorbedTraits);
    const range = getFireDamageRange(
      SOUTHEAST_WIND_FIRE_BONUS,
      playerFaction,
      playerHasGreatFire
    );
    return {
      cities: next,
      bonusAp: 1,
      maxFireUsesThisTurn: SOUTHEAST_WIND_MAX_FIRE_USES,
      fireBonusRateThisTurn: SOUTHEAST_WIND_FIRE_BONUS,
      ...(consumedYellowTurbanSurrender ? { consumedYellowTurbanSurrender: true } : {}),
      eventModal: {
        type: 'southeast_wind',
        title: '적벽의 동남풍',
        subtitle: '3턴 주기 돌발 사건',
        description: playerHasGreatFire
          ? `순풍이 불어옵니다! 이번 턴 행동력 +1, 화공 2회 사용 가능! [등갑·대화계] 비기와 동남풍이 맞물려 모든 화공이 100% 대화재(-${range.maxPct}%)로 작렬합니다!`
          : `순풍이 불어옵니다! 이번 턴 행동력 +1, 화공 2회 사용 가능! 소규모 판정이 제외되어 성공(-${range.minPct}%) 또는 대화재(-${range.maxPct}%)가 발동합니다!`,
        effectSummary: playerHasGreatFire
          ? playerHasZeroApFirstFire
            ? `행동력 +1 · 화공 2회 (1타 0 AP / 2타 1 AP) · 피해 -${range.maxPct}% 확정!`
            : `행동력 +1 · 화공 2회 (회당 1 AP) · 피해 -${range.maxPct}% 확정!`
          : playerHasZeroApFirstFire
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
      ...(consumedYellowTurbanSurrender ? { consumedYellowTurbanSurrender: true } : {}),
      eventModal: {
        type: 'plague',
        title: '전선 역병 창궐',
        subtitle: `「${hitCity.name}」 일대 전염병 확산`,
        description: `대군이 밀집한 「${hitCity.name}」(${getScenarioFactionShortLabel(hitCity.owner, scenario.id)})에 역병이 돌아 많은 병사가 쓰러졌습니다.`,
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
        ...(consumedYellowTurbanSurrender ? { consumedYellowTurbanSurrender: true } : {}),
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
    ...(consumedYellowTurbanSurrender ? { consumedYellowTurbanSurrender: true } : {}),
    eventModal: {
      type: 'warlord_infighting',
      title: '적진 군벌 내분',
      subtitle: `${getScenarioFactionLabel(target.owner, scenario.id)} 내부 갈등`,
      description: `전리품 분배를 둘러싸고 ${getScenarioFactionLabel(target.owner, scenario.id)} 진영의 「${target.name}」 수비대 내부에서 내분이 벌어졌습니다.`,
      effectSummary: `${target.name}(${getScenarioFactionShortLabel(target.owner, scenario.id)}) 병력 -${lost}`,
      accentColor: '#8d5b1f',
      targetCityId: target.id,
    },
  };
}

export type AiActionPlan =
  | {
      type: 'fire';
      fromId: CityId;
      toId: CityId;
    }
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
  scenarioId?: ScenarioId,
  imperialSealHolder: FactionId | null = null,
  redHareHalberdHolder: FactionId | null = null,
  usedFireThisTurn = false,
  guaranteedGreatFireFaction: FactionId | null = null,
  absorbedTraits?: Record<string, string[]>,
  conquestGrowthStacks?: Record<string, number>
): AiActionPlan | null {
  const owned = getOwnedCities(cities, aiFaction);
  if (owned.length === 0) return null;

  const scenario = scenarioId ? getScenarioConfig(scenarioId) : null;
  const resolvedScenarioId = scenarioId ?? DEFAULT_SCENARIO_ID;

  // Lu Zhi special AI: before marching, burn an adjacent high-troop rebel fortress (>= 75 troops), max 1 fire per turn
  if (aiFaction === 'luzhi' && !usedFireThisTurn) {
    let bestFire: { fromId: CityId; toId: CityId; troops: number } | null = null;
    for (const city of owned) {
      for (const adjId of city.adjacent) {
        const target = cities[adjId];
        if (target.owner === 'luzhi' || target.owner === 'neutral') continue;
        if (target.troops < LUZHI_AI_FIRE_MIN_TROOPS) continue;
        if (!bestFire || target.troops > bestFire.troops) {
          bestFire = { fromId: city.id, toId: target.id, troops: target.troops };
        }
      }
    }
    if (bestFire) {
      return {
        type: 'fire',
        fromId: bestFire.fromId,
        toId: bestFire.toId,
      };
    }
  }

  const isAmbush = scenario
    ? aiFaction === scenario.ambushFaction
    : aiFaction === 'lubu' ||
      aiFaction === 'yellow_turban' ||
      aiFaction === 'yuanshu' ||
      aiFaction === 'menghuo' ||
      aiFaction === 'luzhi';

  const minPowerRatio =
    aiFaction === 'luzhi'
      ? 0.95
      : scenarioId === 'if_chaos'
        ? aiFaction === 'lubu'
          ? 1.0
          : aiFaction === 'yellow_turban'
            ? 1.02
            : aiFaction === 'menghuo'
              ? 1.05
              : 1.1
        : aiFaction === 'lubu'
          ? 0.9
          : aiFaction === 'yellow_turban'
            ? 0.95
            : aiFaction === 'yuanshu'
              ? 1.1
              : aiFaction === 'menghuo'
                ? 1.0
                : 1.12;
  const is195MajorAi = scenarioId === 'warlords_195' && aiFaction !== 'yuanshu';
  const hasTiger =
    !is195MajorAi &&
    !isAmbush &&
    getMinGarrisonTroops(aiFaction, resolvedScenarioId, absorbedTraits) === 1;
  const hasNobleClan =
    aiFaction === 'yuanshao' ||
    hasAbsorbedTrait(aiFaction, 'yuanshao', resolvedScenarioId, absorbedTraits);
  const candidateRatios: MarchRatio[] =
    aiFaction === 'sunjian' || aiFaction === 'sunce' ? [0.8, 0.95] : [0.8];
  const minAttackCityTroops =
    getMinGarrisonTroops(aiFaction, resolvedScenarioId, absorbedTraits) === 1 ? 10 : 18;
  const tigerMilitiaFloor = getTigerMilitiaFloor(aiFaction, resolvedScenarioId, absorbedTraits);
  const attackLossReduction = getAttackLossReduction(
    aiFaction,
    resolvedScenarioId,
    absorbedTraits
  );
  const combatOpts: CombatContextOptions = {
    playerFaction,
    scenarioId,
    imperialSealHolder,
    redHareHalberdHolder,
    guaranteedGreatFireFaction,
    absorbedTraits,
    conquestGrowthStacks,
    cities,
  };

  // Compute multi-hop allied distance to frontline so rear cities (especially capped [명문] cities) push troops forward
  const distToFront = new Map<CityId, number>();
  const bfsQueue: CityId[] = [];
  for (const city of owned) {
    if (city.adjacent.some((adjId) => cities[adjId].owner !== aiFaction)) {
      distToFront.set(city.id, 0);
      bfsQueue.push(city.id);
    }
  }
  let head = 0;
  while (head < bfsQueue.length) {
    const curId = bfsQueue[head++];
    const curDist = distToFront.get(curId)!;
    for (const adjId of cities[curId].adjacent) {
      if (cities[adjId].owner === aiFaction && !distToFront.has(adjId)) {
        distToFront.set(adjId, curDist + 1);
        bfsQueue.push(adjId);
      }
    }
  }

  let bestAttack: { fromId: CityId; toId: CityId; ratio: MarchRatio; score: number } | null = null;

  for (const city of owned) {
    if (city.troops <= minAttackCityTroops) continue;

    for (const ratio of candidateRatios) {
      const sendTroops = getSendTroops(
        city.troops,
        ratio,
        aiFaction,
        resolvedScenarioId,
        absorbedTraits
      );
      if (sendTroops <= 0) continue;
      const remOrigin = city.troops - sendTroops;

      for (const adjId of city.adjacent) {
        const target = cities[adjId];
        if (target.owner === aiFaction) continue;

        const powerRatio = getExpectedPowerRatio(aiFaction, sendTroops, target, combatOpts);
        const requiredRatio =
          aiFaction === 'sunce'
            ? 1.15
            : is195MajorAi && target.owner === 'neutral'
              ? 1.05
              : minPowerRatio;
        if (powerRatio < requiredRatio) continue;

        let maxOriginOtherRival = 0;
        for (const nId of city.adjacent) {
          if (nId === adjId) continue;
          const nCity = cities[nId];
          if (nCity.owner !== aiFaction && nCity.owner !== 'neutral') {
            maxOriginOtherRival = Math.max(maxOriginOtherRival, nCity.troops);
          }
        }

        if (hasTiger) {
          if (ratio === 0.95 && powerRatio < 1.2) {
            continue;
          }
          const postOriginDefense = Math.max(remOrigin, tigerMilitiaFloor);
          if (
            target.owner === 'neutral' &&
            maxOriginOtherRival > 0 &&
            maxOriginOtherRival > postOriginDefense * 1.15 &&
            powerRatio < 1.75
          ) {
            continue;
          }
        }

        if (!is195MajorAi && !isAmbush && hasNobleClan && owned.length <= 7) {
          if (
            target.owner === 'neutral' &&
            maxOriginOtherRival > 0 &&
            maxOriginOtherRival > remOrigin * 1.3 &&
            powerRatio < 1.85
          ) {
            continue;
          }
          if (target.owner !== 'neutral') {
            const isEliminatingMove = ALL_CITY_IDS.every(
              (cid) => cid === target.id || cities[cid].owner !== target.owner
            );
            if (!isEliminatingMove) {
              let maxTargetEnemyThreat = maxOriginOtherRival;
              for (const tAdjId of target.adjacent) {
                if (tAdjId === city.id) continue;
                const tAdj = cities[tAdjId];
                if (tAdj.owner !== aiFaction && tAdj.owner !== 'neutral') {
                  maxTargetEnemyThreat = Math.max(maxTargetEnemyThreat, tAdj.troops);
                }
              }
              if (maxTargetEnemyThreat >= 20) {
                const expectedSurvivors = estimatePostCaptureTroops(
                  aiFaction,
                  sendTroops,
                  target,
                  combatOpts
                );
                const plunder = hasAbsorbedTrait(
                  aiFaction,
                  'dongzhuo',
                  resolvedScenarioId,
                  absorbedTraits
                )
                  ? ABSORBED_DONGZHUO_PLUNDER_TROOPS
                  : 0;
                const postCaptureDef = Math.max(expectedSurvivors + plunder, tigerMilitiaFloor);
                if (postCaptureDef < 29) {
                  continue;
                }
              }
            }
          }
        }

        const isCapitalTarget = scenario
          ? scenario.capitalCityIds.includes(target.id)
          : target.isImperial;
        let score = powerRatio;

        if (attackLossReduction > 0) {
          const expectedSurvivors = estimatePostCaptureTroops(
            aiFaction,
            sendTroops,
            target,
            combatOpts
          );
          score += (expectedSurvivors / Math.max(sendTroops, 1)) * attackLossReduction * 0.35;
        }

        if (is195MajorAi) {
          if (target.owner === 'neutral') {
            const discountedTarget: CityState = {
              ...target,
              troops: Math.max(15, target.troops - 25),
            };
            const pioneerRatio = getExpectedPowerRatio(
              aiFaction,
              sendTroops,
              discountedTarget,
              combatOpts
            );
            score = Math.min(pioneerRatio, powerRatio + 1.1) + 0.35;
          } else if (imperialSealHolder && target.owner === imperialSealHolder) {
            score = powerRatio + 2.2;
          } else if (target.troops < 20) {
            score = powerRatio + 1.8;
          }
        } else if (target.owner === 'neutral') {
          score += 0.12;
        }

        if (hasTiger && ratio === 0.95) {
          if (remOrigin <= tigerMilitiaFloor) {
            score += 0.1;
          } else {
            score -= 0.15;
          }
        } else if (aiFaction === 'sunce' && ratio === 0.95) {
          score -= 0.18;
        }

        if (hasNobleClan && city.troops >= AUTO_RECRUIT_CITY_CAP) {
          // Prefer marching from capped [명문] cities so they drop below AUTO_RECRUIT_CITY_CAP and resume auto-recruit
          score += 0.35;
        }

        if (isCapitalTarget) score += 0.45;
        if (isAmbush && ambushTargetFaction && target.owner === ambushTargetFaction) {
          score += 3.0;
        }

        if (!bestAttack || score > bestAttack.score) {
          bestAttack = { fromId: city.id, toId: target.id, ratio, score };
        }
      }
    }
  }

  if (bestAttack) {
    return {
      type: 'attack',
      fromId: bestAttack.fromId,
      toId: bestAttack.toId,
      ratio: bestAttack.ratio,
    };
  }

  const rearThreshold = hasNobleClan ? AUTO_RECRUIT_CITY_CAP : 42;
  const rearCandidates = owned
    .filter((city) => {
      const dist = distToFront.get(city.id) ?? 0;
      return dist > 0 && city.troops >= rearThreshold;
    })
    .sort((a, b) => {
      if (hasNobleClan) {
        const aCapped = a.troops >= AUTO_RECRUIT_CITY_CAP ? 1 : 0;
        const bCapped = b.troops >= AUTO_RECRUIT_CITY_CAP ? 1 : 0;
        if (bCapped !== aCapped) return bCapped - aCapped;
      }
      return b.troops - a.troops;
    });

  for (const city of rearCandidates) {
    const cityDist = distToFront.get(city.id) ?? 0;
    const closerAllies = city.adjacent
      .map((adjId) => cities[adjId])
      .filter((n) => n.owner === aiFaction && (distToFront.get(n.id) ?? cityDist) < cityDist)
      .sort((a, b) => a.troops - b.troops);

    if (closerAllies.length > 0) {
      return {
        type: 'transport',
        fromId: city.id,
        toId: closerAllies[0].id,
        ratio: 0.8,
      };
    }
  }

  // Otherwise recruit at a frontline city
  const recruitPool =
    aiFaction === 'luzhi'
      ? owned.filter((c) => c.troops < LUZHI_CITY_TROOP_CAP)
      : owned;
  if (recruitPool.length === 0) return null;

  const frontlineCities = recruitPool.filter((c) =>
    c.adjacent.some((adjId) => cities[adjId].owner !== aiFaction)
  );
  let recruitTarget: CityState;
  if (aiFaction === 'sunjian' && frontlineCities.length > 1) {
    const rivalFront = frontlineCities.filter((c) =>
      c.adjacent.some((a) => cities[a].owner !== aiFaction && cities[a].owner !== 'neutral')
    );
    if (rivalFront.length > 0) {
      const strikeReady = rivalFront
        .filter((c) => c.troops >= tigerMilitiaFloor)
        .sort((a, b) => b.troops - a.troops);
      recruitTarget =
        strikeReady[0] ?? [...rivalFront].sort((a, b) => b.troops - a.troops)[0];
    } else {
      recruitTarget = [...frontlineCities].sort((a, b) => b.troops - a.troops)[0];
    }
  } else if (!is195MajorAi && hasNobleClan && frontlineCities.length > 1) {
    const rivalFront = frontlineCities.filter((c) =>
      c.adjacent.some((a) => cities[a].owner !== aiFaction && cities[a].owner !== 'neutral')
    );
    const activePool = rivalFront.length > 0 ? rivalFront : frontlineCities;
    const cappedFront = activePool
      .filter((c) => c.troops >= AUTO_RECRUIT_CITY_CAP)
      .sort((a, b) => b.troops - a.troops);
    recruitTarget =
      cappedFront[0] ?? [...activePool].sort((a, b) => b.troops - a.troops)[0];
  } else if (aiFaction === 'sunce' && frontlineCities.length > 1) {
    const urgentWeak = [...frontlineCities]
      .filter((c) => c.troops < 30)
      .sort((a, b) => a.troops - b.troops);
    recruitTarget =
      urgentWeak[0] ?? [...frontlineCities].sort((a, b) => b.troops - a.troops)[0];
  } else {
    recruitTarget = (frontlineCities.length > 0 ? frontlineCities : recruitPool).sort(
      (a, b) => a.troops - b.troops
    )[0];
  }

  // Yuan Shu anti-snowball guard (195 Warlords ambush only): hold action instead of over-recruiting at >= 85 troops
  if (
    aiFaction === 'yuanshu' &&
    scenarioId !== 'if_chaos' &&
    recruitTarget.troops >= YUANSHU_AI_RECRUIT_TROOP_CAP
  ) {
    return null;
  }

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

export function formatEliminationRewardMessage(
  eliminatedFaction: FactionId,
  scenarioId: ScenarioId = DEFAULT_SCENARIO_ID
): string {
  if (eliminatedFaction === 'luzhi') {
    return '🏆 한실 토벌군 노식 격파! 승전의 기세로 다음 턴 행동력 +1';
  }
  if (scenarioId === 'if_chaos') {
    const shortName = getScenarioFactionShortLabel(eliminatedFaction, 'if_chaos');
    return `🏆 ${shortName} 토벌 완료! 승전의 기세로 다음 턴 행동력 +1`;
  }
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
  if (scenarioId === 'warlords_195' && eliminatedFaction === 'wei') {
    return '🏆 조조군 멸망! 다음 턴 행동력 +1 획득!';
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
