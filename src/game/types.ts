export type ScenarioId =
  | 'three_kingdoms'
  | 'anti_dongzhuo'
  | 'warlords_195'
  | 'late_three_kingdoms'
  | 'if_chaos';

export type PlayableFactionId =
  | 'shu'
  | 'wei'
  | 'wu'
  | 'dongzhuo'
  | 'yuanshao'
  | 'sunjian'
  | 'sunce'
  | 'zhugeliang'
  | 'simayi'
  | 'luxun'
  | 'lubu'
  | 'yellow_turban'
  | 'yuanshu'
  | 'menghuo';

export type AmbushFactionId = 'lubu' | 'yellow_turban' | 'yuanshu' | 'menghuo' | 'luzhi';

export type FactionId = PlayableFactionId | AmbushFactionId | 'neutral';

export type CityId =
  | 'beiping'
  | 'ye'
  | 'changan'
  | 'luoyang'
  | 'xuchang'
  | 'xiapi'
  | 'hanzhong'
  | 'chengdu'
  | 'xiangyang'
  | 'jiangling'
  | 'hefei'
  | 'jianye'
  | 'chaisang'
  | 'changsha'
  | 'kuaiji';

export type CommandMode = 'idle' | 'march' | 'fire';
export type MarchRatio = 0.5 | 0.8 | 0.95;
export type ForecastLevel = '우세' | '박빙' | '열세';
export type GamePhase = 'splash' | 'lobby' | 'playing' | 'victory' | 'defeat';
export type VictoryRank = 'SS' | 'S' | 'A' | 'B' | 'C' | 'D' | 'E';
export type FireResultGrade = 'minor' | 'normal' | 'great';

export interface AchievementScoreBreakdown {
  baseScore: number;
  lubuBonus: number;
  troopBonus: number;
  totalScore: number;
}

export interface FactionConfig {
  id: FactionId;
  name: string;
  shortName: string;
  ruler: string;
  color: string;
  darkColor: string;
  softBg: string;
  traitName: string;
  traitSummary: string;
  attackMult: number;
  defenseMult: number;
  recruitMult: number;
  startSummary?: string;
}

export interface ScenarioCityOverride {
  owner: PlayableFactionId;
  troops: number;
}

export interface ScenarioConfig {
  id: ScenarioId;
  year: number;
  name: string;
  tabLabel: string;
  filterLabel: string;
  difficultyTag?: string;
  description: string;
  majorFactions: PlayableFactionId[];
  defaultFaction: PlayableFactionId;
  ambushFaction: AmbushFactionId;
  ambushTitle: string;
  ambushStatusLabel: string;
  ambushDefeatLabel: string;
  capitalCityIds: CityId[];
  capitalSupplyPerTurn: number;
  capitalDefenseBonus: number;
  startingCities: Partial<Record<CityId, ScenarioCityOverride>>;
  neutralTroopOverrides?: Partial<Record<CityId, number>>;
}

export interface CityDefinition {
  id: CityId;
  name: string;
  x: number;
  y: number;
  initialOwner: FactionId;
  initialTroops: number;
  neutralTroops?: number;
  adjacent: CityId[];
  isImperial?: boolean;
}

export interface CityState {
  id: CityId;
  name: string;
  x: number;
  y: number;
  owner: FactionId;
  troops: number;
  adjacent: CityId[];
  isImperial: boolean;
}

export interface BattleResult {
  fromId: CityId;
  toId: CityId;
  attackerFaction: FactionId;
  defenderFaction: FactionId;
  sentTroops: number;
  defenderInitialTroops: number;
  attackPower: number;
  defensePower: number;
  attackerWon: boolean;
  remainingTroops: number;
  plunderBonus?: number;
  pioneerBonus?: number;
  reliefMilitiaTroops?: number;
  lossSaved?: number;
  fireBonusApplied?: boolean;
}

export interface MarchArrowEffect {
  id: string;
  fromId: CityId;
  toId: CityId;
  faction: FactionId;
  troops: number;
  kind: 'attack' | 'transport';
}

export interface CityBurstEffect {
  id: string;
  cityId: CityId;
  kind: 'fire' | 'clash' | 'recruit' | 'capture' | 'lubu';
  label: string;
  subLabel?: string;
  color: string;
  fireGrade?: FireResultGrade;
}

export type RandomEventType =
  | 'harvest'
  | 'southeast_wind'
  | 'plague'
  | 'renowned_general'
  | 'warlord_infighting'
  | 'lubu_appearance'
  | 'imperial_seal'
  | 'yellow_turban_surrender'
  | 'red_hare_halberd'
  | 'great_fire_mastery';

export interface GameEventModalData {
  type: RandomEventType;
  title: string;
  subtitle: string;
  description: string;
  effectSummary: string;
  accentColor: string;
  isLuBu?: boolean;
  ambushFaction?: AmbushFactionId;
  portraitFaction?: FactionId;
  conquerorFaction?: FactionId;
  victimIsPlayer?: boolean;
  targetCityId?: CityId;
  targetCityIds?: CityId[];
}

export interface ChronicleEntry {
  id: string;
  turn: number;
  text: string;
  faction?: FactionId;
  highlight?: 'battle' | 'event' | 'lubu' | 'great_fire' | 'normal';
}

export interface GameStats {
  battlesWon: number;
  battlesFought: number;
  firesUsed: number;
  peakTerritories: number;
}

export interface GameState {
  scenarioId: ScenarioId;
  phase: GamePhase;
  playerFaction: PlayableFactionId;
  turn: number;
  ap: number;
  maxAp: number;
  turnMaxAp: number;
  nextTurnBonusAp: number;
  victoryApBonusActive: boolean;
  grandOffensiveActive: boolean;
  wolfGlanceActive: boolean;
  unbrokenDefenseStreak: Record<string, number>;
  lostCitySinceLastTurn: Record<string, boolean>;
  fireUsesThisTurn: number;
  maxFireUsesThisTurn: number;
  fireBonusRateThisTurn: number;
  freeTransportUsedThisTurn: boolean;
  firedCitiesThisTurn: CityId[];
  cities: Record<CityId, CityState>;
  selectedCityId: CityId | null;
  commandMode: CommandMode;
  marchRatio: MarchRatio;
  lubuSpawned: boolean;
  lubuDefeated: boolean;
  lubuTargetFaction: PlayableFactionId | null;
  imperialSealHolder: FactionId | null;
  redHareHalberdHolder: FactionId | null;
  taipingTomeHolder: FactionId | null;
  guaranteedGreatFireFaction: FactionId | null;
  yellowTurbanDefeatedBy: FactionId | null;
  pendingYellowTurbanSurrender: boolean;
  luzhiSurrenderGranted: boolean;
  absorbedTraits: Record<string, string[]>;
  conquestGrowthStacks: Record<string, number>;
  sunceStreakThisTurn: number;
  absorbedSunceApRecoveredThisTurn: boolean;
  sunceAutoEndTurnPending: boolean;
  pendingRelics: string[];
  isAiTurn: boolean;
  activeAiFaction: FactionId | null;
  defeatedByFaction: FactionId | null;
  pendingEvent: GameEventModalData | null;
  chronicle: ChronicleEntry[];
  stats: GameStats;
}
