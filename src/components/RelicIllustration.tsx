import { useEffect, useState, type CSSProperties } from 'react';
import {
  RELIC_DEFINITIONS,
  RELIC_SHEET_CROPS,
  RELIC_SHEET_URL,
  computeRelicCropMetrics,
  type RelicId,
} from '../game/relics';
import type { ScenarioId } from '../game/types';
import { LordPortrait } from './LordPortrait';

interface RelicIllustrationProps {
  relicId: RelicId;
  scenarioId?: ScenarioId;
  className?: string;
}

export function RelicIllustration({
  relicId,
  scenarioId,
  className = '',
}: RelicIllustrationProps) {
  const [sheetFailed, setSheetFailed] = useState(false);

  const def = RELIC_DEFINITIONS[relicId];
  const crop = RELIC_SHEET_CROPS[relicId];
  const metrics = computeRelicCropMetrics(relicId);

  useEffect(() => {
    setSheetFailed(false);
  }, [relicId]);

  const spriteStyle: CSSProperties = {
    position: 'absolute',
    maxWidth: 'none',
    width: `${metrics.widthPct}%`,
    height: `${metrics.heightPct}%`,
    left: `${metrics.leftPct}%`,
    top: `${metrics.topPct}%`,
  };

  return (
    <div
      data-testid={`relic-illustration-${relicId}`}
      data-relic-render={sheetFailed ? 'fallback' : 'sheet'}
      className={`relic-frame-pop relative inline-flex h-[104px] w-[104px] shrink-0 select-none items-center justify-center sm:h-[120px] sm:w-[120px] ${className}`}
    >
      {/* Double Gold-Leaf & Hanji Square Frame */}
      <div
        role="img"
        aria-label={`${def.name} 유산 일러스트`}
        className="relative h-full w-full overflow-hidden rounded-xl border-2 border-[#c89b3c] bg-[#f4e9d2] shadow-[0_6px_18px_rgba(44,28,8,0.22)]"
      >
        {!sheetFailed ? (
          <img
            src={RELIC_SHEET_URL}
            alt={`${def.name} 일러스트`}
            draggable={false}
            referrerPolicy="no-referrer"
            onError={() => setSheetFailed(true)}
            className="pointer-events-none select-none"
            style={spriteStyle}
          />
        ) : (
          <div
            className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-[#fbf4e3] to-[#ead8b3]"
            data-testid={`relic-fallback-seal-${relicId}`}
          >
            <span
              aria-hidden="true"
              className="flex h-14 w-14 items-center justify-center rounded-lg border-2 font-display text-2xl font-black shadow-inner"
              style={{
                borderColor: def.accentColor,
                color: def.accentColor,
                backgroundColor: 'rgba(255, 251, 240, 0.78)',
              }}
            >
              {crop.fallbackGlyph}
            </span>
          </div>
        )}

        {/* Inner antique gold-leaf double rim & warm Hanji vignette shadow */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[10px] shadow-[inset_0_0_14px_rgba(88,58,16,0.22)] ring-1 ring-inset ring-[#fff8e4]/65"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-[3.5px] rounded-[8px] border border-[#c89b3c]/55"
        />
      </div>

      {/* Compact bottom-right mini portrait (30~32px) of the defeated original owner, perched cleanly on outer corner */}
      <div
        data-testid={`relic-owner-badge-${relicId}`}
        className="absolute -right-2 -bottom-2 z-10 rounded-full bg-[#faf2df] p-[2px] shadow-[0_3px_8px_rgba(32,20,6,0.34)] ring-1 ring-[#c89b3c]"
      >
        <LordPortrait
          faction={def.sourceFaction}
          scenarioId={scenarioId}
          emotion="defeat"
          size="2xs"
        />
      </div>
    </div>
  );
}
