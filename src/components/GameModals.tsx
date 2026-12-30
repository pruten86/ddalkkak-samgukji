import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Crown,
  Download,
  Flame,
  RotateCcw,
  ScrollText,
  Share2,
  Swords,
  Trophy,
  Volume2,
  X,
} from 'lucide-react';
import {
  ACHIEVEMENT_TITLES,
  EQUIPPED_TITLE_STORAGE_KEY,
  evaluateMatchVictoryTitles,
  getEquippedTitleId,
  getLastHofNickname,
  loadCodexState,
  recordVictoryAchievements,
  saveEquippedTitleId,
  type AchievementTitleId,
  type CodexState,
} from '../game/codex';
import {
  FACTIONS,
  VICTORY_RANK_GUIDE_TEXT,
  VICTORY_RANK_STYLES,
  getScenarioFactionColor,
  getScenarioFactionLabel,
  getScenarioFactionStats,
} from '../game/data';
import { calculateAchievementScore, calculateVictoryRank } from '../game/engine';
import { AMBUSH_TAUNT_LINES, PORTRAIT_CROPS } from '../game/portraits';
import { RELIC_DEFINITIONS, type RelicId } from '../game/relics';
import { DEFAULT_SCENARIO_ID, getScenarioConfig } from '../game/scenarios';
import { sound } from '../game/sound';
import { LATEST_UPDATE_VERSION, UPDATE_NOTES } from '../game/updates';
import { getVoiceLine, playVoice } from '../game/voices';
import type {
  AmbushFactionId,
  FactionId,
  GameEventModalData,
  GameStats,
  PlayableFactionId,
  ScenarioId,
} from '../game/types';
import { submitHallOfFameEntry, type HallOfFameEntry } from '../lib/supabase';
import {
  downloadCertificateImage,
  generateCertificatePreviewAsset,
  isInAppBrowser,
  preloadPortraitSheet,
  preloadRelicSheet,
  sanitizeCertificateRelics,
  shareCertificateFile,
  shareCertificateRecord,
  type CertificateData,
  type CertificatePreviewAsset,
} from '../utils/certificate';
import { LordPortrait } from './LordPortrait';
import { RelicMiniIcon } from './RelicIllustration';

interface EventModalProps {
  event: GameEventModalData;
  onClose: () => void;
}

const AMBUSH_STAGE_THEME: Record<
  AmbushFactionId,
  {
    bgGradient: string;
    boltColor1: string;
    boltColor2: string;
    subtitleColor: string;
    tauntBorder: string;
    tauntText: string;
  }
> = {
  lubu: {
    bgGradient:
      'radial-gradient(circle at 50% 34%, rgba(138, 43, 146, 0.72) 0%, rgba(56, 16, 62, 0.96) 54%, rgba(24, 8, 28, 1) 100%)',
    boltColor1: '#e9b3ff',
    boltColor2: '#f0abfc',
    subtitleColor: '#e7b8f0',
    tauntBorder: 'rgba(216, 156, 230, 0.35)',
    tauntText: '#fce9ff',
  },
  yellow_turban: {
    bgGradient:
      'radial-gradient(circle at 50% 34%, rgba(224, 164, 0, 0.72) 0%, rgba(102, 66, 4, 0.96) 54%, rgba(36, 22, 2, 1) 100%)',
    boltColor1: '#fde047',
    boltColor2: '#facc15',
    subtitleColor: '#fde68a',
    tauntBorder: 'rgba(250, 204, 21, 0.45)',
    tauntText: '#fef9c3',
  },
  yuanshu: {
    bgGradient:
      'radial-gradient(circle at 50% 34%, rgba(154, 42, 118, 0.72) 0%, rgba(78, 18, 59, 0.96) 54%, rgba(30, 7, 24, 1) 100%)',
    boltColor1: '#f5b8e3',
    boltColor2: '#e879f9',
    subtitleColor: '#f5c7e8',
    tauntBorder: 'rgba(240, 171, 252, 0.4)',
    tauntText: '#fdf2fa',
  },
  menghuo: {
    bgGradient:
      'radial-gradient(circle at 50% 34%, rgba(212, 107, 8, 0.78) 0%, rgba(114, 52, 6, 0.96) 54%, rgba(40, 17, 3, 1) 100%)',
    boltColor1: '#fdba74',
    boltColor2: '#fb923c',
    subtitleColor: '#fed7aa',
    tauntBorder: 'rgba(251, 146, 60, 0.45)',
    tauntText: '#fff7ed',
  },
  luzhi: {
    bgGradient:
      'radial-gradient(circle at 50% 34%, rgba(217, 119, 6, 0.82) 0%, rgba(127, 29, 29, 0.96) 54%, rgba(36, 12, 8, 1) 100%)',
    boltColor1: '#fef08a',
    boltColor2: '#f59e0b',
    subtitleColor: '#fde68a',
    tauntBorder: 'rgba(253, 224, 71, 0.5)',
    tauntText: '#fef9c3',
  },
};

export function EventModal({ event, onClose }: EventModalProps) {
  const isAmbush = Boolean(event.isLuBu);
  const ambushFaction: AmbushFactionId = event.ambushFaction ?? 'lubu';
  const ambushStage = AMBUSH_STAGE_THEME[ambushFaction];
  const ambushTaunt = event.victimIsPlayer
    ? AMBUSH_TAUNT_LINES[ambushFaction].againstPlayer
    : AMBUSH_TAUNT_LINES[ambushFaction].againstRival;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-modal-title"
      data-testid={isAmbush ? 'lubu-event-modal' : 'random-event-modal'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-lg border-2 bg-[#faf3e3] shadow-2xl"
        style={{ borderColor: isAmbush ? event.accentColor : '#b89f76' }}
      >
        {isAmbush ? (
          /* Dramatic Ambush Faction Arrival Stage */
          <div
            data-testid="lubu-appear-stage"
            className="relative overflow-hidden px-5 pt-6 pb-5 text-center text-[#faf3e3]"
            style={{ background: ambushStage.bgGradient }}
          >
            {/* Subtle Ember Glow at Bottom */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-20"
              style={{
                background:
                  'linear-gradient(0deg, rgba(220, 38, 38, 0.34) 0%, rgba(234, 88, 12, 0.14) 52%, transparent 100%)',
              }}
            />

            {/* Lightning Bolts SVG */}
            <svg
              viewBox="0 0 400 180"
              aria-hidden="true"
              className="lubu-lightning-pulse pointer-events-none absolute inset-0 h-full w-full"
              preserveAspectRatio="none"
            >
              <path
                d="M52 0 L84 48 L64 56 L106 118 L82 76 L102 68 Z"
                fill={ambushStage.boltColor1}
                fillOpacity="0.45"
              />
              <path
                d="M348 0 L314 52 L334 60 L292 126 L318 80 L298 72 Z"
                fill={ambushStage.boltColor2}
                fillOpacity="0.42"
              />
              <path
                d="M28 165 Q100 130 155 170 T290 164 T385 174"
                fill="none"
                stroke="#f97316"
                strokeWidth="2.5"
                strokeOpacity="0.38"
              />
            </svg>

            <div className="relative z-10 flex flex-col items-center">
              <LordPortrait faction={ambushFaction} emotion="appear" size="xl" />
              <p
                className="mt-3 text-xs font-bold tracking-[0.14em]"
                style={{ color: ambushStage.subtitleColor }}
              >
                {event.subtitle}
              </p>
              <h2
                id="event-modal-title"
                className="mt-0.5 font-display text-2xl font-black tracking-tight text-[#fff7ec] break-keep"
              >
                {event.title}
              </h2>
              <p
                data-testid="lubu-taunt-line"
                className="mt-3 w-full rounded-md border bg-black/35 px-3.5 py-2 font-display text-xs font-bold leading-relaxed break-keep sm:text-sm"
                style={{
                  borderColor: ambushStage.tauntBorder,
                  color: ambushStage.tauntText,
                }}
              >
                {ambushTaunt}
              </p>
            </div>
          </div>
        ) : event.type === 'yellow_turban_surrender' ? (
          <div
            data-testid="yt-surrender-stage"
            className="border-b border-[#dcc48a] bg-gradient-to-b from-[#f6e6bc] via-[#f8edd0] to-[#faf3e3] px-6 pt-5 pb-4 text-center"
          >
            <div className="mb-3 flex items-center justify-center gap-3">
              <div className="flex flex-col items-center">
                <LordPortrait
                  faction={event.portraitFaction ?? 'yellow_turban'}
                  emotion="defeat"
                  size="md"
                />
                <span className="mt-1 text-[10px] font-bold text-[#7c5608]">황건적 잔당</span>
              </div>
              {event.conquerorFaction && (
                <>
                  <span
                    aria-hidden="true"
                    className="font-display text-lg font-black text-[#9a6c04]"
                  >
                    →
                  </span>
                  <div className="flex flex-col items-center">
                    <LordPortrait
                      faction={event.conquerorFaction}
                      emotion="victory"
                      size="md"
                    />
                    <span
                      className="mt-1 text-[10px] font-bold"
                      style={{ color: FACTIONS[event.conquerorFaction].darkColor }}
                    >
                      {FACTIONS[event.conquerorFaction].ruler}
                    </span>
                  </div>
                </>
              )}
            </div>
            <p className="text-xs font-bold tracking-wide text-[#8a6006]">{event.subtitle}</p>
            <h2
              id="event-modal-title"
              className="mt-0.5 font-display text-xl font-black text-[#1e1a15] break-keep"
            >
              {event.title}
            </h2>
          </div>
        ) : (
          <div className="px-6 pt-6">
            <div className="mb-3 flex items-center gap-2.5">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-white"
                style={{ backgroundColor: event.accentColor }}
                aria-hidden="true"
              >
                {event.type === 'imperial_seal' ? (
                  <Crown className="h-5 w-5" />
                ) : event.type === 'red_hare_halberd' ? (
                  <Swords className="h-5 w-5" />
                ) : (
                  <Flame className="h-5 w-5" />
                )}
              </div>
              <div>
                <p className="text-xs font-semibold text-[#6b5b47]">{event.subtitle}</p>
                <h2
                  id="event-modal-title"
                  className="font-display text-xl font-black text-[#1e1a15]"
                >
                  {event.title}
                </h2>
              </div>
            </div>
          </div>
        )}

        <div
          className={
            isAmbush || event.type === 'yellow_turban_surrender' ? 'p-5 sm:p-6' : 'px-6 pb-6'
          }
        >
          {isAmbush && (
            <div
              className="mb-2.5 flex items-center gap-1.5 text-xs font-bold"
              style={{ color: FACTIONS[ambushFaction].darkColor }}
            >
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>긴급 전보</span>
            </div>
          )}

          <p className="mb-4 text-sm leading-relaxed text-[#3a3126] break-keep">{event.description}</p>

          <div
            className="mb-5 rounded-md border px-3.5 py-2.5 text-xs font-semibold break-keep"
            style={{
              borderColor: `${event.accentColor}44`,
              backgroundColor: `${event.accentColor}12`,
              color: isAmbush ? FACTIONS[ambushFaction].darkColor : event.accentColor,
            }}
          >
            {event.effectSummary}
          </div>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            data-testid="btn-close-event"
            className="min-h-[44px] w-full rounded-md px-4 py-2.5 font-display text-sm font-bold text-[#faf4e6] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#231f1a]"
            style={{
              backgroundColor: isAmbush ? FACTIONS[ambushFaction].darkColor : event.accentColor,
            }}
          >
            {isAmbush
              ? event.victimIsPlayer
                ? '긴급 대응에 나선다'
                : '형세를 주시한다'
              : '확인'}
          </button>
        </div>
      </div>
    </div>
  );
}

interface SettlementModalProps {
  scenarioId?: ScenarioId;
  outcome: 'victory' | 'defeat';
  turn: number;
  playerFaction: PlayableFactionId;
  defeatedByFaction?: FactionId | null;
  totalTroops: number;
  lubuSpawned: boolean;
  lubuDefeated: boolean;
  stats: GameStats;
  acquiredRelics?: readonly RelicId[];
  citiesLost?: number;
  hasRegisteredHof: boolean;
  onRegisteredHof: (entry: HallOfFameEntry) => void;
  onOpenHallOfFame: () => void;
  onRestart: () => void;
  onReturnLobby: () => void;
}

export function SettlementModal({
  scenarioId = DEFAULT_SCENARIO_ID,
  outcome,
  turn,
  playerFaction,
  defeatedByFaction = null,
  totalTroops,
  lubuSpawned,
  lubuDefeated,
  stats,
  acquiredRelics = [],
  citiesLost = 0,
  hasRegisteredHof,
  onRegisteredHof,
  onOpenHallOfFame,
  onRestart,
  onReturnLobby,
}: SettlementModalProps) {
  const isVictory = outcome === 'victory';
  const isLuzhiPacification =
    !isVictory && scenarioId === 'if_chaos' && defeatedByFaction === 'luzhi';
  const proclamationFaction: FactionId | null = isVictory
    ? playerFaction
    : isLuzhiPacification
      ? 'luzhi'
      : null;
  const proclamationLine = proclamationFaction
    ? getVoiceLine(proclamationFaction, 'unify')
    : undefined;
  const scenario = getScenarioConfig(scenarioId);
  const rankInfo = calculateVictoryRank(turn);
  const scoreInfo = calculateAchievementScore(turn, totalTroops, lubuDefeated);
  const playerPalette = getScenarioFactionColor(playerFaction, scenarioId);
  const playerStats = getScenarioFactionStats(playerFaction, scenarioId);
  const isBrightGoldPlayer = playerFaction === 'yellow_turban' && scenarioId === 'if_chaos';
  const uniqueRelics = sanitizeCertificateRelics(acquiredRelics);
  const matchDirectTitles = isVictory
    ? evaluateMatchVictoryTitles({
        scenarioId,
        turn,
        rank: rankInfo.rank,
        firesUsed: stats.firesUsed,
        citiesLost,
        lubuDefeated,
      })
    : [];

  const [nickname, setNickname] = useState<string>(() => getLastHofNickname());
  const [codexState, setCodexState] = useState<CodexState>(() => loadCodexState());
  const [selectedTitleId, setSelectedTitleId] = useState<AchievementTitleId | null>(() =>
    getEquippedTitleId()
  );
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [savingImg, setSavingImg] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [certPreview, setCertPreview] = useState<CertificatePreviewAsset | null>(null);
  const [previewSharing, setPreviewSharing] = useState(false);

  useEffect(() => {
    void preloadPortraitSheet(PORTRAIT_CROPS[playerFaction].imageUrl);
    if (isVictory) {
      void preloadRelicSheet();
    }
  }, [isVictory, playerFaction]);

  useEffect(() => {
    if (!isVictory) return;
    const updated = recordVictoryAchievements({
      scenarioId,
      turn,
      rank: rankInfo.rank,
      firesUsed: stats.firesUsed,
      citiesLost,
      lubuDefeated,
    });
    setCodexState(updated.state);
    setSelectedTitleId((prev) => {
      if (prev && updated.state.unlockedTitles.includes(prev)) {
        return prev;
      }
      const saved = getEquippedTitleId();
      if (saved && updated.state.unlockedTitles.includes(saved)) {
        return saved;
      }
      let hasExplicitPref = false;
      try {
        hasExplicitPref =
          typeof window !== 'undefined' &&
          window.localStorage.getItem(EQUIPPED_TITLE_STORAGE_KEY) !== null;
      } catch {
        hasExplicitPref = false;
      }
      if (!hasExplicitPref && updated.matchEarnedTitles.length > 0) {
        return saveEquippedTitleId(updated.matchEarnedTitles[0]);
      }
      return null;
    });
  }, [citiesLost, isVictory, lubuDefeated, rankInfo.rank, scenarioId, stats.firesUsed, turn]);

  const verifiedSelectedTitleDef =
    selectedTitleId && codexState.unlockedTitles.includes(selectedTitleId)
      ? ACHIEVEMENT_TITLES[selectedTitleId]
      : null;
  const certificateSealDef =
    verifiedSelectedTitleDef ??
    (matchDirectTitles[0] ? ACHIEVEMENT_TITLES[matchDirectTitles[0]] : null);

  const handleSelectTitleChip = (nextId: AchievementTitleId | null) => {
    sound.playClick();
    if (nextId !== null && !codexState.unlockedTitles.includes(nextId)) {
      return;
    }
    const saved = saveEquippedTitleId(nextId);
    setSelectedTitleId(saved);
  };

  const buildCertificateData = (): CertificateData => ({
    scenarioId,
    nickname,
    factionId: playerFaction,
    rank: rankInfo.rank,
    rankTitle: rankInfo.title,
    turns: turn,
    totalScore: scoreInfo.totalScore,
    baseScore: scoreInfo.baseScore,
    lubuBonus: scoreInfo.lubuBonus,
    troopBonus: scoreInfo.troopBonus,
    battlesWon: stats.battlesWon,
    battlesFought: stats.battlesFought,
    totalTroops,
    lubuSpawned,
    lubuDefeated,
    acquiredRelics: uniqueRelics,
    titleBadge: certificateSealDef ? certificateSealDef.label : null,
  });

  const handleSubmitHof = async (e: FormEvent) => {
    e.preventDefault();
    if (hasRegisteredHof || submitting) return;
    sound.playClick();

    const trimmed = nickname.trim();
    if (trimmed.length < 1 || trimmed.length > 12) {
      setFormError('닉네임은 1~12자로 입력해 주세요.');
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      const { entry } = await submitHallOfFameEntry({
        scenario_id: scenarioId,
        nickname: trimmed,
        faction: playerFaction,
        rank: rankInfo.rank,
        turns: turn,
        lubu_defeated: lubuDefeated,
        score: scoreInfo.totalScore,
        title_badge: verifiedSelectedTitleDef ? verifiedSelectedTitleDef.label : null,
      });
      onRegisteredHof(entry);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : '기록 저장에 실패했습니다. 다시 시도해 주세요.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveCertificate = async () => {
    if (savingImg) return;
    sound.playClick();
    setSavingImg(true);
    setActionNotice(null);
    try {
      const certData = buildCertificateData();
      if (isInAppBrowser()) {
        await Promise.all([
          preloadPortraitSheet(PORTRAIT_CROPS[playerFaction].imageUrl),
          preloadRelicSheet(),
        ]);
        const preview = generateCertificatePreviewAsset(certData);
        setCertPreview(preview);
        return;
      }

      const filename = await downloadCertificateImage(certData);
      setActionNotice(`인증서 이미지(${filename})를 저장했습니다.`);
    } catch {
      setActionNotice('이미지 저장에 실패했습니다. 다시 시도해 주세요.');
    } finally {
      setSavingImg(false);
    }
  };

  const handleSharePreviewFile = async () => {
    if (!certPreview?.file || previewSharing) return;
    sound.playClick();
    setPreviewSharing(true);
    try {
      const result = await shareCertificateFile(certPreview.file, buildCertificateData());
      if (result === 'shared') {
        setActionNotice('천하통일 인증서를 공유했습니다!');
      }
    } finally {
      setPreviewSharing(false);
    }
  };

  const handleShareRecord = async () => {
    if (sharing) return;
    sound.playClick();
    setSharing(true);
    setActionNotice(null);
    try {
      const result = await shareCertificateRecord(buildCertificateData());
      if (result === 'copied') {
        setActionNotice('기록이 클립보드에 복사되었습니다!');
      } else if (result === 'shared') {
        setActionNotice('천하통일 기록을 공유했습니다!');
      }
    } catch {
      setActionNotice('기록 공유에 실패했습니다. 다시 시도해 주세요.');
    } finally {
      setSharing(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settlement-modal-title"
      data-testid="settlement-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-4"
    >
      <div className="max-h-[92dvh] w-full max-w-md overflow-x-hidden overflow-y-auto rounded-lg border-2 border-[#a88d5c] bg-[#faf3e3] p-4 shadow-2xl sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-2.5 border-b border-[#dfd0b3] pb-4 sm:gap-3">
          <LordPortrait
            faction={isLuzhiPacification ? 'luzhi' : playerFaction}
            scenarioId={scenarioId}
            emotion={isVictory || isLuzhiPacification ? 'victory' : 'defeat'}
            size="md"
          />

          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-[#6e5d47]">
              {scenario.name} · {getScenarioFactionLabel(playerFaction, scenarioId)} [
              {playerStats.traitName}] · 제 {turn}턴
            </p>
            <h2
              id="settlement-modal-title"
              className="mt-0.5 font-display text-lg font-black text-[#1f1a14] sm:text-2xl"
            >
              {isVictory
                ? '5분만에 천하통일!'
                : isLuzhiPacification
                  ? '한실 평정 · 세력 멸망'
                  : '세력 멸망'}
            </h2>
            <p className="mt-0.5 text-xs text-[#594b3a] break-keep">
              {isVictory
                ? `${rankInfo.title} — ${rankInfo.comment}`
                : isLuzhiPacification
                  ? '대장군 노식의 한실 금군이 마지막 성지를 함락하여 반란을 평정하였습니다.'
                  : '모든 성지를 상실하여 대업이 좌절되었습니다.'}
            </p>
          </div>

          {isVictory ? (
            (() => {
              const rankStyle = VICTORY_RANK_STYLES[rankInfo.rank] ?? VICTORY_RANK_STYLES.C;
              const isDoubleChar = rankInfo.rank.length >= 2;
              return (
                <div
                  data-testid="settlement-rank-badge"
                  className="relative flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-md border-2 shadow-sm sm:h-16 sm:w-16"
                  style={{
                    background: rankStyle.badgeBg,
                    borderColor: rankStyle.badgeBorder,
                    color: rankStyle.badgeText,
                    boxShadow: rankStyle.badgeShadow,
                  }}
                  aria-label={`최종 등급 ${rankInfo.rank}`}
                >
                  {rankStyle.isTopTier && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-[3px] rounded-[4px] border border-[#ffe9a6]/75"
                    />
                  )}
                  <span className="text-[10px] font-semibold opacity-90 whitespace-nowrap">등급</span>
                  <span
                    className={`font-display font-black leading-none whitespace-nowrap ${
                      isDoubleChar
                        ? 'mt-0.5 text-xl tracking-tight sm:text-2xl'
                        : 'text-2xl sm:text-3xl'
                    }`}
                  >
                    {rankInfo.rank}
                  </span>
                </div>
              );
            })()
          ) : (
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-md text-[#faf3e3] ${
                isLuzhiPacification
                  ? 'border border-[#d97706] bg-[#7c2d12]'
                  : 'bg-[#4a4138]'
              }`}
              aria-hidden="true"
            >
              <Crown className={`h-6 w-6 ${isLuzhiPacification ? 'text-[#fde68a]' : 'opacity-70'}`} />
            </div>
          )}
        </div>

        {/* Unification / Imperial Pacification Hanji Proclamation Scroll */}
        {proclamationLine && proclamationFaction && (
          <div
            data-testid="settlement-unify-quote-box"
            className={`mb-4 rounded-md border px-3.5 py-3 shadow-2xs ${
              isLuzhiPacification
                ? 'border-[#c88a2e] bg-[#f6e8c8]'
                : 'border-[#cbb07b] bg-[#f7edd2]'
            }`}
          >
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold tracking-wide text-[#6b501d]">
                {isVictory
                  ? `📜 ${FACTIONS[playerFaction].ruler} 천하통일 선언`
                  : '📜 한실 대장군 노식 평정 조서'}
              </span>
              <button
                type="button"
                onClick={() => playVoice(proclamationFaction, 'unify', 0)}
                aria-label={`${FACTIONS[proclamationFaction].ruler} 통일 음성 다시 듣기`}
                data-testid="btn-replay-unify-voice"
                className="inline-flex h-7 shrink-0 items-center gap-1 rounded border border-[#bfa472] bg-[#faf3e3] px-2 text-[11px] font-bold text-[#4a3719] transition-colors hover:border-[#8f6e32] hover:bg-[#efe0be] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#231f1a]"
              >
                <Volume2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>다시 듣기</span>
              </button>
            </div>
            <p
              data-testid="settlement-unify-quote"
              className="font-display text-xs font-bold leading-relaxed text-[#241c13] break-keep sm:text-sm"
            >
              “{proclamationLine}”
            </p>
          </div>
        )}

        {/* Unification Certificate 2.0 Card (Score + Seal + High-Res Relic Mini Icons) */}
        {isVictory && (
          <div
            data-testid="settlement-certificate-v2"
            className="mb-4 rounded-md border-2 border-[#c4a262] bg-gradient-to-b from-[#fbf3df] to-[#f1e2be] px-3.5 py-3 shadow-xs"
          >
            <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5 border-b border-[#dcc79b] pb-2">
              <div className="flex min-w-0 items-center gap-1.5">
                <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[3px] bg-[#9e2a22] font-display text-[11px] font-black text-[#faf3e3]">
                  統
                </span>
                <span className="truncate text-[11px] font-extrabold tracking-wide text-[#6b501d]">
                  천하통일 인증서 · {scenario.name}
                </span>
              </div>
              {certificateSealDef && (
                <span
                  data-testid="settlement-cert-title-seal"
                  className="inline-flex shrink-0 items-center rounded border px-1.5 py-0.5 font-display text-[10.5px] font-black leading-none shadow-2xs whitespace-nowrap"
                  style={{
                    backgroundColor: certificateSealDef.sealBg,
                    borderColor: certificateSealDef.sealBorder,
                    color: certificateSealDef.sealText,
                  }}
                >
                  {certificateSealDef.label}
                </span>
              )}
            </div>

            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-bold text-[#6b501d]">최종 업적 점수</span>
              <span
                data-testid="settlement-final-score"
                className="font-display text-2xl font-black tabular-nums text-[#1f1a14]"
              >
                {scoreInfo.totalScore.toLocaleString('ko-KR')}
                <span className="ml-0.5 text-xs font-sans font-semibold text-[#6b501d]">점</span>
              </span>
            </div>
            <p className="mt-1 text-[11px] tabular-nums text-[#69542c]">
              기본 {scoreInfo.baseScore.toLocaleString('ko-KR')} + {scenario.ambushDefeatLabel}{' '}
              {scoreInfo.lubuBonus.toLocaleString('ko-KR')} + 잔여 병력{' '}
              {scoreInfo.troopBonus.toLocaleString('ko-KR')}
            </p>

            {uniqueRelics.length > 0 && (
              <div
                data-testid="settlement-cert-relics"
                className="mt-2.5 border-t border-[#dcc79b] pt-2"
              >
                <div className="mb-1.5 flex items-center justify-between gap-1">
                  <span className="text-[11px] font-bold text-[#6b501d]">
                    노획 · 계승 전리품 ({uniqueRelics.length}종)
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {uniqueRelics.map((relicId) => (
                    <RelicMiniIcon
                      key={relicId}
                      relicId={relicId}
                      sizePx={32}
                      title={`${RELIC_DEFINITIONS[relicId].name} (${RELIC_DEFINITIONS[relicId].shortBadge})`}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tabular Stats Grid */}
        <div className="mb-4 grid grid-cols-2 gap-2.5 text-sm">
          <div className="rounded-md border border-[#ded0b4] bg-[#f3ead6] px-3 py-2">
            <p className="text-xs text-[#695a46]">소요 턴</p>
            <p className="tabular-nums font-display text-lg font-bold text-[#1f1a14]">
              {turn}턴
            </p>
          </div>
          <div className="rounded-md border border-[#ded0b4] bg-[#f3ead6] px-3 py-2">
            <p className="text-xs text-[#695a46]">
              {isVictory ? '최종 총병력' : '최대 보유 영토'}
            </p>
            <p className="tabular-nums font-display text-lg font-bold text-[#1f1a14]">
              {isVictory ? `${totalTroops}명` : `${stats.peakTerritories} / 15`}
            </p>
          </div>
          <div className="rounded-md border border-[#ded0b4] bg-[#f3ead6] px-3 py-2">
            <p className="text-xs text-[#695a46]">전투 승리</p>
            <p className="tabular-nums font-display text-lg font-bold text-[#1f1a14]">
              {stats.battlesWon} / {stats.battlesFought}
            </p>
          </div>
          <div className="rounded-md border border-[#ded0b4] bg-[#f3ead6] px-3 py-2">
            <p className="text-xs text-[#695a46]">{scenario.ambushDefeatLabel}</p>
            <p className="font-display text-base font-bold text-[#1f1a14]">
              {lubuDefeated ? '토벌 완료 (+1,500)' : lubuSpawned ? '미토벌' : '미출현'}
            </p>
          </div>
        </div>

        {/* Hall of Fame Registration Form (Victory Only, Once Per Match) */}
        {isVictory && (
          <div className="mb-3 rounded-md border border-[#d6c5a3] bg-[#f5ecd9] p-3">
            {hasRegisteredHof ? (
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <p
                  data-testid="hof-registered-message"
                  className="text-xs font-bold text-[#24633e]"
                >
                  ✅ 명예의 전당에 등록되었습니다!
                </p>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onOpenHallOfFame();
                  }}
                  data-testid="btn-view-hof-after-register"
                  className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-md bg-[#9a7222] px-3.5 py-1.5 text-xs font-bold text-[#faf4e6] hover:brightness-110 whitespace-nowrap"
                >
                  <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>명예의 전당 보기</span>
                </button>
              </div>
            ) : (
              <form onSubmit={(e) => void handleSubmitHof(e)} className="space-y-2.5">
                {codexState.unlockedTitles.length > 0 && (
                  <div data-testid="settlement-title-equip-group">
                    <span className="mb-1.5 block text-[11px] font-bold text-[#5a4933]">
                      칭호 인장 장착 (인증서 &amp; 2027 시즌 명예의 전당)
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleSelectTitleChip(null)}
                        aria-pressed={selectedTitleId === null}
                        data-testid="chip-title-none"
                        className={`min-h-[28px] rounded border px-2 py-0.5 text-[11px] font-bold transition-colors whitespace-nowrap ${
                          selectedTitleId === null
                            ? 'border-[#231f1a] bg-[#2c251d] text-[#faf4e6]'
                            : 'border-[#c8b694] bg-[#fbf5e7] text-[#594a37] hover:bg-[#efe3c8]'
                        }`}
                      >
                        미장착
                      </button>
                      {codexState.unlockedTitles.map((tid) => {
                        const tdef = ACHIEVEMENT_TITLES[tid];
                        const active = selectedTitleId === tid;
                        return (
                          <button
                            key={tid}
                            type="button"
                            onClick={() => handleSelectTitleChip(tid)}
                            aria-pressed={active}
                            data-testid={`chip-title-${tid}`}
                            className={`min-h-[28px] rounded border px-2 py-0.5 font-display text-[11px] font-black transition-all whitespace-nowrap ${
                              active ? 'ring-2 ring-[#231f1a]/80 shadow-xs' : 'opacity-85 hover:opacity-100'
                            }`}
                            style={
                              active
                                ? {
                                    backgroundColor: tdef.sealBg,
                                    borderColor: tdef.sealBorder,
                                    color: tdef.sealText,
                                  }
                                : {
                                    backgroundColor: '#fbf5e7',
                                    borderColor: '#c8b694',
                                    color: '#34291d',
                                  }
                            }
                          >
                            {tdef.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <label
                  htmlFor="hof-nickname-input"
                  className="block text-xs font-bold text-[#3a3024]"
                >
                  명예의 전당 등록 (닉네임 1~12자)
                </label>
                <div className="flex w-full items-center gap-2">
                  <input
                    id="hof-nickname-input"
                    type="text"
                    value={nickname}
                    maxLength={12}
                    enterKeyHint="done"
                    onChange={(e) => {
                      setNickname(e.target.value);
                      if (formError) setFormError(null);
                    }}
                    placeholder="장수 닉네임 입력"
                    data-testid="hof-nickname-input"
                    className="min-h-[42px] min-w-0 flex-1 rounded-md border border-[#bda884] bg-[#fffcf5] px-3 text-sm text-[#1f1a14] placeholder:text-[#9c8d77] focus:border-[#231f1a] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    aria-label="명예의 전당 등록"
                    data-testid="btn-register-hof"
                    className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-md bg-[#9a7222] px-4 text-xs font-bold text-[#faf4e6] hover:brightness-110 disabled:opacity-50 whitespace-nowrap"
                  >
                    <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{submitting ? '등록 중' : '등록'}</span>
                  </button>
                </div>
                {formError && (
                  <p
                    role="alert"
                    data-testid="hof-form-error"
                    className="text-xs font-medium text-[#a82921]"
                  >
                    {formError}
                  </p>
                )}
              </form>
            )}
          </div>
        )}

        {/* Save Certificate PNG & External Share Buttons (Victory Only) */}
        {isVictory && (
          <div className="mb-4 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void handleSaveCertificate()}
                disabled={savingImg}
                data-testid="btn-save-certificate"
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-md border border-[#bfa87e] bg-[#f1e5ca] px-3 py-2 text-xs font-bold text-[#2b2217] transition-colors hover:bg-[#e6d6b2] disabled:opacity-50 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{savingImg ? '생성 중...' : '기록 이미지 저장'}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleShareRecord()}
                disabled={sharing}
                data-testid="btn-share-record"
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-md border border-[#231f1a] bg-[#2c251d] px-3 py-2 text-xs font-bold text-[#faf4e6] transition-colors hover:bg-[#3d3429] disabled:opacity-50 whitespace-nowrap"
              >
                <Share2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{sharing ? '공유 중...' : '기록 공유하기'}</span>
              </button>
            </div>
            {actionNotice && (
              <p
                role="status"
                data-testid="settlement-action-notice"
                className="rounded-md border border-[#c7b38a] bg-[#f6ecd4] px-3 py-1.5 text-center text-xs font-semibold text-[#3f321e]"
              >
                {actionNotice}
              </p>
            )}
          </div>
        )}

        {isVictory && (
          <p className="mb-4 text-center text-[11px] leading-snug text-[#70614c]">
            {VICTORY_RANK_GUIDE_TEXT}
          </p>
        )}

        <div className="flex gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onRestart}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-md border px-4 py-2.5 font-display text-sm font-bold hover:brightness-110 whitespace-nowrap"
            style={{
              backgroundColor: playerPalette.color,
              borderColor: isBrightGoldPlayer ? '#854d0e' : playerPalette.darkColor,
              color: isBrightGoldPlayer ? '#261900' : '#faf4e6',
            }}
          >
            <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>같은 세력으로 재도전</span>
          </button>
          <button
            type="button"
            onClick={onReturnLobby}
            className="min-h-[44px] shrink-0 rounded-md border border-[#bda884] bg-[#efe4cc] px-4 py-2.5 text-sm font-semibold text-[#2b241c] hover:bg-[#e5d6b7] whitespace-nowrap"
          >
            출정 로비로
          </button>
        </div>
      </div>

      {/* In-App Browser Certificate Preview Modal (KakaoTalk / Naver / Instagram / Line / FB) */}
      {certPreview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cert-preview-title"
          data-testid="certificate-preview-modal"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-3 sm:p-4"
        >
          <div className="flex max-h-[94dvh] w-full max-w-md flex-col overflow-hidden rounded-lg border-2 border-[#b49b6c] bg-[#faf3e3] shadow-2xl">
            <div className="flex items-center justify-between gap-2 border-b border-[#dfd0b3] bg-[#f2e6ce] px-4 py-3">
              <h3
                id="cert-preview-title"
                className="font-display text-base font-black text-[#1f1a14]"
              >
                천하통일 인증서 미리보기
              </h3>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setCertPreview(null);
                }}
                aria-label="인증서 미리보기 닫기"
                data-testid="btn-close-cert-preview-x"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#5c4f3d] hover:bg-[#e4d5b6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div
              data-testid="cert-preview-guide-banner"
              className="border-b border-[#dcc48c] bg-[#f7e9c2] px-4 py-2.5 text-center text-xs font-bold leading-snug text-[#5c3d0c]"
            >
              카카오톡에서는 아래 이미지를 꾹(1초 이상) 눌러 「이미지 저장」을 선택해 주세요!
            </div>

            <div className="flex-1 overflow-y-auto bg-[#efe4cc]/65 p-3">
              <img
                src={certPreview.dataUrl}
                alt="딸깍 삼국지 천하통일 인증서"
                data-testid="cert-preview-img"
                className="cert-preview-img relative z-10 pointer-events-auto block h-auto w-full rounded-md border border-[#c6b18b] shadow-md"
              />
            </div>

            <div className="space-y-2 border-t border-[#dfd0b3] bg-[#f3e8d2] px-4 py-3">
              <div className="flex items-center justify-end gap-2">
                {certPreview.canNativeShareFile && certPreview.file && (
                  <button
                    type="button"
                    onClick={() => void handleSharePreviewFile()}
                    disabled={previewSharing}
                    data-testid="btn-cert-preview-share"
                    className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-md bg-[#9a7222] px-3.5 py-2 text-xs font-bold text-[#faf4e6] hover:brightness-110 disabled:opacity-50 whitespace-nowrap"
                  >
                    <Share2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{previewSharing ? '공유 중...' : '공유 / 사진에 저장'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setCertPreview(null);
                  }}
                  data-testid="btn-close-cert-preview"
                  className={`min-h-[42px] shrink-0 rounded-md bg-[#231f1a] px-5 py-2 text-xs font-bold text-[#faf4e6] hover:bg-[#383128] whitespace-nowrap ${
                    certPreview.canNativeShareFile && certPreview.file ? '' : 'w-full'
                  }`}
                >
                  닫기
                </button>
              </div>
              <p className="text-center text-[11px] leading-snug text-[#6a5b46]">
                저장 메뉴가 안 뜰 경우 화면을 캡처하거나 우측 상단(⋮) → &apos;다른 브라우저로
                열기&apos;를 이용해 주세요.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface RulesModalProps {
  scenarioId?: ScenarioId;
  onClose: () => void;
}

export function RulesModal({ scenarioId = DEFAULT_SCENARIO_ID, onClose }: RulesModalProps) {
  const scenario = getScenarioConfig(scenarioId);
  const ambushInfo = FACTIONS[scenario.ambushFaction];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
    >
      <div className="max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-lg border-2 border-[#b49d76] bg-[#faf3e3] p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b border-[#dfd0b3] pb-3">
          <div className="flex items-center gap-2">
            <ScrollText className="h-5 w-5 text-[#7a5d2e]" aria-hidden="true" />
            <div>
              <h2 id="rules-modal-title" className="font-display text-xl font-bold text-[#1f1a14]">
                딸깍 삼국지 병법서
              </h2>
              <p className="text-[11px] font-semibold text-[#7a613c]">
                현재 시나리오: {scenario.name}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            aria-label="병법서 닫기"
            className="flex h-9 w-9 items-center justify-center rounded-md text-[#5c4f3d] hover:bg-[#ebe0c8]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 text-sm text-[#3b3227]">
          <section>
            <h3 className="font-display font-bold text-[#1f1a14]">턴 규칙 및 명령 (행동력 2)</h3>
            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs leading-relaxed">
              <li>
                <strong>징병 (1 AP)</strong>: 선택한 아군 성지에 기본 병력 +35 충원 (세력별 증감 적용).
              </li>
              <li>
                <strong>출진 / 수송 (1 AP)</strong>: 인접 성지로 병력의 50% / 80% / 95%를 파병 (기본 최소 5명 잔류 · 손견 <strong>[맹호]</strong>는 최소 1명 잔류 및 함락 시 공격 손실 40% 경감 · 손책 <strong>[강습]</strong>은 기본 행동력 2 · 성지 함락 시 AP 소모 없이 무한 연격, 연격 중 공격 실패·징병·수송·화공 시 즉시 턴 종료 · 제갈량은 턴당 첫 아군 수송 0 AP).
              </li>
              <li>
                <strong>화공 계략 (턴당 1회)</strong>: 인접 적 성지에 화공을 펼쳐 병력을
                소멸시킵니다 — 평상시 소규모(30%) <strong>-20%</strong> · 성공(70%){' '}
                <strong>-30%</strong> (회당 1 AP · 손권은 첫 화공 0 AP · 육손은 평상시 -35%/-50% 및 화공 성지 공격 +20%).{' '}
                <strong>「적벽의 동남풍」</strong> 발동 시 2회 사용 가능하며 성공{' '}
                <strong>-40%</strong> · 대화재 <strong>-55%</strong>(육손은 -45%/-60%)가 발동합니다. 등갑군(맹획)은 화공 피해 1.5배를 입습니다.
              </li>
              <li>
                <strong>개척 보급</strong>: 중립 지역 성지 점령 시 의병 +10 즉시 합류 (전 시나리오 주요 군주 공통).
              </li>
              <li>
                {scenario.capitalCityIds.length > 1 ? (
                  <>
                    <strong>삼국 수도 (성도·허창·건업)</strong>: 점령 세력에게 성지마다 매 턴 추가
                    병력 +{scenario.capitalSupplyPerTurn}, 수도 수성 시 방어력 +
                    {Math.round(scenario.capitalDefenseBonus * 100)}% (낙양은 일반 성지).
                  </>
                ) : (
                  <>
                    <strong>황성 낙양</strong>: 점령 세력에게 매 턴 추가 병력 +
                    {scenario.capitalSupplyPerTurn}, 낙양 수성 시 방어력 +
                    {Math.round(scenario.capitalDefenseBonus * 100)}%.
                  </>
                )}
              </li>
            </ul>
          </section>

          <section>
            <h3 className="font-display font-bold text-[#1f1a14]">
              {scenario.name} 세력 고유 특성
            </h3>
            <ul className="mt-1.5 space-y-1 text-xs leading-relaxed">
              {scenario.majorFactions.map((fid) => {
                const palette = getScenarioFactionColor(fid, scenarioId);
                const stats = getScenarioFactionStats(fid, scenarioId);
                const labelColor =
                  fid === 'yellow_turban' ? palette.darkColor : palette.color;
                return (
                  <li key={fid}>
                    <strong style={{ color: labelColor }}>
                      {getScenarioFactionLabel(fid, scenarioId)}
                    </strong>{' '}
                    — [{stats.traitName}] {stats.traitSummary}
                  </li>
                );
              })}
              <li>
                <strong style={{ color: ambushInfo.darkColor }}>{ambushInfo.name}</strong> — [
                {ambushInfo.traitName}] {ambushInfo.traitSummary}
              </li>
            </ul>
          </section>

          <section>
            <h3 className="font-display font-bold text-[#1f1a14]">
              돌발 사건 · 전리품 및 {scenario.ambushTitle}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed">
              매 3턴(3, 6, 9턴...)마다 돌발 사건이 발생합니다.{' '}
              {scenario.id !== 'if_chaos' && (
                <>
                  또한 4대 역사 시나리오에서는 경쟁 주요 군웅 세력을 완전히 멸망시키면 해당 군주의
                  핵심 강점이 담긴 <strong>군웅 유산([+특성])</strong>과 보유 중이던 보물·비기를
                  한꺼번에 계승합니다.{' '}
                </>
              )}
              {scenario.id === 'if_chaos' ? (
                <>
                  「IF · 천하대란」에서는 매 3턴(3·6·9…)마다 <strong>「대란 총공세」</strong>가
                  발동해 기본 행동력이 <strong>3 AP</strong>로 늘어나며, 다른 반란 군주를 토벌하면
                  그 세력의 보물·비기(<strong>[적토·화극]</strong>·<strong>[전국옥새]</strong>·
                  <strong>[태평요술서]</strong>·<strong>[등갑·대화계]</strong>·황건 투항)를 모두
                  흡수합니다. 5턴(또는 어느 반란군이 6성지 이상 차지 시 4턴)에{' '}
                  <strong>{ambushInfo.name}</strong>이 낙양(135)과 선봉 1성지(105)에 동시 친정하며,
                  노식을 완전히 격파하면 <strong>[한실 정예 금군의 귀순]</strong>으로 아군 보유 전
                  성지에 정예 귀순병 <strong>+15명</strong>이 즉시 편입됩니다!{' '}
                </>
              ) : scenario.id === 'warlords_195' ? (
                <>
                  「195 군웅할거」에서는 3턴 시작 시 중·남부 중립 지역 성지에서{' '}
                  <strong>{ambushInfo.name}</strong>이 독립하며, 옥새 보유 세력을 멸망시키면{' '}
                  <strong>[전국옥새] (방어 +10% · 매 턴 본진 +12)</strong> 보물을 영구 계승합니다.{' '}
                </>
              ) : (
                <>
                  5턴 이후 주요 3세력 중 선두가 영토 6~11개를 차지하고 2위와 3개 이상 차이를 벌리면,
                  취약한 후방 거점에서 <strong>{ambushInfo.name}</strong>이 궐기합니다.{' '}
                  {scenario.ambushFaction === 'yellow_turban'
                    ? '황건적을 완전히 토벌하면 [태평요술서](징병 100% 미만 페널티 해소)를 영구 노획하고, 다음 정기 이벤트 시 「황건적 잔당의 투항」(전 성지 +20)이 발동합니다. '
                    : scenario.ambushFaction === 'menghuo'
                      ? '남만군(맹획)은 비수도 거점에서만 봉기하며, 맹획을 격파하면 [등갑 방어술과 대화계 극의](방어력 +15% · 모든 화공 100% 대화재, 재계승 가능)를 체득합니다. '
                      : '여포를 토벌해 멸망시키면 [적토마와 방천화극]을 노획하여 영구적으로 공격력 +15% 보너스를 얻습니다(보유 세력 멸망 시 재계승). '}
                </>
              )}
              {ambushInfo.name}을 멸망시키면 통일 시 <strong>+1,500점</strong> 보너스를 받습니다.
            </p>
            <div
              data-testid="rules-ambush-rewards-summary"
              className="mt-2.5 rounded-md border border-[#d6c5a3] bg-[#f3ead6] px-3 py-2 text-xs leading-relaxed"
            >
              <p className="font-display font-bold text-[#2b2217]">
                시나리오별 보물 노획 · 군세 편입 · 유산 계승 요약
              </p>
              <ul className="mt-1 space-y-0.5 text-[11.5px] text-[#453a2d]">
                <li>
                  • <strong>208 삼국정립 · 여포</strong>: <strong>[적토·화극]</strong> 공격 +15%
                  (재계승)
                </li>
                <li>
                  • <strong>190 반동탁 연합 · 황건적</strong>: <strong>[태평요술서]</strong> 징병
                  페널티 해소 + 다음 이벤트 시 전 성지 <strong>+20</strong>
                </li>
                <li>
                  • <strong>195 군웅할거 · 원술</strong>: <strong>[전국옥새]</strong> 방어 +10% · 매 턴
                  본진 +12 (재계승)
                </li>
                <li>
                  • <strong>228 삼국 명장전 · 맹획</strong>: <strong>[등갑·대화계]</strong> 방어
                  +15% · 화공 100% 대화재 (재계승)
                </li>
                <li>
                  • <strong>IF · 천하대란 · 노식</strong>: <strong>[한실 정예 금군의 귀순]</strong> 토벌
                  즉시 전 성지 금군 <strong>+15</strong> 편입 · 통일 +1,500점
                </li>
                <li>
                  • <strong>4대 역사 시나리오 공통</strong>: 주요 군웅 멸망 시 보물·명분·군세·병략 유산(
                  <strong>[+명문/+폭정/+맹호/+패도/+강습/+인덕/+화공/+북벌/+낭고/+화계]</strong>)
                  영구 계승
                </li>
              </ul>
            </div>
          </section>

          <section>
            <h3 className="font-display font-bold text-[#1f1a14]">천하통일 등급 · 점수 및 명예의 전당 시즌</h3>
            <p className="mt-1 text-xs leading-relaxed text-[#594b3a]">
              15개 성지 모두 점령 시: ~15턴 <strong>SS</strong> · 16~20턴 <strong>S</strong> ·
              21~25턴 <strong>A</strong> · 26~30턴 <strong>B</strong> · 31~35턴{' '}
              <strong>C</strong> · 36~40턴 <strong>D</strong> · 41턴 이상 <strong>E</strong>
            </p>
            <p className="mt-1 text-xs text-[#594b3a]">
              업적 점수: 기본점수(최대 10,000, 턴당 -150, 최소 500) + {scenario.ambushDefeatLabel}
              (1,500) + 잔여 병력(최대 1,500)
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#594b3a]">
              명예의 전당은 <strong>[2026 연말 결산]</strong> 아카이브와 <strong>[2027 시즌]</strong>(KST 2027.01.01 00:00 자동 전환)으로 운영되며, 동일 닉네임(공백 무시)은 최고 점수 대표 1건이 순위에 등재되고 <strong>외 N건 펼치기</strong>로 추가 통일 기록을 열람할 수 있습니다.
            </p>
          </section>
        </div>

        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onClose();
          }}
          className="mt-5 min-h-[44px] w-full rounded-md bg-[#231f1a] px-4 py-2.5 font-display text-sm font-bold text-[#faf4e6] hover:bg-[#383128]"
        >
          전장으로 돌아가기
        </button>
      </div>
    </div>
  );
}

interface EndTurnConfirmModalProps {
  remainingAp: number;
  onCancel: () => void;
  onConfirm: () => void;
}

export function EndTurnConfirmModal({
  remainingAp,
  onCancel,
  onConfirm,
}: EndTurnConfirmModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="end-turn-confirm-title"
      data-testid="end-turn-confirm-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
    >
      <div className="w-full max-w-sm rounded-lg border-2 border-[#b49d76] bg-[#faf3e3] p-5 shadow-2xl sm:p-6">
        <div className="mb-3 flex items-center gap-2.5">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#b07d1f] text-[#faf4e6]"
            aria-hidden="true"
          >
            <AlertTriangle className="h-5 w-5" />
          </div>
          <h2
            id="end-turn-confirm-title"
            className="font-display text-lg font-bold text-[#1f1a14]"
          >
            아직 행동력이 남아 있습니다
          </h2>
        </div>

        <p className="mb-5 text-sm leading-relaxed text-[#3f3529]">
          남은 행동력이 <strong className="tabular-nums text-[#9e2a22]">{remainingAp}</strong>{' '}
          있습니다. 행동을 마저 하지 않고 정말 턴을 넘기시겠습니까?
        </p>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            data-testid="btn-cancel-end-turn"
            className="min-h-[44px] rounded-md border border-[#bda884] bg-[#efe4cc] px-3 py-2 text-xs font-bold text-[#2b241c] transition-colors hover:bg-[#e5d6b7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#231f1a] whitespace-nowrap sm:text-sm"
          >
            취소 (계속 행동)
          </button>
          <button
            type="button"
            onClick={onConfirm}
            data-testid="btn-confirm-end-turn"
            className="min-h-[44px] rounded-md bg-[#9e2a22] px-3 py-2 font-display text-xs font-bold text-[#faf4e6] transition-colors hover:bg-[#b53228] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#231f1a] whitespace-nowrap sm:text-sm"
          >
            턴 넘기기
          </button>
        </div>
      </div>
    </div>
  );
}

function renderUpdateInlineCode(segment: string, keyPrefix: string): ReactNode[] {
  const parts = segment.split(/(`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <span
          key={`${keyPrefix}-c-${idx}`}
          className="font-semibold text-[#5b431c]"
        >
          {part.slice(1, -1)}
        </span>
      );
    }
    return part;
  });
}

function renderUpdateNoteText(raw: string): ReactNode[] {
  const parts = raw.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      return (
        <strong
          key={`b-${idx}`}
          className="font-bold text-[#1f1a14]"
        >
          {renderUpdateInlineCode(part.slice(2, -2), `b-${idx}`)}
        </strong>
      );
    }
    return <span key={`t-${idx}`}>{renderUpdateInlineCode(part, `t-${idx}`)}</span>;
  });
}

interface UpdatesModalProps {
  onClose: () => void;
  onJumpScenario?: (scenarioId: ScenarioId) => void;
  onEnterLobby?: () => void;
}

export function UpdatesModal({ onClose, onJumpScenario, onEnterLobby }: UpdatesModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="updates-modal-title"
      data-testid="updates-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 sm:p-4"
    >
      <div className="flex max-h-[88dvh] w-full max-w-xl flex-col overflow-hidden rounded-lg border-2 border-[#b49b6c] bg-[#faf3e3] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[#dfd0b3] bg-[#f2e6ce] px-4 py-3.5 sm:px-5">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#9e2a22] text-[#fde68a] shadow-sm"
              aria-hidden="true"
            >
              <Bell className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2
                id="updates-modal-title"
                className="font-display text-lg font-black text-[#1f1a14] sm:text-xl"
              >
                업데이트 소식
              </h2>
              <p className="text-[11px] font-semibold text-[#755e3c]">
                딸깍 삼국지 최신 패치 노트 · {LATEST_UPDATE_VERSION}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            aria-label="업데이트 소식 닫기"
            data-testid="btn-close-updates-x"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[#5c4f3d] hover:bg-[#e4d5b6]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Patch Notes List */}
        <div className="flex-1 space-y-3.5 overflow-y-auto p-4 sm:p-5">
          {UPDATE_NOTES.map((entry, idx) => {
            const isLatest = idx === 0;
            return (
              <article
                key={entry.version}
                data-testid={`update-card-${entry.version}`}
                className={`rounded-lg border p-3.5 sm:p-4 ${
                  isLatest
                    ? 'border-[#c4973c] bg-gradient-to-b from-[#fdf6e1] to-[#f6ead0] shadow-sm'
                    : 'border-[#ddd0b6] bg-[#f4ebd8]'
                }`}
              >
                {entry.bannerImage && (
                  <button
                    type="button"
                    data-testid={`btn-update-banner-${entry.version}`}
                    onClick={() => {
                      if (entry.jumpScenarioId && onJumpScenario) {
                        sound.playSplashStart();
                        onJumpScenario(entry.jumpScenarioId);
                      } else if (onEnterLobby) {
                        sound.playSplashStart();
                        onEnterLobby();
                      }
                    }}
                    aria-label={`${entry.title} — ${entry.jumpLabel ?? '지금 바로 출정하기'}`}
                    className="group relative mb-3 block aspect-[16/9] w-full cursor-pointer overflow-hidden rounded-md border border-[#d4a017]/85 bg-[#1b140d] shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8f1d1d]"
                  >
                    <img
                      src={entry.bannerImage}
                      alt={entry.title}
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="block h-full w-full select-none object-cover transition-transform duration-200 group-hover:scale-[1.015]"
                    />
                  </button>
                )}

                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`rounded px-2 py-0.5 font-display text-[11px] font-black tracking-wide ${
                      isLatest
                        ? 'bg-[#8f1d1d] text-[#fef08a]'
                        : 'bg-[#42382c] text-[#f5ecd8]'
                    }`}
                  >
                    {entry.version}
                  </span>
                  {entry.badge && (
                    <span className="rounded bg-[#b91c1c] px-1.5 py-0.5 text-[10px] font-black tracking-wider text-[#fffbeb]">
                      {entry.badge}
                    </span>
                  )}
                  <span className="text-[11px] font-semibold text-[#786549]">
                    {entry.date}
                  </span>
                </div>

                <h3 className="mt-2 font-display text-base font-black leading-snug text-[#1f1a14] break-keep sm:text-[17px]">
                  {entry.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#473c2e] break-keep">
                  {entry.summary}
                </p>

                {entry.previewPortraits && entry.previewPortraits.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-2.5">
                    {entry.previewPortraits.map((fid) => (
                      <div key={fid} className="flex flex-col items-center gap-0.5">
                        <LordPortrait
                          faction={fid}
                          scenarioId={entry.jumpScenarioId}
                          size="sm"
                        />
                        <span className="text-[10px] font-bold text-[#5e4d37]">
                          {FACTIONS[fid].ruler}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {entry.sections && entry.sections.length > 0 ? (
                  <div className="mt-3.5 space-y-3 border-t border-[#dfd0b3] pt-3">
                    {entry.sections.map((section, sIdx) => (
                      <section
                        key={section.heading}
                        className={sIdx > 0 ? 'border-t border-[#e5d8bd] pt-2.5' : undefined}
                      >
                        <h4 className="font-display text-xs font-black text-[#261d14] break-keep sm:text-[13px]">
                          {section.heading}
                        </h4>
                        <ul className="mt-1.5 space-y-1.5 text-xs leading-relaxed text-[#382f24]">
                          {section.items.map((item) => (
                            <li key={item} className="flex items-start gap-1.5 break-keep">
                              <span
                                aria-hidden="true"
                                className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#9e2a22]"
                              />
                              <span className="break-keep">{renderUpdateNoteText(item)}</span>
                            </li>
                          ))}
                        </ul>
                      </section>
                    ))}
                  </div>
                ) : (
                  <ul className="mt-3 space-y-1 border-t border-[#dfd0b3] pt-2.5 text-xs leading-relaxed text-[#382f24]">
                    {entry.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-1.5 break-keep">
                        <span
                          aria-hidden="true"
                          className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#9e2a22]"
                        />
                        <span className="break-keep">{item}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {entry.jumpScenarioId && onJumpScenario && (
                  <button
                    type="button"
                    data-testid={`btn-update-jump-${entry.jumpScenarioId}`}
                    onClick={() => {
                      sound.playClick();
                      onJumpScenario(entry.jumpScenarioId!);
                    }}
                    className="mt-3.5 inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-md border border-[#d97706] bg-gradient-to-r from-[#8f1d1d] via-[#a3261d] to-[#b45309] px-4 py-2 font-display text-sm font-black text-[#fef3c7] shadow-sm transition-all hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#231f1a]"
                  >
                    <span>{entry.jumpLabel ?? '바로 출정'}</span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </button>
                )}
              </article>
            );
          })}
        </div>

        {/* Footer */}
        <div className="border-t border-[#dfd0b3] bg-[#f2e6ce] px-4 py-3 sm:px-5">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            data-testid="btn-close-updates"
            className="min-h-[42px] w-full rounded-md bg-[#231f1a] px-4 py-2 font-display text-sm font-bold text-[#faf4e6] hover:bg-[#383128]"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}

