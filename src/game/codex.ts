import { RELIC_DEFINITIONS, type RelicId } from './relics';
import { SCENARIO_ORDER } from './scenarios';
import type { ScenarioId, VictoryRank } from './types';

export const CODEX_STORAGE_KEY = 'ttalkkak_samgukji_codex_v1';
export const LAST_NICKNAME_STORAGE_KEY = 'ttalkkak_samgukji_last_nickname_v1';
export const EQUIPPED_TITLE_STORAGE_KEY = 'ttalkkak_samgukji_equipped_title_v1';

export type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

export const CODEX_RELIC_ORDER: readonly RelicId[] = [
  'lubu',
  'yuanshu',
  'yellow_turban',
  'menghuo',
  'luzhi',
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

export const RELIC_UNLOCK_CONDITIONS: Record<RelicId, string> = {
  lubu: '여포 격파 시 해금',
  yuanshu: '원술 격파 시 해금',
  yellow_turban: '장각(황건적) 격파 시 해금',
  menghuo: '맹획(남만군) 격파 시 해금',
  luzhi: '대장군 노식 격파 시 해금',
  yuanshao: '원소 격파 시 해금',
  dongzhuo: '동탁 격파 시 해금',
  sunjian: '손견 격파 시 해금',
  wei: '조조 격파 시 해금',
  sunce: '손책 격파 시 해금',
  shu: '유비 격파 시 해금',
  wu: '손권 격파 시 해금',
  zhugeliang: '제갈량 격파 시 해금',
  simayi: '사마의 격파 시 해금',
  luxun: '육손 격파 시 해금',
};

export type AchievementTitleId =
  | 'blitz'
  | 'flawless'
  | 'frontal'
  | 'fire_god'
  | 'collector'
  | 'imperial_breaker'
  | 'peerless';

export type AchievementTitleLabel =
  | '전광석화'
  | '무결점'
  | '정면돌파'
  | '화신'
  | '수집가'
  | '금군격파'
  | '천하무쌍';

export interface AchievementTitleDef {
  id: AchievementTitleId;
  label: AchievementTitleLabel;
  condition: string;
  sealBg: string;
  sealBorder: string;
  sealText: string;
}

export const ACHIEVEMENT_TITLE_ORDER: readonly AchievementTitleId[] = [
  'blitz',
  'flawless',
  'frontal',
  'fire_god',
  'collector',
  'imperial_breaker',
  'peerless',
] as const;

export const ACHIEVEMENT_TITLES: Record<AchievementTitleId, AchievementTitleDef> = {
  blitz: {
    id: 'blitz',
    label: '전광석화',
    condition: '12턴 이내 천하통일 달성',
    sealBg: '#7c2d12',
    sealBorder: '#f59e0b',
    sealText: '#fef3c7',
  },
  flawless: {
    id: 'flawless',
    label: '무결점',
    condition: '단 한 번도 아군 성지를 빼앗기지 않고 천하통일',
    sealBg: '#1e3a5f',
    sealBorder: '#93c5fd',
    sealText: '#eff6ff',
  },
  frontal: {
    id: 'frontal',
    label: '정면돌파',
    condition: '화공을 한 번도 쓰지 않고 천하통일',
    sealBg: '#3f2e1d',
    sealBorder: '#d6b370',
    sealText: '#fdf6e3',
  },
  fire_god: {
    id: 'fire_god',
    label: '화신',
    condition: '한 판에서 화공 4회 이상 적중 후 천하통일',
    sealBg: '#991b1b',
    sealBorder: '#fb923c',
    sealText: '#fff7ed',
  },
  collector: {
    id: 'collector',
    label: '수집가',
    condition: '전리품 15종 도감 전체 해금 시 자동 달성',
    sealBg: '#6b4e16',
    sealBorder: '#fde047',
    sealText: '#fefce8',
  },
  imperial_breaker: {
    id: 'imperial_breaker',
    label: '금군격파',
    condition: 'IF · 천하대란 시나리오에서 노식 토벌 및 천하통일',
    sealBg: '#581c87',
    sealBorder: '#e9d5ff',
    sealText: '#faf5ff',
  },
  peerless: {
    id: 'peerless',
    label: '천하무쌍',
    condition: '5개 전 시나리오 SS등급 달성 시 자동 달성',
    sealBg: '#881337',
    sealBorder: '#fde047',
    sealText: '#fef08a',
  },
};

export interface CodexState {
  relicCounts: Partial<Record<RelicId, number>>;
  unlockedTitles: AchievementTitleId[];
  ssScenarios: ScenarioId[];
  updatedAt: number;
}

function resolveStorage(storage?: StorageLike): StorageLike | undefined {
  if (storage) return storage;
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return undefined;
}

export function createEmptyCodexState(): CodexState {
  return {
    relicCounts: {},
    unlockedTitles: [],
    ssScenarios: [],
    updatedAt: 0,
  };
}

export function getAchievementTitleByLabelOrId(
  raw: string | null | undefined
): AchievementTitleDef | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed in ACHIEVEMENT_TITLES) {
    return ACHIEVEMENT_TITLES[trimmed as AchievementTitleId];
  }
  for (const id of ACHIEVEMENT_TITLE_ORDER) {
    if (ACHIEVEMENT_TITLES[id].label === trimmed) {
      return ACHIEVEMENT_TITLES[id];
    }
  }
  return null;
}

export function normalizeTitleBadgeLabel(
  raw: string | null | undefined
): AchievementTitleLabel | null {
  const def = getAchievementTitleByLabelOrId(raw);
  return def ? def.label : null;
}

function applyAutoDerivedTitles(state: CodexState): {
  state: CodexState;
  autoAdded: AchievementTitleId[];
} {
  const titleSet = new Set<AchievementTitleId>(state.unlockedTitles);
  const autoAdded: AchievementTitleId[] = [];

  const allRelicsUnlocked = CODEX_RELIC_ORDER.every(
    (id) => (state.relicCounts[id] ?? 0) >= 1
  );
  if (allRelicsUnlocked && !titleSet.has('collector')) {
    titleSet.add('collector');
    autoAdded.push('collector');
  }

  const ssSet = new Set<ScenarioId>(state.ssScenarios);
  const allScenariosSS = SCENARIO_ORDER.every((sid) => ssSet.has(sid));
  if (allScenariosSS && !titleSet.has('peerless')) {
    titleSet.add('peerless');
    autoAdded.push('peerless');
  }

  const orderedTitles = ACHIEVEMENT_TITLE_ORDER.filter((id) => titleSet.has(id));
  const orderedScenarios = SCENARIO_ORDER.filter((sid) => ssSet.has(sid));

  return {
    state: {
      ...state,
      unlockedTitles: orderedTitles,
      ssScenarios: orderedScenarios,
    },
    autoAdded,
  };
}

export function sanitizeCodexState(raw: unknown): CodexState {
  if (!raw || typeof raw !== 'object') {
    return createEmptyCodexState();
  }
  const obj = raw as Record<string, unknown>;
  const relicCounts: Partial<Record<RelicId, number>> = {};
  if (obj.relicCounts && typeof obj.relicCounts === 'object') {
    const rawCounts = obj.relicCounts as Record<string, unknown>;
    for (const id of CODEX_RELIC_ORDER) {
      const val = Number(rawCounts[id]);
      if (Number.isFinite(val) && val > 0) {
        relicCounts[id] = Math.min(65535, Math.floor(val));
      }
    }
  }

  const unlockedTitles: AchievementTitleId[] = [];
  if (Array.isArray(obj.unlockedTitles)) {
    for (const item of obj.unlockedTitles) {
      if (typeof item === 'string' && item in ACHIEVEMENT_TITLES) {
        const tid = item as AchievementTitleId;
        if (!unlockedTitles.includes(tid)) {
          unlockedTitles.push(tid);
        }
      }
    }
  }

  const ssScenarios: ScenarioId[] = [];
  if (Array.isArray(obj.ssScenarios)) {
    for (const item of obj.ssScenarios) {
      if (
        typeof item === 'string' &&
        (SCENARIO_ORDER as readonly string[]).includes(item)
      ) {
        const sid = item as ScenarioId;
        if (!ssScenarios.includes(sid)) {
          ssScenarios.push(sid);
        }
      }
    }
  }

  const updatedAt =
    typeof obj.updatedAt === 'number' && Number.isFinite(obj.updatedAt)
      ? Math.floor(obj.updatedAt)
      : 0;

  return applyAutoDerivedTitles({
    relicCounts,
    unlockedTitles,
    ssScenarios,
    updatedAt,
  }).state;
}

export function loadCodexState(storage?: StorageLike): CodexState {
  const target = resolveStorage(storage);
  if (!target) return createEmptyCodexState();
  try {
    const raw = target.getItem(CODEX_STORAGE_KEY);
    if (!raw) return createEmptyCodexState();
    return sanitizeCodexState(JSON.parse(raw));
  } catch {
    return createEmptyCodexState();
  }
}

export function saveCodexState(state: CodexState, storage?: StorageLike): CodexState {
  const normalized = sanitizeCodexState({
    ...state,
    updatedAt: state.updatedAt || Date.now(),
  });
  const target = resolveStorage(storage);
  if (target) {
    try {
      target.setItem(CODEX_STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // Ignore storage quota issues gracefully
    }
  }
  return normalized;
}

export function getUnlockedRelicCount(state: CodexState): number {
  return CODEX_RELIC_ORDER.filter((id) => (state.relicCounts[id] ?? 0) >= 1).length;
}

export function recordRelicsUnlocked(
  relicIds: readonly RelicId[],
  storage?: StorageLike
): {
  state: CodexState;
  newlyUnlockedRelics: RelicId[];
  newlyUnlockedTitles: AchievementTitleId[];
} {
  const current = loadCodexState(storage);
  if (relicIds.length === 0) {
    return {
      state: current,
      newlyUnlockedRelics: [],
      newlyUnlockedTitles: [],
    };
  }

  const nextCounts: Partial<Record<RelicId, number>> = { ...current.relicCounts };
  const newlyUnlockedRelics: RelicId[] = [];
  const prevTitleSet = new Set<AchievementTitleId>(current.unlockedTitles);

  for (const id of relicIds) {
    if (!(id in RELIC_DEFINITIONS)) continue;
    const prev = nextCounts[id] ?? 0;
    if (prev === 0 && !newlyUnlockedRelics.includes(id)) {
      newlyUnlockedRelics.push(id);
    }
    nextCounts[id] = Math.min(65535, prev + 1);
  }

  const derived = applyAutoDerivedTitles({
    ...current,
    relicCounts: nextCounts,
    updatedAt: Date.now(),
  });
  const saved = saveCodexState(derived.state, storage);
  const newlyUnlockedTitles = saved.unlockedTitles.filter((t) => !prevTitleSet.has(t));

  return {
    state: saved,
    newlyUnlockedRelics,
    newlyUnlockedTitles,
  };
}

export interface VictoryAchievementInput {
  scenarioId: ScenarioId;
  turn: number;
  rank: VictoryRank;
  firesUsed: number;
  citiesLost: number;
  lubuDefeated: boolean;
}

export function evaluateMatchVictoryTitles(
  input: VictoryAchievementInput
): AchievementTitleId[] {
  const earned: AchievementTitleId[] = [];
  if (input.turn <= 12) {
    earned.push('blitz');
  }
  if (input.citiesLost <= 0) {
    earned.push('flawless');
  }
  if (input.firesUsed === 0) {
    earned.push('frontal');
  }
  if (input.firesUsed >= 4) {
    earned.push('fire_god');
  }
  if (input.scenarioId === 'if_chaos' && input.lubuDefeated) {
    earned.push('imperial_breaker');
  }
  return earned;
}

export function recordVictoryAchievements(
  input: VictoryAchievementInput,
  storage?: StorageLike
): {
  state: CodexState;
  matchEarnedTitles: AchievementTitleId[];
  newlyUnlockedTitles: AchievementTitleId[];
} {
  const current = loadCodexState(storage);
  const prevTitleSet = new Set<AchievementTitleId>(current.unlockedTitles);
  const matchDirect = evaluateMatchVictoryTitles(input);

  const nextTitles = new Set<AchievementTitleId>(current.unlockedTitles);
  for (const tid of matchDirect) {
    nextTitles.add(tid);
  }

  const nextSsScenarios = new Set<ScenarioId>(current.ssScenarios);
  if (input.rank === 'SS' || input.turn <= 15) {
    nextSsScenarios.add(input.scenarioId);
  }

  const derived = applyAutoDerivedTitles({
    ...current,
    unlockedTitles: Array.from(nextTitles),
    ssScenarios: Array.from(nextSsScenarios),
    updatedAt: Date.now(),
  });
  const saved = saveCodexState(derived.state, storage);
  const newlyUnlockedTitles = saved.unlockedTitles.filter((t) => !prevTitleSet.has(t));
  const matchEarnedSet = new Set<AchievementTitleId>([
    ...matchDirect,
    ...newlyUnlockedTitles,
  ]);
  const matchEarnedTitles = ACHIEVEMENT_TITLE_ORDER.filter((id) =>
    matchEarnedSet.has(id)
  );

  return {
    state: saved,
    matchEarnedTitles,
    newlyUnlockedTitles,
  };
}

// --- Backup Code (Compact Base64URL + 32-bit Salted Checksum) ---

const BACKUP_CODE_PREFIX = 'TK25-';
const BACKUP_PAYLOAD_VERSION = 1;
const BACKUP_CHECKSUM_SALT = 'ttalkkak3k_v25_codex_seal';

function computeSaltedChecksum(payload: string): string {
  const input = `${BACKUP_CHECKSUM_SALT}:${payload}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const combined = ((h1 >>> 0) ^ ((h2 >>> 0) << 1)) >>> 0;
  return combined.toString(36).toUpperCase().padStart(7, '0').slice(0, 7);
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 =
    typeof btoa === 'function'
      ? btoa(binary)
      : Buffer.from(bytes).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(b64url: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]+$/.test(b64url)) return null;
  const padded = b64url
    .replace(/-/g, '+')
    .replace(/_/g, '/')
    .padEnd(Math.ceil(b64url.length / 4) * 4, '=');
  try {
    if (typeof atob === 'function') {
      const binary = atob(padded);
      const out = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        out[i] = binary.charCodeAt(i);
      }
      return out;
    }
    return new Uint8Array(Buffer.from(padded, 'base64'));
  } catch {
    return null;
  }
}

/**
 * Packs 15 relic counts (uint16 big-endian each = 30 bytes),
 * 7 achievement title bits (1 byte), and 5 SS scenario bits (1 byte)
 * into a 33-byte binary frame -> compact Base64URL string + checksum.
 */
export function encodeCodexBackupCode(state: CodexState): string {
  const clean = sanitizeCodexState(state);
  const bytes = new Uint8Array(33);
  bytes[0] = BACKUP_PAYLOAD_VERSION;

  CODEX_RELIC_ORDER.forEach((relicId, idx) => {
    const count = Math.max(0, Math.min(65535, Math.floor(clean.relicCounts[relicId] ?? 0)));
    const offset = 1 + idx * 2;
    bytes[offset] = (count >> 8) & 0xff;
    bytes[offset + 1] = count & 0xff;
  });

  let titleMask = 0;
  ACHIEVEMENT_TITLE_ORDER.forEach((tid, idx) => {
    if (clean.unlockedTitles.includes(tid)) {
      titleMask |= 1 << idx;
    }
  });
  bytes[31] = titleMask & 0xff;

  let ssMask = 0;
  SCENARIO_ORDER.forEach((sid, idx) => {
    if (clean.ssScenarios.includes(sid)) {
      ssMask |= 1 << idx;
    }
  });
  bytes[32] = ssMask & 0xff;

  const payload = bytesToBase64Url(bytes);
  const checksum = computeSaltedChecksum(payload);
  return `${BACKUP_CODE_PREFIX}${payload}-${checksum}`;
}

export function decodeCodexBackupCode(
  rawCode: string
): { ok: true; state: CodexState } | { ok: false; error: string } {
  if (typeof rawCode !== 'string') {
    return { ok: false, error: '도감 코드를 입력해 주세요.' };
  }
  const trimmed = rawCode.trim();
  if (!trimmed) {
    return { ok: false, error: '도감 코드를 입력해 주세요.' };
  }
  if (!trimmed.startsWith(BACKUP_CODE_PREFIX)) {
    return { ok: false, error: '유효하지 않은 도감 코드 형식입니다.' };
  }
  const body = trimmed.slice(BACKUP_CODE_PREFIX.length);
  const lastDash = body.lastIndexOf('-');
  if (lastDash <= 0) {
    return { ok: false, error: '유효하지 않은 도감 코드 형식입니다.' };
  }
  const payload = body.slice(0, lastDash);
  const providedChecksum = body.slice(lastDash + 1).toUpperCase();
  const expectedChecksum = computeSaltedChecksum(payload);
  if (providedChecksum !== expectedChecksum) {
    return { ok: false, error: '변조되었거나 손상된 도감 코드입니다.' };
  }

  const bytes = base64UrlToBytes(payload);
  if (!bytes || bytes.length !== 33 || bytes[0] !== BACKUP_PAYLOAD_VERSION) {
    return { ok: false, error: '지원되지 않거나 손상된 도감 데이터입니다.' };
  }

  const relicCounts: Partial<Record<RelicId, number>> = {};
  CODEX_RELIC_ORDER.forEach((relicId, idx) => {
    const offset = 1 + idx * 2;
    const count = ((bytes[offset] << 8) | bytes[offset + 1]) >>> 0;
    if (count > 0) {
      relicCounts[relicId] = count;
    }
  });

  const titleMask = bytes[31];
  const unlockedTitles: AchievementTitleId[] = [];
  ACHIEVEMENT_TITLE_ORDER.forEach((tid, idx) => {
    if ((titleMask & (1 << idx)) !== 0) {
      unlockedTitles.push(tid);
    }
  });

  const ssMask = bytes[32];
  const ssScenarios: ScenarioId[] = [];
  SCENARIO_ORDER.forEach((sid, idx) => {
    if ((ssMask & (1 << idx)) !== 0) {
      ssScenarios.push(sid);
    }
  });

  return {
    ok: true,
    state: sanitizeCodexState({
      relicCounts,
      unlockedTitles,
      ssScenarios,
      updatedAt: Date.now(),
    }),
  };
}

export function importCodexBackupCode(
  rawCode: string,
  mode: 'merge' | 'replace' = 'merge',
  storage?: StorageLike
): { ok: true; state: CodexState } | { ok: false; error: string } {
  const decoded = decodeCodexBackupCode(rawCode);
  if (!decoded.ok) return decoded;

  if (mode === 'replace') {
    const saved = saveCodexState(decoded.state, storage);
    return { ok: true, state: saved };
  }

  const existing = loadCodexState(storage);
  const mergedRelicCounts: Partial<Record<RelicId, number>> = {
    ...existing.relicCounts,
  };
  for (const relicId of CODEX_RELIC_ORDER) {
    const a = existing.relicCounts[relicId] ?? 0;
    const b = decoded.state.relicCounts[relicId] ?? 0;
    const maxCount = Math.max(a, b);
    if (maxCount > 0) {
      mergedRelicCounts[relicId] = maxCount;
    }
  }

  const mergedTitles = Array.from(
    new Set<AchievementTitleId>([
      ...existing.unlockedTitles,
      ...decoded.state.unlockedTitles,
    ])
  );
  const mergedSs = Array.from(
    new Set<ScenarioId>([...existing.ssScenarios, ...decoded.state.ssScenarios])
  );

  const saved = saveCodexState(
    {
      relicCounts: mergedRelicCounts,
      unlockedTitles: mergedTitles,
      ssScenarios: mergedSs,
      updatedAt: Date.now(),
    },
    storage
  );
  return { ok: true, state: saved };
}

// --- Last Registered Nickname & Equipped Achievement Title Helpers ---

export function getLastHofNickname(storage?: StorageLike): string {
  const target = resolveStorage(storage);
  if (!target) return '';
  try {
    const raw = target.getItem(LAST_NICKNAME_STORAGE_KEY);
    if (!raw) return '';
    return raw.trim().slice(0, 12);
  } catch {
    return '';
  }
}

export function saveLastHofNickname(nickname: string, storage?: StorageLike): void {
  const trimmed = nickname.trim().slice(0, 12);
  if (!trimmed) return;
  const target = resolveStorage(storage);
  if (!target) return;
  try {
    target.setItem(LAST_NICKNAME_STORAGE_KEY, trimmed);
  } catch {
    // Ignore storage quota errors
  }
}

export function getEquippedTitleId(storage?: StorageLike): AchievementTitleId | null {
  const target = resolveStorage(storage);
  if (!target) return null;
  try {
    const raw = target.getItem(EQUIPPED_TITLE_STORAGE_KEY);
    if (!raw || !(raw in ACHIEVEMENT_TITLES)) return null;
    const tid = raw as AchievementTitleId;
    const codex = loadCodexState(target);
    return codex.unlockedTitles.includes(tid) ? tid : null;
  } catch {
    return null;
  }
}

export function saveEquippedTitleId(
  titleId: AchievementTitleId | null,
  storage?: StorageLike
): AchievementTitleId | null {
  const target = resolveStorage(storage);
  if (!target) return null;
  try {
    if (!titleId) {
      target.setItem(EQUIPPED_TITLE_STORAGE_KEY, '');
      return null;
    }
    const codex = loadCodexState(target);
    if (!codex.unlockedTitles.includes(titleId)) {
      return null;
    }
    target.setItem(EQUIPPED_TITLE_STORAGE_KEY, titleId);
    return titleId;
  } catch {
    return null;
  }
}
