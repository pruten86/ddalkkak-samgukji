import type { AmbushFactionId, FactionId, PlayableFactionId } from './types';

export type PortraitEmotion =
  | 'idle'
  | 'attack'
  | 'defend'
  | 'victory'
  | 'defeat'
  | 'fire'
  | 'appear';

export type LordReactionTrigger =
  | 'idle'
  | 'recruit'
  | 'attack_win'
  | 'attack_lose'
  | 'defend_win'
  | 'defend_lose'
  | 'fire'
  | 'lubu_spawn'
  | 'lubu_defeated';

export type SpritePortraitFactionId = Exclude<FactionId, 'neutral'>;
export type SealPortraitFactionId = SpritePortraitFactionId;

export const PORTRAIT_SHEET_URL = '/portraits-sheet.png';
export const PORTRAIT_SHEET_WIDTH = 1584;
export const PORTRAIT_SHEET_HEIGHT = 672;

export const LATE3K_PORTRAIT_SHEET_URL = '/portraits-late3k.png';
export const LATE3K_PORTRAIT_SHEET_WIDTH = 1024;
export const LATE3K_PORTRAIT_SHEET_HEIGHT = 1024;

export const LUZHI_PORTRAIT_URL = '/portrait-luzhi.png';
export const LUZHI_PORTRAIT_WIDTH = 512;
export const LUZHI_PORTRAIT_HEIGHT = 512;

export interface PortraitCropConfig {
  /** Source artwork path inside /public */
  imageUrl: string;
  /** Natural pixel width of the referenced sprite sheet */
  sheetWidth: number;
  /** Natural pixel height of the referenced sprite sheet */
  sheetHeight: number;
  /** Exact source center X in natural pixels (0..sheetWidth) */
  cx: number;
  /** Exact source center Y in natural pixels (0..sheetHeight) */
  cy: number;
  /** Square crop diameter in natural pixels mapped 1:1 to the circular avatar */
  cropSize: number;
  /** CSS background-position (% X, % Y) derived from cx/cy/cropSize */
  bgPosition: string;
  /** CSS background-size (width % relative to circular portrait container) */
  bgSize: string;
  /** Default border accent matching the faction */
  ringColor: string;
  /** Fallback parchment tone behind the cropped sprite */
  backdropColor: string;
  /** Ruler display name for accessibility & labels */
  rulerName: string;
}

export interface PortraitSealConfig {
  /** Traditional Hanja character stamped inside the circular seal (fallback) */
  hanja: string;
  /** Primary seal background color */
  bgColor: string;
  /** Deeper outer vignette tone for carved seal depth */
  darkColor: string;
  /** Outer ring accent color */
  ringColor: string;
  /** Ink/gold glyph color */
  glyphColor: string;
  /** Subtle inner seal stroke color */
  innerBorderColor: string;
  /** Ruler display name for accessibility & labels */
  rulerName: string;
}

function createSheetCrop(params: {
  imageUrl?: string;
  sheetWidth?: number;
  sheetHeight?: number;
  cx: number;
  cy: number;
  cropSize: number;
  ringColor: string;
  backdropColor: string;
  rulerName: string;
}): PortraitCropConfig {
  const {
    imageUrl = PORTRAIT_SHEET_URL,
    sheetWidth = PORTRAIT_SHEET_WIDTH,
    sheetHeight = PORTRAIT_SHEET_HEIGHT,
    cx,
    cy,
    cropSize,
    ringColor,
    backdropColor,
    rulerName,
  } = params;
  const posX = ((cx - cropSize / 2) / (sheetWidth - cropSize)) * 100;
  const posY = ((cy - cropSize / 2) / (sheetHeight - cropSize)) * 100;
  const sizeX = (sheetWidth / cropSize) * 100;

  return {
    imageUrl,
    sheetWidth,
    sheetHeight,
    cx,
    cy,
    cropSize,
    bgPosition: `${posX.toFixed(2)}% ${posY.toFixed(2)}%`,
    bgSize: `${sizeX.toFixed(1)}% auto`,
    ringColor,
    backdropColor,
    rulerName,
  };
}

/**
 * Portrait sheet crop coordinates:
 * - Main 5x2 sheet public/portraits-sheet.png (1584 x 672):
 *   Row 1 (L->R): wei, shu, wu, lubu, dongzhuo
 *   Row 2 (L->R): yuanshao, sunjian, sunce, yuanshu, yellow_turban
 * - Late Three Kingdoms 2x2 sheet public/portraits-late3k.png (1024 x 1024):
 *   Row 1 (L->R): zhugeliang, simayi
 *   Row 2 (L->R): luxun, menghuo
 */
export const PORTRAIT_CROPS: Record<SpritePortraitFactionId, PortraitCropConfig> = {
  wei: createSheetCrop({
    cx: 189,
    cy: 147.5,
    cropSize: 225,
    ringColor: '#255a8a',
    backdropColor: '#f3e5c8',
    rulerName: '조조',
  }),
  shu: createSheetCrop({
    cx: 484,
    cy: 146,
    cropSize: 220,
    ringColor: '#2e7d4f',
    backdropColor: '#f3e5c8',
    rulerName: '유비',
  }),
  wu: createSheetCrop({
    cx: 790,
    cy: 149,
    cropSize: 225,
    ringColor: '#b5382a',
    backdropColor: '#f3e5c8',
    rulerName: '손권',
  }),
  lubu: createSheetCrop({
    cx: 1094,
    cy: 155,
    cropSize: 255,
    ringColor: '#581c5c',
    backdropColor: '#f3e5c8',
    rulerName: '여포',
  }),
  dongzhuo: createSheetCrop({
    cx: 1403,
    cy: 165,
    cropSize: 230,
    ringColor: '#4a192c',
    backdropColor: '#f3e5c8',
    rulerName: '동탁',
  }),
  yuanshao: createSheetCrop({
    cx: 188,
    cy: 470,
    cropSize: 237.5,
    ringColor: '#137a63',
    backdropColor: '#f3e5c8',
    rulerName: '원소',
  }),
  sunjian: createSheetCrop({
    cx: 494,
    cy: 474,
    cropSize: 240,
    ringColor: '#c84b31',
    backdropColor: '#f3e5c8',
    rulerName: '손견',
  }),
  sunce: createSheetCrop({
    cx: 802.5,
    cy: 477.5,
    cropSize: 242.5,
    ringColor: '#d94826',
    backdropColor: '#f3e5c8',
    rulerName: '손책',
  }),
  yuanshu: createSheetCrop({
    cx: 1099,
    cy: 472.5,
    cropSize: 252.5,
    ringColor: '#7e2260',
    backdropColor: '#f3e5c8',
    rulerName: '원술',
  }),
  yellow_turban: createSheetCrop({
    cx: 1413,
    cy: 482.5,
    cropSize: 222.5,
    ringColor: '#8a5a00',
    backdropColor: '#f3e5c8',
    rulerName: '장각',
  }),
  zhugeliang: createSheetCrop({
    imageUrl: LATE3K_PORTRAIT_SHEET_URL,
    sheetWidth: LATE3K_PORTRAIT_SHEET_WIDTH,
    sheetHeight: LATE3K_PORTRAIT_SHEET_HEIGHT,
    cx: 254,
    cy: 196,
    cropSize: 356,
    ringColor: '#1e7a53',
    backdropColor: '#f3e5c8',
    rulerName: '제갈량',
  }),
  simayi: createSheetCrop({
    imageUrl: LATE3K_PORTRAIT_SHEET_URL,
    sheetWidth: LATE3K_PORTRAIT_SHEET_WIDTH,
    sheetHeight: LATE3K_PORTRAIT_SHEET_HEIGHT,
    cx: 780,
    cy: 204,
    cropSize: 352,
    ringColor: '#1d4f82',
    backdropColor: '#f3e5c8',
    rulerName: '사마의',
  }),
  luxun: createSheetCrop({
    imageUrl: LATE3K_PORTRAIT_SHEET_URL,
    sheetWidth: LATE3K_PORTRAIT_SHEET_WIDTH,
    sheetHeight: LATE3K_PORTRAIT_SHEET_HEIGHT,
    cx: 258,
    cy: 668,
    cropSize: 358,
    ringColor: '#c03221',
    backdropColor: '#f3e5c8',
    rulerName: '육손',
  }),
  menghuo: createSheetCrop({
    imageUrl: LATE3K_PORTRAIT_SHEET_URL,
    sheetWidth: LATE3K_PORTRAIT_SHEET_WIDTH,
    sheetHeight: LATE3K_PORTRAIT_SHEET_HEIGHT,
    cx: 772,
    cy: 674,
    cropSize: 336,
    ringColor: '#d46b08',
    backdropColor: '#f3e5c8',
    rulerName: '맹획',
  }),
  luzhi: createSheetCrop({
    imageUrl: LUZHI_PORTRAIT_URL,
    sheetWidth: LUZHI_PORTRAIT_WIDTH,
    sheetHeight: LUZHI_PORTRAIT_HEIGHT,
    cx: 266,
    cy: 226,
    cropSize: 420,
    ringColor: '#c27803',
    backdropColor: '#f4ebd4',
    rulerName: '노식',
  }),
};

/**
 * Antique Hanja seal-stamp fallback portraits used only if public/portraits-sheet.png fails to load.
 */
export const PORTRAIT_SEALS: Record<SealPortraitFactionId, PortraitSealConfig> = {
  wei: {
    hanja: '魏',
    bgColor: '#2d6aa1',
    darkColor: '#193e61',
    ringColor: '#255a8a',
    glyphColor: '#f2f7fc',
    innerBorderColor: 'rgba(235, 244, 255, 0.55)',
    rulerName: '조조',
  },
  shu: {
    hanja: '蜀',
    bgColor: '#36915c',
    darkColor: '#1f5737',
    ringColor: '#2e7d4f',
    glyphColor: '#f3fbf6',
    innerBorderColor: 'rgba(232, 252, 240, 0.55)',
    rulerName: '유비',
  },
  wu: {
    hanja: '吳',
    bgColor: '#c74334',
    darkColor: '#81251b',
    ringColor: '#b5382a',
    glyphColor: '#fff5f2',
    innerBorderColor: 'rgba(255, 234, 228, 0.58)',
    rulerName: '손권',
  },
  lubu: {
    hanja: '呂',
    bgColor: '#6f2475',
    darkColor: '#3a113d',
    ringColor: '#581c5c',
    glyphColor: '#fae8ff',
    innerBorderColor: 'rgba(244, 214, 252, 0.58)',
    rulerName: '여포',
  },
  dongzhuo: {
    hanja: '董',
    bgColor: '#5e2139',
    darkColor: '#310d1b',
    ringColor: '#4a192c',
    glyphColor: '#f8e6cb',
    innerBorderColor: 'rgba(248, 224, 186, 0.55)',
    rulerName: '동탁',
  },
  yuanshao: {
    hanja: '袁',
    bgColor: '#199478',
    darkColor: '#0c5242',
    ringColor: '#137a63',
    glyphColor: '#ecfdf8',
    innerBorderColor: 'rgba(218, 252, 243, 0.58)',
    rulerName: '원소',
  },
  sunjian: {
    hanja: '堅',
    bgColor: '#d4563a',
    darkColor: '#862d1a',
    ringColor: '#c84b31',
    glyphColor: '#fff5e6',
    innerBorderColor: 'rgba(255, 236, 214, 0.58)',
    rulerName: '손견',
  },
  sunce: {
    hanja: '策',
    bgColor: '#e25330',
    darkColor: '#912911',
    ringColor: '#d94826',
    glyphColor: '#fff6e8',
    innerBorderColor: 'rgba(255, 236, 212, 0.62)',
    rulerName: '손책',
  },
  yellow_turban: {
    hanja: '黃',
    bgColor: '#e0a400',
    darkColor: '#a67400',
    ringColor: '#8a5a00',
    glyphColor: '#2c1b00',
    innerBorderColor: 'rgba(44, 27, 0, 0.42)',
    rulerName: '장각',
  },
  yuanshu: {
    hanja: '術',
    bgColor: '#962b73',
    darkColor: '#52133e',
    ringColor: '#7e2260',
    glyphColor: '#fdf0f8',
    innerBorderColor: 'rgba(253, 224, 243, 0.58)',
    rulerName: '원술',
  },
  zhugeliang: {
    hanja: '亮',
    bgColor: '#259164',
    darkColor: '#135237',
    ringColor: '#1e7a53',
    glyphColor: '#f1fbf6',
    innerBorderColor: 'rgba(226, 250, 238, 0.58)',
    rulerName: '제갈량',
  },
  simayi: {
    hanja: '懿',
    bgColor: '#25629e',
    darkColor: '#123457',
    ringColor: '#1d4f82',
    glyphColor: '#eff6fc',
    innerBorderColor: 'rgba(224, 239, 255, 0.58)',
    rulerName: '사마의',
  },
  luxun: {
    hanja: '遜',
    bgColor: '#d43d2a',
    darkColor: '#821f13',
    ringColor: '#c03221',
    glyphColor: '#fff4f2',
    innerBorderColor: 'rgba(255, 232, 226, 0.58)',
    rulerName: '육손',
  },
  menghuo: {
    hanja: '獲',
    bgColor: '#e57b14',
    darkColor: '#8c4400',
    ringColor: '#d46b08',
    glyphColor: '#fff7eb',
    innerBorderColor: 'rgba(255, 238, 212, 0.6)',
    rulerName: '맹획',
  },
  luzhi: {
    hanja: '盧',
    bgColor: '#d97706',
    darkColor: '#78350f',
    ringColor: '#c27803',
    glyphColor: '#fef3c7',
    innerBorderColor: 'rgba(254, 240, 138, 0.72)',
    rulerName: '노식',
  },
};

export function isSpritePortraitFaction(faction: FactionId): faction is SpritePortraitFactionId {
  return faction !== 'neutral';
}

export function isSealPortraitFaction(faction: FactionId): faction is SealPortraitFactionId {
  return faction !== 'neutral';
}

export const EMOTION_BADGES: Record<PortraitEmotion, string | null> = {
  idle: null,
  attack: '⚔️',
  defend: '🛡️',
  victory: '✨',
  defeat: '💧',
  fire: '🔥',
  appear: '⚡',
};

export const EMOTION_LABELS: Record<PortraitEmotion, string> = {
  idle: '대기',
  attack: '돌진',
  defend: '수비',
  victory: '환호',
  defeat: '피해',
  fire: '화공',
  appear: '강림',
};

export const LORD_DIALOGUES: Record<PlayableFactionId, Record<LordReactionTrigger, string[]>> = {
  shu: {
    idle: [
      '인덕으로 백성의 마음을 모아 중원을 품으리라.',
      '성지를 선택해 징병하거나 인접 거점으로 진군하시오.',
      '대의가 우리와 함께하니 서두르지 말고 나아가세.',
    ],
    recruit: [
      '의로운 백성들이 스스로 깃발 아래 모여드는구나!',
      '인덕을 좇는 장병들이 구름처럼 몰려왔다!',
    ],
    attack_win: [
      '대의가 승리를 이끌었노라! 백성을 먼저 위로하라!',
      '쾌거로다! 천하통일이 한 걸음 가까워졌다!',
    ],
    attack_lose: [
      '아아… 군사를 수습해 다음 기회를 도모하세.',
      '적의 수비가 만만치 않구나. 잠시 숨을 고르세.',
    ],
    defend_win: [
      '성벽을 굳건히 지켜냈구나! 모두 수고가 많았소!',
      '적의 공세를 멋지게 물리쳤소! 기세를 지키세.',
    ],
    defend_lose: [
      '성지를 내주고 말았구나… 반드시 되찾으리라!',
      '물러난 땅은 더 큰 힘으로 수복하겠소.',
    ],
    fire: [
      '화공이 적중했구나! 적진이 불길에 휩싸였다!',
      '바람을 탄 불길이 적의 군세를 꺾어놓았다!',
    ],
    lubu_spawn: [
      '천하무쌍 여포가 나타났다! 성지 방비를 단단히 하라!',
    ],
    lubu_defeated: [
      '여포군을 마침내 평정했다! 이제 천하통일이 눈앞이다!',
    ],
  },
  wei: {
    idle: [
      '천하의 영웅은 오직 나뿐. 패도로 중원을 평정하리라.',
      '망설일 시간은 없다. 출격할 성지를 즉시 지목하라.',
      '가장 먼저 천하를 쥐는 자가 곧 대의다.',
    ],
    recruit: [
      '정예 병력이 속속 집결하는군. 진군 준비를 마쳐라!',
      '군세가 날로 강성해진다! 천하가 내 손안에 있구나.',
    ],
    attack_win: [
      '하하하! 내 패도를 막을 자가 누구인가!',
      '완벽한 승리다. 기세를 몰아 다음 성지로 진군하라!',
    ],
    attack_lose: [
      '칫, 잠시 물러날 뿐. 곧 두 배로 되갚아 주마.',
      '방심했군. 즉시 전열을 가다듬고 다시 밀어붙여라!',
    ],
    defend_win: [
      '겨우 이 정도로 내 성을 노렸더냐? 어리석군!',
      '적의 공세를 완벽히 분쇄했다! 반격을 준비하라!',
    ],
    defend_lose: [
      '감히 내 성을 빼앗다니… 곧바로 짓밟아 주마!',
      '잠시 빌려준 것뿐이다. 당장 되찾아 오겠다.',
    ],
    fire: [
      '화염으로 적의 사기를 꺾어라! 통쾌한 화공이로구나!',
      '불바다 속에서 적군이 무너지는 꼴이 가관이군!',
    ],
    lubu_spawn: [
      '후방에 반란군이 일어났군! 당장 짓밟아 평정하라!',
    ],
    lubu_defeated: [
      '반란 세력마저 내 발아래 무릎을 꿇었군! 이제 천하는 내 것이다!',
    ],
  },
  wu: {
    idle: [
      '강동의 철벽 수성으로 버티고, 화공으로 적의 기세를 꺾으리라.',
      '장강을 방패 삼아 굳건히 지키고 화공으로 승부를 가르자.',
      '성벽은 든든하니 화공으로 적진을 흔든 뒤 진군하라.',
    ],
    recruit: [
      '강동의 젊은 용사들이 기꺼이 창칼을 들었구나!',
      '병력이 든든히 보충되었다! 수성과 화공의 태세를 갖추라.',
    ],
    attack_win: [
      '강동의 기세를 보았느냐! 훌륭한 승전보로다!',
      '빈틈을 찔러 성문을 열었다! 이 기세로 중원을 장악하라!',
    ],
    attack_lose: [
      '쉽게 뚫리지 않는군… 화공으로 먼저 흔든 뒤 다시 노리자.',
      '손실이 크군. 철벽 수성으로 버티며 다음 기회를 도모하라.',
    ],
    defend_win: [
      '장강의 수성을 뚫을 수는 없다! 적의 공세를 완벽히 막아냈다!',
      '철벽 수비 성공이로구나! 이제 화공으로 되갚아 주마!',
    ],
    defend_lose: [
      '방어선이 뚫렸다니… 화공과 반격으로 반드시 되찾겠다!',
      '성지를 잃었군. 전열을 정비해 강동의 위용을 되찾으리라.',
    ],
    fire: [
      '적벽의 불꽃을 보라! 화공이 적진을 삼켰다!',
      '거센 화염이 적군을 불태웠다! 지금이 진군할 기회로다!',
    ],
    lubu_spawn: [
      '여포가 출몰했군! 강동의 수성으로 버티고 화공으로 병력을 꺾어라!',
    ],
    lubu_defeated: [
      '여포마저 쓰러뜨렸다! 강동의 수성과 지략이 천하를 울린다!',
    ],
  },
  dongzhuo: {
    idle: [
      '서량 철기가 가는 곳마다 성문이 열리고 약탈의 전리품이 쏟아지리라!',
      '징병에 얽매이지 마라. 적의 성지를 빼앗아 군세를 불려라!',
      '반동탁 연합이라니 가소롭구나. 낙양과 중원을 공포로 지배하마!',
    ],
    recruit: [
      '민심이 흉흉해도 서량의 위세 앞에 병사는 모이는 법이지!',
      '징집이 끝났다. 이제 적 성지를 쳐서 두 배로 뜯어내라!',
    ],
    attack_win: [
      '크하하하! 성지를 함락하고 병량과 장정을 모조리 거두어들였다!',
      '폭정의 위력을 보라! 점령한 성지의 병력이 즉각 불어났다!',
    ],
    attack_lose: [
      '네놈들이 감히 서량 철기를 막아내다니! 다음엔 불태워 버리겠다!',
      '후퇴하라! 전열을 정비해 더 잔혹하게 짓밟아 주마!',
    ],
    defend_win: [
      '서량군의 철갑을 뚫을 수 있을 줄 알았느냐! 가소롭군!',
      '적의 공세를 분쇄했다! 당장 역습으로 약탈을 시작하라!',
    ],
    defend_lose: [
      '내 성지를 빼앗다니… 그 대가는 피로 치르게 해주마!',
      '잠시 내어준 땅이다. 두 배의 군세로 되찾으리라!',
    ],
    fire: [
      '성채째 불태워라! 잿더미 위에 내 패권을 세우겠다!',
      '화염이 적진을 삼키는 광경이 참으로 통쾌하구나!',
    ],
    lubu_spawn: [
      '황건적 잔당이 감히 고개를 들었느냐! 모조리 쓸어버려라!',
    ],
    lubu_defeated: [
      '황건적의 난을 완전히 진압했다! 천하가 내 위세에 떨고 있다!',
    ],
  },
  yuanshao: {
    idle: [
      '사세삼공 명문의 위엄으로 천하 제후를 호령하리라.',
      '거점이 넓어질수록 매 턴 병력이 절로 불어나니, 판세를 넓혀라.',
      '하북의 대군을 정돈하여 중원의 패권을 쥐겠노라.',
    ],
    recruit: [
      '원씨 가문의 부름에 하북의 정예가 질서 정연하게 모였구나!',
      '군세가 더욱 웅장해졌다. 명문의 이름으로 진군하라!',
    ],
    attack_win: [
      '명문의 대군 앞에 성문이 열리는 것은 당연한 이치다!',
      '또 하나의 거점을 얻었구나! 다음 턴 보충 병력이 더 늘어나리라!',
    ],
    attack_lose: [
      '체면이 깎였구나… 병력을 아껴 다음 턴에 다시 압도하라.',
      '잠시 막혔을 뿐, 시간은 명문의 편이다.',
    ],
    defend_win: [
      '하북 정예의 수비를 뚫으려 들다니 무모하구나!',
      '성을 굳건히 지켜냈다. 이제 대군으로 반격하라!',
    ],
    defend_lose: [
      '거점을 잃다니 치욕이로다! 즉시 군사를 돌려 수복하라!',
      '빼앗긴 성지는 반드시 원씨의 깃발 아래 되돌려 놓겠다.',
    ],
    fire: [
      '화공으로 적의 기세를 꺾어놓았다! 이제 대군으로 밀어붙여라!',
      '불길이 적진을 어지럽혔으니 승기는 우리에게 기울었구나!',
    ],
    lubu_spawn: [
      '후방에서 반란이 일어났다! 하북의 위엄으로 속히 진압하라!',
    ],
    lubu_defeated: [
      '반란 무리를 말끔히 소탕했다! 명문의 천하통일이 머지않았다!',
    ],
  },
  sunjian: {
    idle: [
      '강동의 맹호가 앞장서노라! 단 한 명만 남기고 전군 돌격하라!',
      '잔류 병력에 얽매이지 말고 과감하게 전선을 뚫어라!',
      '반동탁 연합의 선봉은 이 손견이 맡겠다!',
    ],
    recruit: [
      '용맹한 장사 병사들이 맹호의 깃발 아래 모였구나!',
      '병력이 모였으니 지체 말고 적진을 향해 출진하자!',
    ],
    attack_win: [
      '맹호의 발톱을 보았느냐! 적진이 순식간에 무너졌다!',
      '단숨에 성문을 돌파했다! 이 기세로 낙양까지 밀고 가자!',
    ],
    attack_lose: [
      '놈들도 제법 버티는군! 다시 숨을 고르고 사납게 물어뜯으마!',
      '물러섬은 없다! 병력을 추슬러 곧바로 재공격하라!',
    ],
    defend_win: [
      '강동의 맹호는 수비에서도 물러서지 않는다!',
      '적의 공세를 보기 좋게 꺾었다! 즉시 반격의 북을 울려라!',
    ],
    defend_lose: [
      '성지를 내주고 말았군… 맹호의 분노로 반드시 되찾으리라!',
      '잠시 주춤했을 뿐이다. 더 사납게 되받아쳐 주마!',
    ],
    fire: [
      '화공으로 적의 방어선을 태웠다! 지금 당장 총공격하라!',
      '불길 너머로 적군이 흔들린다! 맹호처럼 덮쳐라!',
    ],
    lubu_spawn: [
      '황건적이 다시 궐기했구나! 내가 직접 선봉에서 베어 버리겠다!',
    ],
    lubu_defeated: [
      '황건적 대봉기를 완전히 잠재웠다! 천하에 맹호의 이름을 떨쳤노라!',
    ],
  },
  sunce: {
    idle: [
      '강동의 소패왕 손책이 나가신다! 번개 같은 강습으로 중원을 휩쓸어라!',
      '방어는 얇아도 상관없다. 적이 치기 전에 먼저 성문을 부숴라!',
      '동부 전선의 패권을 쥐고 서쪽 대륙까지 단숨에 질주하리라!',
    ],
    recruit: [
      '강동의 젊은 호걸들이 소패왕의 깃발 아래 구름처럼 몰려들었다!',
      '병력이 준비되었다! 지체 없이 강습을 개시하라!',
    ],
    attack_win: [
      '하하하! 소패왕의 창끝을 막을 성벽은 천하에 없다!',
      '압도적인 강습 승리다! 숨 돌릴 틈 없이 다음 성지로 몰아쳐라!',
    ],
    attack_lose: [
      '제법 단단한 성이로군! 하지만 소패왕은 두 번 물러서지 않는다!',
      '잠시 빗나갔을 뿐이다. 더 거센 기세로 뚫어 버리겠어!',
    ],
    defend_win: [
      '공격만 강한 줄 알았느냐? 수비에서도 결코 밀리지 않는다!',
      '적의 헛된 공세를 막아냈다! 이제 내 차례다!',
    ],
    defend_lose: [
      '수비가 뚫렸군… 당장 두 배 속도로 되찾고 적의 본진까지 짓밟겠다!',
      '방어에 얽매이지 마라! 더 강한 강습으로 되갚아 주마!',
    ],
    fire: [
      '화염으로 성문을 흔들었다! 소패왕의 강습을 이어가라!',
      '불길 속에 적의 전열이 무너졌다! 지금이 돌격할 때다!',
    ],
    lubu_spawn: [
      '원술 그자가 옥새를 들고 황제를 참칭했군! 당장 쳐들어가 옥새를 뺏어오마!',
    ],
    lubu_defeated: [
      '참칭 황제 원술을 완전히 격파했다! 이제 천하는 소패왕의 것이다!',
    ],
  },
  zhugeliang: {
    idle: [
      '기산으로 북벌의 깃발을 올리고, 보급과 기동으로 중원을 평정하리라.',
      '턴당 첫 수송은 행동력이 들지 않으니 전선으로 병력을 집중하시오.',
      '신묘한 계책과 치밀한 보급이 곧 천하통일의 길입니다.',
    ],
    recruit: [
      '한실 부흥의 대의를 받들어 정예병이 속속 집결했소.',
      '군량과 병력이 넉넉하니 이제 북벌의 묘수를 펼칠 때요.',
    ],
    attack_win: [
      '모든 것이 출사표의 계책대로 흘러갔소! 다음 요충지를 취하시오.',
      '지략으로 성문을 열었노라. 군율을 엄히 하고 전선을 다지시오.',
    ],
    attack_lose: [
      '잠시 수읽기가 어긋났군… 북벌 보급으로 전열을 재정비하겠소.',
      '서두를 것 없소. 병력을 한곳에 모아 다시 허를 찌르리다.',
    ],
    defend_win: [
      '팔진도의 수비를 어찌 뚫겠소? 적은 빈손으로 물러났소이다.',
      '견고한 방어선 앞에 적의 공세가 허무히 꺾였구려.',
    ],
    defend_lose: [
      '가정처럼 요충을 내주고 말았군… 즉시 반격해 수복하겠소!',
      '물러난 땅은 반드시 더 치밀한 계책으로 되찾아 오리다.',
    ],
    fire: [
      '바람과 불길이 계책대로 움직였소! 적진이 혼란에 빠졌구려.',
      '호로곡의 화염처럼 적의 군세를 단숨에 태워 버렸소!',
    ],
    lubu_spawn: [
      '남만왕 맹획이 등갑군을 이끌고 봉기했소! 등갑은 불에 약하니 화공으로 응징하시오!',
    ],
    lubu_defeated: [
      '칠종칠금 끝에 남만군을 완전히 평정했소! 이제 중원 통일에 매진합시다!',
    ],
  },
  simayi: {
    idle: [
      '낭고의 눈으로 기다리라. 버티고 또 버티는 자가 끝내 천하를 삼킨다.',
      '서두르는 자가 먼저 무너지는 법. 철벽 수비 뒤 승전으로 병력을 보전하라.',
      '제갈량과 육손이 제아무리 날뛰어도 최후의 승자는 나 사마의다.',
    ],
    recruit: [
      '조용히, 그러나 확실하게 대군이 모이고 있군. 때를 기다려라.',
      '정예 병력을 비축했다. 적의 숨통을 끊을 순간이 가까워진다.',
    ],
    attack_win: [
      '후후… 손실을 최소화하고 성지를 취했다. 완벽한 계산이로군.',
      '기다린 보람이 있군. 아군 병력을 온전히 남긴 깔끔한 승리다.',
    ],
    attack_lose: [
      '무리할 필요 없다. 물러나 성벽을 지키면 지치는 쪽은 저들이다.',
      '잠시 주춤했을 뿐… 다음 기회는 결코 놓치지 않으마.',
    ],
    defend_win: [
      '하하, 내 수비선을 뚫으려 들다니 어리석기 짝이 없군!',
      '천 리 성벽이 꿈쩍도 하지 않는다. 적의 기세가 꺾였군!',
    ],
    defend_lose: [
      '흥… 잠시 내어준 성지일 뿐. 두 배로 되돌려 받아주마.',
      '방심은 여기까지다. 냉정하게 전열을 수습해 반격하라.',
    ],
    fire: [
      '불길로 적의 예봉을 꺾어놓았다. 이제 천천히 숨통을 조여라.',
      '혼란에 빠진 적진이 가관이군. 계산대로다.',
    ],
    lubu_spawn: [
      '남만 등갑군이 후방을 쳤군… 화공으로 갑옷째 태워버려라!',
    ],
    lubu_defeated: [
      '남만군마저 정리되었다. 천하의 판세는 이미 내 손바닥 안이다.',
    ],
  },
  luxun: {
    idle: [
      '화계의 위력을 기억하는가. 불길로 성을 태운 뒤 단숨에 베어 넘기리라!',
      '먼저 화공으로 적진을 불태우고, 불타는 성지를 덮쳐 승부를 가르시오.',
      '붉은 깃발과 거센 화염으로 천하 삼분의 판도를 뒤집겠소.',
    ],
    recruit: [
      '강동의 정예가 집결했소! 화공과 맹공으로 전선을 돌파합시다.',
      '병력이 충원되었으니 이제 화계의 전법을 펼칠 차례요.',
    ],
    attack_win: [
      '불길에 흔들린 적진은 종잇장처럼 무너지는 법! 통쾌한 승리요!',
      '계책과 기동이 완벽히 맞물렸소! 이 기세로 중원을 장악합시다!',
    ],
    attack_lose: [
      '단단한 수비로군… 다음에는 반드시 화공으로 먼저 태운 뒤 들이치겠소.',
      '잠시 물러나 화공의 기회를 노립시다. 불길이 모든 것을 바꿀 것이오.',
    ],
    defend_win: [
      '강동의 방어선을 얕본 대가다! 적의 공세를 멋지게 막아냈소!',
      '수성에 성공했소! 이제 화계의 화염으로 되갚아 줄 차례요.',
    ],
    defend_lose: [
      '성지를 잃었소… 즉시 화공과 반격으로 되찾아 오겠소!',
      '물러선 자리에 반드시 불길을 안겨주고 수복하리다.',
    ],
    fire: [
      '화계의 대화염이 타오른다! 불길에 휩싸인 저 성지를 지금 바로 공격하시오!',
      '거센 불길이 적진을 집어삼켰소! 화공 성지 공격 +20%의 호기요!',
    ],
    lubu_spawn: [
      '남만왕 맹획의 등갑군이 나타났다! 불에 약한 등갑군에게 화계의 화공을 선사하라!',
    ],
    lubu_defeated: [
      '등갑군마저 재로 돌아갔다! 오나라 대도독의 이름을 천하에 새겼노라!',
    ],
  },
  lubu: {
    idle: [
      '적토마와 방천화극이 내 손에 있거늘, 감히 누가 앞을 막는가!',
      '징병에 얽매이지 마라. 천하무쌍의 무위로 적의 성문을 부숴라!',
      '다른 반란 군주들을 꺾고 유물과 비기를 모조리 내 손에 넣으마!',
    ],
    recruit: [
      '비장군의 이름 아래 맹장들이 모여들었구나! 곧장 출격하라!',
      '병력이 갖춰졌다. 적토마의 말발굽 아래 중원을 짓밟으리라!',
    ],
    attack_win: [
      '하하하! 천하무쌍 방천화극 앞에 설 자는 없다!',
      '단숨에 성문을 뚫었다! 다음 먹잇감을 찾아 진군하라!',
    ],
    attack_lose: [
      '제법 버티는군… 방천화극을 다시 쥐고 두 배로 짓밟아 주마!',
      '잠시 물러설 뿐, 이 여포가 두 번 패할 줄 알았더냐!',
    ],
    defend_win: [
      '감히 여포의 성을 노리다니 목숨이 아깝지 않은 모양이군!',
      '적의 공세를 단칼에 꺾었다! 즉시 역습을 준비하라!',
    ],
    defend_lose: [
      '내 성지를 빼앗다니… 적토마를 몰아 당장 되찾아 오겠다!',
      '잠시 방심했을 뿐이다. 피의 대가를 치르게 해주마!',
    ],
    fire: [
      '화염 속에 흩어지는 적진을 방천화극으로 베어 넘겨라!',
      '불길로 성벽을 흔들어 놓았다! 지금이 돌격할 때다!',
    ],
    lubu_spawn: [
      '한실 대장군 노식이 금군을 이끌고 친정했군! 정면으로 맞붙어 꺾어주마!',
    ],
    lubu_defeated: [
      '대한의 금군마저 내 방천화극 아래 쓰러졌다! 이제 천하는 내 것이다!',
    ],
  },
  yellow_turban: {
    idle: [
      '창천은 이미 죽었으니 황천이 서리라! 태평도의 물결로 천하를 덮어라!',
      '매 턴 모든 성지에 백성들이 스스로 모여드니, 넓게 퍼져 천하를 삼키자!',
      '노란 깃발이 닿는 곳마다 대한의 낡은 질서는 무너질 것이다!',
    ],
    recruit: [
      '태평도의 부름에 수만 의병이 구름처럼 몰려들었노라!',
      '억눌린 백성들이 모두 노란 두건을 두르고 일어섰다!',
    ],
    attack_win: [
      '황천의 뜻이 이루어졌노라! 또 하나의 성지가 태평도에 귀의했다!',
      '거대한 물결을 막을 성벽은 없다! 쉬지 말고 전진하라!',
    ],
    attack_lose: [
      '비록 잠시 꺾였으나, 태평도의 군세는 매 턴 다시 불어난다!',
      '병력을 다시 모아 끝없는 물결로 성문을 열어젖히리라!',
    ],
    defend_win: [
      '신도들의 굳건한 신념이 적의 공세를 물리쳤노라!',
      '황건의 깃발은 결코 꺾이지 않는다! 즉시 반격하라!',
    ],
    defend_lose: [
      '성지를 잃었으나 태평도의 불씨는 꺼지지 않는다! 반드시 되찾으리라!',
      '물러난 땅에 다시 노란 깃발을 꽂아 주겠다!',
    ],
    fire: [
      '하늘의 불길이 적진을 태워 황천의 위엄을 드러냈노라!',
      '화염에 흔들리는 적군을 태평도의 대군으로 덮쳐라!',
    ],
    lubu_spawn: [
      '대장군 노식이 관군을 이끌고 들이닥쳤다! 황건의 대군으로 포위하라!',
    ],
    lubu_defeated: [
      '한실 토벌군 노식을 마침내 격파했다! 이제 황천의 시대가 열렸노라!',
    ],
  },
  yuanshu: {
    idle: [
      '전국옥새가 내 손에 있노라! 천명을 받은 중나라의 위엄으로 천하를 평정하리라!',
      '옥새의 수호로 굳건히 버티며 매 턴 본진 병력을 불려 패권을 쥐어라!',
      '감히 황제의 앞길을 가로막는 무리는 모두 역적으로 다스리겠다!',
    ],
    recruit: [
      '짐의 칙령에 따라 장병들이 속속 집결하였구나!',
      '옥새의 위광 아래 군세가 날로 번성하는도다!',
    ],
    attack_win: [
      '당연한 결과다! 중나라 황제의 군대에 항거할 자가 누구냐!',
      '또 하나의 성지가 짐의 발아래 무릎을 꿇었구나!',
    ],
    attack_lose: [
      '무례한 놈들! 옥새의 위엄을 얕본 죄를 곧 묻겠다!',
      '잠시 물러나 본진의 병력을 불린 뒤 다시 짓밟아 주마!',
    ],
    defend_win: [
      '옥새가 수호하는 짐의 성벽을 어찌 감히 넘보느냐!',
      '어리석은 침공을 완벽히 물리쳤다! 당장 반격하라!',
    ],
    defend_lose: [
      '감히 짐의 영토를 건드리다니! 전군을 동원해 되찾아라!',
      '치욕이로다! 빼앗긴 성지를 즉시 수복하고 적의 목을 베어라!',
    ],
    fire: [
      '천자의 불길로 불충한 역적들을 재로 만들어라!',
      '화공으로 적의 방어선을 무너뜨렸다! 승기가 짐에게 기울었노라!',
    ],
    lubu_spawn: [
      '노식이 감히 황실을 사칭해 친정했군! 진짜 옥새의 주인이 누구인지 보여주마!',
    ],
    lubu_defeated: [
      '노식의 금군마저 짐의 발아래 엎드렸다! 이제 중나라가 천하를 다스리노라!',
    ],
  },
  menghuo: {
    idle: [
      '남만의 무적 등갑군 앞에 창칼은 통하지 않는다! 불길만 경계하며 밀고 나가라!',
      '철벽 같은 등갑 방어로 버티고 거센 역습으로 중원을 집어삼키자!',
      '중원의 놈들이 화공을 쓰기 전에 등갑군으로 단숨에 밟아 버리자!',
    ],
    recruit: [
      '남만의 용맹한 등갑 전사들이 함성을 지르며 모였다!',
      '무적 등갑군의 대열이 더욱 두터워졌구나! 앞으로 돌격하라!',
    ],
    attack_win: [
      '크하하하! 등갑군의 돌격을 막을 성문은 천하에 없다!',
      '남만의 힘을 보았느냐! 중원 땅을 전부 내 것으로 만들겠다!',
    ],
    attack_lose: [
      '제법 단단한 놈들이군! 하지만 등갑군은 몇 번이고 다시 일어선다!',
      '칠종칠금이라도 물러서지 않는다! 다시 쳐들어가 뚫어 버리자!',
    ],
    defend_win: [
      '하하하! 화살도 창칼도 등갑에는 흠집조차 못 낸다!',
      '철벽 등갑 수비 성공! 이제 남만군의 반격을 맛보여 주마!',
    ],
    defend_lose: [
      '성지를 내주다니 분하다! 등갑군을 재정비해 당장 되찾겠다!',
      '불길만 조심하면 질 리 없다! 곧바로 반격해 수복하리라!',
    ],
    fire: [
      '남만도 불을 다룰 줄 안다! 적진을 불태우고 등갑군으로 덮쳐라!',
      '화염에 흔들리는 적을 단숨에 짓밟아 버리자!',
    ],
    lubu_spawn: [
      '한실 대장군 노식이 화공까지 들고 나왔다! 등갑군, 속전속결로 격파하라!',
    ],
    lubu_defeated: [
      '대한의 금군마저 등갑군 앞에 무릎 꿇었다! 남만왕이 천하의 주인이다!',
    ],
  },
};

export const LUZHI_DIALOGUES = {
  appear: '역적 무리들아! 대한의 금군이 천자의 명을 받들어 친정하였다!',
  attack: '황실의 이름으로 역도를 토벌하라!',
  fire: '금군 화시(火矢) 일제 사격! 적진을 불태워라!',
  defend: '한실의 방진은 결코 무너지지 않는다!',
  unify: '모든 역도가 평정되었노라. 400년 대한의 황실이 다시 천하에 우뚝 섰도다!',
} as const;

export const AMBUSH_TAUNT_LINES: Record<
  AmbushFactionId,
  { againstPlayer: string; againstRival: string }
> = {
  lubu: {
    againstPlayer:
      '“하하하! 내 앞에서 천하를 논하느냐? 방천화극으로 네 성지를 짓밟아 주마!”',
    againstRival:
      '“하하하! 내 앞에서 천하를 논하느냐? 방천화극으로 네 성지를 짓밟아 주마!”',
  },
  yellow_turban: {
    againstPlayer:
      '“창천은 이미 죽었으니 황천이 서리라! 수만 황건의 물결로 네 성지를 삼키겠다!”',
    againstRival:
      '“창천은 이미 죽었으니 황천이 서리라! 수만 황건의 물결로 네 성지를 삼키겠다!”',
  },
  yuanshu: {
    againstPlayer:
      '“천명은 이미 나 원술에게 내렸다! 사방의 군웅들은 모두 신하를 칭하라!”',
    againstRival:
      '“천명은 이미 나 원술에게 내렸다! 사방의 군웅들은 모두 신하를 칭하라!”',
  },
  menghuo: {
    againstPlayer:
      '“크하하하! 남만의 무적 등갑군이 왔다! 창칼 따위론 우리 갑옷에 흠집도 못 낼걸!”',
    againstRival:
      '“크하하하! 남만의 무적 등갑군이 왔다! 창칼 따위론 우리 갑옷에 흠집도 못 낼걸!”',
  },
  luzhi: {
    againstPlayer: `“${LUZHI_DIALOGUES.appear}”`,
    againstRival: `“${LUZHI_DIALOGUES.appear}”`,
  },
};

export const LUBU_TAUNT_LINES = AMBUSH_TAUNT_LINES.lubu;

export function pickLordLine(
  faction: PlayableFactionId,
  trigger: LordReactionTrigger,
  seed?: number
): string {
  const lines = LORD_DIALOGUES[faction][trigger];
  if (!lines || lines.length === 0) return '';
  if (typeof seed === 'number') {
    return lines[Math.abs(seed) % lines.length];
  }
  return lines[Math.floor(Math.random() * lines.length)];
}
