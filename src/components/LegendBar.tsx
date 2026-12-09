import { getScenarioFactionColor, getScenarioFactionShortLabel } from '../game/data';
import { getScenarioConfig } from '../game/scenarios';
import type { CityState, FactionId, PlayableFactionId, ScenarioId } from '../game/types';

interface LegendBarProps {
  scenarioId: ScenarioId;
  counts: Record<FactionId, number>;
  luoyang: CityState;
  lubuSpawned: boolean;
  playerFaction: PlayableFactionId;
  imperialSealHolder?: FactionId | null;
  redHareHalberdHolder?: FactionId | null;
  guaranteedGreatFireFaction?: FactionId | null;
}

export function LegendBar({
  scenarioId,
  counts,
  luoyang,
  lubuSpawned,
  playerFaction,
  imperialSealHolder = null,
  redHareHalberdHolder = null,
  guaranteedGreatFireFaction = null,
}: LegendBarProps) {
  const scenario = getScenarioConfig(scenarioId);
  const majorOrder: FactionId[] =
    scenarioId === 'three_kingdoms' ? ['wei', 'shu', 'wu'] : [...scenario.majorFactions];

  const legendFactions: FactionId[] = lubuSpawned
    ? [...majorOrder, 'neutral', scenario.ambushFaction]
    : [...majorOrder, 'neutral'];

  const luoyangOwnerName = getScenarioFactionShortLabel(luoyang.owner, scenarioId);
  const isMultiCapital = scenario.capitalCityIds.length > 1;
  const capitalDefensePct = Math.round(scenario.capitalDefenseBonus * 100);

  return (
    <section
      aria-label="세력 범례"
      data-testid="legend-bar"
      className="w-full border-y border-[#cbb998] bg-[#ebe0ca] px-3 py-2 sm:px-5"
    >
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {legendFactions.map((fid) => {
            const palette = getScenarioFactionColor(fid, scenarioId);
            const isPlayer = fid === playerFaction;
            const isAmbush = fid === scenario.ambushFaction;
            const hasSeal = imperialSealHolder === fid;
            const hasRedHare = redHareHalberdHolder === fid;
            const hasGreatFire = guaranteedGreatFireFaction === fid;
            return (
              <div
                key={fid}
                data-testid={`legend-item-${fid}`}
                className="flex items-center gap-1.5 text-xs sm:text-sm"
              >
                <span
                  className="inline-block h-3 w-3 shrink-0 rounded-[3px] border"
                  style={{
                    background: palette.isImperialGold
                      ? 'linear-gradient(135deg, #fef08a 0%, #d97706 48%, #78350f 100%)'
                      : palette.color,
                    borderColor: palette.isImperialGold
                      ? '#991b1b'
                      : fid === 'yellow_turban'
                        ? palette.borderColor
                        : 'rgba(0, 0, 0, 0.25)',
                  }}
                  aria-hidden="true"
                />
                <span
                  className="font-semibold whitespace-nowrap"
                  style={{
                    color:
                      fid === 'yellow_turban'
                        ? '#261900'
                        : isAmbush
                          ? palette.darkColor
                          : '#231f1a',
                  }}
                >
                  {getScenarioFactionShortLabel(fid, scenarioId)}
                  {isPlayer ? '(나)' : ''}
                </span>
                <span className="tabular-nums font-bold text-[#4a3f32]">
                  {counts[fid]}
                </span>
                {hasSeal && (
                  <span
                    data-testid={`legend-seal-${fid}`}
                    title="전국옥쇄 보유: 방어 +10% · 매 턴 본진 +12"
                    className="inline-flex items-center gap-0.5 rounded border border-[#c5941d] bg-[#fbf0cc] px-1.5 py-0.5 text-[10px] font-extrabold leading-none text-[#755004] whitespace-nowrap"
                  >
                    👑 [옥새]
                  </span>
                )}
                {hasRedHare && (
                  <span
                    data-testid={`legend-halberd-${fid}`}
                    title="적토마·방천화극 보유: 공격 +15%"
                    className="inline-flex items-center gap-0.5 rounded border border-[#b8291d] bg-gradient-to-r from-[#fae2dc] to-[#fbf0cc] px-1.5 py-0.5 text-[10px] font-extrabold leading-none text-[#7d1810] whitespace-nowrap"
                  >
                    🐎 [적토·화극]
                  </span>
                )}
                {hasGreatFire && (
                  <span
                    data-testid={`legend-greatfire-${fid}`}
                    title="화공 극의 보유: 화공 100% 대화재"
                    className="inline-flex items-center gap-0.5 rounded border border-[#d9480f] bg-gradient-to-r from-[#fde8d8] to-[#fef3c7] px-1.5 py-0.5 text-[10px] font-extrabold leading-none text-[#9a230b] whitespace-nowrap"
                  >
                    🔥 [대화계]
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Scenario Capital Indicator (outside map, never overlapping) */}
        <div
          data-testid="legend-capital-info"
          className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-[#5d4818] sm:text-sm"
        >
          <svg
            viewBox="0 0 20 20"
            className="h-4 w-4 shrink-0"
            aria-hidden="true"
          >
            <polygon
              points="10,2 13,7 18,7 14,11 16,17 10,13.5 4,17 6,11 2,7 7,7"
              fill="#d4a017"
              stroke="#785609"
              strokeWidth="1.2"
            />
          </svg>
          {isMultiCapital ? (
            <>
              <span className="font-semibold whitespace-nowrap">
                삼국 수도 성도·허창·건업
              </span>
              <span className="text-xs text-[#6f5a2b] whitespace-nowrap">
                · 매 턴 +{scenario.capitalSupplyPerTurn} / 수성 +{capitalDefensePct}%
              </span>
            </>
          ) : (
            <>
              <span className="font-semibold whitespace-nowrap">
                황성 낙양({luoyangOwnerName})
              </span>
              <span className="hidden text-xs text-[#6f5a2b] sm:inline whitespace-nowrap">
                · 매 턴 +{scenario.capitalSupplyPerTurn} / 수성 +{capitalDefensePct}%
              </span>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
