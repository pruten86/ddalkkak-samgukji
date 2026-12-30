import type { FactionId, PlayableFactionId, ScenarioId } from './types';
import {
  ABSORBED_SUNJIAN_ATTACK_LOSS_REDUCTION,
  ABSORBED_SUNJIAN_MILITIA_FLOOR,
  AUTO_RECRUIT_CITY_CAP,
  FACTIONS,
  getScenarioFactionLabel,
} from './data';

export type MajorLegacyFactionId =
  | 'yuanshao'
  | 'dongzhuo'
  | 'sunjian'
  | 'wei'
  | 'sunce'
  | 'shu'
  | 'wu'
  | 'zhugeliang'
  | 'simayi'
  | 'luxun';

export type BossRelicId = 'lubu' | 'yuanshu' | 'yellow_turban' | 'menghuo' | 'luzhi';

export type RelicId = BossRelicId | MajorLegacyFactionId;

export type RelicCategoryBadge =
  | '📜 역사 보물 노획'
  | '👑 명분 · 문벌 계승'
  | '⚔️ 정예 군세 편입'
  | '🔥 병략 · 비기 체득';

export interface RelicDefinition {
  id: RelicId;
  name: string;
  shortBadge: string;
  legendBadge: string;
  category: 'treasure' | 'cause' | 'forces' | 'tactics';
  categoryBadge: RelicCategoryBadge;
  categoryLabel: string;
  sourceFaction: FactionId;
  accentColor: string;
  flavorQuote: string;
  effectSummary: string;
}

export const MAJOR_LEGACY_FACTION_IDS: readonly MajorLegacyFactionId[] = [
  'yuanshao',
  'dongzhuo',
  'sunjian',
  'wei',
  'sunce',
  'shu',
  'wu',
  'zhugeliang',
  'simayi',
  'luxun',
] as const;

export function isMajorLegacyFactionId(faction: string): faction is MajorLegacyFactionId {
  return (MAJOR_LEGACY_FACTION_IDS as readonly string[]).includes(faction);
}

export const RELIC_DEFINITIONS: Record<RelicId, RelicDefinition> = {
  // ① 📜 역사 보물 노획 (5종: lubu, yuanshu, yellow_turban, zhugeliang, wei)
  lubu: {
    id: 'lubu',
    name: '적토마와 방천화극',
    shortBadge: '🐎 [적토·화극] 공격 +15%',
    legendBadge: '🐎 [적토·화극]',
    category: 'treasure',
    categoryBadge: '📜 역사 보물 노획',
    categoryLabel: '무쌍 명마·신병 노획',
    sourceFaction: 'lubu',
    accentColor: '#9e2a22',
    flavorQuote:
      '주인은 세 번 바뀌었어도 마력과 화력은 그대로입니다! 사료값은 좀 들겠지만 오늘부터 아군 선봉이 타고 다닙니다.',
    effectSummary: '영구 보유: 모든 공격 전투력 +15% (보유 세력 멸망 시 재계승)',
  },
  yuanshu: {
    id: 'yuanshu',
    name: '전국옥새',
    shortBadge: '👑 [옥새] 방어 +10% · 본진 +12',
    legendBadge: '👑 [옥새]',
    category: 'treasure',
    categoryBadge: '📜 역사 보물 노획',
    categoryLabel: '전국의 보옥 입수',
    sourceFaction: 'yuanshu',
    accentColor: '#b8860b',
    flavorQuote:
      '원술이 꿀물 찾다 놓치고 간 진짜 전국옥새입니다! 황제 참칭만 안 하면 사기 진작과 모병엔 이만한 게 없습니다.',
    effectSummary:
      '영구 보유: 모든 성지 방어력 +10% · 매 턴 본진 병력 +12 자동 충원 (보유 세력 멸망 시 재계승)',
  },
  yellow_turban: {
    id: 'yellow_turban',
    name: '태평요술서',
    shortBadge: '📜 [태평요술서] 징병 페널티 해소',
    legendBadge: '📜 [요술서]',
    category: 'treasure',
    categoryBadge: '📜 역사 보물 노획',
    categoryLabel: '태평도 비서 노획',
    sourceFaction: 'yellow_turban',
    accentColor: '#9a6c04',
    flavorQuote:
      '비바람 부르는 요술은 안 적혀 있지만 민심 달래는 법은 확실합니다! 흉흉하던 징집 거부감이 싹 사라집니다.',
    effectSummary:
      '영구 보유: 징병 페널티 완전 해소 (기본 징병 100% 미만 → 100% 정상화) · 다음 정기 이벤트 시 전 성지 잔당 +20 투항',
  },
  zhugeliang: {
    id: 'zhugeliang',
    name: '목우유마',
    shortBadge: '[+북벌]',
    legendBadge: '+북벌',
    category: 'treasure',
    categoryBadge: '📜 역사 보물 노획',
    categoryLabel: '기관 보급구 노획',
    sourceFaction: 'zhugeliang',
    accentColor: '#1e7a53',
    flavorQuote:
      '제갈량이 만든 자동 주행 목우유마를 노획했습니다! 여물도 안 먹고 불평도 없이 후방 병력을 최전선까지 공짜로 실어 나릅니다.',
    effectSummary: '보물 노획 [+북벌]: 매 턴 첫 아군 성지 수송 0 AP',
  },
  wei: {
    id: 'wei',
    name: '맹덕신서',
    shortBadge: '[+패도]',
    legendBadge: '+패도',
    category: 'treasure',
    categoryBadge: '📜 역사 보물 노획',
    categoryLabel: '비전 병법서 노획',
    sourceFaction: 'wei',
    accentColor: '#255a8a',
    flavorQuote:
      "조조가 평생의 실전 병법을 집대성해 몰래 보던 비전 병서입니다! 읽어보니 핵심은 '내가 하면 패도, 남이 하면 반역'이군요.",
    effectSummary: '보물 노획 [+패도]: 모든 공격 전투력 +10%',
  },

  // ② 👑 명분 · 문벌 계승 (2종: shu, yuanshao)
  shu: {
    id: 'shu',
    name: '한실 정통 명분과 인덕',
    shortBadge: '[+인덕]',
    legendBadge: '+인덕',
    category: 'cause',
    categoryBadge: '👑 명분 · 문벌 계승',
    categoryLabel: '대의명분 · 민심 계승',
    sourceFaction: 'shu',
    accentColor: '#2e7d4f',
    flavorQuote:
      '촉한이 내세우던 한실 계승의 대의명분과 두터운 인덕을 이어받았습니다! 민심이 아군으로 쏠리며 백성들이 징병소 앞에 줄을 섭니다.',
    effectSummary: '명분 계승 [+인덕]: 징병량 +20% 증가',
  },
  yuanshao: {
    id: 'yuanshao',
    name: '사세삼공의 문벌과 명망',
    shortBadge: '[+명문]',
    legendBadge: '+명문',
    category: 'cause',
    categoryBadge: '👑 명분 · 문벌 계승',
    categoryLabel: '하북 문벌 · 후원망 흡수',
    sourceFaction: 'yuanshao',
    accentColor: '#137a63',
    flavorQuote:
      '4대에 걸쳐 삼공을 배출한 원씨 가문의 거대한 문벌과 후원망을 흡수했습니다! 이제 가만히 있어도 각지 명문가에서 매달 신병을 보내옵니다.',
    effectSummary: `문벌 계승 [+명문]: 매 턴 거점당 병력 +4 (합산 +32 · 자동 충원 최대 ${AUTO_RECRUIT_CITY_CAP}명)`,
  },

  // ③ ⚔️ 정예 군세 편입 (4종: dongzhuo, sunjian, wu, luzhi)
  dongzhuo: {
    id: 'dongzhuo',
    name: '서량 철기군과 군자금',
    shortBadge: '[+폭정]',
    legendBadge: '+폭정',
    category: 'forces',
    categoryBadge: '⚔️ 정예 군세 편입',
    categoryLabel: '서량 기병 · 미성 군자금 접수',
    sourceFaction: 'dongzhuo',
    accentColor: '#6b1d3a',
    flavorQuote:
      '동탁의 사나운 서량 기병대와 미성에 쌓아둔 군자금을 통째로 접수했습니다! 악명은 동탁이 다 가져갔으니 우리는 실속만 챙겨 진격하면 됩니다.',
    effectSummary: '군세 편입 [+폭정]: 공격력 +10% · 성지 점령 시 군자금 징발 병력 +10 즉시 충원',
  },
  sunjian: {
    id: 'sunjian',
    name: '강동 맹호 기상과 고정도',
    shortBadge: '[+맹호]',
    legendBadge: '+맹호',
    category: 'forces',
    categoryBadge: '⚔️ 정예 군세 편입',
    categoryLabel: '강동 선봉 결사대 · 고정도 계승',
    sourceFaction: 'sunjian',
    accentColor: '#c84b31',
    flavorQuote:
      '강동의 호랑이 손견이 휘두르던 고정도와 선봉 결사 기풍을 이어받았습니다! 문지기 한 명만 남기고 총공세로 밀어붙여도 주력 손실이 줄고, 빈 성은 현지 용병이 지켜냅니다.',
    effectSummary: `군세 편입 [+맹호]: 공격 +10% · 최소 잔류 1명 · 공격 손실 ${Math.round(ABSORBED_SUNJIAN_ATTACK_LOSS_REDUCTION * 100)}% 경감 · 용병 방어 ${ABSORBED_SUNJIAN_MILITIA_FLOOR} 보장`,
  },
  wu: {
    id: 'wu',
    name: '강동 수군과 화공 선단',
    shortBadge: '[+화공]',
    legendBadge: '+화공',
    category: 'forces',
    categoryBadge: '⚔️ 정예 군세 편입',
    categoryLabel: '장강 수군 · 화공대 편입',
    sourceFaction: 'wu',
    accentColor: '#b5382a',
    flavorQuote:
      '장강을 호령하던 강동 정예 수군과 화공 부대를 아군에 편입했습니다! 숙련된 수군들이 행동력 소모 없이 매 턴 선제 화공을 지원합니다.',
    effectSummary: '군세 편입 [+화공]: 모든 성지 방어력 +10% · 매 턴 첫 화공 0 AP',
  },
  luzhi: {
    id: 'luzhi',
    name: '한실 정예 금군의 귀순',
    shortBadge: '⚔️ [한실 금군 귀순] 전 성지 금군 +15',
    legendBadge: '⚔️ [금군 귀순]',
    category: 'forces',
    categoryBadge: '⚔️ 정예 군세 편입',
    categoryLabel: '중앙 관군 전면 귀순',
    sourceFaction: 'luzhi',
    accentColor: '#b45309',
    flavorQuote:
      '대장군 노식이 물러나자 갈 곳 잃은 한실 중앙 금군들이 아군 깃발 아래 일제히 귀순했습니다! 정예 관군이 모든 성지에 즉시 배치됩니다.',
    effectSummary:
      '군세 편입: 토벌 즉시 아군 보유 전 성지에 한실 정예 귀순병 +15명 즉시 합류!',
  },

  // ④ 🔥 병략 · 비기 체득 (4종: sunce, simayi, luxun, menghuo)
  sunce: {
    id: 'sunce',
    name: '소패왕의 전광석화 강습술',
    shortBadge: '[+강습]',
    legendBadge: '+강습',
    category: 'tactics',
    categoryBadge: '🔥 병략 · 비기 체득',
    categoryLabel: '기동 강습 전술 체득',
    sourceFaction: 'sunce',
    accentColor: '#d94826',
    flavorQuote:
      '파죽지세로 강동을 휩쓸던 소패왕 손책의 연격 강습 병략을 흡수했습니다! 공격 실패 시 멈춰 서야 했던 위험은 덜어내고, 성을 함락할수록 날카로워지는 기세와 첫 함락 추가 기동력만 챙겼습니다.',
    effectSummary:
      '병략 체득 [+강습]: 성지 함락마다 공격력 +2% 영구 누적(최대 +14%) · 매 턴 첫 함락 시 행동력 +1 즉시 회복',
  },
  simayi: {
    id: 'simayi',
    name: '낭고의 견벽청야 반격책',
    shortBadge: '[+낭고]',
    legendBadge: '+낭고',
    category: 'tactics',
    categoryBadge: '🔥 병략 · 비기 체득',
    categoryLabel: '수성 반격 병략 체득',
    sourceFaction: 'simayi',
    accentColor: '#1d4f82',
    flavorQuote:
      '성문을 걸어 잠그고 적이 지치길 기다리던 사마의의 수성 반격 병략을 깨우쳤습니다! 두 턴만 성을 잃지 않고 버텨내면 세 번째 턴에 세 배로 갚아줍니다.',
    effectSummary:
      '병략 체득 [+낭고]: 모든 성지 방어력 +10% · 2턴 연속 무실점 수성 시 다음 턴 기본 행동력 3 AP',
  },
  luxun: {
    id: 'luxun',
    name: '이릉 연영 화계책',
    shortBadge: '[+화계]',
    legendBadge: '+화계',
    category: 'tactics',
    categoryBadge: '🔥 병략 · 비기 체득',
    categoryLabel: '화공 연계 병략 체득',
    sourceFaction: 'luxun',
    accentColor: '#c03221',
    flavorQuote:
      '수백 리 진영을 잿더미로 만든 육손의 화공 연계 전술을 체득했습니다! 불길에 휩싸인 적 성지를 타격할 때 아군의 돌격 화력이 폭발합니다.',
    effectSummary: '병략 체득 [+화계]: 이번 턴 화공 적중 성지 공격 시 공격력 +20%',
  },
  menghuo: {
    id: 'menghuo',
    name: '등갑 방어술과 대화계 극의',
    shortBadge: '🔥 [등갑·대화계] 방어 +15% · 100% 대화재',
    legendBadge: '🔥 [등갑·대화계]',
    category: 'tactics',
    categoryBadge: '🔥 병략 · 비기 체득',
    categoryLabel: '등갑 방어 · 대화계 체득',
    sourceFaction: 'menghuo',
    accentColor: '#c94a16',
    flavorQuote:
      '등갑군을 불로 제압한 실전 경험으로 대화계의 극의를 깨우치고, 투항한 남만군의 등갑 방어술까지 접목했습니다! 약점은 빼고 단단함과 화력만 챙겼습니다.',
    effectSummary:
      '비기 체득: 모든 성지 방어력 +15% · 모든 화공 100% 대화재 확정 (노식 금군 방진 관통 · 보유 세력 멸망 시 재계승)',
  },
};

export function getRelicDefinition(relicId: RelicId): RelicDefinition {
  return RELIC_DEFINITIONS[relicId];
}

export const RELIC_SHEET_URL = '/relics-sheet.jpg';
export const RELIC_SHEET_WIDTH = 1600;
export const RELIC_SHEET_HEIGHT = 900;
export const RELIC_SHEET_COLS = 5;
export const RELIC_SHEET_ROWS = 3;

export interface RelicSheetCrop {
  col: 0 | 1 | 2 | 3 | 4;
  row: 0 | 1 | 2;
  /** Measured artwork center X in 1600×900 pixel coordinates */
  cx: number;
  /** Measured artwork center Y in 1600×900 pixel coordinates */
  cy: number;
  /** Square crop window edge length in 1600×900 pixel space (preserves exact 1:1 pixel aspect ratio) */
  cropSize: number;
  /** Antique seal fallback glyph if image asset fails to load */
  fallbackGlyph: string;
}

/**
 * 5열 × 3행 (1600×900, 16:9) public/relics-sheet.jpg 15종 유산·보물 정밀 피사체 중심 크롭 좌표
 * 각 칸(320×300, 16:15) 안의 실제 일러스트 외곽 바운딩 박스를 측정하여 정사각형(1:1) 액자에
 * 비율 왜곡이나 인접 칸 침범 없이 정중앙 렌더링되도록 튜닝된 좌표입니다.
 */
export const RELIC_SHEET_CROPS: Record<RelicId, RelicSheetCrop> = {
  // 1행 (row 0, 좌 → 우: col 0~4)
  lubu: { col: 0, row: 0, cx: 188, cy: 165, cropSize: 288, fallbackGlyph: '戟' },
  yuanshu: { col: 1, row: 0, cx: 490, cy: 168, cropSize: 270, fallbackGlyph: '璽' },
  yellow_turban: { col: 2, row: 0, cx: 799, cy: 162, cropSize: 292, fallbackGlyph: '書' },
  menghuo: { col: 3, row: 0, cx: 1112, cy: 166, cropSize: 264, fallbackGlyph: '甲' },
  luzhi: { col: 4, row: 0, cx: 1421, cy: 166, cropSize: 266, fallbackGlyph: '禁' },

  // 2행 (row 1, 좌 → 우: col 0~4)
  yuanshao: { col: 0, row: 1, cx: 178, cy: 450, cropSize: 270, fallbackGlyph: '閥' },
  dongzhuo: { col: 1, row: 1, cx: 489, cy: 454, cropSize: 276, fallbackGlyph: '騎' },
  sunjian: { col: 2, row: 1, cx: 799, cy: 452, cropSize: 274, fallbackGlyph: '虎' },
  wei: { col: 3, row: 1, cx: 1111, cy: 452, cropSize: 248, fallbackGlyph: '略' },
  sunce: { col: 4, row: 1, cx: 1420, cy: 453, cropSize: 268, fallbackGlyph: '襲' },

  // 3행 (row 2, 좌 → 우: col 0~4)
  shu: { col: 0, row: 2, cx: 182, cy: 739, cropSize: 254, fallbackGlyph: '漢' },
  wu: { col: 1, row: 2, cx: 487, cy: 742, cropSize: 282, fallbackGlyph: '艦' },
  zhugeliang: { col: 2, row: 2, cx: 801, cy: 741, cropSize: 274, fallbackGlyph: '牛' },
  simayi: { col: 3, row: 2, cx: 1113, cy: 742, cropSize: 262, fallbackGlyph: '狼' },
  luxun: { col: 4, row: 2, cx: 1423, cy: 739, cropSize: 264, fallbackGlyph: '火' },
};

export interface RelicCropMetrics {
  widthPct: number;
  heightPct: number;
  leftPct: number;
  topPct: number;
}

export function computeRelicCropMetrics(relicId: RelicId): RelicCropMetrics {
  const crop = RELIC_SHEET_CROPS[relicId];
  return {
    widthPct: (RELIC_SHEET_WIDTH / crop.cropSize) * 100,
    heightPct: (RELIC_SHEET_HEIGHT / crop.cropSize) * 100,
    leftPct: (0.5 - crop.cx / crop.cropSize) * 100,
    topPct: (0.5 - crop.cy / crop.cropSize) * 100,
  };
}

export function formatLegacyAbsorptionLog(
  conquerorFaction: FactionId,
  defeatedFaction: FactionId,
  newlyAbsorbed: readonly MajorLegacyFactionId[],
  scenarioId: ScenarioId,
  playerFaction?: PlayableFactionId
): string {
  const names = newlyAbsorbed.map((id) => `「${RELIC_DEFINITIONS[id].name}」`).join('·');
  const defeatedLabel = getScenarioFactionLabel(defeatedFaction, scenarioId);
  if (playerFaction && conquerorFaction === playerFaction) {
    return `🏆 ${defeatedLabel} 병합! ${names} 유산을 계승했습니다!`;
  }
  const ruler =
    scenarioId === 'warlords_195' && conquerorFaction === 'wei'
      ? '조조군'
      : FACTIONS[conquerorFaction].ruler;
  return `🏆 ${ruler}이(가) ${defeatedLabel}을(를) 병합하고 ${names} 유산을 계승했습니다!`;
}
