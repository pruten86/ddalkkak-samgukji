import type {
  AmbushFactionId,
  CityDefinition,
  CityId,
  FactionConfig,
  FactionId,
  PlayableFactionId,
  ScenarioId,
  VictoryRank,
} from './types';

export const PLAYABLE_FACTIONS: PlayableFactionId[] = ['shu', 'wei', 'wu'];
export const ALL_PLAYABLE_FACTIONS: PlayableFactionId[] = [
  'shu',
  'wei',
  'wu',
  'dongzhuo',
  'yuanshao',
  'sunjian',
  'sunce',
  'zhugeliang',
  'simayi',
  'luxun',
  'lubu',
  'yellow_turban',
  'yuanshu',
  'menghuo',
];
export const AMBUSH_FACTIONS: AmbushFactionId[] = [
  'lubu',
  'yellow_turban',
  'yuanshu',
  'menghuo',
  'luzhi',
];

export const ALL_CITY_IDS: CityId[] = [
  'beiping',
  'ye',
  'changan',
  'luoyang',
  'xuchang',
  'xiapi',
  'hanzhong',
  'chengdu',
  'xiangyang',
  'jiangling',
  'hefei',
  'jianye',
  'chaisang',
  'changsha',
  'kuaiji',
];

export const YUANSHAO_TURN_CITY_BONUS = 5;
export const YUANSHAO_TURN_MAX_TOTAL_BONUS = 40;
export const AUTO_RECRUIT_CITY_CAP = 48;
export const ABSORBED_YUANSHAO_CITY_BONUS = 4;
export const ABSORBED_YUANSHAO_MAX_TOTAL_BONUS = 32;

export const SUNJIAN_MIN_GARRISON_TROOPS = 1;
export const SUNJIAN_NEUTRAL_ATTACK_BONUS = 0.1;
export const SUNJIAN_ATTACK_LOSS_REDUCTION = 0.4;
export const SUNJIAN_MILITIA_FLOOR = 20;
export const ABSORBED_SUNJIAN_ATTACK_BONUS = 0.1;
export const ABSORBED_SUNJIAN_ATTACK_LOSS_REDUCTION = 0.2;
export const ABSORBED_SUNJIAN_MILITIA_FLOOR = 10;

export const SUNCE_CONQUEST_ATTACK_STEP = 0.04;
export const SUNCE_CONQUEST_MAX_STACKS = 7;
export const ABSORBED_SUNCE_CONQUEST_ATTACK_STEP = 0.02;
export const ABSORBED_SUNCE_CONQUEST_MAX_STACKS = 7;
export const SUNCE_AI_MAX_COMBO_STEPS = 20;

export const FACTIONS: Record<FactionId, FactionConfig> = {
  shu: {
    id: 'shu',
    name: '촉 (유비)',
    shortName: '촉',
    ruler: '유비',
    color: '#2e7d4f',
    darkColor: '#1f5737',
    softBg: '#e4f1e9',
    traitName: '인덕',
    traitSummary: '징병량 +25%',
    attackMult: 1.0,
    defenseMult: 1.0,
    recruitMult: 1.25,
    startSummary: '성도(70) · 강릉(55)',
  },
  wei: {
    id: 'wei',
    name: '위 (조조)',
    shortName: '위',
    ruler: '조조',
    color: '#255a8a',
    darkColor: '#193e61',
    softBg: '#e3edf6',
    traitName: '패도',
    traitSummary: '공격력 +15%',
    attackMult: 1.15,
    defenseMult: 1.0,
    recruitMult: 1.0,
    startSummary: '허창(70) · 하비(55)',
  },
  wu: {
    id: 'wu',
    name: '오 (손권)',
    shortName: '오',
    ruler: '손권',
    color: '#b5382a',
    darkColor: '#81251b',
    softBg: '#f8e6e4',
    traitName: '수성',
    traitSummary: '방어 +20% · 화공 0 AP',
    attackMult: 1.0,
    defenseMult: 1.2,
    recruitMult: 1.0,
    startSummary: '건업(70) · 시상(55)',
  },
  dongzhuo: {
    id: 'dongzhuo',
    name: '동탁군 (동탁)',
    shortName: '동탁',
    ruler: '동탁',
    color: '#4a192c',
    darkColor: '#2c0d19',
    softBg: '#f2e4ea',
    traitName: '폭정',
    traitSummary: '공격 +20% · 점령 약탈 +15 · 징병 -15%',
    attackMult: 1.2,
    defenseMult: 1.0,
    recruitMult: 0.85,
    startSummary: '장안(70) · 한중(55)',
  },
  yuanshao: {
    id: 'yuanshao',
    name: '원소군 (원소)',
    shortName: '원소',
    ruler: '원소',
    color: '#137a63',
    darkColor: '#0c5242',
    softBg: '#e1f2ee',
    traitName: '명문',
    traitSummary: `매 턴 거점 +${YUANSHAO_TURN_CITY_BONUS} (합산 +${YUANSHAO_TURN_MAX_TOTAL_BONUS} · 자동 충원 최대 ${AUTO_RECRUIT_CITY_CAP}명)`,
    attackMult: 1.0,
    defenseMult: 1.0,
    recruitMult: 1.0,
    startSummary: '업(70) · 북평(55)',
  },
  sunjian: {
    id: 'sunjian',
    name: '손견군 (손견)',
    shortName: '손견',
    ruler: '손견',
    color: '#c84b31',
    darkColor: '#8b301d',
    softBg: '#fbe8e3',
    traitName: '맹호',
    traitSummary: `공격 +15%(중립 +25%) · 최소 잔류 1 · 공격 손실 ${Math.round(SUNJIAN_ATTACK_LOSS_REDUCTION * 100)}% 경감 · 용병 방어 ${SUNJIAN_MILITIA_FLOOR} 보장`,
    attackMult: 1.15,
    defenseMult: 1.0,
    recruitMult: 1.0,
    startSummary: '장사(70) · 시상(55)',
  },
  sunce: {
    id: 'sunce',
    name: '손책군 (손책)',
    shortName: '손책',
    ruler: '손책',
    color: '#d94826',
    darkColor: '#942d15',
    softBg: '#fde8e2',
    traitName: '강습',
    traitSummary:
      '기본 행동력 2 · 함락마다 공 +4%(최대 +28%) · 함락 시 무한 연격(연격 중 실패·비공격 시 턴 종료)',
    attackMult: 1.0,
    defenseMult: 1.0,
    recruitMult: 1.0,
    startSummary: '건업(70) · 회계(55)',
  },
  zhugeliang: {
    id: 'zhugeliang',
    name: '촉 (제갈량)',
    shortName: '제갈량',
    ruler: '제갈량',
    color: '#1e7a53',
    darkColor: '#135237',
    softBg: '#e2f3eb',
    traitName: '북벌',
    traitSummary: '턴당 첫 수송 0 AP · 공격 +10%',
    attackMult: 1.1,
    defenseMult: 1.0,
    recruitMult: 1.0,
    startSummary: '성도(70) · 한중(55)',
  },
  simayi: {
    id: 'simayi',
    name: '위 (사마의)',
    shortName: '사마의',
    ruler: '사마의',
    color: '#1d4f82',
    darkColor: '#123457',
    softBg: '#e2ecf6',
    traitName: '낭고',
    traitSummary: '방어 +15% · 승리 시 손실 30% 경감 · 2턴 무실점 수성 시 3 AP',
    attackMult: 1.0,
    defenseMult: 1.15,
    recruitMult: 1.0,
    startSummary: '허창(70) · 낙양(55)',
  },
  luxun: {
    id: 'luxun',
    name: '오 (육손)',
    shortName: '육손',
    ruler: '육손',
    color: '#c03221',
    darkColor: '#821f13',
    softBg: '#fae6e3',
    traitName: '화계',
    traitSummary: '화공 강화(-35/-50%) · 화공 성지 공격 +20%',
    attackMult: 1.0,
    defenseMult: 1.0,
    recruitMult: 1.0,
    startSummary: '건업(70) · 시상(55)',
  },
  neutral: {
    id: 'neutral',
    name: '군웅',
    shortName: '군웅',
    ruler: '군웅',
    color: '#73685c',
    darkColor: '#4f473e',
    softBg: '#ece8e2',
    traitName: '할거',
    traitSummary: '턴당 소량 보충',
    attackMult: 1.0,
    defenseMult: 1.0,
    recruitMult: 1.0,
  },
  lubu: {
    id: 'lubu',
    name: '여포군',
    shortName: '여포',
    ruler: '여포',
    color: '#581c5c',
    darkColor: '#3a113d',
    softBg: '#efe3f0',
    traitName: '무쌍',
    traitSummary: '공격 +35% · 방어 +10% · 징병 +15%',
    attackMult: 1.2,
    defenseMult: 1.1,
    recruitMult: 1.15,
  },
  yellow_turban: {
    id: 'yellow_turban',
    name: '황건적',
    shortName: '황건',
    ruler: '장각',
    color: '#e0a400',
    darkColor: '#8a5a00',
    softBg: '#fdf2c8',
    traitName: '봉기',
    traitSummary: '공격 -15% · 방어 -15% · 징병 +40%',
    attackMult: 0.85,
    defenseMult: 0.85,
    recruitMult: 1.4,
  },
  yuanshu: {
    id: 'yuanshu',
    name: '원술군',
    shortName: '원술',
    ruler: '원술',
    color: '#7e2260',
    darkColor: '#52133e',
    softBg: '#f6e4f0',
    traitName: '옥새',
    traitSummary: '방어 +10% · 매 턴 본진 +12 (처치 시 계승)',
    attackMult: 1.0,
    defenseMult: 1.0,
    recruitMult: 1.0,
  },
  menghuo: {
    id: 'menghuo',
    name: '남만군 (맹획)',
    shortName: '남만',
    ruler: '맹획',
    color: '#d46b08',
    darkColor: '#8c4400',
    softBg: '#fff0dc',
    traitName: '등갑',
    traitSummary: '방어 +35% · 공격 +15% · 화공 피해 1.5배',
    attackMult: 1.15,
    defenseMult: 1.35,
    recruitMult: 1.0,
  },
  luzhi: {
    id: 'luzhi',
    name: '한실 토벌군 (노식)',
    shortName: '한실 토벌군',
    ruler: '노식',
    color: '#c27803',
    darkColor: '#78350f',
    softBg: '#fef3c7',
    traitName: '한실금군',
    traitSummary: '공격 +35% · 방어 +40% · 징병 +20% · 화공 반감 · 3회 행동 · 화공 구사',
    attackMult: 1.35,
    defenseMult: 1.4,
    recruitMult: 1.2,
  },
};

export const INITIAL_CITIES: CityDefinition[] = [
  {
    id: 'beiping',
    name: '북평',
    x: 655,
    y: 70,
    initialOwner: 'neutral',
    initialTroops: 45,
    neutralTroops: 45,
    adjacent: ['ye'],
  },
  {
    id: 'ye',
    name: '업',
    x: 535,
    y: 130,
    initialOwner: 'neutral',
    initialTroops: 60,
    neutralTroops: 60,
    adjacent: ['beiping', 'luoyang', 'xuchang', 'xiapi'],
  },
  {
    id: 'changan',
    name: '장안',
    x: 265,
    y: 210,
    initialOwner: 'neutral',
    initialTroops: 55,
    neutralTroops: 55,
    adjacent: ['luoyang', 'hanzhong'],
  },
  {
    id: 'luoyang',
    name: '낙양',
    x: 390,
    y: 215,
    initialOwner: 'neutral',
    initialTroops: 75,
    neutralTroops: 75,
    adjacent: ['changan', 'ye', 'xuchang', 'xiangyang'],
    isImperial: true,
  },
  {
    id: 'xuchang',
    name: '허창',
    x: 490,
    y: 255,
    initialOwner: 'wei',
    initialTroops: 70,
    neutralTroops: 60,
    adjacent: ['ye', 'luoyang', 'xiapi', 'hefei', 'xiangyang'],
  },
  {
    id: 'xiapi',
    name: '하비',
    x: 635,
    y: 225,
    initialOwner: 'wei',
    initialTroops: 55,
    neutralTroops: 55,
    adjacent: ['ye', 'xuchang', 'hefei', 'jianye'],
  },
  {
    id: 'hanzhong',
    name: '한중',
    x: 215,
    y: 290,
    initialOwner: 'neutral',
    initialTroops: 50,
    neutralTroops: 50,
    adjacent: ['changan', 'chengdu', 'xiangyang'],
  },
  {
    id: 'chengdu',
    name: '성도',
    x: 150,
    y: 390,
    initialOwner: 'shu',
    initialTroops: 70,
    neutralTroops: 60,
    adjacent: ['hanzhong', 'jiangling'],
  },
  {
    id: 'xiangyang',
    name: '양양',
    x: 395,
    y: 330,
    initialOwner: 'neutral',
    initialTroops: 60,
    neutralTroops: 60,
    adjacent: ['luoyang', 'xuchang', 'hanzhong', 'jiangling', 'chaisang'],
  },
  {
    id: 'jiangling',
    name: '강릉',
    x: 345,
    y: 405,
    initialOwner: 'shu',
    initialTroops: 55,
    neutralTroops: 55,
    adjacent: ['chengdu', 'xiangyang', 'changsha'],
  },
  {
    id: 'hefei',
    name: '합비',
    x: 560,
    y: 315,
    initialOwner: 'neutral',
    initialTroops: 55,
    neutralTroops: 55,
    adjacent: ['xuchang', 'xiapi', 'jianye', 'chaisang'],
  },
  {
    id: 'jianye',
    name: '건업',
    x: 665,
    y: 345,
    initialOwner: 'wu',
    initialTroops: 70,
    neutralTroops: 60,
    adjacent: ['xiapi', 'hefei', 'chaisang', 'kuaiji'],
  },
  {
    id: 'chaisang',
    name: '시상',
    x: 515,
    y: 395,
    initialOwner: 'wu',
    initialTroops: 55,
    neutralTroops: 55,
    adjacent: ['xiangyang', 'hefei', 'jianye', 'changsha', 'kuaiji'],
  },
  {
    id: 'changsha',
    name: '장사',
    x: 430,
    y: 465,
    initialOwner: 'neutral',
    initialTroops: 45,
    neutralTroops: 45,
    adjacent: ['jiangling', 'chaisang', 'kuaiji'],
  },
  {
    id: 'kuaiji',
    name: '회계',
    x: 680,
    y: 455,
    initialOwner: 'neutral',
    initialTroops: 45,
    neutralTroops: 45,
    adjacent: ['jianye', 'chaisang', 'changsha'],
  },
];

export const BASE_RECRUIT_TROOPS = 35;
export const LUOYANG_TURN_BONUS = 20;
export const LUOYANG_DEFENSE_BONUS = 0.1;
export const DONGZHUO_PLUNDER_TROOPS = 15;
export const ABSORBED_DONGZHUO_ATTACK_BONUS = 0.1;
export const ABSORBED_DONGZHUO_PLUNDER_TROOPS = 10;
export const ABSORBED_WEI_ATTACK_BONUS = 0.1;
export const ABSORBED_SHU_RECRUIT_BONUS = 0.2;
export const ABSORBED_WU_DEFENSE_BONUS = 0.1;
export const ABSORBED_SIMAYI_DEFENSE_BONUS = 0.1;
export const WOLF_GLANCE_STREAK_REQUIRED = 2;
export const WOLF_GLANCE_COUNTER_AP = 3;
export const IMPERIAL_SEAL_DEFENSE_BONUS = 0.1;
export const IMPERIAL_SEAL_TURN_MAIN_CITY_BONUS = 12;
export const RED_HARE_HALBERD_ATTACK_BONUS = 0.15;
export const MENGHUO_RELIC_DEFENSE_BONUS = 0.15;
export const LUZHI_DEFEAT_SURRENDER_TROOPS = 15;
export const YUANSHU_TURN_CAPITAL_BONUS = IMPERIAL_SEAL_TURN_MAIN_CITY_BONUS;
export const YUANSHU_NEUTRAL_SPAWN_TROOPS = 85;
export const YUANSHU_AI_RECRUIT_TROOP_CAP = 85;
export const YUANSHU_PRIORITY_CITIES: readonly CityId[] = [
  'chaisang',
  'xiangyang',
  'changsha',
  'jiangling',
  'hanzhong',
  'chengdu',
  'luoyang',
  'changan',
];
export const NEUTRAL_PIONEER_BONUS = 10;
export const WARLORDS_195_PIONEER_BONUS = NEUTRAL_PIONEER_BONUS;
export const YELLOW_TURBAN_SURRENDER_TROOP_BONUS = 20;
export const SIMAYI_WIN_LOSS_REDUCTION = 0.3;
export const LUXUN_FIRE_NORMAL_LOSS_RATE = 0.35;
export const LUXUN_FIRE_GREAT_LOSS_RATE = 0.5;
export const LUXUN_FIRE_GREAT_THRESHOLD = 0.7;
export const LUXUN_FIRED_CITY_ATTACK_BONUS = 0.2;
export const LUXUN_AI_DEFENSE_BONUS = 0.1;
export const MENGHUO_FIRE_VULNERABILITY_MULT = 1.5;
export const FIRE_MINOR_LOSS_RATE = 0.2;
export const FIRE_NORMAL_LOSS_RATE = 0.3;
export const FIRE_GREAT_LOSS_RATE = 0.45; // Southeast Wind only (+10%p -> 55%)
export const FIRE_NORMAL_MINOR_THRESHOLD = 0.3;
export const FIRE_WIND_GREAT_THRESHOLD = 0.7;
export const BASE_FIRE_LOSS_RATE = FIRE_NORMAL_LOSS_RATE;
export const SOUTHEAST_WIND_FIRE_BONUS = 0.1;
export const BASE_MAX_FIRE_USES = 1;
export const SOUTHEAST_WIND_MAX_FIRE_USES = 2;
export const MIN_GARRISON_TROOPS = 5;
export const NEUTRAL_REPLENISH_TROOPS = 4;
export const NEUTRAL_TROOP_CAP = 80;
export const MAX_AP = 2;
export const IF_CHAOS_GRAND_OFFENSIVE_AP = 3;
export const IF_CHAOS_YELLOW_TURBAN_TURN_BONUS = 4;
export const LUZHI_MAIN_TROOPS = 135;
export const LUZHI_VANGUARD_TROOPS = 105;
export const LUZHI_TURN_MAIN_CITY_BONUS = 15;
export const LUZHI_CITY_TROOP_CAP = 200;
export const LUZHI_FIRE_HALVING_MULT = 0.5;
export const LUZHI_AI_MAX_AP = 3;
export const LUZHI_AI_FIRE_MIN_TROOPS = 75;
export const LUZHI_AI_FIRE_LOSS_RATE = 0.25;

export interface ScenarioFactionColorStyle {
  color: string;
  darkColor: string;
  softBg: string;
  textColor: string;
  borderColor: string;
  isImperialGold: boolean;
}

/**
 * Returns scenario-specific faction palette styling.
 * Existing 4 scenarios preserve their exact FACTIONS palette;
 * `if_chaos` applies high-contrast 5-faction separation (lemon yellow YT vs metallic imperial gold Lu Zhi).
 */
export function getScenarioFactionColor(
  factionId: FactionId,
  scenarioId: ScenarioId = 'three_kingdoms'
): ScenarioFactionColorStyle {
  if (scenarioId === 'if_chaos') {
    switch (factionId) {
      case 'yellow_turban':
        return {
          color: '#facc15',
          darkColor: '#854d0e',
          softBg: '#fef9c3',
          textColor: '#261900',
          borderColor: '#854d0e',
          isImperialGold: false,
        };
      case 'luzhi':
        return {
          color: '#c27803',
          darkColor: '#78350f',
          softBg: '#fef3c7',
          textColor: '#ffffff',
          borderColor: '#991b1b',
          isImperialGold: true,
        };
      case 'lubu':
        return {
          color: '#b91c1c',
          darkColor: '#7f1d1d',
          softBg: '#fee2e2',
          textColor: '#ffffff',
          borderColor: '#faf3e3',
          isImperialGold: false,
        };
      case 'yuanshu':
        return {
          color: '#7e22ce',
          darkColor: '#581c87',
          softBg: '#f3e8ff',
          textColor: '#ffffff',
          borderColor: '#faf3e3',
          isImperialGold: false,
        };
      case 'menghuo':
        return {
          color: '#15803d',
          darkColor: '#14532d',
          softBg: '#dcfce7',
          textColor: '#ffffff',
          borderColor: '#faf3e3',
          isImperialGold: false,
        };
    }
  }

  const base = FACTIONS[factionId];
  return {
    color: base.color,
    darkColor: base.darkColor,
    softBg: base.softBg,
    textColor: factionId === 'yellow_turban' ? '#2c1b00' : '#ffffff',
    borderColor: factionId === 'yellow_turban' ? '#8a5a00' : '#faf3e3',
    isImperialGold: factionId === 'luzhi',
  };
}

export interface ScenarioFactionStats {
  attackMult: number;
  defenseMult: number;
  recruitMult: number;
  traitName: string;
  traitSummary: string;
}

/**
 * Returns scenario-specific combat/recruit multipliers and trait descriptions.
 * Keeps the 4 classic scenarios untouched while tuning the 4 playable rebel lords in `if_chaos`.
 */
export function getScenarioFactionStats(
  factionId: FactionId,
  scenarioId: ScenarioId = 'three_kingdoms'
): ScenarioFactionStats {
  if (scenarioId === 'if_chaos') {
    switch (factionId) {
      case 'lubu':
        return {
          attackMult: 1.2,
          defenseMult: 1.0,
          recruitMult: 0.8,
          traitName: '무쌍',
          traitSummary: '공격 +35%([적토·화극] 포함) · 징병 -20% · 시작 [적토·화극]',
        };
      case 'yuanshu':
        return {
          attackMult: 1.0,
          defenseMult: 1.05,
          recruitMult: 0.85,
          traitName: '옥새',
          traitSummary: '방어 +15%([옥새] 포함) · 매 턴 본진 +12 · 징병 -15%',
        };
      case 'yellow_turban':
        return {
          attackMult: 0.9,
          defenseMult: 0.9,
          recruitMult: 1.45,
          traitName: '태평도',
          traitSummary: '공격/방어 -10% · 징병 +45% · 매 턴 전 성지 +4 합류',
        };
      case 'menghuo':
        return {
          attackMult: 1.1,
          defenseMult: 1.3,
          recruitMult: 0.85,
          traitName: '등갑',
          traitSummary: '공격 +10% · 방어 +30% · 징병 -15% · 화공 피해 1.5배',
        };
      case 'luzhi':
        return {
          attackMult: 1.35,
          defenseMult: 1.4,
          recruitMult: 1.2,
          traitName: '한실금군',
          traitSummary: '공격 +35% · 방어 +40% · 징병 +20% · 화공 반감 · 3회 행동',
        };
    }
  }

  const base = FACTIONS[factionId];
  return {
    attackMult: base.attackMult,
    defenseMult: base.defenseMult,
    recruitMult: base.recruitMult,
    traitName: base.traitName,
    traitSummary: base.traitSummary,
  };
}

export function getStartingCityForFaction(faction: PlayableFactionId): CityId {
  switch (faction) {
    case 'shu':
    case 'zhugeliang':
      return 'chengdu';
    case 'wei':
    case 'simayi':
      return 'xuchang';
    case 'wu':
    case 'sunce':
    case 'luxun':
    case 'yuanshu':
      return 'jianye';
    case 'dongzhuo':
    case 'lubu':
      return 'changan';
    case 'yuanshao':
    case 'yellow_turban':
      return 'ye';
    case 'sunjian':
      return 'changsha';
    case 'menghuo':
      return 'jiangling';
  }
}

const VALID_SCENARIO_IDS = new Set<ScenarioId>([
  'three_kingdoms',
  'anti_dongzhuo',
  'warlords_195',
  'late_three_kingdoms',
  'if_chaos',
]);

function resolveScenarioIdOrDefault(scenarioId?: string | null): ScenarioId {
  const trimmed = typeof scenarioId === 'string' ? scenarioId.trim() : '';
  return VALID_SCENARIO_IDS.has(trimmed as ScenarioId)
    ? (trimmed as ScenarioId)
    : 'three_kingdoms';
}

const HALL_OF_FAME_SCENARIO_FACTION_LABELS: Record<ScenarioId, Record<string, string>> = {
  three_kingdoms: {
    wei: '위(조조)',
    shu: '촉(유비)',
    wu: '오(손권)',
  },
  late_three_kingdoms: {
    simayi: '위(사마의)',
    zhugeliang: '촉(제갈량)',
    luxun: '오(육손)',
  },
  warlords_195: {
    wei: '조조군',
    yuanshao: '원소군',
    sunce: '손책군',
  },
  anti_dongzhuo: {
    dongzhuo: '동탁군',
    yuanshao: '원소군',
    sunjian: '손견군',
  },
  if_chaos: {
    lubu: '여포군',
    yellow_turban: '황건군',
    yuanshu: '원술군',
    menghuo: '남만군',
  },
};

const HALL_OF_FAME_FALLBACK_FACTION_LABELS: Record<string, string> = {
  wei: '위(조조)',
  shu: '촉(유비)',
  wu: '오(손권)',
  simayi: '위(사마의)',
  zhugeliang: '촉(제갈량)',
  luxun: '오(육손)',
  dongzhuo: '동탁군',
  yuanshao: '원소군',
  sunjian: '손견군',
  sunce: '손책군',
  lubu: '여포군',
  yellow_turban: '황건군',
  yuanshu: '원술군',
  menghuo: '남만군',
};

/**
 * Returns the display label for a faction in the Hall of Fame.
 * State prefixes (위·촉·오) are shown only for `three_kingdoms` (including legacy empty scenarioId)
 * and `late_three_kingdoms`; pre-Three-Kingdoms & IF eras use warlord army names.
 */
export function getHallOfFameFactionLabel(
  factionId: string,
  scenarioId?: string | null
): string {
  const cleanFaction = typeof factionId === 'string' ? factionId.trim() : '';
  const resolvedScenario = resolveScenarioIdOrDefault(scenarioId);

  const scenarioLabel = HALL_OF_FAME_SCENARIO_FACTION_LABELS[resolvedScenario]?.[cleanFaction];
  if (scenarioLabel) return scenarioLabel;

  const fallbackLabel = HALL_OF_FAME_FALLBACK_FACTION_LABELS[cleanFaction];
  if (fallbackLabel) return fallbackLabel;

  const factionConfig = FACTIONS[cleanFaction as FactionId];
  return factionConfig?.shortName ?? cleanFaction;
}

/**
 * Returns the full scenario-aware faction display name for lobby, HUD, logs, modals, and certificates.
 * In `warlords_195`, Cao Cao (`wei`) is always displayed as `조조군` (never `위` or `위 (조조)`).
 * In `if_chaos`, rebel warlords use `여포군 (여포)`, `황건군 (장각)`, `원술군 (원술)`, `남만군 (맹획)`.
 */
export function getScenarioFactionLabel(
  factionId: string,
  scenarioId: ScenarioId = 'three_kingdoms'
): string {
  const cleanFaction = typeof factionId === 'string' ? factionId.trim() : '';
  const resolvedScenario = resolveScenarioIdOrDefault(scenarioId);

  if (resolvedScenario === 'warlords_195' && cleanFaction === 'wei') {
    return '조조군';
  }
  if (resolvedScenario === 'if_chaos') {
    if (cleanFaction === 'lubu') return '여포군 (여포)';
    if (cleanFaction === 'yellow_turban') return '황건군 (장각)';
    if (cleanFaction === 'yuanshu') return '원술군 (원술)';
    if (cleanFaction === 'menghuo') return '남만군 (맹획)';
    if (cleanFaction === 'luzhi') return '한실 토벌군 (노식)';
  }

  const factionConfig = FACTIONS[cleanFaction as FactionId];
  return factionConfig?.name ?? cleanFaction;
}

/**
 * Returns the compact scenario-aware faction label for legend bars, map badges, HUD counters, and logs.
 * In `warlords_195`, Cao Cao (`wei`) is always displayed as `조조군` (never `위`).
 */
export function getScenarioFactionShortLabel(
  factionId: string,
  scenarioId: ScenarioId = 'three_kingdoms'
): string {
  const cleanFaction = typeof factionId === 'string' ? factionId.trim() : '';
  const resolvedScenario = resolveScenarioIdOrDefault(scenarioId);

  if (resolvedScenario === 'warlords_195' && cleanFaction === 'wei') {
    return '조조군';
  }
  if (resolvedScenario === 'if_chaos') {
    if (cleanFaction === 'lubu') return '여포군';
    if (cleanFaction === 'yellow_turban') return '황건군';
    if (cleanFaction === 'yuanshu') return '원술군';
    if (cleanFaction === 'menghuo') return '남만군';
    if (cleanFaction === 'luzhi') return '한실 토벌군';
  }

  const factionConfig = FACTIONS[cleanFaction as FactionId];
  return factionConfig?.shortName ?? cleanFaction;
}

export const VICTORY_RANKS: readonly VictoryRank[] = ['SS', 'S', 'A', 'B', 'C', 'D', 'E'] as const;

export const VICTORY_RANK_GUIDE_TEXT =
  '등급 기준: ~15턴 SS · 16~20 S · 21~25 A · 26~30 B · 31~35 C · 36~40 D · 41+ E';

export interface VictoryRankStyle {
  badgeBg: string;
  badgeBorder: string;
  badgeText: string;
  badgeShadow?: string;
  canvasFillStart: string;
  canvasFillEnd?: string;
  canvasBorder: string;
  canvasInnerBorder: string;
  canvasText: string;
  isTopTier?: boolean;
}

export const VICTORY_RANK_STYLES: Record<VictoryRank, VictoryRankStyle> = {
  SS: {
    badgeBg: 'linear-gradient(135deg, #8b140e 0%, #b8291d 48%, #c98f1a 100%)',
    badgeBorder: '#e6ba4c',
    badgeText: '#fff8db',
    badgeShadow: '0 0 0 1px rgba(230, 186, 76, 0.55), 0 2px 8px rgba(173, 118, 16, 0.38)',
    canvasFillStart: '#8d1610',
    canvasFillEnd: '#c78f1a',
    canvasBorder: '#e5b849',
    canvasInnerBorder: 'rgba(255, 240, 184, 0.9)',
    canvasText: '#fff8dc',
    isTopTier: true,
  },
  S: {
    badgeBg: '#a3261d',
    badgeBorder: '#6f1710',
    badgeText: '#faf3e3',
    canvasFillStart: '#a3261d',
    canvasBorder: '#6c1610',
    canvasInnerBorder: 'rgba(250, 243, 227, 0.78)',
    canvasText: '#faf3e3',
  },
  A: {
    badgeBg: '#b3680e',
    badgeBorder: '#7c4506',
    badgeText: '#fff8ea',
    canvasFillStart: '#b3680e',
    canvasBorder: '#7a4406',
    canvasInnerBorder: 'rgba(255, 247, 230, 0.74)',
    canvasText: '#fff8ea',
  },
  B: {
    badgeBg: '#2b784c',
    badgeBorder: '#1b5032',
    badgeText: '#f3fbf6',
    canvasFillStart: '#2b784c',
    canvasBorder: '#1b5032',
    canvasInnerBorder: 'rgba(243, 251, 246, 0.72)',
    canvasText: '#f3fbf6',
  },
  C: {
    badgeBg: '#245887',
    badgeBorder: '#173b5c',
    badgeText: '#f0f6fc',
    canvasFillStart: '#245887',
    canvasBorder: '#173b5c',
    canvasInnerBorder: 'rgba(240, 246, 252, 0.72)',
    canvasText: '#f0f6fc',
  },
  D: {
    badgeBg: '#746148',
    badgeBorder: '#4f412f',
    badgeText: '#f8f3ea',
    canvasFillStart: '#746148',
    canvasBorder: '#4f412f',
    canvasInnerBorder: 'rgba(248, 243, 234, 0.68)',
    canvasText: '#f8f3ea',
  },
  E: {
    badgeBg: '#57514b',
    badgeBorder: '#3a3631',
    badgeText: '#efebe5',
    canvasFillStart: '#57514b',
    canvasBorder: '#3a3631',
    canvasInnerBorder: 'rgba(239, 235, 229, 0.65)',
    canvasText: '#efebe5',
  },
};
