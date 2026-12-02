import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { ALL_PLAYABLE_FACTIONS } from '../game/data';
import { DEFAULT_SCENARIO_ID, normalizeScenarioId } from '../game/scenarios';
import type { PlayableFactionId, ScenarioId, VictoryRank } from '../game/types';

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
}

export interface NewHallOfFameRecord {
  scenario_id?: ScenarioId;
  nickname: string;
  faction: PlayableFactionId;
  rank: VictoryRank;
  turns: number;
  lubu_defeated: boolean;
  score: number;
}

const LOCAL_STORAGE_KEY = 'ttalkkak_samgukji_hall_of_fame_v1';
const MAX_HALL_OF_FAME_ROWS = 50;
const SUPABASE_FETCH_LIMIT = 200;

const VALID_VICTORY_RANKS = new Set<VictoryRank>(['SS', 'S', 'A', 'B', 'C', 'D', 'E']);
const VALID_PLAYABLE_FACTIONS = new Set<PlayableFactionId>(ALL_PLAYABLE_FACTIONS);

/**
 * Formats an ISO / UTC timestamp into Korea Standard Time (Asia/Seoul) date only:
 * `YYYY.MM.DD` (2-digit zero padding for month and day).
 * Safely returns `""` for null, empty, or invalid timestamps.
 */
export function formatHallOfFameDateTime(isoString?: string | null): string {
  if (typeof isoString !== 'string') return '';
  const trimmed = isoString.trim();
  if (!trimmed) return '';

  // Normalize PostgreSQL timestamps (e.g., "2026-11-24 14:22:00+00") for full ISO-8601 compatibility
  let normalizedInput = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(trimmed)
    ? trimmed.replace(' ', 'T')
    : trimmed;
  normalizedInput = normalizedInput.replace(/([+-]\d{2})$/, '$1:00');

  const date = new Date(normalizedInput);
  if (Number.isNaN(date.getTime())) return '';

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
  if (!iso) return Number.POSITIVE_INFINITY;
  const ms = new Date(iso).getTime();
  return Number.isNaN(ms) ? Number.POSITIVE_INFINITY : ms;
}

export function sortHallOfFameEntries(entries: HallOfFameEntry[]): HallOfFameEntry[] {
  return [...entries]
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (a.turns !== b.turns) return a.turns - b.turns;
      return getSortableTimestamp(a.created_at) - getSortableTimestamp(b.created_at);
    })
    .slice(0, MAX_HALL_OF_FAME_ROWS);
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

export function normalizeHallOfFameRow(raw: Record<string, unknown>): HallOfFameEntry {
  const rawRankCandidate = String(raw.rank_grade ?? raw.rank ?? raw.grade ?? 'C')
    .trim()
    .toUpperCase() as VictoryRank;
  const rankVal: VictoryRank = VALID_VICTORY_RANKS.has(rawRankCandidate) ? rawRankCandidate : 'C';

  const rawFaction = String(raw.faction ?? 'shu').trim() as PlayableFactionId;
  const factionVal: PlayableFactionId = VALID_PLAYABLE_FACTIONS.has(rawFaction)
    ? rawFaction
    : 'shu';

  const scenarioVal = normalizeScenarioId(raw.scenario_id ?? raw.scenario);

  const createdAt =
    typeof raw.created_at === 'string' && raw.created_at.trim().length > 0
      ? raw.created_at.trim()
      : null;

  return {
    id: String(raw.id ?? ''),
    scenario_id: scenarioVal,
    nickname: String(raw.nickname ?? ''),
    faction: factionVal,
    rank: rankVal,
    turns: Number(raw.turns ?? 0),
    lubu_defeated: Boolean(raw.lubu_defeated),
    score: Number(raw.score ?? 0),
    created_at: createdAt,
  };
}

const HALL_OF_FAME_SELECT_WITH_SCENARIO =
  'id, scenario_id, nickname, faction, rank_grade, turns, lubu_defeated, score, created_at';
const HALL_OF_FAME_SELECT_WITH_RANK_GRADE =
  'id, nickname, faction, rank_grade, turns, lubu_defeated, score, created_at';

// Cached schema probe so legacy tables without `scenario_id` do not repeat 400 requests on filter switches
let scenarioColumnAvailable: boolean | null = null;

function applyHallOfFameFilters(
  entries: HallOfFameEntry[],
  factionFilter: 'all' | PlayableFactionId,
  scenarioFilter: 'all' | ScenarioId
): HallOfFameEntry[] {
  const filtered = entries.filter((item) => {
    if (scenarioFilter !== 'all' && item.scenario_id !== scenarioFilter) return false;
    if (factionFilter !== 'all' && item.faction !== factionFilter) return false;
    return true;
  });
  return sortHallOfFameEntries(filtered);
}

export async function fetchHallOfFame(
  factionFilter: 'all' | PlayableFactionId = 'all',
  scenarioFilter: 'all' | ScenarioId = 'all'
): Promise<{ entries: HallOfFameEntry[]; source: 'supabase' | 'local'; error?: string }> {
  if (supabase) {
    try {
      const buildQuery = (columns: string) => {
        let q = supabase
          .from('hall_of_fame')
          .select(columns)
          .order('score', { ascending: false })
          .order('turns', { ascending: true })
          .order('created_at', { ascending: true })
          .limit(scenarioFilter === 'all' ? MAX_HALL_OF_FAME_ROWS : SUPABASE_FETCH_LIMIT);
        if (factionFilter !== 'all') {
          q = q.eq('faction', factionFilter);
        }
        return q;
      };

      const initialSelect =
        scenarioColumnAvailable === false
          ? HALL_OF_FAME_SELECT_WITH_RANK_GRADE
          : HALL_OF_FAME_SELECT_WITH_SCENARIO;

      let { data, error } = await buildQuery(initialSelect);
      if (error && scenarioColumnAvailable !== false && /scenario_id|column/i.test(error.message)) {
        scenarioColumnAvailable = false;
        ({ data, error } = await buildQuery(HALL_OF_FAME_SELECT_WITH_RANK_GRADE));
      } else if (!error && scenarioColumnAvailable === null) {
        scenarioColumnAvailable = true;
      }

      if (error && /rank_grade|column/i.test(error.message)) {
        ({ data, error } = await buildQuery('*'));
      }

      if (error) {
        return {
          entries: filterAndSortLocal(factionFilter, scenarioFilter),
          source: 'local',
          error: error.message,
        };
      }
      const normalized = ((data ?? []) as unknown as Record<string, unknown>[]).map(
        normalizeHallOfFameRow
      );
      return {
        entries: applyHallOfFameFilters(normalized, factionFilter, scenarioFilter),
        source: 'supabase',
      };
    } catch (err) {
      return {
        entries: filterAndSortLocal(factionFilter, scenarioFilter),
        source: 'local',
        error: err instanceof Error ? err.message : '랭킹을 불러오지 못했습니다.',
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
  return applyHallOfFameFilters(all, factionFilter, scenarioFilter);
}

export async function submitHallOfFameEntry(
  record: NewHallOfFameRecord
): Promise<{ entry: HallOfFameEntry; source: 'supabase' | 'local' }> {
  const cleanNickname = record.nickname.trim();
  if (cleanNickname.length < 1 || cleanNickname.length > 12) {
    throw new Error('닉네임은 1자 이상 12자 이하로 입력해 주세요.');
  }

  const scenarioId: ScenarioId = normalizeScenarioId(record.scenario_id ?? DEFAULT_SCENARIO_ID);
  const sanitized: Omit<HallOfFameEntry, 'id' | 'created_at'> = {
    scenario_id: scenarioId,
    nickname: cleanNickname,
    faction: record.faction,
    rank: record.rank,
    turns: record.turns,
    lubu_defeated: record.lubu_defeated,
    score: record.score,
  };

  if (supabase) {
    try {
      const { rank, scenario_id, ...rest } = sanitized;
      const withScenarioAttempts: Array<{
        payload: Record<string, unknown>;
        rankCol: string;
        includeScenarioCol: boolean;
      }> = [
        { payload: { ...rest, scenario_id, rank_grade: rank }, rankCol: 'rank_grade', includeScenarioCol: true },
        { payload: { ...rest, scenario_id, rank }, rankCol: 'rank', includeScenarioCol: true },
        { payload: { ...rest, scenario_id, grade: rank }, rankCol: 'grade', includeScenarioCol: true },
      ];
      const legacyAttempts: Array<{
        payload: Record<string, unknown>;
        rankCol: string;
        includeScenarioCol: boolean;
      }> = [
        { payload: { ...rest, rank_grade: rank }, rankCol: 'rank_grade', includeScenarioCol: false },
        { payload: { ...rest, rank }, rankCol: 'rank', includeScenarioCol: false },
        { payload: { ...rest, grade: rank }, rankCol: 'grade', includeScenarioCol: false },
      ];
      const attempts =
        scenarioColumnAvailable === false
          ? legacyAttempts
          : [...withScenarioAttempts, ...legacyAttempts];

      for (const { payload, rankCol, includeScenarioCol } of attempts) {
        const selectCols = includeScenarioCol
          ? `id, scenario_id, nickname, faction, ${rankCol}, turns, lubu_defeated, score, created_at`
          : `id, nickname, faction, ${rankCol}, turns, lubu_defeated, score, created_at`;
        const { data, error } = await supabase
          .from('hall_of_fame')
          .insert([payload])
          .select(selectCols)
          .single();

        if (!error && data) {
          if (includeScenarioCol) {
            scenarioColumnAvailable = true;
          }
          const normalized = normalizeHallOfFameRow(data as unknown as Record<string, unknown>);
          return {
            entry: {
              ...normalized,
              scenario_id: scenarioId,
              created_at: normalized.created_at ?? new Date().toISOString(),
            },
            source: 'supabase',
          };
        }

        if (error && includeScenarioCol && /scenario_id/i.test(error.message)) {
          scenarioColumnAvailable = false;
        }

        if (!error || !/scenario_id|rank_grade|rank|grade|column/i.test(error.message)) {
          break;
        }
      }
    } catch {
      // Fall back to localStorage preview mode below
    }
  }

  // Fallback / localStorage preview mode
  const localEntry: HallOfFameEntry = {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    ...sanitized,
    created_at: new Date().toISOString(),
  };
  const updated = sortHallOfFameEntries([...readLocalEntries(), localEntry]);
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
