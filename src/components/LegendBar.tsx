import { FACTIONS } from '../game/data';
import { getScenarioConfig } from '../game/scenarios';
import type { CityState, FactionId, PlayableFactionId, ScenarioId } from '../game/types';

interface LegendBarProps {
  scenarioId: ScenarioId;
  counts: Record<FactionId, number>;
  luoyang: CityState;
  lubuSpawned: boolean;
  playerFaction: PlayableFactionId;
}

export function LegendBar({
  scenarioId,
  counts,
  luoyang,
  lubuSpawned,
  playerFaction,
}: LegendBarProps) {
  const scenario = getScenarioConfig(scenarioId);
  const majorOrder: FactionId[] =
    scenarioId === 'three_kingdoms' ? ['wei', 'shu', 'wu'] : [...scenario.majorFactions];

  const legendFactions: FactionId[] = lubuSpawned
    ? [...majorOrder, 'neutral', scenario.ambushFaction]
    : [...majorOrder, 'neutral'];

  const luoyangOwnerName = FACTIONS[luoyang.owner].shortName;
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
            const f = FACTIONS[fid];
            const isPlayer = fid === playerFaction;
            const isAmbush = fid === scenario.ambushFaction;
            return (
              <div
                key={fid}
                data-testid={`legend-item-${fid}`}
                className="flex items-center gap-1.5 text-xs sm:text-sm"
              >
                <span
                  className="inline-block h-3 w-3 shrink-0 rounded-[3px] border"
                  style={{
                    backgroundColor: f.color,
                    borderColor: fid === 'yellow_turban' ? '#8a5a00' : 'rgba(0, 0, 0, 0.25)',
                  }}
                  aria-hidden="true"
                />
                <span
                  className="font-semibold whitespace-nowrap"
                  style={{
                    color:
                      fid === 'yellow_turban'
                        ? '#2c1b00'
                        : isAmbush
                          ? f.darkColor
                          : '#231f1a',
                  }}
                >
                  {f.shortName}
                  {isPlayer ? '(나)' : ''}
                </span>
                <span className="tabular-nums font-bold text-[#4a3f32]">
                  {counts[fid]}
                </span>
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
