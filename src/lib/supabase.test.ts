import test from 'node:test';
import assert from 'node:assert/strict';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  HALL_OF_FAME_FETCH_ERROR_MESSAGE,
  HALL_OF_FAME_SAVE_ERROR_MESSAGE,
  HALL_OF_FAME_SELECT_COLUMNS,
  buildHallOfFameInsertPayload,
  computeArchive2026Summary,
  fetchHallOfFame,
  filterHallOfFameBySeason,
  filterHallOfFameEntries,
  formatHallOfFameDateTime,
  getDefaultHallOfFameSeason,
  getEntrySeasonId,
  getHallOfFameFactionLabel,
  groupHallOfFameEntriesByNickname,
  isMissingTitleBadgeColumnError,
  normalizeHallOfFameRow,
  normalizeNicknameKey,
  normalizeSupabaseUrl,
  resolveSeasonTitleBadge,
  submitHallOfFameEntry,
  type HallOfFameEntry,
} from './supabase';

test('normalizeSupabaseUrl handles valid URLs and safely returns empty string for malformed inputs', () => {
  assert.equal(
    normalizeSupabaseUrl('https://yecwhkjjgboyzfllvhru.supabase.co'),
    'https://yecwhkjjgboyzfllvhru.supabase.co'
  );
  assert.equal(
    normalizeSupabaseUrl('https://yecwhkjjgboyzfllvhru.supabase.co/rest/v1/'),
    'https://yecwhkjjgboyzfllvhru.supabase.co'
  );
  assert.equal(
    normalizeSupabaseUrl(' "https://yecwhkjjgboyzfllvhru.supabase.co/" '),
    'https://yecwhkjjgboyzfllvhru.supabase.co'
  );

  // Malformed values must never throw and must return '' for clean localStorage fallback
  assert.equal(normalizeSupabaseUrl(''), '');
  assert.equal(normalizeSupabaseUrl(undefined), '');
  assert.equal(normalizeSupabaseUrl('not-a-valid-url'), '');
  assert.equal(normalizeSupabaseUrl('[https://a.supabase.co](https://a.supabase.co)'), '');
  assert.equal(normalizeSupabaseUrl('ftp://invalid-protocol.example.com'), '');
});

test('normalizeHallOfFameRow maps SS~E rank_grade, rank, and grade columns cleanly and preserves nullable created_at', () => {
  const fromRankGrade = normalizeHallOfFameRow({
    id: '1',
    nickname: '제갈공명',
    faction: 'shu',
    rank_grade: 'SS',
    turns: 14,
    lubu_defeated: true,
    score: 10225,
    created_at: '2026-01-01T00:00:00Z',
  });
  assert.equal(fromRankGrade.rank, 'SS');
  assert.equal(fromRankGrade.nickname, '제갈공명');
  assert.equal(fromRankGrade.lubu_defeated, true);
  assert.equal(fromRankGrade.created_at, '2026-01-01T00:00:00Z');
  assert.equal(fromRankGrade.scenario_id, 'three_kingdoms');

  const fromLegacyRank = normalizeHallOfFameRow({
    id: '2',
    nickname: '조맹덕',
    faction: 'wei',
    rank: 'E',
    turns: 45,
    lubu_defeated: false,
    score: 3800,
    scenario_id: null,
  });
  assert.equal(fromLegacyRank.rank, 'E');
  assert.equal(fromLegacyRank.created_at, null);
  assert.equal(fromLegacyRank.scenario_id, 'three_kingdoms');

  const fromEmptyScenario = normalizeHallOfFameRow({
    id: '3',
    nickname: '손중모',
    faction: 'wu',
    grade: 'UNKNOWN',
    turns: 33,
    lubu_defeated: false,
    score: 5200,
    scenario_id: '   ',
  });
  assert.equal(fromEmptyScenario.rank, 'C');
  assert.equal(fromEmptyScenario.scenario_id, 'three_kingdoms');

  const fromAntiDongzhuo = normalizeHallOfFameRow({
    id: '4',
    scenario_id: 'anti_dongzhuo',
    nickname: '서량패왕',
    faction: 'dongzhuo',
    rank_grade: 'S',
    turns: 18,
    lubu_defeated: true,
    score: 9800,
    created_at: '2026-12-01T00:00:00Z',
  });
  assert.equal(fromAntiDongzhuo.scenario_id, 'anti_dongzhuo');
  assert.equal(fromAntiDongzhuo.faction, 'dongzhuo');
  assert.equal(fromAntiDongzhuo.rank, 'S');

  const fromWarlords195 = normalizeHallOfFameRow({
    id: '5',
    scenario_id: 'warlords_195',
    nickname: '강동소패왕',
    faction: 'sunce',
    rank_grade: 'SS',
    turns: 15,
    lubu_defeated: true,
    score: 11200,
    created_at: '2026-12-02T00:00:00Z',
  });
  assert.equal(fromWarlords195.scenario_id, 'warlords_195');
  assert.equal(fromWarlords195.faction, 'sunce');
  assert.equal(fromWarlords195.rank, 'SS');
});

test('buildHallOfFameInsertPayload builds exact DB columns with explicit scenario_id for 190 and 195 scenarios', () => {
  const antiDongzhuoCases = [
    { faction: 'dongzhuo' as const, nickname: '  동탁군주 ', rank: 'SS' as const, turns: 14, score: 11400 },
    { faction: 'yuanshao' as const, nickname: '하북명문', rank: 'S' as const, turns: 19, score: 9900 },
    { faction: 'sunjian' as const, nickname: '강동맹호', rank: 'A' as const, turns: 22, score: 9100 },
  ];

  for (const c of antiDongzhuoCases) {
    const payload = buildHallOfFameInsertPayload({
      scenario_id: 'anti_dongzhuo',
      nickname: c.nickname,
      faction: c.faction,
      rank: c.rank,
      turns: c.turns,
      lubu_defeated: true,
      score: c.score,
    });
    assert.deepEqual(payload, {
      nickname: c.nickname.trim(),
      faction: c.faction,
      turns: c.turns,
      rank_grade: c.rank,
      score: c.score,
      lubu_defeated: true,
      scenario_id: 'anti_dongzhuo',
    });
  }

  const warlords195Cases = [
    { faction: 'yuanshao' as const, nickname: '원본초', rank: 'S' as const, turns: 17, score: 10300 },
    { faction: 'wei' as const, nickname: '조승상', rank: 'SS' as const, turns: 13, score: 11800 },
    { faction: 'sunce' as const, nickname: '소패왕손책', rank: 'A' as const, turns: 23, score: 8950 },
  ];

  for (const c of warlords195Cases) {
    const payload = buildHallOfFameInsertPayload({
      scenario_id: 'warlords_195',
      nickname: c.nickname,
      faction: c.faction,
      rank: c.rank,
      turns: c.turns,
      lubu_defeated: false,
      score: c.score,
    });
    assert.deepEqual(payload, {
      nickname: c.nickname,
      faction: c.faction,
      turns: c.turns,
      rank_grade: c.rank,
      score: c.score,
      lubu_defeated: false,
      scenario_id: 'warlords_195',
    });
  }

  const late3kCases = [
    { faction: 'zhugeliang' as const, nickname: '와룡선생', rank: 'SS' as const, turns: 14, score: 11600 },
    { faction: 'simayi' as const, nickname: '위태위사마', rank: 'S' as const, turns: 18, score: 10200 },
    { faction: 'luxun' as const, nickname: '화계화신', rank: 'A' as const, turns: 22, score: 9250 },
  ];

  for (const c of late3kCases) {
    const payload = buildHallOfFameInsertPayload({
      scenario_id: 'late_three_kingdoms',
      nickname: c.nickname,
      faction: c.faction,
      rank: c.rank,
      turns: c.turns,
      lubu_defeated: true,
      score: c.score,
    });
    assert.deepEqual(payload, {
      nickname: c.nickname,
      faction: c.faction,
      turns: c.turns,
      rank_grade: c.rank,
      score: c.score,
      lubu_defeated: true,
      scenario_id: 'late_three_kingdoms',
    });
  }

  assert.throws(
    () =>
      buildHallOfFameInsertPayload({
        scenario_id: 'anti_dongzhuo',
        nickname: '   ',
        faction: 'dongzhuo',
        rank: 'S',
        turns: 18,
        lubu_defeated: false,
        score: 9000,
      }),
    /닉네임은 1자 이상 12자 이하/
  );
});

test('filterHallOfFameEntries cleanly filters by scenario and faction tabs across all 3 eras', () => {
  const rows: HallOfFameEntry[] = [
    {
      id: 'r1',
      scenario_id: 'three_kingdoms',
      nickname: '유현덕',
      faction: 'shu',
      rank: 'S',
      turns: 18,
      lubu_defeated: true,
      score: 10100,
      created_at: '2026-12-01T01:00:00Z',
    },
    {
      id: 'r2',
      scenario_id: 'anti_dongzhuo',
      nickname: '동중영',
      faction: 'dongzhuo',
      rank: 'SS',
      turns: 14,
      lubu_defeated: true,
      score: 11500,
      created_at: '2026-12-01T02:00:00Z',
    },
    {
      id: 'r3',
      scenario_id: 'anti_dongzhuo',
      nickname: '손문대',
      faction: 'sunjian',
      rank: 'A',
      turns: 22,
      lubu_defeated: false,
      score: 8800,
      created_at: '2026-12-01T03:00:00Z',
    },
    {
      id: 'r4',
      scenario_id: 'warlords_195',
      nickname: '손백부',
      faction: 'sunce',
      rank: 'S',
      turns: 16,
      lubu_defeated: true,
      score: 10900,
      created_at: '2026-12-01T04:00:00Z',
    },
    {
      id: 'r5',
      scenario_id: 'warlords_195',
      nickname: '원본초',
      faction: 'yuanshao',
      rank: 'B',
      turns: 27,
      lubu_defeated: false,
      score: 7900,
      created_at: '2026-12-01T05:00:00Z',
    },
  ];

  assert.deepEqual(
    filterHallOfFameEntries(rows, 'all', 'all').map((r) => r.id),
    ['r2', 'r4', 'r1', 'r3', 'r5']
  );
  assert.deepEqual(
    filterHallOfFameEntries(rows, 'all', 'anti_dongzhuo').map((r) => r.id),
    ['r2', 'r3']
  );
  assert.deepEqual(
    filterHallOfFameEntries(rows, 'dongzhuo', 'anti_dongzhuo').map((r) => r.id),
    ['r2']
  );
  assert.deepEqual(
    filterHallOfFameEntries(rows, 'all', 'warlords_195').map((r) => r.id),
    ['r4', 'r5']
  );
  assert.deepEqual(
    filterHallOfFameEntries(rows, 'sunce', 'warlords_195').map((r) => r.id),
    ['r4']
  );
  assert.deepEqual(
    filterHallOfFameEntries(rows, 'all', 'three_kingdoms').map((r) => r.id),
    ['r1']
  );
});

test('submitHallOfFameEntry sends exact insert payload with scenario_id and returns DB row on success', async () => {
  let capturedTable = '';
  let capturedInsert: unknown = null;
  let capturedSelect = '';

  const mockClient = {
    from(table: string) {
      capturedTable = table;
      return {
        insert(rows: unknown) {
          capturedInsert = rows;
          return {
            select(columns: string) {
              capturedSelect = columns;
              return {
                async single() {
                  return {
                    data: {
                      id: 'db-uuid-190',
                      nickname: '반동탁영웅',
                      faction: 'sunjian',
                      turns: 15,
                      rank_grade: 'SS',
                      score: 11350,
                      lubu_defeated: true,
                      scenario_id: 'anti_dongzhuo',
                      created_at: '2026-12-03T04:00:00Z',
                    },
                    error: null,
                  };
                },
              };
            },
          };
        },
      };
    },
  } as unknown as SupabaseClient;

  const result = await submitHallOfFameEntry(
    {
      scenario_id: 'anti_dongzhuo',
      nickname: ' 반동탁영웅 ',
      faction: 'sunjian',
      rank: 'SS',
      turns: 15,
      lubu_defeated: true,
      score: 11350,
    },
    mockClient
  );

  assert.equal(capturedTable, 'hall_of_fame');
  assert.equal(capturedSelect, HALL_OF_FAME_SELECT_COLUMNS);
  assert.deepEqual(capturedInsert, [
    {
      nickname: '반동탁영웅',
      faction: 'sunjian',
      turns: 15,
      rank_grade: 'SS',
      score: 11350,
      lubu_defeated: true,
      scenario_id: 'anti_dongzhuo',
    },
  ]);
  assert.equal(result.source, 'supabase');
  assert.equal(result.entry.id, 'db-uuid-190');
  assert.equal(result.entry.scenario_id, 'anti_dongzhuo');
  assert.equal(result.entry.faction, 'sunjian');
});

test('submitHallOfFameEntry never fakes local success when Supabase insert returns an error', async () => {
  const loggedErrors: unknown[][] = [];
  const originalConsoleError = console.error;
  console.error = (...args: unknown[]) => {
    loggedErrors.push(args);
  };

  const failingClient = {
    from() {
      return {
        insert() {
          return {
            select() {
              return {
                async single() {
                  return {
                    data: null,
                    error: {
                      code: '23514',
                      message: 'new row for relation "hall_of_fame" violates check constraint',
                    },
                  };
                },
              };
            },
          };
        },
      };
    },
  } as unknown as SupabaseClient;

  try {
    await assert.rejects(
      () =>
        submitHallOfFameEntry(
          {
            scenario_id: 'warlords_195',
            nickname: '소패왕',
            faction: 'sunce',
            rank: 'S',
            turns: 18,
            lubu_defeated: true,
            score: 10200,
          },
          failingClient
        ),
      (err: unknown) => {
        assert.ok(err instanceof Error);
        assert.equal(err.message, HALL_OF_FAME_SAVE_ERROR_MESSAGE);
        return true;
      }
    );
    assert.equal(loggedErrors.length, 1);
  } finally {
    console.error = originalConsoleError;
  }
});

test('fetchHallOfFame includes scenario_id in select and applies server-side scenario and faction filters', async () => {
  const calls: Array<{ method: string; args: unknown[] }> = [];

  const createMockQueryClient = (rows: Record<string, unknown>[], error: unknown = null) =>
    ({
      from(table: string) {
        calls.push({ method: 'from', args: [table] });
        const builder = {
          select(columns: string) {
            calls.push({ method: 'select', args: [columns] });
            return builder;
          },
          order(col: string, opts: unknown) {
            calls.push({ method: 'order', args: [col, opts] });
            return builder;
          },
          limit(n: number) {
            calls.push({ method: 'limit', args: [n] });
            return builder;
          },
          eq(col: string, val: unknown) {
            calls.push({ method: 'eq', args: [col, val] });
            return builder;
          },
          or(expr: string) {
            calls.push({ method: 'or', args: [expr] });
            return builder;
          },
          then(
            resolve: (value: { data: Record<string, unknown>[] | null; error: unknown }) => void
          ) {
            resolve({ data: error ? null : rows, error });
          },
        };
        return builder;
      },
    }) as unknown as SupabaseClient;

  // 195 warlords + sunce filter
  const warlordsRes = await fetchHallOfFame(
    'sunce',
    'warlords_195',
    createMockQueryClient([
      {
        id: 'w1',
        nickname: '강동소패왕',
        faction: 'sunce',
        turns: 16,
        rank_grade: 'S',
        score: 10500,
        lubu_defeated: true,
        scenario_id: 'warlords_195',
        created_at: '2026-12-03T01:00:00Z',
      },
    ])
  );
  assert.equal(warlordsRes.source, 'supabase');
  assert.equal(warlordsRes.error, undefined);
  assert.equal(warlordsRes.entries.length, 1);
  assert.equal(warlordsRes.entries[0].scenario_id, 'warlords_195');
  assert.ok(calls.some((c) => c.method === 'select' && c.args[0] === HALL_OF_FAME_SELECT_COLUMNS));
  assert.ok(calls.some((c) => c.method === 'eq' && c.args[0] === 'scenario_id' && c.args[1] === 'warlords_195'));
  assert.ok(calls.some((c) => c.method === 'eq' && c.args[0] === 'faction' && c.args[1] === 'sunce'));

  // 208 three_kingdoms filter includes legacy NULL rows
  calls.length = 0;
  const legacyRes = await fetchHallOfFame(
    'all',
    'three_kingdoms',
    createMockQueryClient([
      {
        id: 't1',
        nickname: '제갈량',
        faction: 'shu',
        turns: 15,
        rank_grade: 'SS',
        score: 11100,
        lubu_defeated: true,
        scenario_id: null,
        created_at: '2026-11-20T01:00:00Z',
      },
    ])
  );
  assert.equal(legacyRes.entries.length, 1);
  assert.equal(legacyRes.entries[0].scenario_id, 'three_kingdoms');
  assert.ok(
    calls.some(
      (c) =>
        c.method === 'or' &&
        c.args[0] === 'scenario_id.eq.three_kingdoms,scenario_id.is.null'
    )
  );

  // Error path returns error message without fake local fallback
  const originalConsoleError = console.error;
  console.error = () => {};
  try {
    const errRes = await fetchHallOfFame(
      'all',
      'anti_dongzhuo',
      createMockQueryClient([], { message: 'network down' })
    );
    assert.equal(errRes.source, 'supabase');
    assert.deepEqual(errRes.entries, []);
    assert.equal(errRes.error, HALL_OF_FAME_FETCH_ERROR_MESSAGE);
  } finally {
    console.error = originalConsoleError;
  }
});

test('formatHallOfFameDateTime converts UTC timestamps to KST (Asia/Seoul) YYYY.MM.DD including midnight & year rollover', () => {
  // Standard UTC -> KST (+09:00), date only without HH:mm
  assert.equal(formatHallOfFameDateTime('2026-11-24T14:22:00Z'), '2026.11.24');
  // Exact midnight rollover in KST (15:00Z -> next day KST)
  assert.equal(formatHallOfFameDateTime('2026-11-24T15:00:00Z'), '2026.11.25');
  // Just past midnight rollover with fractional seconds
  assert.equal(formatHallOfFameDateTime('2026-11-24T15:05:45.123Z'), '2026.11.25');
  // Year rollover in KST (Dec 31 16:30 UTC -> Jan 1 KST)
  assert.equal(formatHallOfFameDateTime('2026-12-31T16:30:00Z'), '2027.01.01');
  // Zero padding for single-digit month and day
  assert.equal(formatHallOfFameDateTime('2026-03-04T00:05:00Z'), '2026.03.04');
  // PostgreSQL space-separated UTC timestamp format
  assert.equal(formatHallOfFameDateTime('2026-11-24 14:22:00+00'), '2026.11.24');
});

test('formatHallOfFameDateTime safely returns empty string for null, empty, or invalid inputs', () => {
  assert.equal(formatHallOfFameDateTime(null), '');
  assert.equal(formatHallOfFameDateTime(undefined), '');
  assert.equal(formatHallOfFameDateTime(''), '');
  assert.equal(formatHallOfFameDateTime('   '), '');
  assert.equal(formatHallOfFameDateTime('invalid-date-string'), '');
  assert.equal(formatHallOfFameDateTime('2026-99-99T99:99:99Z'), '');
});

test('getHallOfFameFactionLabel applies Wei/Shu/Wu state prefixes only to 208 and 228 scenarios and warlord army names to 190 and 195', () => {
  // 1) 208 three_kingdoms and legacy missing/null/empty scenarioId
  assert.equal(getHallOfFameFactionLabel('wei', 'three_kingdoms'), '위(조조)');
  assert.equal(getHallOfFameFactionLabel('wei', undefined), '위(조조)');
  assert.equal(getHallOfFameFactionLabel('wei', null), '위(조조)');
  assert.equal(getHallOfFameFactionLabel('wei', ''), '위(조조)');
  assert.equal(getHallOfFameFactionLabel('shu', 'three_kingdoms'), '촉(유비)');
  assert.equal(getHallOfFameFactionLabel('wu', 'three_kingdoms'), '오(손권)');

  // 2) 228 late_three_kingdoms
  assert.equal(getHallOfFameFactionLabel('simayi', 'late_three_kingdoms'), '위(사마의)');
  assert.equal(getHallOfFameFactionLabel('zhugeliang', 'late_three_kingdoms'), '촉(제갈량)');
  assert.equal(getHallOfFameFactionLabel('luxun', 'late_three_kingdoms'), '오(육손)');

  // 3) 195 warlords_195 (explicit exception: wei -> 조조군, NOT 위(조조))
  assert.equal(getHallOfFameFactionLabel('wei', 'warlords_195'), '조조군');
  assert.equal(getHallOfFameFactionLabel('yuanshao', 'warlords_195'), '원소군');
  assert.equal(getHallOfFameFactionLabel('sunce', 'warlords_195'), '손책군');

  // 4) 190 anti_dongzhuo
  assert.equal(getHallOfFameFactionLabel('dongzhuo', 'anti_dongzhuo'), '동탁군');
  assert.equal(getHallOfFameFactionLabel('yuanshao', 'anti_dongzhuo'), '원소군');
  assert.equal(getHallOfFameFactionLabel('sunjian', 'anti_dongzhuo'), '손견군');
});

test('KST 2026/2027 season rollover, default tab auto-switch, whitespace-stripped duplicate nickname grouping, and 2026 archive summary work end-to-end', () => {
  // 1) Exact KST 2027-01-01 00:00:00 rollover === UTC 2026-12-31T15:00:00.000Z
  const beforeRolloverMs = Date.parse('2026-12-31T14:59:59.999Z'); // KST 2026-12-31 23:59:59.999
  const exactRolloverMs = Date.parse('2026-12-31T15:00:00.000Z'); // KST 2027-01-01 00:00:00.000

  assert.equal(getDefaultHallOfFameSeason(beforeRolloverMs), 'archive_2026');
  assert.equal(getDefaultHallOfFameSeason(exactRolloverMs), 'season_2027');

  assert.equal(getEntrySeasonId({ created_at: '2026-12-31T14:59:59Z' }), 'archive_2026');
  assert.equal(getEntrySeasonId({ created_at: '2026-12-31T15:00:00Z' }), 'season_2027');
  assert.equal(getEntrySeasonId({ created_at: null }), 'archive_2026');

  // 2) Season filtering + duplicate nickname grouping (whitespace-stripped key) + 2026 summary
  const mixedEntries: HallOfFameEntry[] = [
    {
      id: 'a1',
      scenario_id: 'warlords_195',
      nickname: '강동 소패왕',
      faction: 'sunce',
      rank: 'SS',
      turns: 12,
      lubu_defeated: true,
      score: 11800,
      created_at: '2026-12-30T10:00:00Z',
    },
    {
      id: 'a2',
      scenario_id: 'warlords_195',
      nickname: '강동소패왕', // same whitespace-stripped key as '강동 소패왕'
      faction: 'sunce',
      rank: 'S',
      turns: 17,
      lubu_defeated: true,
      score: 10400,
      created_at: '2026-12-28T10:00:00Z',
    },
    {
      id: 'a3',
      scenario_id: 'three_kingdoms',
      nickname: '  강동  소패왕 ',
      faction: 'wei',
      rank: 'A',
      turns: 22,
      lubu_defeated: false,
      score: 9100,
      created_at: '2026-11-15T10:00:00Z',
    },
    {
      id: 'b1',
      scenario_id: 'anti_dongzhuo',
      nickname: '하북명문',
      faction: 'yuanshao',
      rank: 'SS',
      turns: 14,
      lubu_defeated: true,
      score: 11200,
      created_at: '2026-12-31T14:59:59Z', // last second of KST 2026
    },
    {
      id: 'c1',
      scenario_id: 'warlords_195',
      nickname: '새해패왕',
      faction: 'sunce',
      rank: 'SS',
      turns: 11,
      lubu_defeated: true,
      score: 12100,
      created_at: '2026-12-31T15:00:00Z', // first second of KST 2027!
    },
  ];

  assert.equal(normalizeNicknameKey(' 강동  소패왕 '), '강동소패왕');

  const archive2026 = filterHallOfFameBySeason(mixedEntries, 'archive_2026');
  const season2027 = filterHallOfFameBySeason(mixedEntries, 'season_2027');
  assert.deepEqual(archive2026.map((e) => e.id), ['a1', 'a2', 'a3', 'b1']);
  assert.deepEqual(season2027.map((e) => e.id), ['c1']);

  const grouped2026 = groupHallOfFameEntriesByNickname(archive2026, 50);
  assert.equal(grouped2026.length, 2);
  assert.equal(grouped2026[0].representative.id, 'a1');
  assert.equal(grouped2026[0].totalCount, 3);
  assert.deepEqual(grouped2026[0].extraEntries.map((e) => e.id), ['a2', 'a3']);
  assert.equal(grouped2026[1].representative.id, 'b1');
  assert.equal(grouped2026[1].extraEntries.length, 0);

  const summary = computeArchive2026Summary(mixedEntries);
  assert.equal(summary.totalUnifications, 4); // excludes 2027 entry c1, counts all 4 2026 records
  assert.equal(summary.topLord?.nickname, '강동 소패왕');
  assert.equal(summary.topLord?.score, 11800);
  assert.equal(summary.topFactions[0].faction, 'sunce');
  assert.equal(summary.topFactions[0].count, 2);
  assert.equal(summary.topFactions.length, 3);
});

test('resolveSeasonTitleBadge displays slim badge ONLY in 2027 season and strictly suppresses it in 2026 archive', () => {
  const archiveRowWithBadge: HallOfFameEntry = {
    id: 'arch-1',
    scenario_id: 'warlords_195',
    nickname: '연말패왕',
    faction: 'sunce',
    rank: 'SS',
    turns: 11,
    lubu_defeated: true,
    score: 12000,
    created_at: '2026-12-30T10:00:00Z',
    title_badge: '전광석화',
  };
  const season2027Row: HallOfFameEntry = {
    ...archiveRowWithBadge,
    id: 's27-1',
    created_at: '2027-01-02T01:00:00Z',
    title_badge: '전광석화',
  };

  assert.equal(resolveSeasonTitleBadge(archiveRowWithBadge, 'archive_2026'), null);
  assert.equal(resolveSeasonTitleBadge(archiveRowWithBadge, 'season_2027'), null);
  assert.equal(resolveSeasonTitleBadge(season2027Row, 'archive_2026'), null);
  assert.equal(resolveSeasonTitleBadge(season2027Row, 'season_2027'), '전광석화');
});

test('submitHallOfFameEntry automatically retries without title_badge when remote DB lacks title_badge column (zero downtime)', async () => {
  assert.equal(
    isMissingTitleBadgeColumnError({
      code: 'PGRST204',
      message: "Could not find the 'title_badge' column of 'hall_of_fame' in the schema cache",
    }),
    true
  );
  assert.equal(
    isMissingTitleBadgeColumnError({
      code: '23514',
      message: 'new row violates check constraint',
    }),
    false
  );

  const insertPayloads: unknown[] = [];
  const legacySchemaClient = {
    from() {
      return {
        insert(rows: unknown) {
          insertPayloads.push(rows);
          const firstRow = Array.isArray(rows) ? (rows[0] as Record<string, unknown>) : {};
          const hasTitleCol = 'title_badge' in firstRow;
          return {
            select() {
              return {
                async single() {
                  if (hasTitleCol) {
                    return {
                      data: null,
                      error: {
                        code: 'PGRST204',
                        message:
                          "Could not find the 'title_badge' column of 'hall_of_fame' in the schema cache",
                      },
                    };
                  }
                  return {
                    data: {
                      id: 'db-2027-fallback',
                      nickname: '새해군주',
                      faction: 'sunce',
                      turns: 11,
                      rank_grade: 'SS',
                      score: 12150,
                      lubu_defeated: true,
                      scenario_id: 'warlords_195',
                      created_at: '2027-01-01T00:05:00Z',
                    },
                    error: null,
                  };
                },
              };
            },
          };
        },
      };
    },
  } as unknown as SupabaseClient;

  const res = await submitHallOfFameEntry(
    {
      scenario_id: 'warlords_195',
      nickname: '새해군주',
      faction: 'sunce',
      rank: 'SS',
      turns: 11,
      lubu_defeated: true,
      score: 12150,
      title_badge: '전광석화',
    },
    legacySchemaClient
  );

  assert.equal(insertPayloads.length, 2);
  assert.equal(
    (insertPayloads[0] as Array<Record<string, unknown>>)[0].title_badge,
    '전광석화'
  );
  assert.equal(
    'title_badge' in (insertPayloads[1] as Array<Record<string, unknown>>)[0],
    false
  );
  assert.equal(res.source, 'supabase');
  assert.equal(res.entry.nickname, '새해군주');
  assert.equal(res.entry.title_badge, '전광석화');
});


