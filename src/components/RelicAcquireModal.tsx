import { Sparkles } from 'lucide-react';
import { getScenarioFactionShortLabel } from '../game/data';
import { RELIC_DEFINITIONS, type RelicId } from '../game/relics';
import type { ScenarioId } from '../game/types';
import { RelicIllustration } from './RelicIllustration';

interface RelicAcquireModalProps {
  relicIds: RelicId[];
  scenarioId: ScenarioId;
  isUnificationPending?: boolean;
  onConfirm: () => void;
}

export function RelicAcquireModal({
  relicIds,
  scenarioId,
  isUnificationPending = false,
  onConfirm,
}: RelicAcquireModalProps) {
  if (relicIds.length === 0) return null;

  const isMulti = relicIds.length > 1;
  const primaryDef = RELIC_DEFINITIONS[relicIds[0]];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="relic-acquire-modal-title"
      data-testid="relic-acquire-modal"
      className="fixed inset-0 z-[55] flex items-center justify-center bg-black/72 p-3 sm:p-4"
    >
      <div
        className={`flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-xl border-2 border-[#d4a64a] bg-[#faf3e3] shadow-[0_20px_50px_rgba(0,0,0,0.65)] ${
          isMulti ? 'max-w-lg' : 'max-w-md'
        }`}
      >
        {/* Hanji & Gold-Leaf Header */}
        <div
          className="relative shrink-0 border-b border-[#d6be8c] px-5 pt-4 pb-3.5 text-center"
          style={{
            background: 'linear-gradient(180deg, #3c2612 0%, #26170b 100%)',
          }}
        >
          <div className="inline-flex items-center justify-center gap-1.5 text-xs font-bold tracking-[0.12em] text-[#f5d07a]">
            <Sparkles className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
            <span>
              {isMulti
                ? `${relicIds.length}종 유산 동시 계승`
                : `${getScenarioFactionShortLabel(primaryDef.sourceFaction, scenarioId)} · ${primaryDef.categoryLabel}`}
            </span>
          </div>
          <h2
            id="relic-acquire-modal-title"
            data-testid="relic-acquire-modal-header"
            className="mt-1 font-display text-xl font-black tracking-tight text-[#fff8e6] break-keep sm:text-2xl"
          >
            {isMulti ? '🏆 군웅 유산 계승' : primaryDef.categoryBadge}
          </h2>
        </div>

        {/* Scrollable Relic Cards Body */}
        <div className="space-y-3.5 overflow-y-auto px-4 py-4 sm:px-5">
          {relicIds.map((relicId) => {
            const def = RELIC_DEFINITIONS[relicId];
            const ownerShort = getScenarioFactionShortLabel(def.sourceFaction, scenarioId);

            return (
              <div
                key={relicId}
                data-testid={`relic-acquire-card-${relicId}`}
                className="rounded-lg border border-[#d5bf93] bg-[#fdf8ec] p-3.5 shadow-sm sm:p-4"
              >
                {/* Top: High-res Relic Sheet Illustration Frame (104px mobile / 120px desktop) + Title */}
                <div className="flex flex-col items-center gap-3.5 text-center sm:flex-row sm:gap-4 sm:text-left">
                  <div className="pt-0.5 pr-1.5 pb-1.5 sm:pt-0">
                    <RelicIllustration relicId={relicId} scenarioId={scenarioId} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p
                      className="text-xs font-bold"
                      style={{ color: def.accentColor }}
                    >
                      {def.categoryBadge} · {ownerShort}
                    </p>
                    <h3 className="mt-0.5 font-display text-lg font-black text-[#1f1912] break-keep sm:text-xl">
                      {def.name}
                    </h3>
                    <p className="mt-1 text-xs font-bold text-[#6e5839] break-keep">
                      {def.shortBadge}
                    </p>
                  </div>
                </div>

                {/* Center: Witty 1-2 sentence quote box */}
                <div
                  data-testid={`relic-flavor-quote-${relicId}`}
                  className="mt-3.5 rounded-md border border-[#dfcca4] bg-[#f4ead2]/80 px-3.5 py-2.5 text-center sm:text-left"
                >
                  <p className="font-serif text-xs italic leading-relaxed font-medium text-[#3b2e1e] break-keep sm:text-[13px]">
                    “{def.flavorQuote}”
                  </p>
                </div>

                {/* Bottom: Golden Effect Summary Banner */}
                <div
                  data-testid={`relic-effect-banner-${relicId}`}
                  className="mt-2.5 rounded-md border border-[#d4a64a] px-3.5 py-2 text-center sm:text-left"
                  style={{
                    background:
                      'linear-gradient(90deg, rgba(251, 234, 182, 0.85) 0%, rgba(246, 218, 138, 0.65) 100%)',
                  }}
                >
                  <p className="text-xs font-extrabold leading-snug text-[#4a2f06] break-keep sm:text-[13px]">
                    ✦ {def.effectSummary}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer CTA */}
        <div className="shrink-0 border-t border-[#d8c7a3] bg-[#f3ead6] px-4 py-3.5 sm:px-5">
          <button
            type="button"
            data-testid="relic-acquire-confirm-btn"
            onClick={onConfirm}
            className="w-full cursor-pointer rounded-md border border-[#8f6514] py-2.5 px-4 font-display text-sm font-black text-[#fff9ea] shadow-md transition-transform duration-150 active:scale-[0.99] sm:text-base"
            style={{
              background: isUnificationPending
                ? 'linear-gradient(135deg, #8b140e 0%, #b8291d 52%, #c98f1a 100%)'
                : 'linear-gradient(135deg, #6b470c 0%, #9a6812 50%, #b8821c 100%)',
            }}
          >
            {isUnificationPending
              ? '유산을 계승하고 천하통일 결산 보기 👑'
              : '뜻을 이어받아 계속 진격'}
          </button>
        </div>
      </div>
    </div>
  );
}
