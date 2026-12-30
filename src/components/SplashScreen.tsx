import { useEffect, useState, type CSSProperties, type MouseEvent } from 'react';
import { Bell, BookMarked, X } from 'lucide-react';
import { sound } from '../game/sound';
import {
  LATEST_UPDATE_VERSION,
  UPDATE_V25_BANNER_URL,
  hidePromoBannerForToday,
  isPromoBannerHidden,
} from '../game/updates';

interface SplashScreenProps {
  onProceed: () => void;
  hasUnreadUpdate?: boolean;
  onOpenUpdates?: () => void;
  onOpenCodex?: () => void;
  disableKeyboardProceed?: boolean;
}

interface EmberSpec {
  id: string;
  leftPct: number;
  bottomPct: number;
  sizePx: number;
  risePx: number;
  driftPx: number;
  durationSec: number;
  delaySec: number;
  opacity: number;
  warmTint: 'bright' | 'gold' | 'amber';
}

// 14 subtle golden ink-and-ember motes drifting gently upward across the splash illustration
const SPLASH_EMBERS: readonly EmberSpec[] = [
  { id: 'e1', leftPct: 8, bottomPct: 12, sizePx: 4, risePx: 145, driftPx: 14, durationSec: 6.4, delaySec: -1.1, opacity: 0.65, warmTint: 'gold' },
  { id: 'e2', leftPct: 15, bottomPct: 28, sizePx: 5.5, risePx: 175, driftPx: -12, durationSec: 7.8, delaySec: -4.2, opacity: 0.72, warmTint: 'bright' },
  { id: 'e3', leftPct: 22, bottomPct: 8, sizePx: 3.5, risePx: 130, driftPx: 10, durationSec: 5.9, delaySec: -2.6, opacity: 0.58, warmTint: 'amber' },
  { id: 'e4', leftPct: 29, bottomPct: 36, sizePx: 4.5, risePx: 165, driftPx: -16, durationSec: 8.2, delaySec: -5.4, opacity: 0.64, warmTint: 'gold' },
  { id: 'e5', leftPct: 36, bottomPct: 16, sizePx: 6, risePx: 195, driftPx: 15, durationSec: 7.1, delaySec: -0.6, opacity: 0.74, warmTint: 'bright' },
  { id: 'e6', leftPct: 43, bottomPct: 24, sizePx: 3.5, risePx: 140, driftPx: -11, durationSec: 6.2, delaySec: -3.5, opacity: 0.6, warmTint: 'gold' },
  { id: 'e7', leftPct: 49, bottomPct: 10, sizePx: 5, risePx: 185, driftPx: 12, durationSec: 8.6, delaySec: -6.1, opacity: 0.7, warmTint: 'amber' },
  { id: 'e8', leftPct: 56, bottomPct: 30, sizePx: 4, risePx: 155, driftPx: -14, durationSec: 6.9, delaySec: -1.9, opacity: 0.66, warmTint: 'bright' },
  { id: 'e9', leftPct: 62, bottomPct: 14, sizePx: 5.5, risePx: 180, driftPx: 16, durationSec: 7.6, delaySec: -4.8, opacity: 0.72, warmTint: 'gold' },
  { id: 'e10', leftPct: 69, bottomPct: 22, sizePx: 3.5, risePx: 135, driftPx: -10, durationSec: 5.8, delaySec: -2.2, opacity: 0.56, warmTint: 'amber' },
  { id: 'e11', leftPct: 76, bottomPct: 9, sizePx: 4.5, risePx: 170, driftPx: 13, durationSec: 8.1, delaySec: -5.9, opacity: 0.68, warmTint: 'gold' },
  { id: 'e12', leftPct: 82, bottomPct: 34, sizePx: 6, risePx: 190, driftPx: -15, durationSec: 7.4, delaySec: -0.9, opacity: 0.74, warmTint: 'bright' },
  { id: 'e13', leftPct: 88, bottomPct: 18, sizePx: 4, risePx: 150, driftPx: 11, durationSec: 6.6, delaySec: -3.8, opacity: 0.62, warmTint: 'gold' },
  { id: 'e14', leftPct: 93, bottomPct: 26, sizePx: 3.5, risePx: 140, driftPx: -12, durationSec: 7.2, delaySec: -4.9, opacity: 0.58, warmTint: 'amber' },
];

const EMBER_GRADIENT_BY_TINT: Record<EmberSpec['warmTint'], string> = {
  bright: 'radial-gradient(circle, #fffbe2 0%, #f8d465 55%, rgba(235, 168, 42, 0) 100%)',
  gold: 'radial-gradient(circle, #fff3c0 0%, #eebf47 58%, rgba(214, 138, 26, 0) 100%)',
  amber: 'radial-gradient(circle, #ffe5a3 0%, #e4972b 60%, rgba(196, 98, 22, 0) 100%)',
};

// Exact natural dimensions & citadel-click anchor coordinates (percent of image bounds)
const SPLASH_ARTWORK_LAYOUT = {
  pc: {
    src: '/title-pc.jpg',
    aspectRatio: '1920 / 1072',
    stageWidthExpr: 'min(100vw, calc(100dvh * 1920 / 1072))',
    citadelLeftPct: 51.0,
    citadelTopPct: 55.5,
    rippleWidthPct: 18,
  },
  mobile: {
    src: '/title-mobile.jpg',
    aspectRatio: '1080 / 1935',
    stageWidthExpr: 'min(100vw, calc(100dvh * 1080 / 1935))',
    citadelLeftPct: 50.4,
    citadelTopPct: 61.6,
    rippleWidthPct: 33,
  },
} as const;

const CITADEL_SPARKLES: ReadonlyArray<{
  cx: number;
  cy: number;
  size: number;
  delay: string;
}> = [
  { cx: 42, cy: 48, size: 12, delay: '0.06s' },
  { cx: 160, cy: 52, size: 13, delay: '0.22s' },
  { cx: 34, cy: 120, size: 10, delay: '0.38s' },
  { cx: 164, cy: 130, size: 11, delay: '0.16s' },
  { cx: 102, cy: 22, size: 14, delay: '0.3s' },
] as const;

function buildFourPointStarPath(cx: number, cy: number, r: number): string {
  const inner = r * 0.28;
  return [
    `M ${cx} ${cy - r}`,
    `Q ${cx + inner * 0.45} ${cy - inner * 0.45} ${cx + r} ${cy}`,
    `Q ${cx + inner * 0.45} ${cy + inner * 0.45} ${cx} ${cy + r}`,
    `Q ${cx - inner * 0.45} ${cy + inner * 0.45} ${cx - r} ${cy}`,
    `Q ${cx - inner * 0.45} ${cy - inner * 0.45} ${cx} ${cy - r}`,
    'Z',
  ].join(' ');
}

function getIsPcLayout(): boolean {
  if (typeof window === 'undefined') return true;
  return window.innerWidth >= 768 && window.innerWidth >= window.innerHeight;
}

export function SplashScreen({
  onProceed,
  hasUnreadUpdate = false,
  onOpenUpdates,
  onOpenCodex,
  disableKeyboardProceed = false,
}: SplashScreenProps) {
  const [isPc, setIsPc] = useState<boolean>(() => getIsPcLayout());
  const [fading, setFading] = useState(false);
  const [showPromoPopup, setShowPromoPopup] = useState<boolean>(() => !isPromoBannerHidden());

  useEffect(() => {
    const updateLayout = () => setIsPc(getIsPcLayout());
    updateLayout();
    window.addEventListener('resize', updateLayout);
    window.addEventListener('orientationchange', updateLayout);
    return () => {
      window.removeEventListener('resize', updateLayout);
      window.removeEventListener('orientationchange', updateLayout);
    };
  }, []);

  const triggerProceed = () => {
    if (fading) return;
    // Play signature '딸-깍' (+ subtle trailing drum) synchronously inside the user gesture
    sound.playSplashStart();
    setFading(true);
    window.setTimeout(() => {
      onProceed();
    }, 180);
  };

  const handlePromoBannerEnterLobby = (e: MouseEvent) => {
    e.stopPropagation();
    if (fading) return;
    setShowPromoPopup(false);
    triggerProceed();
  };

  const handleHidePromoToday = (e: MouseEvent) => {
    e.stopPropagation();
    sound.playClick();
    hidePromoBannerForToday();
    setShowPromoPopup(false);
  };

  const handleClosePromo = (e: MouseEvent) => {
    e.stopPropagation();
    sound.playClick();
    setShowPromoPopup(false);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (showPromoPopup) {
        if (e.key === 'Escape') {
          e.preventDefault();
          sound.playClick();
          setShowPromoPopup(false);
        }
        return;
      }
      if (disableKeyboardProceed) return;
      if (e.key === 'Enter' || e.key === ' ') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON') return;
        e.preventDefault();
        triggerProceed();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const artwork = isPc ? SPLASH_ARTWORK_LAYOUT.pc : SPLASH_ARTWORK_LAYOUT.mobile;

  return (
    <main
      className={`relative h-[100dvh] w-full overflow-hidden bg-[linear-gradient(to_bottom,#ecd7a8_0%,#ecd7a8_84%,#3b2816_100%)] transition-opacity duration-200 ${
        fading ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <button
        type="button"
        onClick={triggerProceed}
        data-testid="splash-start"
        aria-label="딸깍 삼국지 시작하기"
        className="group relative flex h-full w-full cursor-pointer items-center justify-center overflow-hidden bg-[linear-gradient(to_bottom,#ecd7a8_0%,#ecd7a8_84%,#3b2816_100%)] p-0 focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#231f1a]"
      >
        {/* Aspect-ratio-locked stage matching the rendered illustration bounds 1:1 (zero zoom-crop) */}
        <div
          data-testid="splash-artwork-stage"
          className="relative transition-transform duration-150 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-active:scale-[0.992]"
          style={{
            aspectRatio: artwork.aspectRatio,
            width: artwork.stageWidthExpr,
            maxWidth: '100%',
            maxHeight: '100%',
          }}
        >
          <img
            src={artwork.src}
            alt="딸깍 삼국지 — 5분만에 천하통일 타이틀 일러스트"
            referrerPolicy="no-referrer"
            className="block h-full w-full select-none object-contain object-center"
            data-testid={isPc ? 'splash-img-pc' : 'splash-img-mobile'}
          />

          {/* Central Golden Citadel & Hand Cursor "딸깍" Click Ripple + Starlight Sparkles */}
          <div
            aria-hidden="true"
            data-testid="splash-citadel-fx"
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
            style={{
              left: `${artwork.citadelLeftPct}%`,
              top: `${artwork.citadelTopPct}%`,
              width: `${artwork.rippleWidthPct}%`,
              aspectRatio: '1 / 1',
            }}
          >
            <svg
              viewBox="0 0 200 200"
              className="h-full w-full overflow-visible"
              style={{
                filter: 'drop-shadow(0 0 6px rgba(212, 128, 14, 0.72))',
              }}
              aria-hidden="true"
              focusable="false"
            >
              <defs>
                <radialGradient id="splash-citadel-glow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#fff9dc" stopOpacity="0.95" />
                  <stop offset="45%" stopColor="#f7be38" stopOpacity="0.52" />
                  <stop offset="100%" stopColor="#d98212" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Brief warm click impact flash at the citadel/fingertip focal point */}
              <circle
                cx="104"
                cy="108"
                r="42"
                fill="url(#splash-citadel-glow)"
                className="animate-splash-impact"
              />

              {/* Primary golden click ripple ring (2.2s cycle) with crisp amber-gold legibility */}
              <circle
                cx="102"
                cy="104"
                r="54"
                fill="none"
                stroke="#f4b324"
                strokeWidth="6"
                className="animate-splash-ripple"
              />
              <circle
                cx="102"
                cy="104"
                r="54"
                fill="none"
                stroke="#fff5c4"
                strokeWidth="2.4"
                className="animate-splash-ripple"
              />

              {/* Secondary staggered outer golden ripple ring */}
              <circle
                cx="102"
                cy="104"
                r="54"
                fill="none"
                stroke="#e39414"
                strokeWidth="3.5"
                className="animate-splash-ripple-delayed"
              />

              {/* Starlight 4-point sparkles synced around the golden citadel sunburst */}
              {CITADEL_SPARKLES.map((star, index) => (
                <path
                  key={index}
                  d={buildFourPointStarPath(star.cx, star.cy, star.size)}
                  fill="#fffbe0"
                  stroke="#cc7e0e"
                  strokeWidth="1.6"
                  className="animate-splash-sparkle"
                  style={{ animationDelay: star.delay }}
                />
              ))}
            </svg>
          </div>

          {/* Subtle warm pulse behind mobile artwork's baked-in "터치하여 시작!" banner */}
          {!isPc && (
            <div
              aria-hidden="true"
              data-testid="splash-mobile-glow"
              className="animate-splash-mobile-glow pointer-events-none absolute left-1/2 bottom-[3.4%] h-[7.2%] w-[64%] -translate-x-1/2 rounded-full"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(255, 224, 125, 0.52) 0%, rgba(235, 174, 52, 0.14) 58%, rgba(235, 174, 52, 0) 100%)',
              }}
            />
          )}
        </div>

        {/* Full-screen floating golden ember particles (14 motes, pointer-events-none) */}
        <div
          aria-hidden="true"
          data-testid="splash-embers-layer"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          {SPLASH_EMBERS.map((ember) => {
            const emberStyle = {
              left: `${ember.leftPct}%`,
              bottom: `${ember.bottomPct}%`,
              width: `${ember.sizePx}px`,
              height: `${ember.sizePx}px`,
              background: EMBER_GRADIENT_BY_TINT[ember.warmTint],
              boxShadow: '0 0 8px rgba(247, 201, 72, 0.65)',
              '--ember-rise': `-${ember.risePx}px`,
              '--ember-drift': `${ember.driftPx}px`,
              '--ember-duration': `${ember.durationSec}s`,
              '--ember-delay': `${ember.delaySec}s`,
              '--ember-opacity': ember.opacity,
            } as CSSProperties;

            return (
              <span
                key={ember.id}
                className="animate-splash-ember absolute rounded-full"
                style={emberStyle}
              />
            );
          })}
        </div>

        {/* PC ONLY overlay prompt — Mobile image already includes "터치하여 시작!" */}
        {isPc && (
          <div
            data-testid="splash-pc-prompt"
            className="pointer-events-none absolute inset-x-0 bottom-5 flex justify-center px-4"
          >
            <span className="animate-splash-cta-glow inline-flex items-center justify-center rounded-md border border-[#f5d882]/85 bg-[#231b14]/86 px-6 py-2 font-display text-base font-bold tracking-wide text-[#fdf3dc] whitespace-nowrap transition-transform duration-150 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:scale-[1.045] group-hover:border-[#ffe59c] group-active:scale-[0.94] sm:text-lg">
              클릭하여 시작!
            </span>
          </div>
        )}
      </button>

      {/* Top Action Bar: Mini v2.5 Promo Banner Widget + Codex + Update Notes */}
      <div className="pointer-events-none absolute inset-x-0 top-2.5 z-20 flex items-center justify-between gap-1.5 px-2.5 sm:top-3.5 sm:justify-end sm:gap-2 sm:px-5">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            sound.playClick();
            setShowPromoPopup(true);
          }}
          data-testid="btn-splash-mini-promo"
          aria-label={`NEW ${LATEST_UPDATE_VERSION} 연말 결산 & 새 시즌 이벤트 배너 보기`}
          className="group pointer-events-auto inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#e6be5c]/90 bg-[#21170e]/92 p-1 pr-2.5 text-left shadow-md transition-all hover:border-[#fde047] hover:bg-[#2c1f12] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fdf3dc]"
        >
          <span className="block h-7 w-12 shrink-0 overflow-hidden rounded border border-[#f5d061]/65 bg-[#18110b] sm:h-8 sm:w-14">
            <img
              src={UPDATE_V25_BANNER_URL}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
            />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="inline-flex items-center gap-1 text-[10px] font-black tracking-wide text-[#fde047]">
              <span className="rounded bg-[#b91c1c] px-1 py-[1px] text-[9px] font-extrabold text-[#fef3c7]">
                NEW
              </span>
              <span>{LATEST_UPDATE_VERSION}</span>
            </span>
            <span className="font-display text-[10.5px] font-bold text-[#fdf3dc] whitespace-nowrap sm:text-xs">
              연말 결산 &amp; 새 시즌
            </span>
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-1.5">
          {onOpenCodex && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                sound.playClick();
                onOpenCodex();
              }}
              data-testid="btn-splash-codex"
              aria-label="삼국 도감 보기"
              className="pointer-events-auto inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-full border border-[#e6c477]/90 bg-[#231b14]/92 px-2.5 py-1.5 text-xs font-bold text-[#fdf3dc] shadow-md transition-all hover:border-[#fde68a] hover:bg-[#2f241a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fdf3dc] sm:px-3 whitespace-nowrap"
            >
              <BookMarked className="h-3.5 w-3.5 shrink-0 text-[#f7d26a]" aria-hidden="true" />
              <span className="hidden sm:inline">삼국 도감</span>
              <span className="sm:hidden">도감</span>
            </button>
          )}

          {onOpenUpdates && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                sound.playClick();
                onOpenUpdates();
              }}
              data-testid="btn-splash-updates"
              aria-label={`업데이트 소식 ${LATEST_UPDATE_VERSION} 보기`}
              className="pointer-events-auto inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full border border-[#e6c477]/90 bg-[#231b14]/92 px-2.5 py-1.5 text-xs font-bold text-[#fdf3dc] shadow-md transition-all hover:border-[#fde68a] hover:bg-[#2f241a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fdf3dc] sm:px-3 whitespace-nowrap"
            >
              <Bell className="h-3.5 w-3.5 shrink-0 text-[#f7d26a]" aria-hidden="true" />
              <span>업데이트 소식</span>
              <span
                data-testid="splash-updates-version"
                className="font-display text-[11px] font-black tracking-wide text-[#fde047]"
              >
                {LATEST_UPDATE_VERSION}
              </span>
              {hasUnreadUpdate && (
                <span
                  data-testid="splash-updates-new-badge"
                  className="inline-flex items-center gap-1 rounded-full bg-[#b91c1c] px-1.5 py-0.5 text-[10px] font-extrabold leading-none text-[#fef3c7] ring-1 ring-[#fde047]/70"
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

      {/* Compact Update Event Banner Popup */}
      {showPromoPopup && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${LATEST_UPDATE_VERSION} 연말 결산 업데이트 이벤트 배너`}
          data-testid="promo-v24-popup"
          onClick={handleClosePromo}
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/72 p-3 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-[92vw] max-w-xl overflow-hidden rounded-xl border-2 border-[#e8be59] bg-[#1b140d] shadow-[0_22px_56px_rgba(0,0,0,0.75),0_0_26px_rgba(234,179,8,0.28)]"
          >
            {/* Clickable 16:9 Event Banner Image (direct entry to Expedition Lobby with drum/click SFX) */}
            <button
              type="button"
              onClick={handlePromoBannerEnterLobby}
              data-testid="btn-promo-v24-banner"
              aria-label="지금 바로 출정하기 — 출정 로비로 이동"
              className="group relative block aspect-[16/9] w-full cursor-pointer overflow-hidden bg-[#16100a] p-0 focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[#fde047]"
            >
              <img
                src={UPDATE_V25_BANNER_URL}
                alt={`딸깍 삼국지 ${LATEST_UPDATE_VERSION} 연말 결산 업데이트 — 지금 바로 출정하기`}
                referrerPolicy="no-referrer"
                draggable={false}
                className="block h-full w-full select-none object-cover transition-transform duration-200 group-hover:scale-[1.015]"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-[#fde047]/35 transition-opacity group-hover:ring-[#fde047]/75"
              />
            </button>

            {/* Bottom Control Bar: Hide for 24h (left) & Close (right) */}
            <div className="flex items-center justify-between gap-2 border-t border-[#e8be59]/35 bg-gradient-to-r from-[#1e150d] via-[#271b10] to-[#1e150d] px-3.5 py-2.5 sm:px-4">
              <button
                type="button"
                onClick={handleHidePromoToday}
                data-testid="btn-promo-hide-today"
                className="inline-flex min-h-[34px] items-center rounded-md px-2 py-1 text-xs font-semibold text-[#d9c59d] transition-colors hover:bg-white/10 hover:text-[#fef3c7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fde047] whitespace-nowrap"
              >
                오늘 하루 보지 않기
              </button>
              <button
                type="button"
                onClick={handleClosePromo}
                data-testid="btn-promo-close"
                aria-label="이벤트 배너 닫기"
                className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[#e8be59]/55 bg-[#332414] px-3 py-1 text-xs font-bold text-[#fef3c7] transition-colors hover:border-[#fde047] hover:bg-[#422f1a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fde047] whitespace-nowrap"
              >
                <span>닫기</span>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
