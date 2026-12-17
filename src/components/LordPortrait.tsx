import { useEffect, useState, type CSSProperties } from 'react';
import {
  FACTIONS,
  getScenarioFactionColor,
  getScenarioFactionShortLabel,
} from '../game/data';
import {
  EMOTION_BADGES,
  EMOTION_LABELS,
  PORTRAIT_CROPS,
  PORTRAIT_SEALS,
  isSealPortraitFaction,
  isSpritePortraitFaction,
  type PortraitEmotion,
} from '../game/portraits';
import type { FactionId, ScenarioId } from '../game/types';

export type PortraitSize = '2xs' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';

interface LordPortraitProps {
  faction: FactionId;
  scenarioId?: ScenarioId;
  emotion?: PortraitEmotion;
  size?: PortraitSize;
  className?: string;
  ariaLabel?: string;
}

const SIZE_CLASSES: Record<PortraitSize, string> = {
  '2xs': 'h-[30px] w-[30px] sm:h-8 sm:w-8',
  xs: 'h-9 w-9',
  sm: 'h-11 w-11',
  md: 'h-14 w-14',
  lg: 'h-[68px] w-[68px]',
  xl: 'h-24 w-24',
};

const SEAL_FONT_CLASSES: Record<PortraitSize, string> = {
  '2xs': 'text-[14px]',
  xs: 'text-[17px]',
  sm: 'text-[21px]',
  md: 'text-[26px]',
  lg: 'text-[32px]',
  xl: 'text-[44px]',
};

const BADGE_SIZE_CLASSES: Record<PortraitSize, string> = {
  '2xs': 'h-3.5 w-3.5 text-[9px] -top-0.5 -right-0.5',
  xs: 'h-4 w-4 text-[10px] -top-1 -right-1',
  sm: 'h-5 w-5 text-[11px] -top-1 -right-1',
  md: 'h-6 w-6 text-xs -top-1 -right-1',
  lg: 'h-7 w-7 text-sm -top-1 -right-1',
  xl: 'h-8 w-8 text-base -top-1.5 -right-1.5',
};

const EMOTION_ANIM_CLASS: Record<PortraitEmotion, string> = {
  idle: 'portrait-anim-idle',
  attack: 'portrait-anim-attack',
  defend: 'portrait-anim-defend',
  victory: 'portrait-anim-victory',
  defeat: 'portrait-anim-defeat',
  fire: 'portrait-anim-fire',
  appear: 'portrait-anim-appear',
};

export function LordPortrait({
  faction,
  scenarioId,
  emotion = 'idle',
  size = 'md',
  className = '',
  ariaLabel,
}: LordPortraitProps) {
  const [sheetFailed, setSheetFailed] = useState(false);

  const factionInfo = FACTIONS[faction];
  const badge = EMOTION_BADGES[emotion];
  const isNeutral = faction === 'neutral';
  const crop = isSpritePortraitFaction(faction) ? PORTRAIT_CROPS[faction] : null;
  const seal = isSealPortraitFaction(faction) ? PORTRAIT_SEALS[faction] : null;
  const useSprite = Boolean(crop && !sheetFailed);

  useEffect(() => {
    setSheetFailed(false);
  }, [crop?.imageUrl]);

  // Dynamic border & aura styling based on emotion and scenario palette
  const scenarioPalette =
    scenarioId === 'if_chaos' && !isNeutral
      ? getScenarioFactionColor(faction, scenarioId)
      : null;
  let borderColor = scenarioPalette
    ? faction === 'yellow_turban'
      ? scenarioPalette.darkColor
      : faction === 'luzhi'
        ? '#991b1b'
        : scenarioPalette.color
    : crop
      ? crop.ringColor
      : seal
        ? seal.ringColor
        : '#73685c';
  let frameExtraClass = '';
  if (emotion === 'victory') {
    borderColor = '#d4a017';
    frameExtraClass = 'portrait-ring-victory';
  } else if (emotion === 'fire') {
    borderColor = '#dc2626';
    frameExtraClass = 'portrait-ring-fire';
  } else if (emotion === 'appear') {
    borderColor = faction === 'luzhi' ? '#d97706' : crop ? crop.ringColor : '#581c5c';
    frameExtraClass = 'portrait-ring-appear';
  }

  const defeatFilter = emotion === 'defeat' ? 'grayscale(65%) brightness(0.92)' : undefined;

  const spriteImgStyle: CSSProperties | undefined = crop
    ? {
        position: 'absolute',
        maxWidth: 'none',
        width: `${(crop.sheetWidth / crop.cropSize) * 100}%`,
        height: `${(crop.sheetHeight / crop.cropSize) * 100}%`,
        left: `${(0.5 - crop.cx / crop.cropSize) * 100}%`,
        top: `${(0.5 - crop.cy / crop.cropSize) * 100}%`,
        filter: defeatFilter,
      }
    : undefined;

  const sealStyle: CSSProperties | undefined = seal
    ? {
        background: `radial-gradient(circle at 32% 28%, ${seal.bgColor} 0%, ${seal.darkColor} 100%)`,
        filter: emotion === 'defeat' ? 'grayscale(65%) brightness(0.9)' : undefined,
      }
    : undefined;

  const shortLabel = getScenarioFactionShortLabel(faction, scenarioId);
  const portraitSubject =
    shortLabel === factionInfo.ruler || (scenarioId === 'warlords_195' && faction === 'wei')
      ? shortLabel
      : `${shortLabel} ${factionInfo.ruler}`;
  const accessibleLabel =
    ariaLabel ?? `${portraitSubject} 초상화 (${EMOTION_LABELS[emotion]})`;

  return (
    <div
      role="img"
      aria-label={accessibleLabel}
      data-testid={`lord-portrait-${faction}`}
      data-emotion={emotion}
      data-portrait-kind={isNeutral ? 'neutral' : useSprite ? 'sprite' : 'seal'}
      className={`relative inline-flex shrink-0 select-none items-center justify-center ${SIZE_CLASSES[size]} ${EMOTION_ANIM_CLASS[emotion]} ${className}`}
    >
      {/* Circular Portrait Frame */}
      <div
        className={`relative h-full w-full overflow-hidden rounded-full border-2 shadow-sm transition-[border-color,box-shadow] duration-200 ${frameExtraClass}`}
        style={{
          borderColor,
          backgroundColor: crop ? crop.backdropColor : undefined,
        }}
      >
        {isNeutral ? (
          <div
            className="flex h-full w-full items-center justify-center bg-gradient-to-b from-[#ebe1cd] to-[#d2c3a7]"
            style={{ filter: defeatFilter }}
          >
            {/* Antique-map fortress shield emblem for neutral warlords */}
            <svg
              viewBox="0 0 40 40"
              className="h-[72%] w-[72%]"
              aria-hidden="true"
            >
              <path
                d="M20 4 L32 8.5 V19.5 C32 27.2 26.8 33.1 20 36 C13.2 33.1 8 27.2 8 19.5 V8.5 Z"
                fill="#73685c"
                stroke="#3f362c"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <path
                d="M14 14 H17 V17 H19 V14 H21 V17 H23 V14 H26 V26 H14 Z"
                fill="#f5ecd8"
              />
              <rect x="18.2" y="21" width="3.6" height="5" rx="1.6" fill="#544a40" />
            </svg>
          </div>
        ) : useSprite && crop ? (
          <img
            src={crop.imageUrl}
            alt=""
            aria-hidden="true"
            draggable={false}
            referrerPolicy="no-referrer"
            onError={() => setSheetFailed(true)}
            className="pointer-events-none select-none transition-[filter] duration-200"
            style={spriteImgStyle}
          />
        ) : seal ? (
          <div
            className="relative flex h-full w-full items-center justify-center transition-[filter] duration-200"
            style={sealStyle}
          >
            {/* Carved inner antique seal frame (safe fallback if portrait sheet fails) */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-[3px] rounded-full border"
              style={{ borderColor: seal.innerBorderColor }}
            />
            <span
              aria-hidden="true"
              className={`font-display font-black leading-none tracking-tight ${SEAL_FONT_CLASSES[size]}`}
              style={{
                color: seal.glyphColor,
                textShadow:
                  faction === 'yellow_turban'
                    ? '0 1px 0 rgba(255, 245, 200, 0.45)'
                    : '0 1px 3px rgba(0, 0, 0, 0.45)',
              }}
            >
              {seal.hanja}
            </span>
          </div>
        ) : null}

        {/* Subtle antique inner rim */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-black/15"
        />
      </div>

      {/* Top-right emotion emoji badge */}
      {badge && (
        <span
          aria-hidden="true"
          data-testid={`lord-portrait-badge-${faction}`}
          className={`portrait-badge-pop pointer-events-none absolute z-10 flex items-center justify-center rounded-full border border-[#c8b288] bg-[#fdf7e8] leading-none shadow-sm ${BADGE_SIZE_CLASSES[size]}`}
        >
          {badge}
        </span>
      )}
    </div>
  );
}
