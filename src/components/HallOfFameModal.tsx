import { Fragment, useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Flame, Medal, Trophy, X } from 'lucide-react';
import { getAchievementTitleByLabelOrId } from '../game/codex';
import { VICTORY_RANK_STYLES, getScenarioFactionColor } from '../game/data';
import { SCENARIO_ORDER, getScenarioConfig } from '../game/scenarios';
import { sound } from '../game/sound';
import type { PlayableFactionId, ScenarioId } from '../game/types';
import {
  computeArchive2026Summary,
  fetchHallOfFame,
  filterHallOfFameBySeason,
  formatHallOfFameDateTime,
  getDefaultHallOfFameSeason,
  getEntrySeasonId,
  getHallOfFameFactionLabel,
  groupHallOfFameEntriesByNickname,
  isSupabaseConfigured,
  resolveSeasonTitleBadge,
  sortHallOfFameEntries,
  subscribeHallOfFameInserts,
  type HallOfFameEntry,
  type HallOfFameSeasonId,
} from '../lib/supabase';

interface HallOfFameModalProps {
  onClose: () => void;
  recentEntry?: HallOfFameEntry | null;
}

type ScenarioFilterTab = 'all' | ScenarioId;
type FactionFilterTab = 'all' | PlayableFactionId;

const SEASON_TABS: ReadonlyArray<{
  id: HallOfFameSeasonId;
  label: string;
  badge?: string;
}> = [
  { id: 'archive_2026', label: '2026 연말 결산', badge: '아카이브' },
  { id: 'season_2027', label: '2027 시즌', badge: 'NEW' },
];

const SCENARIO_FILTER_TABS: Array<{ id: ScenarioFilterTab; label: string }> = [
  { id: 'all', label: '전체' },
  ...SCENARIO_ORDER.map((id) => ({
    id,
    label: getScenarioConfig(id).filterLabel,
  })),
];

function getFactionFilterTabs(scenarioFilter: ScenarioFilterTab): Array<{
  id: FactionFilterTab;
  label: string;
}> {
  if (scenarioFilter === 'three_kingdoms') {
    return [
      { id: 'all', label: '전체 세력' },
      { id: 'wei', label: getHallOfFameFactionLabel('wei', 'three_kingdoms') },
      { id: 'shu', label: getHallOfFameFactionLabel('shu', 'three_kingdoms') },
      { id: 'wu', label: getHallOfFameFactionLabel('wu', 'three_kingdoms') },
    ];
  }
  if (scenarioFilter === 'anti_dongzhuo') {
    return [
      { id: 'all', label: '전체 세력' },
      { id: 'dongzhuo', label: getHallOfFameFactionLabel('dongzhuo', 'anti_dongzhuo') },
      { id: 'yuanshao', label: getHallOfFameFactionLabel('yuanshao', 'anti_dongzhuo') },
      { id: 'sunjian', label: getHallOfFameFactionLabel('sunjian', 'anti_dongzhuo') },
    ];
  }
  if (scenarioFilter === 'warlords_195') {
    return [
      { id: 'all', label: '전체 세력' },
      { id: 'yuanshao', label: getHallOfFameFactionLabel('yuanshao', 'warlords_195') },
      { id: 'wei', label: getHallOfFameFactionLabel('wei', 'warlords_195') },
      { id: 'sunce', label: getHallOfFameFactionLabel('sunce', 'warlords_195') },
    ];
  }
  if (scenarioFilter === 'late_three_kingdoms') {
    return [
      { id: 'all', label: '전체 세력' },
      { id: 'zhugeliang', label: getHallOfFameFactionLabel('zhugeliang', 'late_three_kingdoms') },
      { id: 'simayi', label: getHallOfFameFactionLabel('simayi', 'late_three_kingdoms') },
      { id: 'luxun', label: getHallOfFameFactionLabel('luxun', 'late_three_kingdoms') },
    ];
  }
  if (scenarioFilter === 'if_chaos') {
    return [
      { id: 'all', label: '전체 세력' },
      { id: 'lubu', label: getHallOfFameFactionLabel('lubu', 'if_chaos') },
      { id: 'yellow_turban', label: getHallOfFameFactionLabel('yellow_turban', 'if_chaos') },
      { id: 'yuanshu', label: getHallOfFameFactionLabel('yuanshu', 'if_chaos') },
      { id: 'menghuo', label: getHallOfFameFactionLabel('menghuo', 'if_chaos') },
    ];
  }
  return [
    { id: 'all', label: '전체 세력' },
    { id: 'wei', label: getHallOfFameFactionLabel('wei', 'three_kingdoms') },
    { id: 'shu', label: getHallOfFameFactionLabel('shu', 'three_kingdoms') },
    { id: 'wu', label: getHallOfFameFactionLabel('wu', 'three_kingdoms') },
    { id: 'dongzhuo', label: getHallOfFameFactionLabel('dongzhuo', 'anti_dongzhuo') },
    { id: 'yuanshao', label: getHallOfFameFactionLabel('yuanshao', 'anti_dongzhuo') },
    { id: 'sunjian', label: getHallOfFameFactionLabel('sunjian', 'anti_dongzhuo') },
    { id: 'sunce', label: getHallOfFameFactionLabel('sunce', 'warlords_195') },
    { id: 'zhugeliang', label: getHallOfFameFactionLabel('zhugeliang', 'late_three_kingdoms') },
    { id: 'simayi', label: getHallOfFameFactionLabel('simayi', 'late_three_kingdoms') },
    { id: 'luxun', label: getHallOfFameFactionLabel('luxun', 'late_three_kingdoms') },
    { id: 'lubu', label: getHallOfFameFactionLabel('lubu', 'if_chaos') },
    { id: 'yellow_turban', label: getHallOfFameFactionLabel('yellow_turban', 'if_chaos') },
    { id: 'yuanshu', label: getHallOfFameFactionLabel('yuanshu', 'if_chaos') },
    { id: 'menghuo', label: getHallOfFameFactionLabel('menghuo', 'if_chaos') },
  ];
}

type TopTierNumber = 1 | 2 | 3;

interface TopRankTierStyle {
  tier: TopTierNumber;
  title: string;
  label: string;
  crownFill: string;
  crownStroke: string;
  crownJewel: string;
  rankBg: string;
  rankBorder: string;
  rankText: string;
  titleBg: string;
  titleBorder: string;
  titleText: string;
  rowBgClass: string;
}

function getTopRankTier(position: number): TopRankTierStyle | null {
  if (position === 1) {
    return {
      tier: 1,
      title: '황제',
      label: '1위 황제',
      crownFill: '#f6d260',
      crownStroke: '#966608',
      crownJewel: '#c12c1d',
      rankBg: 'linear-gradient(135deg, #fce9a7 0%, #eac04e 100%)',
      rankBorder: '#b88314',
      rankText: '#5e3c02',
      titleBg: '#fcf0c7',
      titleBorder: '#cfa032',
      titleText: '#6c4704',
      rowBgClass: 'bg-[#fbf1d3]/85',
    };
  }
  if (position === 2) {
    return {
      tier: 2,
      title: '왕',
      label: '2위 왕',
      crownFill: '#dfe6ee',
      crownStroke: '#52606f',
      crownJewel: '#356899',
      rankBg: 'linear-gradient(135deg, #f2f5f8 0%, #d3dce6 100%)',
      rankBorder: '#7c8b9c',
      rankText: '#2f3a46',
      titleBg: '#edf1f5',
      titleBorder: '#97a6b8',
      titleText: '#35414f',
      rowBgClass: 'bg-[#f1f4f7]/80',
    };
  }
  if (position === 3) {
    return {
      tier: 3,
      title: '제후',
      label: '3위 제후',
      crownFill: '#e4a778',
      crownStroke: '#7d4016',
      crownJewel: '#9d4c14',
      rankBg: 'linear-gradient(135deg, #f4d9c2 0%, #d99f71 100%)',
      rankBorder: '#9e5725',
      rankText: '#592c0d',
      titleBg: '#f6e2d1',
      titleBorder: '#c27b48',
      titleText: '#693412',
      rowBgClass: 'bg-[#f7eae0]/80',
    };
  }
  return null;
}

function RankCrownIcon({
  tierStyle,
  className = 'h-3.5 w-3.5 shrink-0',
}: {
  tierStyle: TopRankTierStyle;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M3 17.5L4.8 8.5L9.2 12.2L12 5.5L14.8 12.2L19.2 8.5L21 17.5H3Z"
        fill={tierStyle.crownFill}
        stroke={tierStyle.crownStroke}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <rect
        x="3.5"
        y="17.5"
        width="17"
        height="2.8"
        rx="1.2"
        fill={tierStyle.crownFill}
        stroke={tierStyle.crownStroke}
        strokeWidth="1.5"
      />
      <circle cx="12" cy="14" r="1.4" fill={tierStyle.crownJewel} />
      <circle
        cx="12"
        cy="4.4"
        r="1.3"
        fill={tierStyle.crownFill}
        stroke={tierStyle.crownStroke}
        strokeWidth="1"
      />
    </svg>
  );
}

export function HallOfFameModal({ onClose, recentEntry }: HallOfFameModalProps) {
  const [activeSeason, setActiveSeason] = useState<HallOfFameSeasonId>(() =>
    recentEntry ? getEntrySeasonId(recentEntry) : getDefaultHallOfFameSeason()
  );
  const [activeScenario, setActiveScenario] = useState<ScenarioFilterTab>('all');
  const [activeFaction, setActiveFaction] = useState<FactionFilterTab>('all');
  const [entries, setEntries] = useState<HallOfFameEntry[]>([]);
  const [globalEntries, setGlobalEntries] = useState<HallOfFameEntry[]>([]);
  const [expandedKeys, setExpandedKeys] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState<'supabase' | 'local'>(
    isSupabaseConfigured ? 'supabase' : 'local'
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const recentEntryId = recentEntry?.id ?? null;

  const factionTabs = useMemo(() => getFactionFilterTabs(activeScenario), [activeScenario]);

  const handleSelectSeason = (nextSeason: HallOfFameSeasonId) => {
    sound.playClick();
    setActiveSeason(nextSeason);
    setExpandedKeys({});
  };

  const handleSelectScenario = (nextScenario: ScenarioFilterTab) => {
    sound.playClick();
    setActiveScenario(nextScenario);
    setExpandedKeys({});
    const nextTabs = getFactionFilterTabs(nextScenario);
    if (!nextTabs.some((t) => t.id === activeFaction)) {
      setActiveFaction('all');
    }
  };

  const toggleExpandGroup = (groupKey: string) => {
    sound.playClick();
    setExpandedKeys((prev) => ({
      ...prev,
      [groupKey]: !prev[groupKey],
    }));
  };

  // Load unfiltered records once (or on recentEntry update) so the 2026 Year-End Summary Banner always reflects global 2026 totals
  useEffect(() => {
    let cancelled = false;
    void fetchHallOfFame('all', 'all').then((res) => {
      if (cancelled) return;
      if (!res.error) {
        setGlobalEntries(res.entries);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [recentEntryId]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setErrorMsg(null);

    void fetchHallOfFame(activeFaction, activeScenario).then((res) => {
      if (cancelled) return;
      setEntries(res.entries);
      if (activeFaction === 'all' && activeScenario === 'all' && !res.error) {
        setGlobalEntries(res.entries);
      }
      setSource(res.source);
      setErrorMsg(res.error ?? null);
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [activeFaction, activeScenario, recentEntryId]);

  // Realtime INSERT subscription
  useEffect(() => {
    if (!isSupabaseConfigured) return;

    const unsubscribe = subscribeHallOfFameInserts((newRow) => {
      setGlobalEntries((prev) => {
        if (prev.some((item) => item.id === newRow.id)) return prev;
        return sortHallOfFameEntries([...prev, newRow], 500);
      });
      if (activeScenario !== 'all' && newRow.scenario_id !== activeScenario) return;
      if (activeFaction !== 'all' && newRow.faction !== activeFaction) return;
      setEntries((prev) => {
        if (prev.some((item) => item.id === newRow.id)) return prev;
        return sortHallOfFameEntries([...prev, newRow], 500);
      });
    });

    return unsubscribe;
  }, [activeFaction, activeScenario]);

  const seasonEntries = useMemo(
    () => filterHallOfFameBySeason(entries, activeSeason),
    [entries, activeSeason]
  );

  const groupedEntries = useMemo(
    () => groupHallOfFameEntriesByNickname(seasonEntries, 50),
    [seasonEntries]
  );

  const summary2026 = useMemo(() => {
    const sourceRows = globalEntries.length > 0 ? globalEntries : entries;
    return computeArchive2026Summary(sourceRows);
  }, [globalEntries, entries]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hof-modal-title"
      data-testid="hall-of-fame-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-4"
    >
      <div className="flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border-2 border-[#b49b6c] bg-[#faf3e3] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#dfd0b3] bg-[#f2e6ce] px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Trophy className="h-5 w-5 shrink-0 text-[#9a7222]" aria-hidden="true" />
              <h2
                id="hof-modal-title"
                className="font-display text-xl font-black text-[#1f1a14]"
              >
                명예의 전당
              </h2>
              {source === 'supabase' ? (
                <span
                  data-testid="hof-live-badge"
                  className="inline-flex items-center gap-1 rounded border border-[#2e7d4f]/45 bg-[#e4f1e9] px-2 py-0.5 text-[11px] font-bold text-[#1f5737] whitespace-nowrap"
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-[#2e7d4f]"
                    aria-hidden="true"
                  />
                  실시간 연동중
                </span>
              ) : (
                <span
                  data-testid="hof-local-badge"
                  className="rounded border border-[#c7ae7c] bg-[#efe1be] px-2 py-0.5 text-[11px] font-semibold text-[#6c511f]"
                >
                  로컬 미리보기 모드 (배포 시 실시간 랭킹 연동)
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-[#635440] break-keep">
              딸깍 삼국지 — 천하통일 상위 50위 영웅 기록 (동일 닉네임 최고 점수 대표 1건 등재)
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            aria-label="명예의 전당 닫기"
            data-testid="btn-close-hof"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[#5c4f3d] hover:bg-[#e4d5b6]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Season Tabs + Scenario & Faction Filter Tabs */}
        <div className="space-y-2 border-b border-[#dfd0b3] bg-[#f7eedb] px-4 py-2.5 sm:px-5">
          {/* Season Switcher Tabs (KST 2026 Year-End Archive vs 2027 New Season) */}
          <div
            role="tablist"
            aria-label="시즌 선택"
            data-testid="hof-season-tablist"
            className="grid grid-cols-2 gap-1.5 rounded-md border border-[#cdb993] bg-[#ebe0c7] p-1"
          >
            {SEASON_TABS.map((seasonTab) => {
              const active = activeSeason === seasonTab.id;
              return (
                <button
                  key={seasonTab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`hof-season-${seasonTab.id}`}
                  onClick={() => handleSelectSeason(seasonTab.id)}
                  className={`inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded px-2.5 py-1 font-display text-xs font-black transition-all whitespace-nowrap sm:text-sm ${
                    active
                      ? seasonTab.id === 'archive_2026'
                        ? 'bg-gradient-to-r from-[#5a3b0c] via-[#7c5112] to-[#5a3b0c] text-[#fef3c7] shadow-xs'
                        : 'bg-gradient-to-r from-[#7e1b14] via-[#9e2a22] to-[#7e1b14] text-[#fef3c7] shadow-xs'
                      : 'text-[#524636] hover:bg-[#f7efe0] hover:text-[#1f1a14]'
                  }`}
                >
                  <span>{seasonTab.label}</span>
                  {seasonTab.badge && (
                    <span
                      className={`rounded px-1.5 py-0.5 font-sans text-[10px] font-extrabold leading-none ${
                        active
                          ? 'bg-[#fde68a] text-[#451a03]'
                          : seasonTab.id === 'season_2027'
                            ? 'bg-[#9e2a22] text-[#fef3c7]'
                            : 'bg-[#d6c4a0] text-[#4a3b28]'
                      }`}
                    >
                      {seasonTab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div
            role="tablist"
            aria-label="시나리오별 순위 필터"
            className="flex flex-wrap items-center gap-1.5"
          >
            {SCENARIO_FILTER_TABS.map((tab) => {
              const active = activeScenario === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`hof-scenario-${tab.id}`}
                  onClick={() => handleSelectScenario(tab.id)}
                  className={`min-h-[34px] rounded-md px-3 py-1 font-display text-xs font-bold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#8d1f17] text-[#faf4e6] shadow-2xs'
                      : 'border border-[#d1c0a0] bg-[#faf4e6] text-[#524636] hover:bg-[#ede2cc]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div
            role="tablist"
            aria-label="세력별 순위 필터"
            className="flex flex-wrap items-center gap-1.5"
          >
            {factionTabs.map((tab) => {
              const active = activeFaction === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`hof-tab-${tab.id}`}
                  onClick={() => {
                    sound.playClick();
                    setActiveFaction(tab.id);
                    setExpandedKeys({});
                  }}
                  className={`min-h-[30px] rounded-md px-2.5 py-0.5 text-[11px] font-bold transition-colors whitespace-nowrap sm:text-xs ${
                    active
                      ? 'bg-[#231f1a] text-[#faf4e6]'
                      : 'border border-[#d6c6a8] bg-[#fdf9f0] text-[#5c4f3d] hover:bg-[#ede2cc]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto px-3.5 py-3 sm:px-5">
          {/* 2026 Year-End Settlement Summary Banner (shown on 2026 Archive tab) */}
          {activeSeason === 'archive_2026' && (
            <section
              aria-label="2026 연말 결산 요약"
              data-testid="hof-2026-summary-banner"
              className="mb-3 rounded-lg border border-[#cfa44a] bg-gradient-to-br from-[#fdf5dc] via-[#f8ebd0] to-[#f2dfc0] p-3 shadow-2xs"
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5">
                <span className="font-display text-xs font-black text-[#5c3b06] sm:text-[13px]">
                  📜 2026 연말 결산 명예 아카이브 (~2026.12.31 KST)
                </span>
                <span className="rounded border border-[#cfa44a]/70 bg-[#fff9ea] px-1.5 py-0.5 text-[10px] font-bold text-[#784f0a] whitespace-nowrap">
                  영구 보존
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div className="rounded border border-[#dec48d] bg-[#fffaf0]/85 px-2.5 py-1.5">
                  <div className="text-[10.5px] font-semibold text-[#7a6342]">
                    2026 총 천하통일 기록 수
                  </div>
                  <div
                    data-testid="hof-2026-total-count"
                    className="mt-0.5 font-display text-sm font-black tabular-nums text-[#231a0e]"
                  >
                    {summary2026.totalUnifications.toLocaleString('ko-KR')}건
                  </div>
                </div>

                <div className="rounded border border-[#dec48d] bg-[#fffaf0]/85 px-2.5 py-1.5">
                  <div className="text-[10.5px] font-semibold text-[#7a6342]">
                    2026 최고 점수 군주
                  </div>
                  <div
                    data-testid="hof-2026-top-lord"
                    className="mt-0.5 truncate font-display text-sm font-black text-[#7e1b14]"
                  >
                    {summary2026.topLord
                      ? `${summary2026.topLord.nickname} · ${summary2026.topLord.score.toLocaleString('ko-KR')}점`
                      : '집계 대기'}
                  </div>
                </div>

                <div className="rounded border border-[#dec48d] bg-[#fffaf0]/85 px-2.5 py-1.5">
                  <div className="text-[10.5px] font-semibold text-[#7a6342]">
                    2026 최다 통일 군웅 TOP 3
                  </div>
                  <div
                    data-testid="hof-2026-top-factions"
                    className="mt-0.5 text-xs font-extrabold leading-snug text-[#3d2c14] break-keep"
                  >
                    {summary2026.topFactions.length > 0
                      ? summary2026.topFactions
                          .map((f, i) => `${i + 1}위 ${f.rulerName}(${f.count})`)
                          .join(' · ')
                      : '집계 대기'}
                  </div>
                </div>
              </div>
            </section>
          )}

          {errorMsg && (
            <p
              role="alert"
              data-testid="hof-fetch-error"
              className="mb-3 rounded border border-[#c98b78] bg-[#faece7] px-3 py-2 text-xs font-medium text-[#8a2e22]"
            >
              {errorMsg}
            </p>
          )}

          {loading ? (
            <div className="py-12 text-center text-sm text-[#6b5c47]">
              영웅 기록을 불러오는 중...
            </div>
          ) : groupedEntries.length === 0 ? (
            <div
              data-testid="hof-empty-state"
              className="flex flex-col items-center justify-center py-12 text-center"
            >
              <Medal className="mb-2.5 h-9 w-9 text-[#b09a72]" aria-hidden="true" />
              <p className="font-display text-base font-bold text-[#3b3227] break-keep">
                {activeSeason === 'season_2027'
                  ? '2027 새 시즌의 첫 천하통일 주인공을 기다리고 있습니다!'
                  : '아직 등재된 영웅이 없습니다'}
              </p>
              <p className="mt-1 text-xs text-[#6f5f4b] break-keep">
                {activeSeason === 'season_2027'
                  ? '2027년 1월 1일(KST) 이후 달성한 통일 기록이 새 시즌 랭킹에 등재됩니다.'
                  : '15개 성지를 모두 점령하고 명예의 전당에 첫 이름을 새겨 보세요!'}
              </p>
            </div>
          ) : (
            <>
              {/* Mobile Compact List (< sm) — Zero horizontal overflow on 390px */}
              <ul
                aria-label="명예의 전당 순위 목록"
                data-testid="hof-mobile-list"
                className="divide-y divide-[#e6d8bd] sm:hidden"
              >
                {groupedEntries.map((group, idx) => {
                  const entry = group.representative;
                  const extraEntries = group.extraEntries;
                  const extraCount = extraEntries.length;
                  const isExpanded = Boolean(expandedKeys[group.key]);
                  const pos = idx + 1;
                  const topTier = getTopRankTier(pos);
                  const rankStyle = VICTORY_RANK_STYLES[entry.rank] ?? VICTORY_RANK_STYLES.C;
                  const factionPalette = getScenarioFactionColor(entry.faction, entry.scenario_id);
                  const factionLabel = getHallOfFameFactionLabel(entry.faction, entry.scenario_id);
                  const scenarioInfo = getScenarioConfig(entry.scenario_id);
                  const ambushPalette = getScenarioFactionColor(
                    scenarioInfo.ambushFaction,
                    entry.scenario_id
                  );
                  const formattedDate = formatHallOfFameDateTime(entry.created_at);
                  const seasonBadgeLabel = resolveSeasonTitleBadge(entry, activeSeason);
                  const titleBadgeDef = getAchievementTitleByLabelOrId(seasonBadgeLabel);

                  return (
                    <li
                      key={group.key}
                      data-testid={`hof-mobile-row-${pos}`}
                      className={`py-2.5 px-1.5 ${
                        topTier ? `rounded-sm ${topTier.rowBgClass}` : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        {/* Left: Rank Badge / Crown */}
                        <div className="mt-0.5 shrink-0">
                          {topTier ? (
                            <span
                              aria-label={topTier.label}
                              data-testid={`hof-mobile-crown-${pos}`}
                              className="inline-flex h-6 min-w-[38px] items-center justify-center gap-0.5 rounded border px-1 font-display text-xs font-black tabular-nums whitespace-nowrap shadow-2xs"
                              style={{
                                background: topTier.rankBg,
                                borderColor: topTier.rankBorder,
                                color: topTier.rankText,
                              }}
                            >
                              <RankCrownIcon tierStyle={topTier} className="h-3.5 w-3.5 shrink-0" />
                              <span>{pos}</span>
                            </span>
                          ) : (
                            <span className="inline-flex h-6 min-w-[38px] items-center justify-center font-semibold text-xs text-[#6c5d49] tabular-nums">
                              {pos}
                            </span>
                          )}
                        </div>

                        {/* Middle: Top-3 Title + Nickname + 2027 Achievement Seal + 7-Tier Rank Seal + Meta */}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1 min-w-0">
                            {topTier && (
                              <span
                                data-testid={`hof-mobile-title-${pos}`}
                                className="inline-flex shrink-0 items-center rounded border px-1.5 py-0.5 text-[10px] font-black leading-none whitespace-nowrap"
                                style={{
                                  backgroundColor: topTier.titleBg,
                                  borderColor: topTier.titleBorder,
                                  color: topTier.titleText,
                                }}
                              >
                                {topTier.title}
                              </span>
                            )}
                            <span className="min-w-0 max-w-full truncate text-sm font-bold text-[#1f1a14]">
                              {entry.nickname}
                            </span>
                            {titleBadgeDef && (
                              <span
                                data-testid={`hof-mobile-badge-${pos}`}
                                className="inline-flex shrink-0 items-center rounded border px-1.5 py-0.5 font-display text-[10px] font-black leading-none whitespace-nowrap"
                                style={{
                                  backgroundColor: titleBadgeDef.sealBg,
                                  borderColor: titleBadgeDef.sealBorder,
                                  color: titleBadgeDef.sealText,
                                }}
                              >
                                {titleBadgeDef.label}
                              </span>
                            )}
                            <span
                              data-testid={`hof-mobile-rank-${pos}`}
                              className="inline-flex shrink-0 items-center justify-center rounded border px-1.5 py-0.5 font-display text-[10px] font-black leading-none whitespace-nowrap"
                              style={{
                                background: rankStyle.badgeBg,
                                borderColor: rankStyle.badgeBorder,
                                color: rankStyle.badgeText,
                                boxShadow: rankStyle.badgeShadow,
                              }}
                            >
                              {entry.rank}등급
                            </span>
                          </div>

                          <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-[#594b3a]">
                            {activeScenario === 'all' && (
                              <span className="rounded border border-[#d6c4a0] bg-[#f3e7cf] px-1 py-0 text-[10px] font-semibold text-[#6a5535] whitespace-nowrap">
                                {scenarioInfo.filterLabel}
                              </span>
                            )}
                            <span
                              data-testid={`hof-mobile-faction-${pos}`}
                              className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[10.5px] font-bold leading-none whitespace-nowrap"
                              style={{
                                backgroundColor: factionPalette.softBg,
                                color: factionPalette.darkColor,
                              }}
                            >
                              <span
                                className="inline-block h-2 w-2 shrink-0 rounded-[2px]"
                                style={{ backgroundColor: factionPalette.color }}
                                aria-hidden="true"
                              />
                              {factionLabel}
                            </span>
                            <span aria-hidden="true" className="text-[#b6a68d]">
                              ·
                            </span>
                            <span className="tabular-nums whitespace-nowrap">{entry.turns}턴</span>
                            {entry.lubu_defeated && (
                              <span
                                title={`${scenarioInfo.ambushDefeatLabel} 보너스 (+1,500)`}
                                className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-bold whitespace-nowrap"
                                style={{
                                  backgroundColor: ambushPalette.softBg,
                                  color: ambushPalette.darkColor,
                                }}
                              >
                                <Flame className="h-2.5 w-2.5" aria-hidden="true" />
                                {scenarioInfo.ambushDefeatLabel}
                              </span>
                            )}
                          </div>

                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            {formattedDate && (
                              <time
                                dateTime={entry.created_at ?? undefined}
                                data-testid={`hof-mobile-time-${pos}`}
                                className="text-[11px] leading-tight text-[#7c6d58] tabular-nums whitespace-nowrap"
                              >
                                {formattedDate}
                              </time>
                            )}
                            {extraCount > 0 && (
                              <button
                                type="button"
                                aria-expanded={isExpanded}
                                data-testid={`hof-mobile-expand-${pos}`}
                                onClick={() => toggleExpandGroup(group.key)}
                                className="inline-flex items-center gap-0.5 rounded border border-[#cbb792] bg-[#f4ead5] px-1.5 py-0.5 text-[10.5px] font-bold text-[#5c4829] hover:bg-[#eadbc0] whitespace-nowrap"
                              >
                                <span>
                                  {isExpanded ? `외 ${extraCount}건 접기` : `외 ${extraCount}건 펼치기`}
                                </span>
                                {isExpanded ? (
                                  <ChevronUp className="h-3 w-3 shrink-0" aria-hidden="true" />
                                ) : (
                                  <ChevronDown className="h-3 w-3 shrink-0" aria-hidden="true" />
                                )}
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Right: Score */}
                        <div className="shrink-0 text-right pl-1">
                          <span className="font-display text-sm font-black tabular-nums text-[#1f1a14] whitespace-nowrap">
                            {entry.score.toLocaleString('ko-KR')}
                          </span>
                          <span className="ml-0.5 text-[10px] font-semibold text-[#6b5c47]">점</span>
                        </div>
                      </div>

                      {/* Mobile Expandable Accordion for Same-Nickname Extra Records */}
                      {extraCount > 0 && isExpanded && (
                        <ul
                          data-testid={`hof-mobile-accordion-${pos}`}
                          className="mt-2 ml-9 space-y-1.5 rounded border border-[#dfd0b3] bg-[#f5ecda]/90 p-2 text-[11px]"
                        >
                          {extraEntries.map((sub) => {
                            const subScenario = getScenarioConfig(sub.scenario_id);
                            const subPalette = getScenarioFactionColor(sub.faction, sub.scenario_id);
                            const subFactionLabel = getHallOfFameFactionLabel(
                              sub.faction,
                              sub.scenario_id
                            );
                            const subRankStyle =
                              VICTORY_RANK_STYLES[sub.rank] ?? VICTORY_RANK_STYLES.C;
                            const subDate = formatHallOfFameDateTime(sub.created_at);

                            return (
                              <li
                                key={sub.id}
                                className="flex items-center justify-between gap-2 border-b border-[#e5d8be] pb-1 last:border-b-0 last:pb-0"
                              >
                                <div className="min-w-0 flex flex-wrap items-center gap-1">
                                  <span className="rounded border border-[#d6c4a0] bg-[#fbf5e8] px-1 py-0 text-[10px] font-semibold text-[#6a5535] whitespace-nowrap">
                                    {subScenario.filterLabel}
                                  </span>
                                  <span
                                    className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold leading-none whitespace-nowrap"
                                    style={{
                                      backgroundColor: subPalette.softBg,
                                      color: subPalette.darkColor,
                                    }}
                                  >
                                    {subFactionLabel}
                                  </span>
                                  <span
                                    className="inline-flex items-center rounded border px-1 py-0.5 font-display text-[9.5px] font-black leading-none whitespace-nowrap"
                                    style={{
                                      background: subRankStyle.badgeBg,
                                      borderColor: subRankStyle.badgeBorder,
                                      color: subRankStyle.badgeText,
                                    }}
                                  >
                                    {sub.rank}
                                  </span>
                                  <span className="tabular-nums text-[#594b3a] whitespace-nowrap">
                                    {sub.turns}턴
                                  </span>
                                  {subDate && (
                                    <span className="tabular-nums text-[10px] text-[#7c6d58] whitespace-nowrap">
                                      {subDate}
                                    </span>
                                  )}
                                </div>
                                <span className="shrink-0 font-display text-xs font-bold tabular-nums text-[#3b3022] whitespace-nowrap">
                                  {sub.score.toLocaleString('ko-KR')}점
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>

              {/* Desktop / Tablet Table (>= sm) */}
              <div className="hidden overflow-x-auto sm:block">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#d9c9aa] text-[11px] font-semibold text-[#6a5b46]">
                      <th className="py-2 pr-2 w-16 whitespace-nowrap">순위</th>
                      <th className="py-2 px-2">닉네임 / 등록일</th>
                      <th className="py-2 px-2 whitespace-nowrap">세력</th>
                      <th className="py-2 px-2 text-center whitespace-nowrap">등급</th>
                      <th className="py-2 px-2 text-right whitespace-nowrap">턴</th>
                      <th className="py-2 px-2 text-center whitespace-nowrap">토벌</th>
                      <th className="py-2 pl-2 text-right whitespace-nowrap">점수</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e8dcc4]">
                    {groupedEntries.map((group, idx) => {
                      const entry = group.representative;
                      const extraEntries = group.extraEntries;
                      const extraCount = extraEntries.length;
                      const isExpanded = Boolean(expandedKeys[group.key]);
                      const pos = idx + 1;
                      const topTier = getTopRankTier(pos);
                      const rankStyle = VICTORY_RANK_STYLES[entry.rank] ?? VICTORY_RANK_STYLES.C;
                      const factionPalette = getScenarioFactionColor(entry.faction, entry.scenario_id);
                      const factionLabel = getHallOfFameFactionLabel(entry.faction, entry.scenario_id);
                      const scenarioInfo = getScenarioConfig(entry.scenario_id);
                      const ambushPalette = getScenarioFactionColor(
                        scenarioInfo.ambushFaction,
                        entry.scenario_id
                      );
                      const formattedDate = formatHallOfFameDateTime(entry.created_at);
                      const desktopSeasonBadge = resolveSeasonTitleBadge(entry, activeSeason);
                      const desktopTitleBadgeDef = getAchievementTitleByLabelOrId(desktopSeasonBadge);

                      return (
                        <Fragment key={group.key}>
                          <tr
                            data-testid={`hof-row-${pos}`}
                            className={topTier ? topTier.rowBgClass : undefined}
                          >
                            <td className="py-2.5 pr-2 align-middle whitespace-nowrap">
                              {topTier ? (
                                <span
                                  aria-label={topTier.label}
                                  data-testid={`hof-crown-${pos}`}
                                  className="inline-flex h-6 min-w-[42px] items-center justify-center gap-1 rounded border px-1.5 font-display text-xs font-black tabular-nums whitespace-nowrap shadow-2xs"
                                  style={{
                                    background: topTier.rankBg,
                                    borderColor: topTier.rankBorder,
                                    color: topTier.rankText,
                                  }}
                                >
                                  <RankCrownIcon tierStyle={topTier} className="h-3.5 w-3.5 shrink-0" />
                                  <span>{pos}</span>
                                </span>
                              ) : (
                                <span className="inline-flex min-w-[42px] justify-center font-semibold text-[#6c5d49] tabular-nums">
                                  {pos}
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-2 max-w-[260px] align-middle">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                                  {topTier && (
                                    <span
                                      data-testid={`hof-title-${pos}`}
                                      className="inline-flex shrink-0 items-center rounded border px-1.5 py-0.5 text-[10px] font-black leading-none whitespace-nowrap"
                                      style={{
                                        backgroundColor: topTier.titleBg,
                                        borderColor: topTier.titleBorder,
                                        color: topTier.titleText,
                                      }}
                                    >
                                      {topTier.title}
                                    </span>
                                  )}
                                  <span className="truncate font-bold text-[#1f1a14]">
                                    {entry.nickname}
                                  </span>
                                  {desktopTitleBadgeDef && (
                                    <span
                                      data-testid={`hof-badge-${pos}`}
                                      className="inline-flex shrink-0 items-center rounded border px-1.5 py-0.5 font-display text-[10px] font-black leading-none whitespace-nowrap"
                                      style={{
                                        backgroundColor: desktopTitleBadgeDef.sealBg,
                                        borderColor: desktopTitleBadgeDef.sealBorder,
                                        color: desktopTitleBadgeDef.sealText,
                                      }}
                                    >
                                      {desktopTitleBadgeDef.label}
                                    </span>
                                  )}
                                  {extraCount > 0 && (
                                    <button
                                      type="button"
                                      aria-expanded={isExpanded}
                                      data-testid={`hof-expand-${pos}`}
                                      onClick={() => toggleExpandGroup(group.key)}
                                      className="inline-flex shrink-0 items-center gap-0.5 rounded border border-[#cbb792] bg-[#f4ead5] px-1.5 py-0.5 text-[10.5px] font-bold text-[#5c4829] transition-colors hover:bg-[#eadbc0] whitespace-nowrap"
                                    >
                                      <span>
                                        {isExpanded
                                          ? `외 ${extraCount}건 접기`
                                          : `외 ${extraCount}건 펼치기`}
                                      </span>
                                      {isExpanded ? (
                                        <ChevronUp className="h-3 w-3 shrink-0" aria-hidden="true" />
                                      ) : (
                                        <ChevronDown className="h-3 w-3 shrink-0" aria-hidden="true" />
                                      )}
                                    </button>
                                  )}
                                </div>
                                <div className="mt-0.5 flex items-center gap-1.5">
                                  {activeScenario === 'all' && (
                                    <span className="rounded border border-[#d6c4a0] bg-[#f3e7cf] px-1 py-0 text-[10px] font-semibold text-[#6a5535] whitespace-nowrap">
                                      {scenarioInfo.filterLabel}
                                    </span>
                                  )}
                                  {formattedDate && (
                                    <time
                                      dateTime={entry.created_at ?? undefined}
                                      data-testid={`hof-time-${pos}`}
                                      className="text-[11px] font-normal leading-tight text-[#7c6d58] tabular-nums whitespace-nowrap"
                                    >
                                      {formattedDate}
                                    </time>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="py-2.5 px-2 align-middle whitespace-nowrap">
                              <span
                                data-testid={`hof-faction-${pos}`}
                                className="inline-flex shrink-0 items-center gap-1.5 rounded px-1.5 py-0.5 text-xs font-bold leading-tight whitespace-nowrap"
                                style={{
                                  backgroundColor: factionPalette.softBg,
                                  color: factionPalette.darkColor,
                                }}
                              >
                                <span
                                  className="inline-block h-2.5 w-2.5 shrink-0 rounded-[2px]"
                                  style={{ backgroundColor: factionPalette.color }}
                                  aria-hidden="true"
                                />
                                {factionLabel}
                              </span>
                            </td>
                            <td className="py-2.5 px-2 text-center align-middle whitespace-nowrap">
                              <span
                                data-testid={`hof-rank-${pos}`}
                                className="inline-flex min-w-[34px] items-center justify-center rounded border px-1.5 py-0.5 font-display text-xs font-black leading-none whitespace-nowrap"
                                style={{
                                  background: rankStyle.badgeBg,
                                  borderColor: rankStyle.badgeBorder,
                                  color: rankStyle.badgeText,
                                  boxShadow: rankStyle.badgeShadow,
                                }}
                              >
                                {entry.rank}
                              </span>
                            </td>
                            <td className="py-2.5 px-2 text-right align-middle tabular-nums text-[#4a3e2e] whitespace-nowrap">
                              {entry.turns}턴
                            </td>
                            <td className="py-2.5 px-2 text-center align-middle whitespace-nowrap">
                              {entry.lubu_defeated ? (
                                <span
                                  title={`${scenarioInfo.ambushDefeatLabel} 보너스 (+1,500)`}
                                  className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[11px] font-bold"
                                  style={{
                                    backgroundColor: ambushPalette.softBg,
                                    color: ambushPalette.darkColor,
                                  }}
                                >
                                  <Flame className="h-3 w-3" aria-hidden="true" />
                                  토벌
                                </span>
                              ) : (
                                <span className="text-[#a0917a]">-</span>
                              )}
                            </td>
                            <td className="py-2.5 pl-2 text-right align-middle font-display font-black tabular-nums text-[#1f1a14] whitespace-nowrap">
                              {entry.score.toLocaleString('ko-KR')}
                            </td>
                          </tr>

                          {extraCount > 0 && isExpanded && (
                            <tr
                              data-testid={`hof-accordion-${pos}`}
                              className="bg-[#f5ecda]/80"
                            >
                              <td colSpan={7} className="px-4 py-2">
                                <div className="space-y-1 rounded border border-[#dfd0b3] bg-[#fbf6ea] px-3 py-2 text-xs">
                                  {extraEntries.map((sub, subIdx) => {
                                    const subScenario = getScenarioConfig(sub.scenario_id);
                                    const subPalette = getScenarioFactionColor(
                                      sub.faction,
                                      sub.scenario_id
                                    );
                                    const subFactionLabel = getHallOfFameFactionLabel(
                                      sub.faction,
                                      sub.scenario_id
                                    );
                                    const subAmbushPalette = getScenarioFactionColor(
                                      subScenario.ambushFaction,
                                      sub.scenario_id
                                    );
                                    const subRankStyle =
                                      VICTORY_RANK_STYLES[sub.rank] ?? VICTORY_RANK_STYLES.C;
                                    const subDate = formatHallOfFameDateTime(sub.created_at);

                                    return (
                                      <div
                                        key={sub.id}
                                        className="flex items-center justify-between gap-3 border-b border-[#ebe0c9] py-1 last:border-b-0 last:pb-0"
                                      >
                                        <div className="flex items-center gap-2 min-w-0">
                                          <span className="tabular-nums text-[11px] font-semibold text-[#87755d]">
                                            #{subIdx + 2}
                                          </span>
                                          <span className="rounded border border-[#d6c4a0] bg-[#f3e7cf] px-1.5 py-0.5 text-[10.5px] font-semibold text-[#6a5535] whitespace-nowrap">
                                            {subScenario.filterLabel}
                                          </span>
                                          <span
                                            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-bold leading-tight whitespace-nowrap"
                                            style={{
                                              backgroundColor: subPalette.softBg,
                                              color: subPalette.darkColor,
                                            }}
                                          >
                                            <span
                                              className="inline-block h-2 w-2 shrink-0 rounded-[2px]"
                                              style={{ backgroundColor: subPalette.color }}
                                              aria-hidden="true"
                                            />
                                            {subFactionLabel}
                                          </span>
                                          <span
                                            className="inline-flex min-w-[28px] items-center justify-center rounded border px-1 py-0.5 font-display text-[10.5px] font-black leading-none whitespace-nowrap"
                                            style={{
                                              background: subRankStyle.badgeBg,
                                              borderColor: subRankStyle.badgeBorder,
                                              color: subRankStyle.badgeText,
                                            }}
                                          >
                                            {sub.rank}
                                          </span>
                                          <span className="tabular-nums text-[#4a3e2e] whitespace-nowrap">
                                            {sub.turns}턴
                                          </span>
                                          {sub.lubu_defeated && (
                                            <span
                                              className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-bold whitespace-nowrap"
                                              style={{
                                                backgroundColor: subAmbushPalette.softBg,
                                                color: subAmbushPalette.darkColor,
                                              }}
                                            >
                                              <Flame className="h-2.5 w-2.5" aria-hidden="true" />
                                              토벌
                                            </span>
                                          )}
                                          {subDate && (
                                            <span className="tabular-nums text-[11px] text-[#7c6d58] whitespace-nowrap">
                                              {subDate}
                                            </span>
                                          )}
                                        </div>
                                        <span className="font-display font-bold tabular-nums text-[#2c241b] whitespace-nowrap">
                                          {sub.score.toLocaleString('ko-KR')}점
                                        </span>
                                      </div>
                                    );
                                  })}
                                </div>
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-[#dfd0b3] bg-[#f3e8d2] px-4 py-3 sm:px-5">
          <p className="min-w-0 flex-1 text-[11px] leading-snug text-[#6a5b46] break-keep">
            점수 = 기본(최대 10,000) + 반란군 토벌(1,500) + 잔여 병력(최대 1,500)
          </p>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            data-testid="btn-footer-close-hof"
            className="min-h-[38px] shrink-0 rounded-md bg-[#231f1a] px-4 py-1.5 text-xs font-bold text-[#faf4e6] hover:bg-[#383128] whitespace-nowrap"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}
