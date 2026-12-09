import { FACTIONS, INITIAL_CITIES } from './data';
import type { CityId, PlayableFactionId, ScenarioConfig, ScenarioId } from './types';

export const DEFAULT_SCENARIO_ID: ScenarioId = 'three_kingdoms';

export const SCENARIO_ORDER: readonly ScenarioId[] = [
  'three_kingdoms',
  'anti_dongzhuo',
  'warlords_195',
  'late_three_kingdoms',
  'if_chaos',
] as const;

export const SCENARIOS: Record<ScenarioId, ScenarioConfig> = {
  three_kingdoms: {
    id: 'three_kingdoms',
    year: 208,
    name: '208 삼국정립',
    tabLabel: '208 삼국정립',
    filterLabel: '삼국정립',
    description:
      '위·촉·오 세 군웅 중 하나의 깃발을 들고 15개 성지를 통일하세요.',
    majorFactions: ['shu', 'wei', 'wu'],
    defaultFaction: 'shu',
    ambushFaction: 'lubu',
    ambushTitle: '여포의 반란',
    ambushStatusLabel: '여포 출몰 중',
    ambushDefeatLabel: '여포 토벌',
    capitalCityIds: ['luoyang'],
    capitalSupplyPerTurn: 20,
    capitalDefenseBonus: 0.1,
    startingCities: {
      xuchang: { owner: 'wei', troops: 70 },
      xiapi: { owner: 'wei', troops: 55 },
      chengdu: { owner: 'shu', troops: 70 },
      jiangling: { owner: 'shu', troops: 55 },
      jianye: { owner: 'wu', troops: 70 },
      chaisang: { owner: 'wu', troops: 55 },
    },
  },
  anti_dongzhuo: {
    id: 'anti_dongzhuo',
    year: 190,
    name: '190 반동탁 연합',
    tabLabel: '190 반동탁 연합',
    filterLabel: '반동탁',
    description:
      '폭군 동탁의 횡포에 맞서 원소와 손견이 궐기했다. 서북의 패권과 남방의 강호가 낙양을 두고 격돌한다.',
    majorFactions: ['dongzhuo', 'yuanshao', 'sunjian'],
    defaultFaction: 'dongzhuo',
    ambushFaction: 'yellow_turban',
    ambushTitle: '황건적의 대봉기',
    ambushStatusLabel: '황건적 봉기 중',
    ambushDefeatLabel: '황건적 토벌',
    capitalCityIds: ['luoyang'],
    capitalSupplyPerTurn: 20,
    capitalDefenseBonus: 0.1,
    startingCities: {
      changan: { owner: 'dongzhuo', troops: 70 },
      hanzhong: { owner: 'dongzhuo', troops: 55 },
      ye: { owner: 'yuanshao', troops: 70 },
      beiping: { owner: 'yuanshao', troops: 55 },
      changsha: { owner: 'sunjian', troops: 70 },
      chaisang: { owner: 'sunjian', troops: 55 },
    },
  },
  warlords_195: {
    id: 'warlords_195',
    year: 195,
    name: '195 군웅할거',
    tabLabel: '195 군웅할거',
    filterLabel: '군웅할거',
    description:
      '하북의 원소, 중원의 조조, 강동의 소패왕 손책이 동부 전선에서 맞붙는다. 폐허가 된 황성 낙양(초기 병력 40)과 서쪽 중립 지역 성지를 먼저 선점하라.',
    majorFactions: ['yuanshao', 'wei', 'sunce'],
    defaultFaction: 'wei',
    ambushFaction: 'yuanshu',
    ambushTitle: '원술의 황제 참칭',
    ambushStatusLabel: '원술 참칭 중',
    ambushDefeatLabel: '원술 토벌',
    capitalCityIds: ['luoyang'],
    capitalSupplyPerTurn: 20,
    capitalDefenseBonus: 0.1,
    startingCities: {
      ye: { owner: 'yuanshao', troops: 70 },
      beiping: { owner: 'yuanshao', troops: 55 },
      xuchang: { owner: 'wei', troops: 70 },
      hefei: { owner: 'wei', troops: 55 },
      jianye: { owner: 'sunce', troops: 70 },
      kuaiji: { owner: 'sunce', troops: 55 },
    },
    neutralTroopOverrides: {
      xiapi: 50,
      luoyang: 40,
    },
  },
  late_three_kingdoms: {
    id: 'late_three_kingdoms',
    year: 228,
    name: '228 삼국 명장전',
    tabLabel: '228 삼국 명장전',
    filterLabel: '삼국 명장전',
    description:
      '촉 승상 제갈량, 위 태위 사마의, 오 대도독 육손. 삼국을 짊어진 세 천재 지략가가 천하의 명운을 걸고 격돌한다.',
    majorFactions: ['zhugeliang', 'simayi', 'luxun'],
    defaultFaction: 'zhugeliang',
    ambushFaction: 'menghuo',
    ambushTitle: '남만왕 맹획의 봉기',
    ambushStatusLabel: '남만군 봉기 중',
    ambushDefeatLabel: '남만군 토벌',
    capitalCityIds: ['chengdu', 'xuchang', 'jianye'],
    capitalSupplyPerTurn: 15,
    capitalDefenseBonus: 0.1,
    startingCities: {
      chengdu: { owner: 'zhugeliang', troops: 70 },
      hanzhong: { owner: 'zhugeliang', troops: 55 },
      xuchang: { owner: 'simayi', troops: 70 },
      luoyang: { owner: 'simayi', troops: 55 },
      jianye: { owner: 'luxun', troops: 70 },
      chaisang: { owner: 'luxun', troops: 55 },
    },
  },
  if_chaos: {
    id: 'if_chaos',
    year: 0,
    name: 'IF · 천하대란',
    tabLabel: 'IF · 천하대란',
    filterLabel: '천하대란',
    difficultyTag: '고난도 ★',
    description:
      '천하를 어지럽힌 4대 반란 군주의 격돌! 라이벌을 멸망시켜 유물과 비기를 흡수하고, 대장군 노식의 한실 최정예 토벌군을 격파하라.',
    majorFactions: ['lubu', 'yellow_turban', 'yuanshu', 'menghuo'],
    defaultFaction: 'lubu',
    ambushFaction: 'luzhi',
    ambushTitle: '한실 토벌군 친정',
    ambushStatusLabel: '👑 노식 친정 중',
    ambushDefeatLabel: '노식 토벌',
    capitalCityIds: ['luoyang'],
    capitalSupplyPerTurn: 20,
    capitalDefenseBonus: 0.1,
    startingCities: {
      ye: { owner: 'yellow_turban', troops: 70 },
      beiping: { owner: 'yellow_turban', troops: 55 },
      changan: { owner: 'lubu', troops: 70 },
      hanzhong: { owner: 'lubu', troops: 55 },
      jianye: { owner: 'yuanshu', troops: 70 },
      hefei: { owner: 'yuanshu', troops: 55 },
      jiangling: { owner: 'menghuo', troops: 70 },
      changsha: { owner: 'menghuo', troops: 55 },
    },
    neutralTroopOverrides: {
      luoyang: 85,
    },
  },
};

export function isScenarioId(value: unknown): value is ScenarioId {
  return (
    value === 'three_kingdoms' ||
    value === 'anti_dongzhuo' ||
    value === 'warlords_195' ||
    value === 'late_three_kingdoms' ||
    value === 'if_chaos'
  );
}

export function normalizeScenarioId(value: unknown): ScenarioId {
  return isScenarioId(value) ? value : DEFAULT_SCENARIO_ID;
}

export function getScenarioConfig(scenarioId: ScenarioId = DEFAULT_SCENARIO_ID): ScenarioConfig {
  return SCENARIOS[scenarioId] ?? SCENARIOS[DEFAULT_SCENARIO_ID];
}

export function getScenarioFactionStartSummary(
  scenarioId: ScenarioId,
  factionId: PlayableFactionId
): string {
  const scenario = getScenarioConfig(scenarioId);
  const cityNameById = new Map<CityId, string>(INITIAL_CITIES.map((c) => [c.id, c.name]));
  const entries = (Object.entries(scenario.startingCities) as Array<
    [CityId, { owner: PlayableFactionId; troops: number }]
  >)
    .filter(([, cfg]) => cfg.owner === factionId)
    .sort((a, b) => b[1].troops - a[1].troops);

  if (entries.length === 0) {
    return FACTIONS[factionId].startSummary ?? '';
  }
  return entries
    .map(([cityId, cfg]) => `${cityNameById.get(cityId) ?? cityId}(${cfg.troops})`)
    .join(' · ');
}
