import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  normalizeTitleBadgeLabel,
  saveLastHofNickname,
  type AchievementTitleLabel,
} from '../game/codex';
import { ALL_PLAYABLE_FACTIONS, FACTIONS, getHallOfFameFactionLabel } from '../game/data';
import { DEFAULT_SCENARIO_ID, normalizeScenarioId } from '../game/scenarios';
import type { PlayableFactionId, ScenarioId, VictoryRank } from '../game/types';

export { getHallOfFameFactionLabel };

export type HallOfFameSeasonId = 'archive_2026' | 'season_2027';

export interface HallOfFameEntry {
  id: string;
  scenario_id: ScenarioId;
  nickname: string;
  faction: PlayableFactionId;
  rank: VictoryRank;
  turns: number;
  lubu_defeated: boolean;
  score: number;
  created_at?: string | null;
  title_badge?: AchievementTitleLabel | null;
}

export interface NewHallOfFameRecord {
  scenario_id: ScenarioId;
  nickname: string;
  faction: PlayableFactionId;
  rank: VictoryRank;
  turns: number;
  lubu_defeated: boolean;
  score: number;
  title_badge?: string | null;
}

const LOCAL_STORAGE_KEY = 'ttalkkak_samgukji_hall_of_fame_v1';
const LOCAL_BADGE_MAP_KEY = 'ttalkkak_samgukji_hof_badges_v1';
const MAX_HALL_OF_FAME_ROWS = 50;
const MAX_FETCH_HALL_OF_FAME_ROWS = 500;
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

const VALID_VICTORY_RANKS = new Set<VictoryRank>(['SS', 'S', 'A', 'B', 'C', 'D', 'E']);
const VALID_PLAYABLE_FACTIONS = new Set<PlayableFactionId>(ALL_PLAYABLE_FACTIONS);

/**
 * Parses an ISO-8601 or PostgreSQL timestamp string into epoch milliseconds.
 * Safely returns `null` for null, empty, or invalid timestamps.
 */
export function parseHallOfFameTimestampMs(isoString?: string | null): number | null {
  if (typeof isoString !== 'string') return null;
  const trimmed = isoString.trim();
  if (!trimmed) return null;

  let normalizedInput = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(trimmed)
    ? trimmed.replace(' ', 'T')
    : trimmed;
  normalizedInput = normalizedInput.replace(/([+-]\d{2})$/, '$1:00');

  const ms = new Date(normalizedInput).getTime();
  return Number.isNaN(ms) ? null : ms;
}

/**
 * Determines the Korea Standard Time (Asia/Seoul, UTC+9) calendar year for a Hall of Fame timestamp.
 * Legacy rows with missing/invalid `created_at` belong to the `2026` archive.
 */
export function getHallOfFameKstYear(isoString?: string | null): number {
  const ms = parseHallOfFameTimestampMs(isoString);
  if (ms === null) return 2026;
  return new Date(ms + KST_OFFSET_MS).getUTCFullYear();
}

/**
 * Classifies a Hall of Fame entry into `'archive_2026'` (through KST 2026-12-31 23:59:59.999)
 * or `'season_2027'` (from KST 2027-01-01 00:00:00.000 onward).
 */
export function getEntrySeasonId(entry: Pick<HallOfFameEntry, 'created_at'>): HallOfFameSeasonId {
  return getHallOfFameKstYear(entry.created_at) <= 2026 ? 'archive_2026' : 'season_2027';
}

/**
 * Returns the default active Hall of Fame season tab based on current KST time:
 * - Through KST 2026-12-31 23:59:59.999 -> `'archive_2026'`
 * - From KST 2027-01-01 00:00:00.000 onward -> `'season_2027'` (auto-switches without redeployment)
 */
export function getDefaultHallOfFameSeason(nowMs: number = Date.now()): HallOfFameSeasonId {
  const kstYear = new Date(nowMs + KST_OFFSET_MS).getUTCFullYear();
  return kstYear >= 2027 ? 'season_2027' : 'archive_2026';
}

export function filterHallOfFameBySeason(
  entries: HallOfFameEntry[],
  season: HallOfFameSeasonId
): HallOfFameEntry[] {
  return entries.filter((entry) => getEntrySeasonId(entry) === season);
}

/**
 * Returns the validated 2~4 char achievement title badge ONLY for `2027 시즌` records.
 * `2026 연말 결산` (`archive_2026`) records strictly preserve their original badge-free format.
 */
export function resolveSeasonTitleBadge(
  entry: Pick<HallOfFameEntry, 'created_at' | 'title_badge'>,
  activeSeason?: HallOfFameSeasonId
): AchievementTitleLabel | null {
  if (activeSeason === 'archive_2026') return null;
  if (getEntrySeasonId(entry) !== 'season_2027') return null;
  return normalizeTitleBadgeLabel(entry.title_badge);
}

/**
 * Formats an ISO / UTC timestamp into Korea Standard Time (Asia/Seoul) date only:
 * `YYYY.MM.DD` (2-digit zero padding for month and day).
 * Safely returns `""` for null, empty, or invalid timestamps.
 */
export function formatHallOfFameDateTime(isoString?: string | null): string {
  const ms = parseHallOfFameTimestampMs(isoString);
  if (ms === null) return '';
  const date = new Date(ms);

  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Seoul',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const parts = formatter.formatToParts(date);
    const getPart = (type: Intl.DateTimeFormatPartTypes) =>
      parts.find((p) => p.type === type)?.value ?? '';

    const year = getPart('year');
    const month = getPart('month').padStart(2, '0');
    const day = getPart('day').padStart(2, '0');

    if (!year || !month || !day) return '';
    return `${year}.${month}.${day}`;
  } catch {
    // Fallback fixed UTC+9 calculation (Asia/Seoul has no DST)
    const kst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
    const year = kst.getUTCFullYear();
    const month = String(kst.getUTCMonth() + 1).padStart(2, '0');
    const day = String(kst.getUTCDate()).padStart(2, '0');
    return `${year}.${month}.${day}`;
  }
}

export function normalizeSupabaseUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim().replace(/^['"]+|['"]+$/g, '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return '';
    }
    if (!parsed.hostname) {
      return '';
    }
    return parsed.origin;
  } catch {
    return '';
  }
}

function createSafeSupabaseClient(): SupabaseClient | null {
  try {
    const env = (import.meta as { env?: Record<string, unknown> }).env;
    const supabaseUrl = normalizeSupabaseUrl(env?.VITE_SUPABASE_URL);
    const rawKey = env?.VITE_SUPABASE_ANON_KEY;
    const supabaseAnonKey =
      typeof rawKey === 'string' ? rawKey.trim().replace(/^['"]+|['"]+$/g, '').trim() : '';

    if (
      !supabaseUrl ||
      !supabaseAnonKey ||
      supabaseUrl.includes('your-project.supabase.co') ||
      supabaseAnonKey === 'YOUR_SUPABASE_ANON_KEY'
    ) {
      return null;
    }

    return createClient(supabaseUrl, supabaseAnonKey);
  } catch {
    return null;
  }
}

export const supabase: SupabaseClient | null = createSafeSupabaseClient();
export const isSupabaseConfigured = Boolean(supabase);

function getSortableTimestamp(iso?: string | null): number {
  const ms = parseHallOfFameTimestampMs(iso);
  return ms === null ? Number.POSITIVE_INFINITY : ms;
}

function compareHallOfFamePriority(a: HallOfFameEntry, b: HallOfFameEntry): number {
  if (b.score !== a.score) return b.score - a.score;
  if (a.turns !== b.turns) return a.turns - b.turns;
  return getSortableTimestamp(a.created_at) - getSortableTimestamp(b.created_at);
}

export function sortHallOfFameEntries(
  entries: HallOfFameEntry[],
  maxRows: number = MAX_HALL_OF_FAME_ROWS
): HallOfFameEntry[] {
  return [...entries].sort(compareHallOfFamePriority).slice(0, maxRows);
}

export function normalizeNicknameKey(nickname: string): string {
  return nickname.replace(/\s+/g, '');
}

export interface GroupedHallOfFameEntry {
  key: string;
  representative: HallOfFameEntry;
  extraEntries: HallOfFameEntry[];
  totalCount: number;
}

/**
 * Groups sorted Hall of Fame entries by whitespace-stripped nickname so each user occupies
 * only 1 ranked slot with their highest-scoring representative record, while retaining their
 * remaining N records in `extraEntries` for expandable accordion display.
 */
export function groupHallOfFameEntriesByNickname(
  entries: HallOfFameEntry[],
  maxRanked: number = MAX_HALL_OF_FAME_ROWS
): GroupedHallOfFameEntry[] {
  const sorted = [...entries].sort(compareHallOfFamePriority);
  const groups: GroupedHallOfFameEntry[] = [];
  const byKey = new Map<string, GroupedHallOfFameEntry>();

  for (const entry of sorted) {
    const key = normalizeNicknameKey(entry.nickname) || entry.id;
    const existing = byKey.get(key);
    if (!existing) {
      const created: GroupedHallOfFameEntry = {
        key,
        representative: entry,
        extraEntries: [],
        totalCount: 1,
      };
      byKey.set(key, created);
      groups.push(created);
    } else {
      existing.extraEntries.push(entry);
      existing.totalCount += 1;
    }
  }

  return groups.slice(0, maxRanked);
}

export interface Archive2026Summary {
  totalUnifications: number;
  topLord: {
    nickname: string;
    score: number;
    turns: number;
    faction: PlayableFactionId;
    scenario_id: ScenarioId;
  } | null;
  topFactions: Array<{
    faction: PlayableFactionId;
    rulerName: string;
    count: number;
  }>;
}

/**
 * Computes the 2026 Year-End Settlement Banner summary across all 2026 archive entries:
 * - Total 2026 unification count
 * - Highest-scoring 2026 lord
 * - Top 3 most-unified warlords in 2026
 */
export function computeArchive2026Summary(entries: HallOfFameEntry[]): Archive2026Summary {
  const archiveEntries = filterHallOfFameBySeason(entries, 'archive_2026');
  if (archiveEntries.length === 0) {
    return {
      totalUnifications: 0,
      topLord: null,
      topFactions: [],
    };
  }

  const sorted = [...archiveEntries].sort(compareHallOfFamePriority);
  const best = sorted[0];

  const countsByFaction = new Map<PlayableFactionId, number>();
  for (const item of archiveEntries) {
    countsByFaction.set(item.faction, (countsByFaction.get(item.faction) ?? 0) + 1);
  }

  const topFactions = [...countsByFaction.entries()]
    .map(([faction, count]) => ({
      faction,
      rulerName: FACTIONS[faction]?.ruler ?? faction,
      count,
    }))
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return ALL_PLAYABLE_FACTIONS.indexOf(a.faction) - ALL_PLAYABLE_FACTIONS.indexOf(b.faction);
    })
    .slice(0, 3);

  return {
    totalUnifications: archiveEntries.length,
    topLord: {
      nickname: best.nickname,
      score: best.score,
      turns: best.turns,
      faction: best.faction,
      scenario_id: best.scenario_id,
    },
    topFactions,
  };
}

function readLocalEntries(): HallOfFameEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return (parsed as Record<string, unknown>[]).map(normalizeHallOfFameRow);
  } catch {
    return [];
  }
}

function writeLocalEntries(entries: HallOfFameEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function readLocalBadgeMap(): Record<string, AchievementTitleLabel> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_BADGE_MAP_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const out: Record<string, AchievementTitleLabel> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      const normalized = normalizeTitleBadgeLabel(typeof v === 'string' ? v : null);
      if (k && normalized) {
        out[k] = normalized;
      }
    }
    return out;
  } catch {
    return {};
  }
}

function saveLocalBadgeForEntryId(entryId: string, badge: AchievementTitleLabel): void {
  if (!entryId || typeof window === 'undefined') return;
  try {
    const current = readLocalBadgeMap();
    current[entryId] = badge;
    window.localStorage.setItem(LOCAL_BADGE_MAP_KEY, JSON.stringify(current));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export interface HallOfFameInsertPayload {
  nickname: string;
  faction: PlayableFactionId;
  turns: number;
  rank_grade: VictoryRank;
  score: number;
  lubu_defeated: boolean;
  scenario_id: ScenarioId;
  title_badge?: AchievementTitleLabel;
}

export const HALL_OF_FAME_SELECT_COLUMNS = '*';

export const HALL_OF_FAME_SAVE_ERROR_MESSAGE =
  '기록 저장에 실패했습니다. 다시 시도해 주세요.';

export const HALL_OF_FAME_FETCH_ERROR_MESSAGE =
  '명예의 전당을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.';

export function isMissingTitleBadgeColumnError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const errObj = error as Record<string, unknown>;
  const code = String(errObj.code ?? '').toUpperCase();
  const combined = `${String(errObj.message ?? '')} ${String(errObj.details ?? '')} ${String(
    errObj.hint ?? ''
  )}`;
  if (code === '42703' || code === 'PGRST204') {
    return /title_badge/i.test(combined) || combined.trim().length > 0;
  }
  return /title_badge/i.test(combined) && /column|schema|exist|find/i.test(combined);
}

export function normalizeHallOfFameRow(raw: Record<string, unknown>): HallOfFameEntry {
  const rawRankCandidate = String(raw.rank_grade ?? raw.rank ?? raw.grade ?? 'C')
    .trim()
    .toUpperCase() as VictoryRank;
  const rankVal: VictoryRank = VALID_VICTORY_RANKS.has(rawRankCandidate) ? rawRankCandidate : 'C';

  const rawFaction = String(raw.faction ?? 'shu').trim() as PlayableFactionId;
  const factionVal: PlayableFactionId = VALID_PLAYABLE_FACTIONS.has(rawFaction)
    ? rawFaction
    : 'shu';

  const rawScenarioCandidate = raw.scenario_id ?? raw.scenario;
  const trimmedScenario =
    typeof rawScenarioCandidate === 'string' ? rawScenarioCandidate.trim() : rawScenarioCandidate;
  const scenarioVal = normalizeScenarioId(trimmedScenario);

  const createdAt =
    typeof raw.created_at === 'string' && raw.created_at.trim().length > 0
      ? raw.created_at.trim()
      : null;

  const idStr = String(raw.id ?? '');
  const dbBadge = normalizeTitleBadgeLabel(
    typeof raw.title_badge === 'string' ? raw.title_badge : null
  );
  const localBadge = !dbBadge && idStr ? (readLocalBadgeMap()[idStr] ?? null) : null;
  const resolvedBadge = dbBadge ?? localBadge;

  return {
    id: idStr,
    scenario_id: scenarioVal,
    nickname: String(raw.nickname ?? ''),
    faction: factionVal,
    rank: rankVal,
    turns: Number(raw.turns ?? 0),
    lubu_defeated: Boolean(raw.lubu_defeated),
    score: Number(raw.score ?? 0),
    created_at: createdAt,
    ...(resolvedBadge ? { title_badge: resolvedBadge } : {}),
  };
}

export function buildHallOfFameInsertPayload(
  record: NewHallOfFameRecord
): HallOfFameInsertPayload {
  const cleanNickname = record.nickname.trim();
  if (cleanNickname.length < 1 || cleanNickname.length > 12) {
    throw new Error('닉네임은 1자 이상 12자 이하로 입력해 주세요.');
  }

  if (!VALID_PLAYABLE_FACTIONS.has(record.faction)) {
    throw new Error(HALL_OF_FAME_SAVE_ERROR_MESSAGE);
  }

  const scenarioId: ScenarioId = normalizeScenarioId(record.scenario_id ?? DEFAULT_SCENARIO_ID);
  const rankGrade: VictoryRank = VALID_VICTORY_RANKS.has(record.rank) ? record.rank : 'C';
  const badge = normalizeTitleBadgeLabel(record.title_badge);

  return {
    nickname: cleanNickname,
    faction: record.faction,
    turns: record.turns,
    rank_grade: rankGrade,
    score: record.score,
    lubu_defeated: Boolean(record.lubu_defeated),
    scenario_id: scenarioId,
    ...(badge ? { title_badge: badge } : {}),
  };
}

export function filterHallOfFameEntries(
  entries: HallOfFameEntry[],
  factionFilter: 'all' | PlayableFactionId = 'all',
  scenarioFilter: 'all' | ScenarioId = 'all',
  maxRows: number = MAX_HALL_OF_FAME_ROWS
): HallOfFameEntry[] {
  const filtered = entries.filter((item) => {
    if (scenarioFilter !== 'all' && item.scenario_id !== scenarioFilter) return false;
    if (factionFilter !== 'all' && item.faction !== factionFilter) return false;
    return true;
  });
  return sortHallOfFameEntries(filtered, maxRows);
}

export async function fetchHallOfFame(
  factionFilter: 'all' | PlayableFactionId = 'all',
  scenarioFilter: 'all' | ScenarioId = 'all',
  clientOverride?: SupabaseClient | null
): Promise<{ entries: HallOfFameEntry[]; source: 'supabase' | 'local'; error?: string }> {
  const activeClient = clientOverride !== undefined ? clientOverride : supabase;

  if (activeClient) {
    try {
      let query = activeClient
        .from('hall_of_fame')
        .select(HALL_OF_FAME_SELECT_COLUMNS)
        .order('score', { ascending: false })
        .order('turns', { ascending: true })
        .order('created_at', { ascending: true })
        .limit(MAX_FETCH_HALL_OF_FAME_ROWS);

      if (scenarioFilter === DEFAULT_SCENARIO_ID) {
        query = query.or(
          `scenario_id.eq.${DEFAULT_SCENARIO_ID},scenario_id.is.null`
        );
      } else if (scenarioFilter !== 'all') {
        query = query.eq('scenario_id', scenarioFilter);
      }

      if (factionFilter !== 'all') {
        query = query.eq('faction', factionFilter);
      }

      const { data, error } = await query;

      if (error) {
        console.error('[HallOfFame] Supabase fetch failed:', {
          error,
          factionFilter,
          scenarioFilter,
        });
        return {
          entries: [],
          source: 'supabase',
          error: HALL_OF_FAME_FETCH_ERROR_MESSAGE,
        };
      }

      const normalized = ((data ?? []) as unknown as Record<string, unknown>[]).map(
        normalizeHallOfFameRow
      );
      return {
        entries: filterHallOfFameEntries(
          normalized,
          factionFilter,
          scenarioFilter,
          MAX_FETCH_HALL_OF_FAME_ROWS
        ),
        source: 'supabase',
      };
    } catch (err) {
      console.error('[HallOfFame] Supabase fetch exception:', {
        error: err,
        factionFilter,
        scenarioFilter,
      });
      return {
        entries: [],
        source: 'supabase',
        error: HALL_OF_FAME_FETCH_ERROR_MESSAGE,
      };
    }
  }

  return {
    entries: filterAndSortLocal(factionFilter, scenarioFilter),
    source: 'local',
  };
}

function filterAndSortLocal(
  factionFilter: 'all' | PlayableFactionId,
  scenarioFilter: 'all' | ScenarioId = 'all'
): HallOfFameEntry[] {
  const all = readLocalEntries();
  return filterHallOfFameEntries(all, factionFilter, scenarioFilter, MAX_FETCH_HALL_OF_FAME_ROWS);
}

export async function submitHallOfFameEntry(
  record: NewHallOfFameRecord,
  clientOverride?: SupabaseClient | null
): Promise<{ entry: HallOfFameEntry; source: 'supabase' | 'local' }> {
  const payload = buildHallOfFameInsertPayload(record);
  const requestedBadge = payload.title_badge ?? null;
  const activeClient = clientOverride !== undefined ? clientOverride : supabase;

  if (activeClient) {
    try {
      let { data, error } = await activeClient
        .from('hall_of_fame')
        .insert([payload])
        .select(HALL_OF_FAME_SELECT_COLUMNS)
        .single();

      // Zero-downtime fallback if remote `hall_of_fame` table does not yet have `title_badge` column
      if (error && requestedBadge && isMissingTitleBadgeColumnError(error)) {
        const { title_badge: _omitted, ...legacyPayload } = payload;
        const retryRes = await activeClient
          .from('hall_of_fame')
          .insert([legacyPayload])
          .select(HALL_OF_FAME_SELECT_COLUMNS)
          .single();
        data = retryRes.data;
        error = retryRes.error;
      }

      if (error || !data) {
        console.error('[HallOfFame] Supabase insert failed:', {
          error,
          payload,
        });
        throw new Error(HALL_OF_FAME_SAVE_ERROR_MESSAGE);
      }

      saveLastHofNickname(payload.nickname);
      const rawRow = data as unknown as Record<string, unknown>;
      if (requestedBadge && rawRow.id) {
        saveLocalBadgeForEntryId(String(rawRow.id), requestedBadge);
      }
      const normalized = normalizeHallOfFameRow({
        ...rawRow,
        ...(requestedBadge && !rawRow.title_badge ? { title_badge: requestedBadge } : {}),
      });
      return {
        entry: normalized,
        source: 'supabase',
      };
    } catch (err) {
      if (err instanceof Error && err.message === HALL_OF_FAME_SAVE_ERROR_MESSAGE) {
        throw err;
      }
      console.error('[HallOfFame] Supabase insert exception:', {
        error: err,
        payload,
      });
      throw new Error(HALL_OF_FAME_SAVE_ERROR_MESSAGE);
    }
  }

  // Local preview mode (only when Supabase is not configured)
  saveLastHofNickname(payload.nickname);
  const localEntry: HallOfFameEntry = {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    scenario_id: payload.scenario_id,
    nickname: payload.nickname,
    faction: payload.faction,
    rank: payload.rank_grade,
    turns: payload.turns,
    lubu_defeated: payload.lubu_defeated,
    score: payload.score,
    created_at: new Date().toISOString(),
    ...(requestedBadge ? { title_badge: requestedBadge } : {}),
  };
  if (requestedBadge) {
    saveLocalBadgeForEntryId(localEntry.id, requestedBadge);
  }
  const updated = sortHallOfFameEntries(
    [...readLocalEntries(), localEntry],
    MAX_FETCH_HALL_OF_FAME_ROWS
  );
  writeLocalEntries(updated);
  return {
    entry: localEntry,
    source: 'local',
  };
}

export function subscribeHallOfFameInserts(
  onInsert: (entry: HallOfFameEntry) => void
): () => void {
  if (!supabase) {
    return () => {};
  }

  try {
    const channel = supabase
      .channel(`hall_of_fame_inserts_${Date.now()}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'hall_of_fame',
        },
        (payload) => {
          if (payload.new) {
            onInsert(normalizeHallOfFameRow(payload.new as Record<string, unknown>));
          }
        }
      )
      .subscribe();

    return () => {
      try {
        void supabase.removeChannel(channel);
      } catch {
        // Ignore cleanup errors
      }
    };
  } catch {
    return () => {};
  }
}
