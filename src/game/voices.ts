import { getScenarioConfig } from './scenarios';
import { sound } from './sound';
import type { FactionId, ScenarioId } from './types';

export type VoiceEvent =
  | 'start'
  | 'victory'
  | 'fire'
  | 'defeat'
  | 'appear'
  | 'attack'
  | 'defend'
  | 'unify';

export type VoicedFactionId = Exclude<FactionId, 'neutral'>;

/** 전체 군웅 기본 육성 재생 배속 (음정 유지 preservesPitch 적용) */
export const VOICE_PLAYBACK_RATE = 1.25;

/** 천하통일 결산 전용 육성 재생 배속 (엔딩의 여운과 위엄 유지, preservesPitch 적용) */
export const UNIFY_VOICE_PLAYBACK_RATE = 1.15;

/** 세력별 재생 배속 보정 (차분한 군웅 +0.05 -> 1.30x, 사전 atempo 마스터링된 육손 -0.20 -> 1.05x) */
export const FACTION_SPEED_OFFSET: Partial<Record<VoicedFactionId, number>> = {
  zhugeliang: 0.05,
  simayi: 0.05,
  yuanshao: 0.05,
  yellow_turban: 0.05,
  luzhi: 0.05,
  luxun: -0.2,
};

/** 신규 교체된 보이스 파일의 브라우저 캐시 무효화 쿼리 버전 */
export const VOICE_ASSET_CACHE_TAG: Partial<Record<VoicedFactionId, string>> = {
  luxun: '241',
};

export function getVoiceAssetUrl(baseKey: string, ext: 'mp3' | 'wav' = 'mp3'): string {
  const matchedFaction = (Object.keys(VOICE_ASSET_CACHE_TAG) as VoicedFactionId[]).find((fid) =>
    baseKey.startsWith(`${fid}_`)
  );
  const tag = matchedFaction ? VOICE_ASSET_CACHE_TAG[matchedFaction] : undefined;
  return tag ? `/voices/${baseKey}.${ext}?v=${tag}` : `/voices/${baseKey}.${ext}`;
}

/** 타격음 직후 보이스 발동 기본 딜레이 (ms) */
export const DEFAULT_VOICE_DELAY_MS = 15;

/** 출정 시작 및 돌발/최종 보스 강림 시 보이스 발동 딜레이 (ms) */
export const DRAMATIC_VOICE_DELAY_MS = 20;

/** 천하통일 / 한실 평정 결산 모달 진입 시 보이스 발동 딜레이 (ms) */
export const UNIFY_VOICE_DELAY_MS = 200;

export function getVoicePlaybackRate(factionId: string, event?: VoiceEvent): number {
  if (event === 'unify') {
    return factionId === 'luxun' ? 1.0 : UNIFY_VOICE_PLAYBACK_RATE;
  }
  const offset = (FACTION_SPEED_OFFSET as Record<string, number | undefined>)[factionId] ?? 0;
  return Math.round((VOICE_PLAYBACK_RATE + offset) * 100) / 100;
}

/**
 * 15인 군웅(플레이어블 14인 + 돌발 보스 4인 + 최종 보스 대장군 노식) 실제 녹음 원문 대사 사전 (총 79개)
 * 육성 재생 시 말풍선(LordStatusBar), 전투 컷인(BattleCutIn), 돌발 출현 모달(EventModal), 천하통일 결산(SettlementModal) 텍스트와 1:1 동기화됩니다.
 */
export const VOICE_LINES: Record<VoicedFactionId, Partial<Record<VoiceEvent, string>>> = {
  wei: {
    start: '천하의 영웅은 오직 나뿐. 패도로 중원을 평정하리라.',
    victory: '하하하! 내 패도를 막을 자가 누구인가!',
    fire: '화염으로 적의 사기를 꺾어라! 통쾌한 화공이로구나!',
    defeat: '칫, 잠시 물러날 뿐. 곧 두 배로 되갚아 주마.',
    unify: '난세는 끝났다. 이제 내 패도 아래 천하가 하나로 숨 쉬리라!',
  },
  shu: {
    start: '인덕으로 백성의 마음을 모아 중원을 품으리라.',
    victory: '대의가 승리를 이끌었노라! 백성을 먼저 위로하라!',
    fire: '화공이 적중했구나! 적진이 불길에 휩싸였다!',
    defeat: '아아… 군사를 수습해 다음 기회를 도모하세.',
    unify: '드디어 전란이 그쳤구나. 인덕으로 온 천하 백성과 태평성대를 열리라!',
  },
  wu: {
    start: '장강을 방패 삼아 굳건히 지키고 화공으로 승부를 가르자.',
    victory: '강동의 기세를 보았느냐! 훌륭한 승전보로다!',
    fire: '적벽의 불꽃을 보라! 화공이 적진을 삼켰다!',
    defeat: '손실이 크군. 철벽 수성으로 버티며 다음 기회를 도모하라.',
    unify: '부친과 형님의 뜻이 마침내 이루어졌다! 강동의 깃발이 온 천하를 덮었노라!',
  },
  lubu: {
    appear: '하하하! 내 앞에서 천하를 논하느냐? 방천화극으로 네 성지를 짓밟아 주마!',
    start: '적토마와 방천화극이 내 손에 있거늘, 감히 누가 앞을 막는가!',
    victory: '하하하! 천하무쌍 방천화극 앞에 설 자는 없다!',
    fire: '화염 속에 흩어지는 적진을 방천화극으로 베어 넘겨라!',
    defeat: '잠시 물러설 뿐, 이 여포가 두 번 패할 줄 알았더냐!',
    unify: '하하하하! 보았느냐! 내 방천화극 앞에 온 천하가 무릎을 꿇었다!',
  },
  dongzhuo: {
    start: '반동탁 연합이라니 가소롭구나. 낙양과 중원을 공포로 지배하마!',
    victory: '크하하하! 성지를 함락하고 병량과 장정을 모조리 거두어들였다!',
    fire: '성채째 불태워라! 잿더미 위에 내 패권을 세우겠다!',
    defeat: '후퇴하라! 전열을 정비해 더 잔혹하게 짓밟아 주마!',
    unify: '크하하하하! 천하의 모든 성지와 부귀영화가 이제 이 동탁의 것이다!',
  },
  yuanshao: {
    start: '사세삼공 명문의 위엄으로 천하 제후를 호령하리라.',
    victory: '명문의 대군 앞에 성문이 열리는 것은 당연한 이치다!',
    fire: '화공으로 적의 기세를 꺾어놓았다! 이제 대군으로 밀어붙여라!',
    defeat: '잠시 막혔을 뿐, 시간은 명문의 편이다.',
    unify: '사세삼공 명문의 이름으로 명하노니, 온 천하는 새 황실의 질서를 따르라!',
  },
  sunjian: {
    start: '반동탁 연합의 선봉은 이 손견이 맡겠다!',
    victory: '맹호의 발톱을 보았느냐! 적진이 순식간에 무너졌다!',
    fire: '불길 너머로 적군이 흔들린다! 맹호처럼 덮쳐라!',
    defeat: '물러섬은 없다! 병력을 추슬러 곧바로 재공격하라!',
    unify: '강동의 맹호가 끝내 중원을 제패했다! 이제 이 검으로 천하의 평화를 지키리라!',
  },
  yellow_turban: {
    appear: '창천은 이미 죽었으니 황천이 서리라! 수만 황건의 물결로 네 성지를 삼키겠다!',
    start: '창천은 이미 죽었으니 황천이 서리라! 태평도의 물결로 천하를 덮어라!',
    victory: '황천의 뜻이 이루어졌노라! 또 하나의 성지가 태평도에 귀의했다!',
    fire: '하늘의 불길이 적진을 태워 황천의 위엄을 드러냈노라!',
    defeat: '병력을 다시 모아 끝없는 물결로 성문을 열어젖히리라!',
    unify: '보라, 황천의 새 세상이 열렸노라! 온 천하가 마침내 태평도의 품에 안겼다!',
  },
  sunce: {
    start: '강동의 소패왕 손책이 나가신다! 번개 같은 강습으로 중원을 휩쓸어라!',
    victory: '하하하! 소패왕의 창끝을 막을 성벽은 천하에 없다!',
    fire: '불길 속에 적의 전열이 무너졌다! 지금이 돌격할 때다!',
    defeat: '잠시 빗나갔을 뿐이다. 더 거센 기세로 뚫어 버리겠어!',
    unify: '하하! 강동의 소패왕이 마침내 천하의 주인이 되었다! 새로운 시대를 열어젖혀라!',
  },
  yuanshu: {
    appear: '천명은 이미 나 원술에게 내렸다! 사방의 군웅들은 모두 신하를 칭하라!',
    start: '전국옥새가 내 손에 있노라! 천명을 받은 중나라의 위엄으로 천하를 평정하리라!',
    victory: '당연한 결과다! 중나라 황제의 군대에 항거할 자가 누구냐!',
    fire: '천자의 불길로 불충한 역적들을 재로 만들어라!',
    defeat: '무례한 놈들! 옥새의 위엄을 얕본 죄를 곧 묻겠다!',
    unify: '전국옥새의 천명이 증명되었노라! 만백성은 중나라 황제 앞에 엎드려 만세를 외쳐라!',
  },
  zhugeliang: {
    start: '기산으로 북벌의 깃발을 올리고, 보급과 기동으로 중원을 평정하리라.',
    victory: '모든 것이 출사표의 계책대로 흘러갔소! 다음 요충지를 취하시오.',
    fire: '호로곡의 화염처럼 적의 군세를 단숨에 태워 버렸소!',
    defeat: '서두를 것 없소. 병력을 한곳에 모아 다시 허를 찌르리다.',
    unify: '선제께 올린 출사표의 서원이 마침내 이루어졌소. 이제 천하에 태평의 봄이 오리다.',
  },
  simayi: {
    start: '낭고의 눈으로 기다리라. 버티고 또 버티는 자가 끝내 천하를 삼킨다.',
    victory: '후후… 손실을 최소화하고 성지를 취했다. 완벽한 계산이로군.',
    fire: '혼란에 빠진 적진이 가관이군. 계산대로다.',
    defeat: '잠시 주춤했을 뿐… 다음 기회는 결코 놓치지 않으마.',
    unify: '흐… 영웅들은 모두 쓰러지고, 끝까지 버틴 내가 마침내 천하를 거두었군.',
  },
  luxun: {
    start: '화계의 위력을 기억하는가. 불길로 성을 태운 뒤 단숨에 베어 넘기리라!',
    victory: '불길에 흔들린 적진은 종잇장처럼 무너지는 법! 통쾌한 승리요!',
    fire: '화계의 대화염이 타오른다! 불길에 휩싸인 저 성지를 지금 바로 공격하시오!',
    defeat: '잠시 물러나 화공의 기회를 노립시다. 불길이 모든 것을 바꿀 것이오.',
    unify: '불길로 난세를 태워 마침내 천하를 하나로 묶었소. 이제 백성이 평안을 누릴 것이오.',
  },
  menghuo: {
    appear: '크하하하! 남만의 무적 등갑군이 왔다! 창칼 따위론 우리 갑옷에 흠집도 못 낼걸!',
    start: '철벽 같은 등갑 방어로 버티고 거센 역습으로 중원을 집어삼키자!',
    victory: '크하하하! 등갑군의 돌격을 막을 성문은 천하에 없다!',
    fire: '남만도 불을 다룰 줄 안다! 적진을 불태우고 등갑군으로 덮쳐라!',
    defeat: '칠종칠금이라도 물러서지 않는다! 다시 쳐들어가 뚫어 버리자!',
    unify: '크하하하하! 남만의 대왕이 중원 천하까지 모두 평정했다! 오늘 밤 크게 잔치를 벌여라!',
  },
  luzhi: {
    appear: '역적 무리들아! 대한의 금군이 천자의 명을 받들어 친정하였다!',
    attack: '황실의 이름으로 역도를 토벌하라!',
    fire: '금군 화시(火矢) 일제 사격! 적진을 불태워라!',
    defend: '한실의 방진은 결코 무너지지 않는다!',
    unify: '모든 역도가 평정되었노라. 400년 대한의 황실이 다시 천하에 우뚝 섰도다!',
  },
};

export function getVoiceLine(factionId: FactionId, event: VoiceEvent): string | undefined {
  if (factionId === 'neutral') return undefined;
  return VOICE_LINES[factionId]?.[event];
}

interface AudioLike {
  src: string;
  volume: number;
  currentTime: number;
  preload: string;
  playbackRate?: number;
  defaultPlaybackRate?: number;
  preservesPitch?: boolean;
  mozPreservesPitch?: boolean;
  webkitPreservesPitch?: boolean;
  onloadedmetadata?: (() => void) | null;
  onplay?: (() => void) | null;
  onerror: (() => void) | null;
  onended: (() => void) | null;
  play(): Promise<void> | void;
  pause(): void;
}

type AudioConstructorLike = new (src?: string) => AudioLike;

function resolveAudioConstructor(): AudioConstructorLike | null {
  if (typeof window !== 'undefined') {
    const winAudio = (window as unknown as { Audio?: AudioConstructorLike }).Audio;
    if (typeof winAudio === 'function') return winAudio;
  }
  if (typeof globalThis !== 'undefined') {
    const globalAudio = (globalThis as unknown as { Audio?: AudioConstructorLike }).Audio;
    if (typeof globalAudio === 'function') return globalAudio;
  }
  return null;
}

function applyPitchPreservingRate(audio: AudioLike, targetRate: number): void {
  try {
    audio.preservesPitch = true;
    audio.mozPreservesPitch = true;
    audio.webkitPreservesPitch = true;
    audio.defaultPlaybackRate = targetRate;
    audio.playbackRate = targetRate;
  } catch {
    // Ignore read-only media property errors in legacy/mock environments
  }
}

let pendingTimer: ReturnType<typeof setTimeout> | null = null;
let activeAudio: AudioLike | null = null;
let playbackGeneration = 0;

const preloadedKeys = new Set<string>();
const preloadedElements: AudioLike[] = [];

/**
 * 예약된 보이스 타이머와 현재 재생 중인 육성 오디오를 즉시 중단합니다.
 */
export function stopVoice(): void {
  playbackGeneration += 1;
  if (pendingTimer !== null) {
    clearTimeout(pendingTimer);
    pendingTimer = null;
  }
  if (activeAudio !== null) {
    const audioToStop = activeAudio;
    activeAudio = null;
    try {
      audioToStop.onerror = null;
      audioToStop.onended = null;
      audioToStop.onloadedmetadata = null;
      audioToStop.onplay = null;
      audioToStop.pause();
      audioToStop.currentTime = 0;
    } catch {
      // Ignore media element reset errors on unsupported environments
    }
  }
}

// 음소거 전환 시 진행 중인 보이스 및 예약 타이머 즉시 중단
sound.onMuteChange((muted) => {
  if (muted) {
    stopVoice();
  }
});

function startAudioPlayback(baseKey: string, targetRate: number, gen: number): void {
  if (gen !== playbackGeneration || sound.isMuted()) return;
  const AudioCtor = resolveAudioConstructor();
  if (!AudioCtor) return;

  try {
    const mp3Audio = new AudioCtor(getVoiceAssetUrl(baseKey, 'mp3'));
    mp3Audio.volume = 1.0;
    applyPitchPreservingRate(mp3Audio, targetRate);
    mp3Audio.onloadedmetadata = () => {
      if (activeAudio === mp3Audio) applyPitchPreservingRate(mp3Audio, targetRate);
    };
    mp3Audio.onplay = () => {
      if (activeAudio === mp3Audio) applyPitchPreservingRate(mp3Audio, targetRate);
    };
    activeAudio = mp3Audio;

    let triedWavFallback = false;
    const tryWavFallback = () => {
      if (triedWavFallback || gen !== playbackGeneration || sound.isMuted()) return;
      triedWavFallback = true;
      try {
        mp3Audio.onerror = null;
        mp3Audio.onended = null;
        mp3Audio.onloadedmetadata = null;
        mp3Audio.onplay = null;
        const wavAudio = new AudioCtor(getVoiceAssetUrl(baseKey, 'wav'));
        wavAudio.volume = 1.0;
        applyPitchPreservingRate(wavAudio, targetRate);
        wavAudio.onloadedmetadata = () => {
          if (activeAudio === wavAudio) applyPitchPreservingRate(wavAudio, targetRate);
        };
        wavAudio.onplay = () => {
          if (activeAudio === wavAudio) applyPitchPreservingRate(wavAudio, targetRate);
        };
        wavAudio.onerror = () => {
          if (activeAudio === wavAudio) {
            activeAudio = null;
          }
        };
        wavAudio.onended = () => {
          if (activeAudio === wavAudio) {
            activeAudio = null;
          }
        };
        activeAudio = wavAudio;
        const wavPlay = wavAudio.play();
        applyPitchPreservingRate(wavAudio, targetRate);
        if (wavPlay && typeof wavPlay.then === 'function') {
          void wavPlay
            .then(() => {
              if (activeAudio === wavAudio) applyPitchPreservingRate(wavAudio, targetRate);
            })
            .catch(() => {
              if (activeAudio === wavAudio) {
                activeAudio = null;
              }
            });
        }
      } catch {
        if (activeAudio === mp3Audio) {
          activeAudio = null;
        }
      }
    };

    mp3Audio.onerror = () => {
      tryWavFallback();
    };
    mp3Audio.onended = () => {
      if (activeAudio === mp3Audio) {
        activeAudio = null;
      }
    };

    const playResult = mp3Audio.play();
    applyPitchPreservingRate(mp3Audio, targetRate);
    if (playResult && typeof playResult.then === 'function') {
      void playResult
        .then(() => {
          if (activeAudio === mp3Audio) applyPitchPreservingRate(mp3Audio, targetRate);
        })
        .catch((err: unknown) => {
          const errName = (err as { name?: string } | null)?.name;
          if (errName === 'AbortError' || errName === 'NotAllowedError') {
            if (activeAudio === mp3Audio) {
              activeAudio = null;
            }
            return;
          }
          tryWavFallback();
        });
    }
  } catch {
    activeAudio = null;
  }
}

/**
 * 단일 채널 하이라이트 군웅 육성 재생기
 * - 음소거 시 재생하지 않음
 * - 새 육성 호출 시 이전 예약 타이머/진행 중 육성을 즉시 중단하여 겹침 방지
 * - 음정 유지(preservesPitch) 고속 배속(기본 1.25x, 느긋한 군웅 1.30x) 적용
 * - .mp3 우선 재생 및 실패 시 .wav 폴백, 파일 부재 시 무음 안전 처리
 */
export function playVoice(
  factionId: string,
  event: VoiceEvent,
  delayMs = DEFAULT_VOICE_DELAY_MS
): void {
  if (!factionId || factionId === 'neutral' || sound.isMuted()) return;

  stopVoice();
  const gen = ++playbackGeneration;
  const baseKey = `${factionId}_${event}`;
  const targetRate = getVoicePlaybackRate(factionId, event);

  if (delayMs <= 0) {
    startAudioPlayback(baseKey, targetRate, gen);
    return;
  }

  pendingTimer = setTimeout(() => {
    pendingTimer = null;
    startAudioPlayback(baseKey, targetRate, gen);
  }, delayMs);
}

/**
 * 시나리오별 경량 프리로드:
 * - 출정 로비 진입/탭 전환 시: 해당 시나리오 플레이어블 군웅(3~4인)의 출정('start') 보이스만 우선 프리로드
 * - 전장 진입 시(playerFaction 전달): 플레이어가 선택한 군웅의 전투·통일 보이스(victory/fire/defeat/unify) + 시나리오 보스 보이스만 프리로드
 * (AI 군웅의 미사용 전투 보이스는 로드하지 않아 모바일 데이터와 브라우저 동시 연결 풀을 절약)
 */
export function preloadScenarioVoices(
  scenarioId: ScenarioId,
  playerFaction?: FactionId
): void {
  const AudioCtor = resolveAudioConstructor();
  if (!AudioCtor) return;

  const scenario = getScenarioConfig(scenarioId);
  const keysToPreload: string[] = [];

  if (!playerFaction || playerFaction === 'neutral') {
    for (const major of scenario.majorFactions) {
      keysToPreload.push(`${major}_start`);
    }
  } else {
    keysToPreload.push(
      `${playerFaction}_start`,
      `${playerFaction}_victory`,
      `${playerFaction}_fire`,
      `${playerFaction}_defeat`,
      `${playerFaction}_unify`
    );
    const ambush = scenario.ambushFaction;
    if (ambush === 'luzhi') {
      keysToPreload.push(
        'luzhi_appear',
        'luzhi_attack',
        'luzhi_fire',
        'luzhi_defend',
        'luzhi_unify'
      );
    } else {
      keysToPreload.push(`${ambush}_appear`);
    }
  }

  for (const key of keysToPreload) {
    if (preloadedKeys.has(key)) continue;
    preloadedKeys.add(key);
    try {
      const audio = new AudioCtor(getVoiceAssetUrl(key, 'mp3'));
      audio.preload = 'auto';
      audio.onerror = () => {
        // Silently ignore missing optional voice assets during preload
      };
      preloadedElements.push(audio);
      if (preloadedElements.length > 24) {
        preloadedElements.shift();
      }
    } catch {
      // Ignore preload errors in restricted browsers
    }
  }
}

/** 유닛 테스트 전용 내부 상태 초기화 */
export function resetVoicesForTest(): void {
  stopVoice();
  preloadedKeys.clear();
  preloadedElements.length = 0;
}
