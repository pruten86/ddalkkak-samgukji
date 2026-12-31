import type { FactionId, ScenarioId } from './types';

export const LATEST_UPDATE_VERSION = 'v2.5';
export const UPDATE_SEEN_STORAGE_KEY = 'ttalkkak_samgukji_seen_update_version';
export const UPDATE_V25_BANNER_URL = '/update-v25-banner.jpg';
export const PROMO_V25_HIDE_UNTIL_KEY = 'ddalkkak_hide_promo_v25_until';
export const PROMO_V24_BANNER_URL = '/promo-v24.jpg';
export const PROMO_V24_HIDE_UNTIL_KEY = 'ddalkkak_hide_promo_v24_until';
export const PROMO_V23_BANNER_URL = '/promo-v23.jpg';
export const PROMO_V23_HIDE_UNTIL_KEY = 'ddalkkak_hide_promo_v23_until';
export const PROMO_HIDE_DURATION_MS = 24 * 60 * 60 * 1000;

export interface UpdateNoteSection {
  heading: string;
  items: readonly string[];
}

export interface UpdateNoteEntry {
  version: string;
  date: string;
  title: string;
  badge?: string;
  summary: string;
  highlights: string[];
  sections?: readonly UpdateNoteSection[];
  bannerImage?: string;
  previewPortraits?: Exclude<FactionId, 'neutral'>[];
  jumpScenarioId?: ScenarioId;
  jumpLabel?: string;
}

export const UPDATE_NOTES: readonly UpdateNoteEntry[] = [
  {
    version: 'v2.5',
    date: '최신 업데이트',
    title: 'v2.5 연말 결산 업데이트 — 손책 파죽지세 · 삼국 도감 · 2027 새 시즌',
    badge: 'NEW',
    bannerImage: UPDATE_V25_BANNER_URL,
    summary:
      '강동의 소패왕 손책 「파죽지세」 무한 연격 & 손견·원소 밸런스 완성과 함께, 무로그인 영구 저장 「삼국 도감(전리품 15종 · 업적 칭호 7종)」, 「천하통일 인증서 2.0」, 2026 명예의 전당 연말 결산 아카이브 및 2027 시즌 칭호 배지 시스템이 도입되었습니다.',
    previewPortraits: ['sunce', 'sunjian', 'yuanshao'],
    jumpScenarioId: 'warlords_195',
    jumpLabel: '195 군웅할거 바로 출정',
    sections: [
      {
        heading: '⚡ 손책 `[강습]` 파죽지세 무한 연격 & 손견·원소 밸런스 완성',
        items: [
          '**손책 `[강습]` 정복 성장 & 무한 연격**: 기본 행동력 `2/2`로 시작하며, 출진 공격으로 성지를 함락할 때마다 **영구 공격력 `+4%` 누적(최대 `+28%`) + 행동력 소모 없이 연속 진격**! 단, **연격 진입 후 공격 실패 또는 비공격 행동(징병·수송·화공)** 시 즉시 턴이 종료됩니다 (`[+강습]` 계승 시 함락당 `+2%` 최대 `+14%` + 턴당 첫 함락 `+1 AP`)',
          '**손견 `[맹호]` 2대 직관 규칙**: 총공세(`최소 잔류 1명`) + **성지 함락 시 아군 공격 손실 `40%` 경감**, 주둔 20명 미만 성지 피격 시 **비집계 의용 용병이 방어선 `20` 자동 보장** (`[+맹호]`는 손실 `20%` 경감 · 방어선 `10` 보장)',
          '**원소 `[명문]` 성지당 자동 충원 상한(`48명`)**: 자동 충원으로만 병력이 `48명`을 넘지 않도록 상한을 적용해 후반 파밍을 억제하되, 수동 징병·수송·점령 병력에는 제한이 없습니다',
        ],
      },
      {
        heading: '📖 무로그인 「삼국 도감」 (15종 전리품 · 7종 업적 칭호) & 기기 백업',
        items: [
          '**전리품 15종 도감**: 여포·원술·장각·맹획·노식 및 10대 주요 군웅 격파·병합 즉시 고화질 유산 일러스트와 누적 획득 횟수(`획득 N회`)가 영구 기록됩니다 (미해금 항목은 실루엣 및 해금 조건 표시)',
          '**업적 칭호 7종**: `전광석화`(12턴 이내) · `무결점`(무실점 수성 통일) · `정면돌파`(화공 0회) · `화신`(화공 4회+) · `수집가`(전리품 15종 완성) · `금군격파`(`IF · 천하대란` 노식 토벌 통일) · `천하무쌍`(5개 전 시나리오 SS등급) 달성 시 즉시 해금됩니다',
          '**기기 이동용 도감 백업**: 도감 하단 `[도감 코드 복사]` / `[코드 불러오기]`로 PC와 모바일 간 수집 내역을 안전하게 이전할 수 있습니다',
        ],
      },
      {
        heading: '📜 천하통일 인증서 2.0 & 🏆 2026 연말 결산 · 2027 시즌 칭호 배지',
        items: [
          '**천하통일 인증서 2.0**: 해당 판에서 노획·계승한 **전리품 고화질 미니 아이콘**과 장착한 **업적 칭호 인장**이 통일 인증서 화면 및 저장용 PNG 이미지에 선명하게 각인됩니다',
          '**결산 직전 닉네임 자동 채움 & 칭호 장착**: 명예의 전당 등록 시 직전 닉네임이 자동 입력되며, 내 브라우저에서 실제 해금한 칭호 중 1개를 골라 장착할 수 있습니다',
          '**2026 아카이브 박제 & 2027 시즌 개막**: `[2026 연말 결산]` 요약 배너와 동일 닉네임 묶음(`외 N건 펼치기`)이 제공되며, 칭호 인장 배지는 **KST 2027년 1월 1일 00:00 개막하는 `[2027 시즌]` 기록에만** 깔끔하게 표시됩니다',
        ],
      },
    ],
    highlights: [
      '손책 [강습] 정복 성장(최대 +28%) & 파죽지세 무한 연격 · 손견 [맹호] · 원소 [명문] 밸런스 완성',
      '무로그인 영구 저장 「삼국 도감」 (15종 전리품 + 7종 업적 칭호 + 기기 이동용 백업 코드) 신설',
      '「천하통일 인증서 2.0」 소형 고화질 전리품 아이콘 & 칭호 인장 각인 업그레이드',
      '2026 명예의 전당 연말 결산 아카이브 · 직전 닉네임 자동 채움 · 2027 시즌 칭호 배지 연동',
    ],
  },
  {
    version: 'v2.4',
    date: '이전 업데이트',
    title: '15인 군웅 풀 보이스 & 유산 계승 · 밸런스 대개편',
    bannerImage: PROMO_V24_BANNER_URL,
    summary:
      '전 시나리오 15인 군웅 한국어 사극 육성 풀 보이스가 전면 탑재되고, 명예의 전당 공정 경쟁을 위한 원소·사마의·유물 밸런스 개편과 4대 역사 시나리오 「군웅 유산 계승」 및 15종 전용 이벤트 연출이 추가되었습니다.',
    previewPortraits: ['yuanshao', 'simayi', 'shu', 'yellow_turban', 'luzhi'],
    sections: [
      {
        heading: '🔊 전 시나리오 15인 군웅 육성 풀 보이스 패치',
        items: [
          '5개 시나리오 전 등장인물 **15인(플레이어블 군웅 14인 + 최종 보스 대장군 노식)** 한국어 사극 육성 보이스 전면 적용',
          '출정 로비 카드 `🔊` 음성 미리듣기, 출정·승전·화공·후퇴·돌발 보스 등장 및 **천하통일 엔딩 전용 선언 보이스(다시 듣기 지원)** 탑재',
        ],
      },
      {
        heading: '⚖️ 명예의 전당 공정 경쟁 & 군웅 밸런스 패치',
        items: [
          '**원소 `[명문]` 조정**: 매 턴 자동 충원을 `거점당 +6` → **`거점당 +5 (턴당 최대 +40 상한)`**으로 조정해 후반 턴 지연 병력 파밍을 통한 점수 독식 현상 해소',
          '**사마의 `[낭고]` 대공세 추가**: 2턴 연속 성지를 빼앗기지 않고 수성 시 **돌아오는 턴 기본 행동력 `3 AP` 대공세로 전환**되는 반격 기능 추가',
          '**유물 밸런스 정돈**: 황건적 `[태평요술서]`는 추가 징병 없이 **불리한 징병 페널티만 100% 해제**하도록 조정, 맹획 토벌 시 대화계 확정 외 **등갑 방어력 `+15%`** 일부 흡수 추가',
        ],
      },
      {
        heading: '🏆 군웅 유산 계승 & 전장 특별 이벤트 패치',
        items: [
          '**4대 역사 시나리오 「군웅 유산 계승」 도입**: 적 주요 군웅을 멸망시키면 역사 보물(`맹덕신서`·`목우유마`), 명분·문벌(`한실 정통 명분과 인덕`·`사세삼공의 문벌`), 정예 군세, 고유 병략 등 핵심 강점을 영구 계승 (재계승 지원)',
          '**15종 전용 그림 & 스토리 이벤트 모달**: 군웅·돌발 보스 토벌 즉시 수묵·채색 상징 일러스트와 재치 있는 멘트가 뜨는 전용 이벤트 팝업 추가',
          '**황건적 보상 공통화 & 노식 금군 귀순**: `190 반동탁 연합`·`IF · 천하대란` 공통 황건적 `[태평요술서]` 연동 및 `천하대란` 대장군 노식 격파 시 **아군 전 성지에 한실 정예 금군 `+15` 즉시 귀순** 이벤트 추가',
        ],
      },
    ],
    highlights: [
      '전 시나리오 15인(플레이어블 군웅 14인 + 대장군 노식) 한국어 육성 보이스 및 천하통일 선언 보이스 탑재',
      '원소 [명문] 거점당 +5(턴당 최대 +40 상한) 조정 · 사마의 [낭고] 2턴 무실점 수성 시 3 AP 대공세 추가',
      '황건적 [태평요술서] 징병 페널티 100% 해제 및 맹획 토벌 시 등갑 방어력 +15% 흡수 정돈',
      '4대 역사 시나리오 「군웅 유산 계승」, 15종 수묵·채색 이벤트 모달 및 노식 격파 시 한실 금군 +15 즉시 귀순 추가',
    ],
  },
  {
    version: 'v2.3',
    date: '이전 업데이트',
    title: '고난도 가상 시나리오 「IF · 천하대란」 & 대장군 노식 강림',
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

export function getSeenUpdateVersion(storage?: Pick<Storage, 'getItem'>): string | null {
  const targetStorage =
    storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!targetStorage) return null;
  try {
    return targetStorage.getItem(UPDATE_SEEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function hasUnreadUpdates(storage?: Pick<Storage, 'getItem'>): boolean {
  return getSeenUpdateVersion(storage) !== LATEST_UPDATE_VERSION;
}

export function markUpdatesSeen(storage?: Pick<Storage, 'setItem'>): void {
  const targetStorage =
    storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!targetStorage) return;
  try {
    targetStorage.setItem(UPDATE_SEEN_STORAGE_KEY, LATEST_UPDATE_VERSION);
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
    const raw = targetStorage.getItem(PROMO_V25_HIDE_UNTIL_KEY);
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
      targetStorage.setItem(PROMO_V25_HIDE_UNTIL_KEY, String(until));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }
  return until;
}
