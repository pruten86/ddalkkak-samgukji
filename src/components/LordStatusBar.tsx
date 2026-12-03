import { FACTIONS } from '../game/data';
import type { PortraitEmotion } from '../game/portraits';
import type { AmbushFactionId, PlayableFactionId } from '../game/types';
import { LordPortrait } from './LordPortrait';

interface LordStatusBarProps {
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
}

export function LordStatusBar({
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
}: LordStatusBarProps) {
  const factionInfo = FACTIONS[playerFaction];
  const ambushInfo = FACTIONS[ambushFaction];
  const isFireSpecialist = playerFaction === 'wu' || playerFaction === 'luxun';
  const isZhugeLiang = playerFaction === 'zhugeliang';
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
              emotion={lordEmotion}
              size="sm"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-tight">
              <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap">
                <span
                  className="font-display font-bold whitespace-nowrap"
                  style={{ color: factionInfo.color }}
                >
                  {factionInfo.shortName === factionInfo.ruler
                    ? factionInfo.name
                    : `${factionInfo.shortName} · ${factionInfo.ruler}`}
                </span>
                <span aria-hidden="true" className="text-[#a59274]">
                  ·
                </span>
                <span className="text-[11px] font-semibold text-[#6a5c4a] whitespace-nowrap">
                  [{factionInfo.traitName}]
                </span>
              </div>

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
                  {freeTransportUsedThisTurn ? '🪵 목우 완료' : '🪵 수송 0 AP'}
                </span>
              )}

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
            className="flex shrink-0 items-center gap-2 rounded-lg border px-2 py-1 sm:px-2.5 sm:py-1.5"
            style={{
              borderColor:
                ambushFaction === 'yellow_turban' ? '#8a5a00' : `${ambushInfo.color}70`,
              backgroundColor:
                ambushFaction === 'yellow_turban' ? '#f6d463' : ambushInfo.softBg,
            }}
          >
            <LordPortrait
              faction={ambushFaction}
              emotion={lubuEmotion}
              size="xs"
            />
            <div className="leading-tight">
              <div
                className="text-[11px] font-bold whitespace-nowrap sm:text-xs"
                style={{
                  color:
                    ambushFaction === 'yellow_turban' ? '#2c1b00' : ambushInfo.darkColor,
                }}
              >
                {ambushStatusLabel}
              </div>
              <div
                className="tabular-nums text-[10px] font-semibold whitespace-nowrap sm:text-[11px]"
                style={{
                  color:
                    ambushFaction === 'yellow_turban' ? '#5c3b00' : ambushInfo.color,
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
