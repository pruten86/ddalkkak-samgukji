import {
  AUTO_RECRUIT_CITY_CAP,
  FACTIONS,
  YUANSHAO_TURN_CITY_BONUS,
  YUANSHAO_TURN_MAX_TOTAL_BONUS,
  getScenarioFactionColor,
  getScenarioFactionLabel,
  getScenarioFactionStats,
} from '../game/data';
import { getSunceAttackBonus, hasAbsorbedTrait, hasWolfGlance } from '../game/engine';
import type { PortraitEmotion } from '../game/portraits';
import {
  RELIC_DEFINITIONS,
  isMajorLegacyFactionId,
  type MajorLegacyFactionId,
} from '../game/relics';
import type { AmbushFactionId, FactionId, PlayableFactionId, ScenarioId } from '../game/types';
import { LordPortrait } from './LordPortrait';

interface LordStatusBarProps {
  scenarioId?: ScenarioId;
  playerFaction: PlayableFactionId;
  lordEmotion: PortraitEmotion;
  lordLine: string;
  lubuAlive: boolean;
  lubuCityCount: number;
  lubuEmotion: PortraitEmotion;
  ambushFaction?: AmbushFactionId;
  ambushStatusLabel?: string;
  fireApCost?: number;
  southeastWindActive?: boolean;
  remainingFireUses?: number;
  fireDamageRangeText?: string;
  freeTransportUsedThisTurn?: boolean;
  imperialSealHolder?: FactionId | null;
  redHareHalberdHolder?: FactionId | null;
  taipingTomeHolder?: FactionId | null;
  guaranteedGreatFireFaction?: FactionId | null;
  absorbedTraits?: Record<string, string[]>;
  conquestGrowthStacks?: Record<string, number>;
  sunceStreakThisTurn?: number;
  absorbedSunceApRecoveredThisTurn?: boolean;
  wolfGlanceActive?: boolean;
  unbrokenDefenseStreak?: Record<string, number>;
}

export function LordStatusBar({
  scenarioId = 'three_kingdoms',
  playerFaction,
  lordEmotion,
  lordLine,
  lubuAlive,
  lubuCityCount,
  lubuEmotion,
  ambushFaction = 'lubu',
  ambushStatusLabel = '여포 출몰 중',
  fireApCost = 1,
  southeastWindActive = false,
  remainingFireUses = 0,
  fireDamageRangeText = '20~30%',
  freeTransportUsedThisTurn = false,
  imperialSealHolder = null,
  redHareHalberdHolder = null,
  taipingTomeHolder = null,
  guaranteedGreatFireFaction = null,
  absorbedTraits = {},
  conquestGrowthStacks = {},
  sunceStreakThisTurn = 0,
  absorbedSunceApRecoveredThisTurn = false,
  wolfGlanceActive = false,
  unbrokenDefenseStreak = {},
}: LordStatusBarProps) {
  const factionInfo = FACTIONS[playerFaction];
  const playerPalette = getScenarioFactionColor(playerFaction, scenarioId);
  const playerStats = getScenarioFactionStats(playerFaction, scenarioId);
  const factionDisplayLabel =
    scenarioId === 'if_chaos' || (scenarioId === 'warlords_195' && playerFaction === 'wei')
      ? getScenarioFactionLabel(playerFaction, scenarioId)
      : factionInfo.shortName === factionInfo.ruler
        ? factionInfo.name
        : `${factionInfo.shortName} · ${factionInfo.ruler}`;
  const ambushInfo = FACTIONS[ambushFaction];
  const ambushPalette = getScenarioFactionColor(ambushFaction, scenarioId);
  const hasAbsorbedWu = hasAbsorbedTrait(playerFaction, 'wu', scenarioId, absorbedTraits);
  const hasAbsorbedZhuge = hasAbsorbedTrait(
    playerFaction,
    'zhugeliang',
    scenarioId,
    absorbedTraits
  );
  const isFireSpecialist = playerFaction === 'wu' || playerFaction === 'luxun' || hasAbsorbedWu;
  const isZhugeLiang = playerFaction === 'zhugeliang' || hasAbsorbedZhuge;
  const isSunJian = playerFaction === 'sunjian';
  const isSunCe = playerFaction === 'sunce';
  const isYuanShao = playerFaction === 'yuanshao';
  const sunceBonusPct = Math.round(
    getSunceAttackBonus(playerFaction, scenarioId, absorbedTraits, conquestGrowthStacks) * 100
  );
  const playerHasWolfGlance = hasWolfGlance(playerFaction, scenarioId, absorbedTraits);
  const playerWolfStreak = unbrokenDefenseStreak[playerFaction] ?? 0;
  const playerHoldsSeal = imperialSealHolder === playerFaction;
  const playerHoldsRedHare = redHareHalberdHolder === playerFaction;
  const playerHoldsTaipingTome = taipingTomeHolder === playerFaction;
  const playerHasGreatFire = guaranteedGreatFireFaction === playerFaction;
  const playerAbsorbedList: MajorLegacyFactionId[] =
    scenarioId !== 'if_chaos'
      ? (absorbedTraits[playerFaction] ?? []).filter(isMajorLegacyFactionId)
      : [];
  const fireCompleted = remainingFireUses <= 0;
  const fireBadgeLabel = fireCompleted
    ? '🔥 화공 완료'
    : `🔥 화공 ${fireApCost} AP · -${fireDamageRangeText}`;

  return (
    <section
      aria-label="군주 전황 패널"
      data-testid="lord-status-bar"
      className="w-full border-b border-[#cbb998] bg-[#f7efe0] px-3 py-2 sm:px-5"
    >
      <div className="mx-auto flex max-w-[1400px] items-start justify-between gap-2.5 sm:items-center sm:gap-4">
        {/* Left: Player Lord Portrait + Wrapping Status Row & Full Speech Bubble */}
        <div className="flex min-w-0 flex-1 items-start gap-2.5 sm:items-center sm:gap-3">
          <div className="shrink-0">
            <LordPortrait
              faction={playerFaction}
              scenarioId={scenarioId}
              emotion={lordEmotion}
              size="sm"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-tight">
              <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap">
                <span
                  data-testid="lord-status-faction-name"
                  className="font-display font-bold whitespace-nowrap"
                  style={{
                    color:
                      playerFaction === 'yellow_turban'
                        ? playerPalette.darkColor
                        : playerPalette.color,
                  }}
                >
                  {factionDisplayLabel}
                </span>
                <span aria-hidden="true" className="text-[#a59274]">
                  ·
                </span>
                <span className="text-[11px] font-semibold text-[#6a5c4a] whitespace-nowrap">
                  [{playerStats.traitName}]
                </span>
              </div>

              {isYuanShao && (
                <span
                  data-testid="hud-yuanshao-trait"
                  title={`원소 [명문] — ${playerStats.traitSummary}`}
                  className="inline-flex shrink-0 items-center rounded border border-[#137a63]/55 bg-[#e1f2ee] px-2 py-0.5 text-[11px] font-bold text-[#0c5242] whitespace-nowrap sm:text-xs"
                >
                  매 턴 거점 +{YUANSHAO_TURN_CITY_BONUS} (합산 +{YUANSHAO_TURN_MAX_TOTAL_BONUS} · 자동 충원 최대 {AUTO_RECRUIT_CITY_CAP}명)
                </span>
              )}

              {playerHasWolfGlance && (
                <span
                  data-testid="hud-wolf-glance-status"
                  className={`inline-flex shrink-0 items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-extrabold whitespace-nowrap sm:text-xs ${
                    wolfGlanceActive
                      ? 'border-[#c5941d] bg-gradient-to-r from-[#fef3c7] to-[#fde68a] text-[#6e4303] shadow-[0_1px_3px_rgba(184,134,11,0.28)]'
                      : playerWolfStreak >= 1
                        ? 'border-[#1d4f82]/70 bg-[#dbeafe] text-[#153c66]'
                        : 'border-[#9fb3c8] bg-[#e9eff6] text-[#35516e]'
                  }`}
                >
                  {wolfGlanceActive
                    ? '⚡ 낭고 대공세! (3 AP)'
                    : playerWolfStreak >= 1
                      ? '🛡️ 낭고 1/2 (수성 시 다음 턴 3 AP)'
                      : '🛡️ 낭고 0/2'}
                </span>
              )}

              {isFireSpecialist && (
                <span
                  data-testid="hud-fire-status"
                  className={`inline-flex shrink-0 items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-bold whitespace-nowrap sm:text-xs ${
                    fireCompleted
                      ? 'border-[#cbbba0] bg-[#efe5d3] text-[#7c6d58]'
                      : 'border-[#c94a16]/60 bg-[#fbe9dc] text-[#9e2a22]'
                  }`}
                >
                  {fireBadgeLabel}
                </span>
              )}

              {isZhugeLiang && (
                <span
                  data-testid="hud-transport-status"
                  className={`inline-flex shrink-0 items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-bold whitespace-nowrap sm:text-xs ${
                    freeTransportUsedThisTurn
                      ? 'border-[#cbbba0] bg-[#efe5d3] text-[#7c6d58]'
                      : 'border-[#1e7a53]/60 bg-[#e6f4ec] text-[#14553a]'
                  }`}
                >
                  {freeTransportUsedThisTurn ? '🚩 북벌 완료' : '🚩 수송 0 AP'}
                </span>
              )}

              {isSunJian && (
                <span
                  data-testid="hud-sunjian-trait"
                  title={`손견 [맹호] — ${playerStats.traitSummary}`}
                  className="inline-flex items-center rounded border border-[#c84b31]/55 bg-[#fbe8e3] px-2 py-0.5 text-[11px] font-bold text-[#8b301d] break-keep sm:text-xs"
                >
                  {playerStats.traitSummary}
                </span>
              )}

              {isSunCe && (
                <span
                  data-testid="hud-sunce-trait"
                  title="손책 [강습] — 기본 행동력 2 · 성지 함락마다 공격력 +4% 영구 누적(최대 +28%) · 함락 시 행동력 유지 무한 연격(연격 중 실패·비공격 시 즉시 턴 종료)"
                  className="inline-flex shrink-0 items-center gap-1 rounded border border-[#d94826]/65 bg-[#fde8e2] px-2 py-0.5 text-[11px] font-extrabold text-[#942d15] whitespace-nowrap sm:text-xs"
                >
                  {sunceStreakThisTurn > 0
                    ? `⚡ 강습 연격 중 (${sunceStreakThisTurn}연격 · 공 +${sunceBonusPct}%)`
                    : `⚡ 강습: 공 +${sunceBonusPct}% · 함락시 연격`}
                </span>
              )}

              {playerHoldsSeal && (
                <span
                  data-testid="hud-imperial-seal"
                  title={`${RELIC_DEFINITIONS.yuanshu.name} — ${RELIC_DEFINITIONS.yuanshu.effectSummary}`}
                  className="inline-flex shrink-0 items-center gap-1 rounded border border-[#c5941d] bg-[#fbf0cc] px-2 py-0.5 text-[11px] font-extrabold text-[#6e4c05] shadow-[0_1px_2px_rgba(184,134,11,0.18)] whitespace-nowrap sm:text-xs"
                >
                  👑 [옥새] 방어 +10% · 본진 +12
                </span>
              )}

              {playerHoldsRedHare && (
                <span
                  data-testid="hud-red-hare-halberd"
                  title={`${RELIC_DEFINITIONS.lubu.name} — ${RELIC_DEFINITIONS.lubu.effectSummary}`}
                  className="inline-flex shrink-0 items-center gap-1 rounded border border-[#b8291d] bg-gradient-to-r from-[#fae2dc] to-[#fbf0cc] px-2 py-0.5 text-[11px] font-extrabold text-[#7d1810] shadow-[0_1px_2px_rgba(158,42,34,0.18)] whitespace-nowrap sm:text-xs"
                >
                  🐎 [적토·화극] 공격 +15%
                </span>
              )}

              {playerHoldsTaipingTome && (
                <span
                  data-testid="hud-taiping-tome"
                  title={`${RELIC_DEFINITIONS.yellow_turban.name} — ${RELIC_DEFINITIONS.yellow_turban.effectSummary}`}
                  className="inline-flex shrink-0 items-center gap-1 rounded border border-[#b4820a] bg-[#fef3c7] px-2 py-0.5 text-[11px] font-extrabold text-[#713f12] shadow-[0_1px_2px_rgba(180,130,10,0.16)] whitespace-nowrap sm:text-xs"
                >
                  {playerFaction === 'yellow_turban'
                    ? '📜 [태평요술서] 보유'
                    : '📜 [태평요술서] 징병 페널티 해소'}
                </span>
              )}

              {playerHasGreatFire && (
                <span
                  data-testid="hud-great-fire-mastery"
                  title={`${RELIC_DEFINITIONS.menghuo.name} — ${RELIC_DEFINITIONS.menghuo.effectSummary}`}
                  className="inline-flex shrink-0 items-center gap-1 rounded border border-[#d9480f] bg-gradient-to-r from-[#fde8d8] to-[#fef3c7] px-2 py-0.5 text-[11px] font-extrabold text-[#9a230b] shadow-[0_1px_2px_rgba(217,72,15,0.18)] whitespace-nowrap sm:text-xs"
                >
                  🔥 [등갑·대화계] 방어 +15% · 100% 대화재
                </span>
              )}

              {playerAbsorbedList.map((traitId) => {
                const relic = RELIC_DEFINITIONS[traitId];
                const isAbsorbedSunce = traitId === 'sunce';
                const badgeText = isAbsorbedSunce
                  ? `[+강습 공 +${sunceBonusPct}%]`
                  : relic.shortBadge;
                const badgeTitle = isAbsorbedSunce
                  ? `${relic.name} — ${relic.effectSummary} (현재 공 +${sunceBonusPct}%/14% · ${
                      absorbedSunceApRecoveredThisTurn
                        ? '이번 턴 첫 함락 +1 AP 발동 완료'
                        : '이번 턴 첫 함락 +1 AP 대기'
                    })`
                  : `${relic.name} — ${relic.effectSummary}`;
                return (
                  <span
                    key={traitId}
                    data-testid={`hud-absorbed-trait-${traitId}`}
                    title={badgeTitle}
                    className="inline-flex shrink-0 items-center rounded border border-[#b8924a] bg-[#fdf3d7] px-2 py-0.5 text-[11px] font-extrabold text-[#5c3d08] whitespace-nowrap sm:text-xs"
                  >
                    {badgeText}
                  </span>
                );
              })}

              {southeastWindActive && (
                <span
                  data-testid="hud-southeast-wind"
                  className="inline-flex shrink-0 items-center gap-1 rounded border border-[#b5382a]/55 bg-[#f8e3db] px-2 py-0.5 text-[11px] font-bold text-[#8f2419] whitespace-nowrap sm:text-xs"
                >
                  {isFireSpecialist
                    ? remainingFireUses > 0
                      ? `🌬️ 동남풍 · ${remainingFireUses}회 남음`
                      : '🌬️ 동남풍'
                    : remainingFireUses > 0
                      ? `🌬️ 동남풍 · 화공 ${remainingFireUses}회 남음 (-${fireDamageRangeText})`
                      : '🌬️ 동남풍 · 화공 완료'}
                </span>
              )}
            </div>

            <div
              data-testid="lord-speech-bubble"
              className="mt-1 flex items-center rounded-lg border border-[#d6c6a8] bg-[#fdf9f0] px-2.5 py-1.5 text-xs font-medium text-[#2c251d] sm:py-1 sm:text-[13px]"
            >
              <p className="min-w-0 flex-1 break-keep leading-snug">{lordLine}</p>
            </div>
          </div>
        </div>

        {/* Right: Active Ambush Alert Badge (only while scenario ambush faction is alive) */}
        {lubuAlive && (
          <div
            data-testid="lubu-alert-badge"
            className="flex shrink-0 items-center gap-2 rounded-lg border px-2 py-1 shadow-sm sm:px-2.5 sm:py-1.5"
            style={{
              borderColor:
                ambushFaction === 'luzhi'
                  ? '#991b1b'
                  : ambushFaction === 'yellow_turban'
                    ? '#8a5a00'
                    : `${ambushInfo.color}70`,
              background:
                ambushFaction === 'luzhi'
                  ? 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)'
                  : ambushFaction === 'yellow_turban'
                    ? '#f6d463'
                    : ambushPalette.softBg,
            }}
          >
            <LordPortrait
              faction={ambushFaction}
              scenarioId={scenarioId}
              emotion={lubuEmotion}
              size="xs"
            />
            <div className="leading-tight">
              <div
                className="text-[11px] font-bold whitespace-nowrap sm:text-xs"
                style={{
                  color:
                    ambushFaction === 'luzhi'
                      ? '#78350f'
                      : ambushFaction === 'yellow_turban'
                        ? '#2c1b00'
                        : ambushInfo.darkColor,
                }}
              >
                {ambushStatusLabel}
              </div>
              <div
                className="tabular-nums text-[10px] font-semibold whitespace-nowrap sm:text-[11px]"
                style={{
                  color:
                    ambushFaction === 'luzhi'
                      ? '#991b1b'
                      : ambushFaction === 'yellow_turban'
                        ? '#5c3b00'
                        : ambushInfo.color,
                }}
              >
                점령 {lubuCityCount}성
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
