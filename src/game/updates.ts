import type { FactionId, ScenarioId } from './types';

export const LATEST_UPDATE_VERSION = 'v2.3';
export const UPDATE_SEEN_STORAGE_KEY = 'ttalkkak_samgukji_seen_update_version';
export const PROMO_V23_BANNER_URL = '/promo-v23.jpg';
export const PROMO_V23_HIDE_UNTIL_KEY = 'ddalkkak_hide_promo_v23_until';
export const PROMO_HIDE_DURATION_MS = 24 * 60 * 60 * 1000;

export interface UpdateNoteEntry {
  version: string;
  date: string;
  title: string;
  badge?: string;
  summary: string;
  highlights: string[];
  bannerImage?: string;
  previewPortraits?: Exclude<FactionId, 'neutral'>[];
  jumpScenarioId?: ScenarioId;
  jumpLabel?: string;
}

export const UPDATE_NOTES: readonly UpdateNoteEntry[] = [
  {
    version: 'v2.3',
    date: '신규 업데이트',
    title: '고난도 가상 시나리오 「IF · 천하대란」 & 대장군 노식 강림',
    badge: 'NEW',
    bannerImage: PROMO_V23_BANNER_URL,
    summary:
      '천하를 어지럽힌 4대 반란 군주(여포·장각·원술·맹획)로 직접 출정하여 유물과 비기를 흡수하고, 5턴에 친정하는 한실 최정예 토벌군 대장군 노식을 격파하세요!',
    highlights: [
      '신규 5번째 시나리오 「IF · 천하대란」 (고난도 ★) 추가 — 4대 반란 군주 4귀퉁이 비인접 개전',
      '최종 레이드 보스 「한실 토벌군 · 대장군 노식」 [한실금군] 강림 (5턴 2거점 친정 · 3회 행동 · 화공 구사 · 화공 반감 방진)',
      '특수 규칙 「대란 총공세」: 매 3턴(3·6·9…) 기본 행동력 3 AP 고정 + 반란군 토벌 시 [적토·화극]·[옥새]·[대화계]·황건 투항 흡수',
      '노식 방진을 뚫는 [대화계] 카운터 상성 및 명예의 전당 [천하대란] 랭킹 지원',
    ],
    previewPortraits: ['luzhi', 'lubu', 'yellow_turban', 'yuanshu', 'menghuo'],
    jumpScenarioId: 'if_chaos',
    jumpLabel: 'IF · 천하대란 바로 출정',
  },
  {
    version: 'v2.2',
    date: '이전 업데이트',
    title: '돌발 보스 토벌 보상 확장 — [적토·화극] & [대화계]',
    summary:
      '「208 삼국정립」 여포 토벌 시 [적토·화극] 공격 +15% 영구 계승, 「228 삼국 명장전」 맹획 토벌 시 [대화계] 화공 100% 대화재 각성이 추가되었습니다.',
    highlights: [
      '여포 토벌 유물 [적토·화극] (공격 +15%, 보유 세력 멸망 시 재계승)',
      '맹획 토벌 비기 [대화계] (모든 화공 100% 대화재 발동)',
      '메인 타이틀 PC/모바일 고화질 일러스트 및 화면 비율 최적화',
    ],
    previewPortraits: ['lubu', 'menghuo'],
  },
  {
    version: 'v2.1',
    date: '이전 업데이트',
    title: '「228 삼국 명장전」 & 전 시나리오 중립 개척 보급',
    summary:
      '제갈량·사마의·육손 3대 지략가가 격돌하는 4번째 시나리오와 전 시나리오 공통 중립 성지 개척 보급(+10) 규칙이 적용되었습니다.',
    highlights: [
      '「228 삼국 명장전」 삼국 수도(성도·허창·건업) 체제 및 남만왕 맹획 등갑군 추가',
      '전 시나리오 공통 중립 지역 성지 점령 시 개척 보급 +10',
      '명예의 전당 시나리오별 세력 표기 정리 및 195 조조군 통일 표기',
    ],
    previewPortraits: ['zhugeliang', 'simayi', 'luxun'],
  },
];

export function getSeenUpdateVersion(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(UPDATE_SEEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function hasUnreadUpdates(): boolean {
  return getSeenUpdateVersion() !== LATEST_UPDATE_VERSION;
}

export function markUpdatesSeen(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(UPDATE_SEEN_STORAGE_KEY, LATEST_UPDATE_VERSION);
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function isPromoBannerHidden(
  nowMs: number = Date.now(),
  storage?: Pick<Storage, 'getItem'>
): boolean {
  const targetStorage =
    storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!targetStorage) return false;
  try {
    const raw = targetStorage.getItem(PROMO_V23_HIDE_UNTIL_KEY);
    if (!raw) return false;
    const until = Number(raw);
    return Number.isFinite(until) && until > nowMs;
  } catch {
    return false;
  }
}

export function hidePromoBannerForToday(
  nowMs: number = Date.now(),
  storage?: Pick<Storage, 'setItem'>
): number {
  const until = nowMs + PROMO_HIDE_DURATION_MS;
  const targetStorage =
    storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (targetStorage) {
    try {
      targetStorage.setItem(PROMO_V23_HIDE_UNTIL_KEY, String(until));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }
  return until;
}
