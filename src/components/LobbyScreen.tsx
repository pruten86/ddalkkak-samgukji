import { useEffect } from 'react';
import { ArrowLeft, Bell, BookMarked, Trophy, Volume2 } from 'lucide-react';
import {
  FACTIONS,
  VICTORY_RANK_GUIDE_TEXT,
  getScenarioFactionColor,
  getScenarioFactionLabel,
  getScenarioFactionStats,
} from '../game/data';
import {
  SCENARIO_ORDER,
  getScenarioConfig,
  getScenarioFactionStartSummary,
} from '../game/scenarios';
import type { PlayableFactionId, ScenarioId } from '../game/types';
import { LATEST_UPDATE_VERSION } from '../game/updates';
import { playVoice, preloadScenarioVoices } from '../game/voices';
import { LordPortrait } from './LordPortrait';

interface LobbyScreenProps {
  selectedScenario: ScenarioId;
  selectedFaction: PlayableFactionId;
  onSelectScenario: (scenarioId: ScenarioId) => void;
  onSelectFaction: (faction: PlayableFactionId) => void;
  onStart: () => void;
  onBackToSplash: () => void;
  onOpenHallOfFame: () => void;
  onOpenCodex?: () => void;
  hasUnreadUpdate?: boolean;
  onOpenUpdates?: () => void;
}

function getDisplayFactionOrder(scenarioId: ScenarioId): PlayableFactionId[] {
  if (scenarioId === 'three_kingdoms') {
    return ['wei', 'shu', 'wu'];
  }
  return [...getScenarioConfig(scenarioId).majorFactions];
}

export function getLobbyFactionCardTitle(
  factionId: PlayableFactionId,
  scenarioId: ScenarioId
): string {
  if (scenarioId === 'warlords_195' && factionId === 'wei') {
    return '조조군 (조조)';
  }
  return getScenarioFactionLabel(factionId, scenarioId);
}

export function getLobbyStartButtonLabel(factionId: PlayableFactionId): string {
  return `${FACTIONS[factionId].ruler} 세력으로 출정하기`;
}

export function LobbyScreen({
  selectedScenario,
  selectedFaction,
  onSelectScenario,
  onSelectFaction,
  onStart,
  onBackToSplash,
  onOpenHallOfFame,
  onOpenCodex,
  hasUnreadUpdate = false,
  onOpenUpdates,
}: LobbyScreenProps) {
  const scenario = getScenarioConfig(selectedScenario);
  const isMultiCapital = scenario.capitalCityIds.length > 1;
  const factionOrder = getDisplayFactionOrder(selectedScenario);
  const activeFaction = factionOrder.includes(selectedFaction)
    ? selectedFaction
    : scenario.defaultFaction;
  const activePalette = getScenarioFactionColor(activeFaction, selectedScenario);

  useEffect(() => {
    preloadScenarioVoices(selectedScenario);
  }, [selectedScenario]);

  return (
    <main className="relative min-h-[100dvh] w-full overflow-hidden hanji-surface flex flex-col justify-between">
      {/* Subtle Hanji Ink-Wash Scroll Backdrop */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute inset-0 bg-gradient-to-r from-[#f4ebd8]/94 via-[#f4ebd8]/82 to-[#f4ebd8]/40" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#ebe0c8]/88 via-transparent to-[#f4ebd8]/45" />
      </div>

      {/* Top Navigation Bar with ← 타이틀로 */}
      <div className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-5 pt-5 sm:px-10 lg:px-14">
        <button
          type="button"
          onClick={onBackToSplash}
          data-testid="btn-back-splash"
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[#c6b391] bg-[#faf4e6]/90 px-3.5 py-2 text-xs font-semibold text-[#3a3025] shadow-xs transition-colors hover:bg-[#efe4cc] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#231f1a] sm:text-sm whitespace-nowrap"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>타이틀로</span>
        </button>

        <div className="flex items-center gap-2 sm:gap-2.5">
          <span
            data-testid="lobby-top-capital-hint"
            className="hidden text-xs font-medium text-[#6a5b47] lg:inline"
          >
            {isMultiCapital
              ? '삼국 수도 성도·허창·건업 점령 시 매 턴 +15 병력 · 수성 +10%'
              : '황성 낙양 점령 시 매 턴 +20 병력 · 방어 +10%'}
          </span>

          {onOpenCodex && (
            <button
              type="button"
              onClick={onOpenCodex}
              data-testid="btn-lobby-codex"
              aria-label="삼국 도감 보기"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#c6b391] bg-[#faf4e6]/95 px-3 py-2 text-xs font-bold text-[#3a3025] shadow-xs transition-colors hover:bg-[#efe4cc] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#231f1a] whitespace-nowrap sm:px-3.5"
            >
              <BookMarked className="h-3.5 w-3.5 shrink-0 text-[#7c2d12]" aria-hidden="true" />
              <span>삼국 도감</span>
            </button>
          )}

          {onOpenUpdates && (
            <button
              type="button"
              onClick={onOpenUpdates}
              data-testid="btn-lobby-updates"
              aria-label={`업데이트 소식 ${LATEST_UPDATE_VERSION} 보기`}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#c6b391] bg-[#faf4e6]/95 px-3 py-2 text-xs font-bold text-[#3a3025] shadow-xs transition-colors hover:bg-[#efe4cc] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#231f1a] whitespace-nowrap sm:px-3.5"
            >
              <Bell className="h-3.5 w-3.5 shrink-0 text-[#9e2a22]" aria-hidden="true" />
              <span>업데이트 소식</span>
              <span
                data-testid="lobby-updates-version"
                className="font-display text-[11px] font-black tracking-wide text-[#7c2d12]"
              >
                {LATEST_UPDATE_VERSION}
              </span>
              {hasUnreadUpdate && (
                <span
                  data-testid="lobby-updates-new-badge"
                  className="inline-flex items-center gap-1 rounded-full bg-[#b91c1c] px-1.5 py-0.5 text-[10px] font-extrabold leading-none text-[#fef3c7]"
                >
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#fca5a5]"
                    aria-hidden="true"
                  />
                  <span>NEW</span>
                </span>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Main Lobby Content */}
      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-5 py-6 sm:px-10 lg:px-14">
        <div className="max-w-4xl">
          {/* Official Brand Lockup */}
          <div className="mb-4 flex items-center gap-3.5">
            <svg
              viewBox="0 0 64 64"
              className="h-14 w-14 shrink-0 sm:h-16 sm:w-16"
              aria-hidden="true"
            >
              <rect
                x="4"
                y="4"
                width="56"
                height="56"
                rx="6"
                fill="#9e2a22"
                stroke="#6b1a14"
                strokeWidth="2.5"
              />
              <rect
                x="9"
                y="9"
                width="46"
                height="46"
                rx="3"
                fill="none"
                stroke="#f5e9d4"
                strokeWidth="1.2"
                strokeOpacity="0.65"
              />
              <text
                x="32"
                y="42"
                textAnchor="middle"
                fill="#faf3e3"
                fontSize="30"
                fontWeight="900"
                fontFamily="'Noto Serif KR', serif"
              >
                統
              </text>
            </svg>
            <div>
              <p className="text-xs font-semibold tracking-[0.16em] text-[#7a4b21] sm:text-sm">
                5분만에 천하통일
              </p>
              <h1
                className="font-display text-3xl font-black tracking-tight text-[#1e1a15] sm:text-5xl"
                style={{ textWrap: 'balance' }}
              >
                딸깍 삼국지
              </h1>
            </div>
          </div>

          {/* Scenario Era Selector Tabs */}
          <div className="mb-4">
            <div
              role="tablist"
              aria-label="시대별 시나리오 선택"
              data-testid="scenario-tablist"
              className="grid w-full grid-cols-2 gap-1.5 rounded-lg border border-[#c8b592] bg-[#ece0c8]/92 p-1 sm:inline-flex sm:w-auto sm:flex-wrap sm:items-center"
            >
              {SCENARIO_ORDER.map((sid) => {
                const cfg = getScenarioConfig(sid);
                const isActive = sid === selectedScenario;
                const isChaos = sid === 'if_chaos';
                return (
                  <button
                    key={sid}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    data-testid={`lobby-scenario-${sid}`}
                    onClick={() => onSelectScenario(sid)}
                    className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-center font-display text-xs font-bold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#231f1a] whitespace-nowrap sm:px-3.5 sm:text-sm ${
                      isChaos ? 'col-span-2 sm:col-span-1' : ''
                    } ${
                      isActive
                        ? isChaos
                          ? 'bg-gradient-to-r from-[#78350f] via-[#991b1b] to-[#78350f] text-[#fef3c7] shadow-xs'
                          : 'bg-[#231f1a] text-[#faf3e3] shadow-xs'
                        : isChaos
                          ? 'text-[#7c2d12] hover:bg-[#fae8c8] hover:text-[#451a03]'
                          : 'text-[#4d4132] hover:bg-[#f7efe0] hover:text-[#1f1a14]'
                    }`}
                  >
                    <span>{cfg.tabLabel}</span>
                    {cfg.difficultyTag && (
                      <span
                        data-testid={`lobby-scenario-badge-${sid}`}
                        className={`rounded px-1.5 py-0.5 font-sans text-[10px] font-extrabold leading-none whitespace-nowrap ${
                          isActive
                            ? 'bg-[#fde047] text-[#451a03]'
                            : 'bg-[#991b1b] text-[#fef3c7]'
                        }`}
                      >
                        {cfg.difficultyTag}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scenario Intro Copy */}
          <div
            data-testid="lobby-intro-copy"
            className="mb-5 max-w-3xl space-y-1.5 text-sm leading-relaxed text-[#473d31] break-keep text-pretty sm:text-base"
          >
            <div className="mb-1 flex flex-wrap items-center gap-1.5">
              <span
                data-testid="lobby-common-pioneer-badge"
                className="inline-flex items-center rounded-md border border-[#cbb487] bg-[#f4e8ce]/95 px-2.5 py-1 text-xs font-bold text-[#5e3f10] shadow-2xs break-keep"
              >
                🚩 공통 규칙 · 중립 지역 성지 점령 시 개척 보급 +10
              </span>
            </div>
            <p>{scenario.description}</p>
            {isMultiCapital && (
              <p
                data-testid="lobby-capital-rule"
                className="text-xs font-semibold text-[#7a5a18] sm:text-sm"
              >
                ★ 삼국 수도(성도·허창·건업) 점령 시 매 턴 +{scenario.capitalSupplyPerTurn} 병력
                보급 · 수성 방어력 +{Math.round(scenario.capitalDefenseBonus * 100)}%
              </p>
            )}
            {selectedScenario === 'warlords_195' && (
              <p
                data-testid="lobby-195-rule"
                className="text-xs font-semibold text-[#7a5a18] sm:text-sm"
              >
                ★ 3턴 중립 지역 성지 원술 독립 · 원술 토벌 시 [옥새] (방어 +10% · 본진 +12) 영구
                계승
              </p>
            )}
            {selectedScenario !== 'if_chaos' && (
              <p
                data-testid="lobby-legacy-rule"
                className="text-xs font-semibold text-[#7a5a18] sm:text-sm"
              >
                ★ 경쟁 군웅 세력을 완전히 멸망시키면 해당 군주의 고유 유산([+특성])과 보유 유물을
                영구 흡수합니다
              </p>
            )}
            {selectedScenario === 'if_chaos' && (
              <div
                data-testid="lobby-if-chaos-rules"
                className="flex flex-col gap-1.5 pt-0.5 text-xs font-bold sm:text-[13px]"
              >
                <p className="rounded-md border border-[#c79934] bg-[#fbf0cc]/95 px-2.5 py-1.5 text-[#5c3d06] break-keep">
                  ⚡ 특수 규칙: 매 3턴(3·6·9…) 대란 총공세 행동력 3 AP · 반란군 토벌 시 유물/비기 흡수
                </p>
                <p className="rounded-md border border-[#991b1b]/55 bg-gradient-to-r from-[#fef3c7] to-[#fde8d8] px-2.5 py-1.5 text-[#7f1d1d] break-keep">
                  👑 최종 보스: 한실 토벌군 노식 [한실금군] (5턴 2거점 친정 · 토벌 시 전 성지 금군 +15 즉시 합류)
                </p>
              </div>
            )}
            <p>
              천하를 평정하면{' '}
              <span className="whitespace-nowrap">명예의 전당에</span> 이름을 새길 수 있습니다.
            </p>
          </div>

          {/* 3 Factions + Hall of Fame Card Grid */}
          <div className="mb-7 grid grid-cols-1 gap-3 lg:grid-cols-[1fr_220px]">
            <fieldset>
              <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2">
                <legend className="text-sm font-semibold text-[#3c3328]">
                  출정 세력 선택
                </legend>
                <span
                  data-testid="lobby-ambush-badge"
                  className="inline-flex items-center rounded-full border border-[#d6c8ad]/80 bg-[#f6efe0]/85 px-2.5 py-0.5 text-[11px] font-medium text-[#5a4a3a] break-keep"
                >
                  {selectedScenario === 'if_chaos'
                    ? '최종 보스: 대장군 노식 [한실금군] (토벌 시 전 성지 +15 귀순)'
                    : selectedScenario === 'warlords_195'
                      ? '돌발 변란: 원술 [옥새] (중립 지역 성지 출현 · 처치 시 계승)'
                      : selectedScenario === 'anti_dongzhuo'
                        ? '돌발 변란: 황건적 [봉기] (토벌 시 [태평요술서] + 잔당 투항)'
                        : selectedScenario === 'late_three_kingdoms'
                          ? '돌발 변란: 남만군 맹획 [등갑] (토벌 시 [등갑·대화계] 방어+15%·대화재)'
                          : '돌발 변란: 여포 [무쌍] (토벌 시 [적토·화극] 계승)'}
                </span>
              </div>
              <div
                className={`grid grid-cols-1 gap-2.5 ${
                  factionOrder.length === 4 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'
                }`}
              >
                {factionOrder.map((fid) => {
                  const palette = getScenarioFactionColor(fid, selectedScenario);
                  const stats = getScenarioFactionStats(fid, selectedScenario);
                  const active = activeFaction === fid;
                  const startSummary = getScenarioFactionStartSummary(selectedScenario, fid);
                  const ringColor =
                    fid === 'yellow_turban' && selectedScenario === 'if_chaos'
                      ? palette.darkColor
                      : palette.color;
                  return (
                    <div key={fid} className="relative flex">
                      <button
                        type="button"
                        onClick={() => onSelectFaction(fid)}
                        aria-pressed={active}
                        data-testid={`lobby-faction-${fid}`}
                        className={`group flex w-full flex-col items-start rounded-md border px-3.5 py-3.5 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#231f1a] ${
                          active
                            ? 'bg-[#fbf6ec] shadow-sm'
                            : 'border-[#cfc1a5] bg-[#f6eedc]/88 hover:bg-[#fbf6ec]'
                        }`}
                        style={
                          active
                            ? { borderColor: ringColor, boxShadow: `0 0 0 1.5px ${ringColor}` }
                            : undefined
                        }
                      >
                        <div className="mb-2 flex w-full items-center gap-2.5">
                          <LordPortrait
                            faction={fid}
                            scenarioId={selectedScenario}
                            emotion={active ? 'victory' : 'idle'}
                            size="sm"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1.5 pr-8">
                              <span className="font-display text-base font-bold text-[#1f1a15] whitespace-nowrap">
                                {getLobbyFactionCardTitle(fid, selectedScenario)}
                              </span>
                              <span
                                className="h-3 w-3 shrink-0 rounded-sm border"
                                style={{
                                  backgroundColor: palette.color,
                                  borderColor:
                                    fid === 'yellow_turban'
                                      ? palette.borderColor
                                      : 'rgba(0, 0, 0, 0.2)',
                                }}
                                aria-hidden="true"
                              />
                            </div>
                            <p
                              className="mt-0.5 text-xs font-bold leading-snug"
                              style={{ color: palette.darkColor }}
                            >
                              [{stats.traitName}]
                            </p>
                            <p className="mt-0.5 text-[11px] font-medium leading-snug text-[#4e4234] break-keep">
                              {stats.traitSummary}
                            </p>
                          </div>
                        </div>
                        <p className="text-[11px] text-[#6a5d4b]">
                          {startSummary}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          playVoice(fid, 'start', 0);
                        }}
                        aria-label={`${FACTIONS[fid].ruler} 출정 음성 미리듣기`}
                        title={`${FACTIONS[fid].ruler} 출정 음성 미리듣기`}
                        data-testid={`lobby-voice-preview-${fid}`}
                        className="absolute top-3 right-3 z-10 inline-flex h-7 w-7 items-center justify-center rounded border border-[#c8b592] bg-[#faf3e3]/95 text-[#5b472a] shadow-2xs transition-colors hover:border-[#8f6e32] hover:bg-[#efe1c1] hover:text-[#1f1a14] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#231f1a]"
                      >
                        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </fieldset>

            {/* Hall of Fame Entry Card */}
            <div className="flex flex-col">
              <span className="mb-2.5 hidden text-sm font-semibold text-[#3c3328] lg:inline">
                천하 영웅록
              </span>
              <button
                type="button"
                onClick={onOpenHallOfFame}
                data-testid="lobby-hall-of-fame"
                className="flex flex-1 flex-row items-center justify-between gap-3 rounded-md border border-[#bfa36f] bg-[#f5e9cc]/95 px-4 py-3.5 text-left transition-colors hover:bg-[#efe0bc] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#231f1a] lg:flex-col lg:items-start lg:justify-center"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#9a7222] text-[#faf4e6]"
                    aria-hidden="true"
                  >
                    <Trophy className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="font-display text-base font-bold text-[#1f1a14] whitespace-nowrap">
                      명예의 전당
                    </p>
                    <p className="text-[11px] text-[#695637]">
                      최단 턴 · 최고 점수 순위
                    </p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-[#7d5814] whitespace-nowrap lg:mt-1">
                  순위 보기 →
                </span>
              </button>
            </div>
          </div>

          {/* Primary Expedition CTA */}
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-md border px-8 py-3 font-display text-base font-bold shadow-md transition-transform duration-150 hover:brightness-105 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#231f1a] whitespace-nowrap"
              style={{
                backgroundColor: activePalette.color,
                color:
                  activeFaction === 'yellow_turban' && selectedScenario === 'if_chaos'
                    ? activePalette.textColor
                    : '#faf5ea',
                borderColor:
                  activeFaction === 'yellow_turban' && selectedScenario === 'if_chaos'
                    ? activePalette.borderColor
                    : 'transparent',
              }}
            >
              <span>{getLobbyStartButtonLabel(activeFaction)}</span>
              <span aria-hidden="true">→</span>
            </button>

            <span className="text-xs leading-snug text-[#645746]">
              {VICTORY_RANK_GUIDE_TEXT}
            </span>
          </div>
        </div>
      </div>

      {/* Bottom flat control hint */}
      <footer className="relative z-10 mx-auto w-full max-w-6xl px-5 pb-5 sm:px-10 lg:px-14">
        <p className="text-xs text-[#635645]">
          성지 클릭 선택 · 징병 / 출진 / 화공 실행 · Space 턴 종료 · M 음소거
        </p>
      </footer>
    </main>
  );
}
