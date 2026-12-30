import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookMarked, BookOpen, RotateCcw, Trophy, Volume2, VolumeX } from 'lucide-react';
import { BattleCutIn, type BattleCutInData } from './components/BattleCutIn';
import { CodexModal } from './components/CodexModal';
import { CommandPanel } from './components/CommandPanel';
import {
  EndTurnConfirmModal,
  EventModal,
  RulesModal,
  SettlementModal,
  UpdatesModal,
} from './components/GameModals';
import { HallOfFameModal } from './components/HallOfFameModal';
import { LegendBar } from './components/LegendBar';
import { LobbyScreen } from './components/LobbyScreen';
import { LordStatusBar } from './components/LordStatusBar';
import { RelicAcquireModal } from './components/RelicAcquireModal';
import { SplashScreen } from './components/SplashScreen';
import { StrategyMap } from './components/StrategyMap';
import { recordRelicsUnlocked, recordVictoryAchievements } from './game/codex';
import {
  ALL_PLAYABLE_FACTIONS,
  BASE_MAX_FIRE_USES,
  FACTIONS,
  SOUTHEAST_WIND_FIRE_BONUS,
  SOUTHEAST_WIND_MAX_FIRE_USES,
  SUNCE_AI_MAX_COMBO_STEPS,
  WOLF_GLANCE_COUNTER_AP,
  getScenarioFactionColor,
  getScenarioFactionLabel,
  getScenarioFactionShortLabel,
} from './game/data';
import {
  advanceWolfGlanceTurn,
  applyEndOfRoundGrowth,
  calculateVictoryRank,
  canUseFireAttack,
  checkAmbushAppearance,
  checkOutcome,
  countTerritories,
  countTotalTroops,
  createInitialGameState,
  executeFireAttack,
  executeLuzhiAiFire,
  executeMarchOrTransport,
  executeRecruit,
  formatEliminationRewardMessage,
  formatGreatFireMasteryAiLog,
  formatLuzhiDefeatSurrenderLog,
  formatRedHareHalberdAiLog,
  formatTaipingTomeAiLog,
  formatYellowTurbanDefeatSurrenderLog,
  getAiMaxActions,
  getBaseTurnAp,
  getFireApCost,
  getFireDamageRange,
  getOwnedCities,
  getTransportApCost,
  hasAbsorbedTrait,
  hasDefeatedAmbush,
  isGrandOffensiveTurn,
  isMajorEliminationReward,
  planAiAction,
  recordConquestGrowthOnCapture,
  recordWolfGlanceBattleLoss,
  reserveVictoryBonusAp,
  resolveAssaultPostActionAp,
  resolveImperialSealInheritance,
  resolveLuzhiDefeatSurrender,
  resolveMajorLegacyAbsorption,
  resolveMengHuoDefeatMastery,
  resolveNextPlayerTurnAp,
  resolveRedHareHalberdInheritance,
  resolveTaipingTomeInheritance,
  resolveYellowTurbanDefeat,
  triggerThreeTurnEvent,
} from './game/engine';
import {
  LUZHI_DIALOGUES,
  pickLordLine,
  type LordReactionTrigger,
  type PortraitEmotion,
} from './game/portraits';
import { RELIC_DEFINITIONS, formatLegacyAbsorptionLog, type RelicId } from './game/relics';
import { getScenarioConfig, normalizeScenarioId } from './game/scenarios';
import { sound } from './game/sound';
import { hasUnreadUpdates, markUpdatesSeen } from './game/updates';
import {
  DEFAULT_VOICE_DELAY_MS,
  DRAMATIC_VOICE_DELAY_MS,
  UNIFY_VOICE_DELAY_MS,
  getVoiceLine,
  playVoice,
  preloadScenarioVoices,
  stopVoice,
} from './game/voices';
import type {
  ChronicleEntry,
  CityBurstEffect,
  CityId,
  FactionId,
  GameState,
  MarchArrowEffect,
  MarchRatio,
  PlayableFactionId,
  ScenarioId,
} from './game/types';
import type { HallOfFameEntry } from './lib/supabase';

function createBootGameState(): GameState {
  if (typeof window === 'undefined') {
    return createInitialGameState('shu', 'splash', 'three_kingdoms');
  }
  const params = new URLSearchParams(window.location.search);
  const scenarioId = normalizeScenarioId(params.get('scenario'));
  const scenario = getScenarioConfig(scenarioId);
  const rawFaction = params.get('faction') as PlayableFactionId | null;
  const faction =
    rawFaction && ALL_PLAYABLE_FACTIONS.includes(rawFaction) && scenario.majorFactions.includes(rawFaction)
      ? rawFaction
      : scenario.defaultFaction;
  const rawPhase = params.get('phase');
  const phase =
    params.get('autostart') === '1'
      ? 'playing'
      : rawPhase === 'lobby' || rawPhase === 'victory' || rawPhase === 'defeat'
        ? rawPhase
        : 'splash';
  const rawBaseState = createInitialGameState(faction, phase, scenarioId);
  const rawDefeatedBy = params.get('defeatedBy') as FactionId | null;
  const bootDefeatedBy: FactionId | null =
    phase === 'defeat' && rawDefeatedBy && rawDefeatedBy in FACTIONS ? rawDefeatedBy : null;
  const rawTurn = params.get('turn');
  const parsedTurn = rawTurn ? Number.parseInt(rawTurn, 10) : NaN;
  const bootTurn =
    (phase === 'playing' || phase === 'victory' || phase === 'defeat') &&
    Number.isInteger(parsedTurn) &&
    parsedTurn >= 1
      ? parsedTurn
      : rawBaseState.turn;
  const bootBaseAp = getBaseTurnAp(scenarioId, bootTurn);
  const bootGrandOffensive = isGrandOffensiveTurn(scenarioId, bootTurn);
  const baseState: GameState = {
    ...rawBaseState,
    defeatedByFaction: bootDefeatedBy,
    ...(bootTurn !== rawBaseState.turn
      ? {
          turn: bootTurn,
          ap: bootBaseAp,
          turnMaxAp: bootBaseAp,
          grandOffensiveActive: bootGrandOffensive,
        }
      : {}),
  };

  if (phase === 'playing' && params.get('relics')) {
    const validRelicIds = (params.get('relics') ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter((s): s is RelicId => s in RELIC_DEFINITIONS);
    if (validRelicIds.length > 0) {
      return {
        ...baseState,
        pendingRelics: validRelicIds,
      };
    }
  }

  if (phase === 'playing' && params.get('nearwin') === '1') {
    const rawLastOwner = params.get('lastowner') as FactionId | null;
    const validLastOwner: FactionId =
      rawLastOwner && rawLastOwner in FACTIONS && rawLastOwner !== faction
        ? rawLastOwner
        : 'neutral';
    const cities = { ...baseState.cities };
    for (const cid of Object.keys(cities) as CityId[]) {
      if (cid === 'kuaiji') {
        cities[cid] = { ...cities[cid], owner: validLastOwner, troops: 10 };
      } else {
        cities[cid] = {
          ...cities[cid],
          owner: faction,
          troops: cid === 'jianye' ? 180 : 60,
        };
      }
    }
    const multiRelic = params.get('multirelic') === '1' && validLastOwner !== 'neutral';
    return {
      ...baseState,
      cities,
      selectedCityId: 'jianye',
      commandMode: 'march',
      lubuSpawned: validLastOwner === scenario.ambushFaction ? true : baseState.lubuSpawned,
      imperialSealHolder:
        validLastOwner === 'yuanshu' || multiRelic ? validLastOwner : baseState.imperialSealHolder,
      redHareHalberdHolder:
        validLastOwner === 'lubu' ? 'lubu' : baseState.redHareHalberdHolder,
      taipingTomeHolder:
        validLastOwner === 'yellow_turban' ? 'yellow_turban' : baseState.taipingTomeHolder,
    };
  }

  if (phase === 'playing' && params.get('ambush') === '1') {
    const ambush = scenario.ambushFaction;
    const cities = { ...baseState.cities };
    if (ambush === 'luzhi') {
      cities.luoyang = { ...cities.luoyang, owner: 'luzhi', troops: 135 };
      cities.xuchang = { ...cities.xuchang, owner: 'luzhi', troops: 105 };
    } else {
      const sampleCities: CityId[] =
        ambush === 'yellow_turban'
          ? ['xuchang', 'xiangyang']
          : ambush === 'yuanshu'
            ? ['chaisang']
            : ambush === 'menghuo'
              ? ['changsha']
              : ['ye'];
      for (const cid of sampleCities) {
        cities[cid] = {
          ...cities[cid],
          owner: ambush,
          troops: ambush === 'yellow_turban' ? 85 : ambush === 'yuanshu' ? 85 : 95,
        };
      }
    }
    return {
      ...baseState,
      cities,
      lubuSpawned: true,
      lubuTargetFaction: ambush === 'yuanshu' || ambush === 'luzhi' ? null : faction,
      imperialSealHolder: ambush === 'yuanshu' ? 'yuanshu' : baseState.imperialSealHolder,
      redHareHalberdHolder: ambush === 'lubu' ? 'lubu' : baseState.redHareHalberdHolder,
      taipingTomeHolder:
        ambush === 'yellow_turban' ? 'yellow_turban' : baseState.taipingTomeHolder,
    };
  }

  if (phase === 'playing' && params.get('seal') === 'player') {
    return {
      ...baseState,
      imperialSealHolder: faction,
    };
  }

  if (phase === 'playing' && params.get('halberd') === 'player') {
    return {
      ...baseState,
      lubuSpawned: true,
      lubuDefeated: true,
      redHareHalberdHolder: faction,
    };
  }

  if (phase === 'playing' && params.get('greatfire') === 'player') {
    const withWind = params.get('wind') === '1';
    return {
      ...baseState,
      lubuSpawned: true,
      lubuDefeated: true,
      guaranteedGreatFireFaction: faction,
      maxFireUsesThisTurn: withWind ? SOUTHEAST_WIND_MAX_FIRE_USES : BASE_MAX_FIRE_USES,
      fireBonusRateThisTurn: withWind ? SOUTHEAST_WIND_FIRE_BONUS : 0,
    };
  }

  if (phase === 'playing' && params.get('event') === 'yt_surrender' && scenarioId === 'anti_dongzhuo') {
    const previewEv = triggerThreeTurnEvent(
      baseState.cities,
      faction,
      () => 0,
      'anti_dongzhuo',
      {
        pendingYellowTurbanSurrender: true,
        yellowTurbanDefeatedBy: faction,
      }
    );
    return {
      ...baseState,
      turn: 6,
      lubuSpawned: true,
      lubuDefeated: true,
      yellowTurbanDefeatedBy: faction,
      pendingYellowTurbanSurrender: false,
      cities: previewEv.cities,
      pendingEvent: previewEv.eventModal,
    };
  }

  return baseState;
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export default function App() {
  const [state, setState] = useState<GameState>(() => createBootGameState());
  const [muted, setMuted] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [showHallOfFame, setShowHallOfFame] = useState(false);
  const [showCodex, setShowCodex] = useState(false);
  const [showUpdates, setShowUpdates] = useState(false);
  const [unreadUpdates, setUnreadUpdates] = useState<boolean>(() => hasUnreadUpdates());
  const [showEndTurnConfirm, setShowEndTurnConfirm] = useState(false);
  const [hasRegisteredHof, setHasRegisteredHof] = useState(false);
  const [recentHofEntry, setRecentHofEntry] = useState<HallOfFameEntry | null>(null);
  const [matchAcquiredRelics, setMatchAcquiredRelics] = useState<RelicId[]>(
    () => (state.pendingRelics as RelicId[]) ?? []
  );
  const [playerCitiesLost, setPlayerCitiesLost] = useState<number>(0);
  const [marchArrows, setMarchArrows] = useState<MarchArrowEffect[]>([]);
  const [cityBursts, setCityBursts] = useState<CityBurstEffect[]>([]);
  const [shakeMap, setShakeMap] = useState(false);
  const [lordEmotion, setLordEmotion] = useState<PortraitEmotion>('idle');
  const [lordLine, setLordLine] = useState<string>(
    () => getVoiceLine(state.playerFaction, 'start') ?? pickLordLine(state.playerFaction, 'idle', 0)
  );
  const [lubuEmotion, setLubuEmotion] = useState<PortraitEmotion>('idle');
  const [battleCutIn, setBattleCutIn] = useState<BattleCutInData | null>(null);

  const aiAbortRef = useRef<number>(0);
  const lordTimerRef = useRef<number | null>(null);
  const lubuTimerRef = useRef<number | null>(null);
  const cutInTimerRef = useRef<number | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const playerCitiesLostRef = useRef(playerCitiesLost);
  playerCitiesLostRef.current = playerCitiesLost;

  useEffect(() => {
    return () => {
      if (lordTimerRef.current !== null) window.clearTimeout(lordTimerRef.current);
      if (lubuTimerRef.current !== null) window.clearTimeout(lubuTimerRef.current);
      if (cutInTimerRef.current !== null) window.clearTimeout(cutInTimerRef.current);
    };
  }, []);

  const dismissBattleCutIn = useCallback(() => {
    if (cutInTimerRef.current !== null) {
      window.clearTimeout(cutInTimerRef.current);
      cutInTimerRef.current = null;
    }
    setBattleCutIn(null);
  }, []);

  const showBattleCutIn = useCallback(
    (payload: Omit<BattleCutInData, 'id'>, duration = 1200) => {
      if (cutInTimerRef.current !== null) {
        window.clearTimeout(cutInTimerRef.current);
        cutInTimerRef.current = null;
      }
      const next: BattleCutInData = { ...payload, id: uid('cutin') };
      setBattleCutIn(next);
      cutInTimerRef.current = window.setTimeout(() => {
        cutInTimerRef.current = null;
        setBattleCutIn((current) => (current?.id === next.id ? null : current));
      }, duration);
    },
    []
  );

  const resetLordStatus = useCallback(
    (faction: PlayableFactionId, initialLine?: string) => {
      if (lordTimerRef.current !== null) {
        window.clearTimeout(lordTimerRef.current);
        lordTimerRef.current = null;
      }
      if (lubuTimerRef.current !== null) {
        window.clearTimeout(lubuTimerRef.current);
        lubuTimerRef.current = null;
      }
      dismissBattleCutIn();
      setLordEmotion('idle');
      setLubuEmotion('idle');
      setLordLine(initialLine ?? pickLordLine(faction, 'idle', 0));
    },
    [dismissBattleCutIn]
  );

  const triggerLordReaction = useCallback(
    (
      emotion: PortraitEmotion,
      trigger: LordReactionTrigger,
      duration = 1500,
      overrideLine?: string
    ) => {
      if (lordTimerRef.current !== null) {
        window.clearTimeout(lordTimerRef.current);
        lordTimerRef.current = null;
      }
      const faction = stateRef.current.playerFaction;
      setLordEmotion(emotion);
      setLordLine(overrideLine ?? pickLordLine(faction, trigger));

      if (emotion !== 'idle') {
        lordTimerRef.current = window.setTimeout(() => {
          lordTimerRef.current = null;
          setLordEmotion('idle');
          setLordLine(pickLordLine(stateRef.current.playerFaction, 'idle'));
        }, duration);
      }
    },
    []
  );

  const triggerLubuReaction = useCallback((emotion: PortraitEmotion, duration = 1600) => {
    if (lubuTimerRef.current !== null) {
      window.clearTimeout(lubuTimerRef.current);
      lubuTimerRef.current = null;
    }
    setLubuEmotion(emotion);
    if (emotion !== 'idle') {
      lubuTimerRef.current = window.setTimeout(() => {
        lubuTimerRef.current = null;
        setLubuEmotion('idle');
      }, duration);
    }
  }, []);

  // Mirror game state machine to document.body.dataset.state & preload active scenario voices when playing
  useEffect(() => {
    const bodyState =
      state.phase === 'victory' || state.phase === 'defeat'
        ? 'gameover'
        : state.phase === 'splash' || state.phase === 'lobby'
          ? 'title'
          : state.phase;
    document.body.dataset.state = bodyState;
    if (state.phase === 'playing') {
      preloadScenarioVoices(state.scenarioId, state.playerFaction);
    }
  }, [state.phase, state.playerFaction, state.scenarioId]);

  const spawnBurst = useCallback(
    (
      cityId: CityId,
      kind: CityBurstEffect['kind'],
      label: string,
      color: string,
      duration = 1100,
      extras?: Pick<CityBurstEffect, 'subLabel' | 'fireGrade'>
    ) => {
      const id = uid('burst');
      setCityBursts((prev) => [...prev, { id, cityId, kind, label, color, ...extras }]);
      window.setTimeout(() => {
        setCityBursts((prev) => prev.filter((b) => b.id !== id));
      }, duration);
    },
    []
  );

  const spawnArrow = useCallback(
    (
      fromId: CityId,
      toId: CityId,
      faction: FactionId,
      troops: number,
      kind: 'attack' | 'transport',
      duration = 650
    ) => {
      const id = uid('arrow');
      setMarchArrows((prev) => [...prev, { id, fromId, toId, faction, troops, kind }]);
      window.setTimeout(() => {
        setMarchArrows((prev) => prev.filter((a) => a.id !== id));
      }, duration);
    },
    []
  );

  const triggerShake = useCallback(() => {
    setShakeMap(true);
    window.setTimeout(() => setShakeMap(false), 340);
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      sound.setMuted(next);
      if (!next) {
        sound.playClick();
      }
      return next;
    });
  }, []);

  const handleProceedFromSplash = useCallback(() => {
    setState((prev) => ({ ...prev, phase: 'lobby' }));
  }, []);

  const handleBackToSplash = useCallback(() => {
    aiAbortRef.current += 1;
    stopVoice();
    sound.playClick();
    setShowHallOfFame(false);
    setShowCodex(false);
    setShowRules(false);
    setShowEndTurnConfirm(false);
    setMatchAcquiredRelics([]);
    setPlayerCitiesLost(0);
    resetLordStatus(stateRef.current.playerFaction);
    setState((prev) => createInitialGameState(prev.playerFaction, 'splash', prev.scenarioId));
  }, [resetLordStatus]);

  const handleSelectLobbyScenario = useCallback(
    (scenarioId: ScenarioId) => {
      sound.playClick();
      const scenario = getScenarioConfig(scenarioId);
      const nextFaction = scenario.majorFactions.includes(stateRef.current.playerFaction)
        ? stateRef.current.playerFaction
        : scenario.defaultFaction;
      setMatchAcquiredRelics([]);
      setPlayerCitiesLost(0);
      resetLordStatus(nextFaction);
      setState((prev) => createInitialGameState(nextFaction, prev.phase, scenarioId));
    },
    [resetLordStatus]
  );

  const handleSelectLobbyFaction = useCallback(
    (faction: PlayableFactionId) => {
      sound.playClick();
      setMatchAcquiredRelics([]);
      setPlayerCitiesLost(0);
      resetLordStatus(faction);
      setState((prev) => createInitialGameState(faction, prev.phase, prev.scenarioId));
    },
    [resetLordStatus]
  );

  const handleStartGame = useCallback(() => {
    aiAbortRef.current += 1;
    stopVoice();
    const startFaction = stateRef.current.playerFaction;
    sound.playDdalkkak();
    sound.playDrum(0.06);
    playVoice(startFaction, 'start', DRAMATIC_VOICE_DELAY_MS);
    setMarchArrows([]);
    setCityBursts([]);
    setShowRules(false);
    setShowHallOfFame(false);
    setShowCodex(false);
    setShowEndTurnConfirm(false);
    setHasRegisteredHof(false);
    setRecentHofEntry(null);
    setMatchAcquiredRelics([]);
    setPlayerCitiesLost(0);
    resetLordStatus(startFaction, getVoiceLine(startFaction, 'start'));
    setState((prev) => createInitialGameState(prev.playerFaction, 'playing', prev.scenarioId));
  }, [resetLordStatus]);

  const handleRestartSameFaction = useCallback(() => {
    aiAbortRef.current += 1;
    stopVoice();
    const startFaction = stateRef.current.playerFaction;
    sound.playDdalkkak();
    sound.playDrum(0.06);
    playVoice(startFaction, 'start', DRAMATIC_VOICE_DELAY_MS);
    setMarchArrows([]);
    setCityBursts([]);
    setShowRules(false);
    setShowHallOfFame(false);
    setShowCodex(false);
    setShowEndTurnConfirm(false);
    setHasRegisteredHof(false);
    setRecentHofEntry(null);
    setMatchAcquiredRelics([]);
    setPlayerCitiesLost(0);
    resetLordStatus(startFaction, getVoiceLine(startFaction, 'start'));
    setState((prev) => createInitialGameState(prev.playerFaction, 'playing', prev.scenarioId));
  }, [resetLordStatus]);

  const handleReturnLobby = useCallback(() => {
    aiAbortRef.current += 1;
    stopVoice();
    sound.playClick();
    setMarchArrows([]);
    setCityBursts([]);
    setShowRules(false);
    setShowHallOfFame(false);
    setShowCodex(false);
    setShowEndTurnConfirm(false);
    setHasRegisteredHof(false);
    setRecentHofEntry(null);
    setMatchAcquiredRelics([]);
    setPlayerCitiesLost(0);
    resetLordStatus(stateRef.current.playerFaction);
    setState((prev) => createInitialGameState(prev.playerFaction, 'lobby', prev.scenarioId));
  }, [resetLordStatus]);

  const handleConfirmRelicModal = useCallback(() => {
    const cur = stateRef.current;
    if (cur.pendingRelics.length === 0) return;
    sound.playClick();
    const isUnification = cur.phase === 'victory';
    setState((prev) => ({
      ...prev,
      pendingRelics: [],
    }));
    if (isUnification) {
      stopVoice();
      sound.playFanfare(0.5);
      playVoice(cur.playerFaction, 'unify', UNIFY_VOICE_DELAY_MS);
    }
  }, []);

  const handleRecruit = useCallback(() => {
    const cur = stateRef.current;
    if (
      cur.phase !== 'playing' ||
      cur.isAiTurn ||
      cur.sunceAutoEndTurnPending ||
      cur.pendingEvent ||
      cur.pendingRelics.length > 0 ||
      cur.ap <= 0 ||
      !cur.selectedCityId
    ) {
      return;
    }
    const city = cur.cities[cur.selectedCityId];
    if (!city || city.owner !== cur.playerFaction) return;

    const { cities: nextCities, gained } = executeRecruit(cur.cities, city.id, cur.scenarioId, {
      taipingTomeHolder: cur.taipingTomeHolder,
      absorbedTraits: cur.absorbedTraits,
    });
    const assaultAp = resolveAssaultPostActionAp({
      faction: cur.playerFaction,
      actionKind: 'non_attack',
      currentAp: cur.ap,
      actionCost: 1,
      sunceStreakThisTurn: cur.sunceStreakThisTurn,
      absorbedSunceApRecoveredThisTurn: cur.absorbedSunceApRecoveredThisTurn,
    });
    const recruitPalette = getScenarioFactionColor(cur.playerFaction, cur.scenarioId);
    const recruitBurstColor =
      cur.playerFaction === 'yellow_turban' ? recruitPalette.darkColor : recruitPalette.color;
    sound.playClick();
    sound.playDrum(0.028);
    spawnBurst(city.id, 'recruit', `+${gained}`, recruitBurstColor);
    triggerLordReaction('victory', 'recruit', 1500);

    const logEntry: ChronicleEntry = {
      id: uid('log'),
      turn: cur.turn,
      text: `${city.name}에서 병력 ${gained}명을 징병했습니다.${
        assaultAp.forceEndTurn ? ' (강습 연격 종료 · 턴 종료)' : ''
      }`,
      faction: cur.playerFaction,
    };

    setState((prev) => ({
      ...prev,
      cities: nextCities,
      ap: assaultAp.nextAp,
      sunceStreakThisTurn: assaultAp.nextSunceStreak,
      sunceAutoEndTurnPending: assaultAp.forceEndTurn,
      commandMode: 'idle',
      chronicle: [logEntry, ...prev.chronicle].slice(0, 30),
    }));
  }, [spawnBurst, triggerLordReaction]);

  const handleToggleMarchMode = useCallback(() => {
    sound.playClick();
    setState((prev) => ({
      ...prev,
      commandMode: prev.commandMode === 'march' ? 'idle' : 'march',
    }));
  }, []);

  const handleToggleFireMode = useCallback(() => {
    sound.playClick();
    setState((prev) => ({
      ...prev,
      commandMode: prev.commandMode === 'fire' ? 'idle' : 'fire',
    }));
  }, []);

  const handleChangeMarchRatio = useCallback((ratio: MarchRatio) => {
    sound.playClick();
    setState((prev) => ({ ...prev, marchRatio: ratio }));
  }, []);

  const handleCancelMode = useCallback(() => {
    sound.playClick();
    setState((prev) => ({ ...prev, commandMode: 'idle' }));
  }, []);

  const handleSelectCity = useCallback(
    (targetId: CityId) => {
      const cur = stateRef.current;
      if (
        cur.phase !== 'playing' ||
        cur.isAiTurn ||
        cur.sunceAutoEndTurnPending ||
        cur.pendingEvent ||
        cur.pendingRelics.length > 0
      ) {
        return;
      }

      const selected = cur.selectedCityId ? cur.cities[cur.selectedCityId] : null;
      const target = cur.cities[targetId];
      const scenario = getScenarioConfig(cur.scenarioId);

      // Execute March or Transport if in march mode & clicking a valid adjacent target
      if (
        cur.commandMode === 'march' &&
        selected &&
        selected.owner === cur.playerFaction &&
        selected.adjacent.includes(targetId)
      ) {
        const isTransport = target.owner === cur.playerFaction;
        const actionCost = isTransport
          ? getTransportApCost(
              cur.playerFaction,
              cur.freeTransportUsedThisTurn,
              cur.scenarioId,
              cur.absorbedTraits
            )
          : 1;
        if (cur.ap < actionCost) {
          sound.playClick();
          setState((prev) => ({
            ...prev,
            selectedCityId: targetId,
            commandMode: 'idle',
          }));
          return;
        }

        const res = executeMarchOrTransport(
          cur.cities,
          selected.id,
          targetId,
          cur.marchRatio,
          Math.random,
          {
            playerFaction: cur.playerFaction,
            firedCitiesThisTurn: cur.firedCitiesThisTurn,
            scenarioId: cur.scenarioId,
            imperialSealHolder: cur.imperialSealHolder,
            redHareHalberdHolder: cur.redHareHalberdHolder,
            taipingTomeHolder: cur.taipingTomeHolder,
            guaranteedGreatFireFaction: cur.guaranteedGreatFireFaction,
            absorbedTraits: cur.absorbedTraits,
            conquestGrowthStacks: cur.conquestGrowthStacks,
          }
        );
        if (!res) return;

        if (res.kind === 'transport') {
          const usedFreeTransport = actionCost === 0;
          const freeTransportTag =
            cur.playerFaction === 'zhugeliang' ? '북벌 0 AP' : '+북벌 0 AP';
          const assaultAp = resolveAssaultPostActionAp({
            faction: cur.playerFaction,
            actionKind: 'non_attack',
            currentAp: cur.ap,
            actionCost,
            sunceStreakThisTurn: cur.sunceStreakThisTurn,
            absorbedSunceApRecoveredThisTurn: cur.absorbedSunceApRecoveredThisTurn,
          });
          const transportPalette = getScenarioFactionColor(cur.playerFaction, cur.scenarioId);
          sound.playClick();
          spawnArrow(selected.id, targetId, cur.playerFaction, res.sentTroops, 'transport');
          spawnBurst(
            targetId,
            'recruit',
            `+${res.sentTroops}`,
            cur.playerFaction === 'yellow_turban'
              ? transportPalette.darkColor
              : transportPalette.color,
            1100,
            usedFreeTransport ? { subLabel: freeTransportTag } : undefined
          );

          const logEntry: ChronicleEntry = {
            id: uid('log'),
            turn: cur.turn,
            text: `${selected.name} → ${target.name} 병력 ${res.sentTroops}명 수송${
              usedFreeTransport ? ` (${freeTransportTag})` : ''
            }${assaultAp.forceEndTurn ? ' (강습 연격 종료 · 턴 종료)' : ''}`,
            faction: cur.playerFaction,
          };

          setState((prev) => ({
            ...prev,
            cities: res.cities,
            ap: assaultAp.nextAp,
            sunceStreakThisTurn: assaultAp.nextSunceStreak,
            sunceAutoEndTurnPending: assaultAp.forceEndTurn,
            freeTransportUsedThisTurn: prev.freeTransportUsedThisTurn || usedFreeTransport,
            selectedCityId: targetId,
            commandMode: 'idle',
            chronicle: [logEntry, ...prev.chronicle].slice(0, 30),
          }));
          return;
        }

        // Battle!
        const battle = res.battle!;
        const hadAbsorbedSunceBefore = hasAbsorbedTrait(
          cur.playerFaction,
          'sunce',
          cur.scenarioId,
          cur.absorbedTraits
        );
        const conquestGrowth = battle.attackerWon
          ? recordConquestGrowthOnCapture(
              cur.playerFaction,
              cur.scenarioId,
              cur.absorbedTraits,
              cur.conquestGrowthStacks
            )
          : {
              nextStacks: cur.conquestGrowthStacks,
              gainedPct: 0,
              totalBonusPct: 0,
              isNativeSunce: false,
              isAbsorbedSunce: false,
            };
        const assaultAp = resolveAssaultPostActionAp({
          faction: cur.playerFaction,
          actionKind: battle.attackerWon ? 'attack_win' : 'attack_fail',
          currentAp: cur.ap,
          actionCost: 1,
          hadAbsorbedSunceBefore,
          sunceStreakThisTurn: cur.sunceStreakThisTurn,
          absorbedSunceApRecoveredThisTurn: cur.absorbedSunceApRecoveredThisTurn,
        });
        const finalCapturedTroops =
          battle.remainingTroops + (battle.plunderBonus ?? 0) + (battle.pioneerBonus ?? 0);
        const battleBonusTags: string[] = [];
        if (battle.pioneerBonus) battleBonusTags.push(`개척 보급 +${battle.pioneerBonus}`);
        if (battle.plunderBonus) battleBonusTags.push(`폭정 약탈 +${battle.plunderBonus}`);
        if (battle.reliefMilitiaTroops) {
          battleBonusTags.push(`수비 용병 +${battle.reliefMilitiaTroops}명 방어`);
        }
        const playerLossTag =
          cur.playerFaction === 'simayi'
            ? hasAbsorbedTrait(cur.playerFaction, 'sunjian', cur.scenarioId, cur.absorbedTraits)
              ? '낭고·맹호'
              : '낭고'
            : '맹호';
        if (battle.lossSaved) {
          battleBonusTags.push(`${playerLossTag} 손실 경감 +${battle.lossSaved}`);
        }
        if (battle.fireBonusApplied) battleBonusTags.push('화계 +20%');
        if (conquestGrowth.isNativeSunce) {
          battleBonusTags.push(
            `파죽지세 ${assaultAp.nextSunceStreak}연격 · 강습 공 +${conquestGrowth.totalBonusPct}%`
          );
        } else if (conquestGrowth.isAbsorbedSunce) {
          battleBonusTags.push(
            `+강습 공 +${conquestGrowth.totalBonusPct}%${
              assaultAp.recoveredAp ? ' · 첫 함락 +1 AP' : ''
            }`
          );
        }

        const burstSubLabel = battle.attackerWon
          ? conquestGrowth.isNativeSunce
            ? `⚡ ${assaultAp.nextSunceStreak}연격! 공+${conquestGrowth.totalBonusPct}%`
            : assaultAp.recoveredAp
              ? `+강습 +1AP · 공+${conquestGrowth.totalBonusPct}%`
              : battle.pioneerBonus
                ? `개척 +${battle.pioneerBonus}`
                : battle.plunderBonus
                  ? `약탈 +${battle.plunderBonus}`
                  : battle.lossSaved
                    ? `${playerLossTag} +${battle.lossSaved}`
                    : battle.fireBonusApplied
                      ? '화계 +20%'
                      : undefined
          : battle.reliefMilitiaTroops
            ? `용병 +${battle.reliefMilitiaTroops}`
            : undefined;

        const capturePalette = getScenarioFactionColor(cur.playerFaction, cur.scenarioId);
        const captureBurstColor =
          cur.playerFaction === 'yellow_turban' ? capturePalette.darkColor : capturePalette.color;
        sound.playClash();
        triggerShake();
        spawnArrow(selected.id, targetId, cur.playerFaction, res.sentTroops, 'attack');
        spawnBurst(
          targetId,
          battle.attackerWon ? 'capture' : 'clash',
          battle.attackerWon ? '점령!' : '격퇴됨',
          battle.attackerWon ? captureBurstColor : '#a82921',
          1100,
          burstSubLabel ? { subLabel: burstSubLabel } : undefined
        );

        // 1. Wolf-Glance battle loss reset for defender
        let nextStreak = cur.unbrokenDefenseStreak;
        let nextLost = cur.lostCitySinceLastTurn;
        if (battle.attackerWon) {
          const lossUpd = recordWolfGlanceBattleLoss(
            nextStreak,
            nextLost,
            battle.defenderFaction
          );
          nextStreak = lossUpd.unbrokenDefenseStreak;
          nextLost = lossUpd.lostCitySinceLastTurn;
        }

        // 2. [한실 대장군 병부] instant +15 troops across all owned cities (applied BEFORE outcome / score!)
        const luzhiUpdate = battle.attackerWon
          ? resolveLuzhiDefeatSurrender(
              cur.scenarioId,
              cur.playerFaction,
              battle.defenderFaction,
              res.cities,
              cur.luzhiSurrenderGranted
            )
          : {
              triggered: false,
              cities: res.cities,
              affectedCityIds: [] as CityId[],
              bonusPerCity: 0,
            };
        const citiesAfterRewards = luzhiUpdate.cities;
        if (luzhiUpdate.triggered) {
          for (const cid of luzhiUpdate.affectedCityIds) {
            if (cid !== targetId) {
              spawnBurst(cid, 'recruit', `+${luzhiUpdate.bonusPerCity} 금군`, '#b45309', 1250);
            }
          }
        }

        const outcome = checkOutcome(citiesAfterRewards, cur.playerFaction);
        const counts = countTerritories(citiesAfterRewards);
        const defeatedAmbushNow =
          cur.lubuDefeated ||
          hasDefeatedAmbush(cur.lubuSpawned, citiesAfterRewards, scenario.ambushFaction);
        const eliminatedMajorFaction =
          battle.attackerWon &&
          isMajorEliminationReward(
            cur.playerFaction,
            battle.defenderFaction,
            cur.playerFaction,
            citiesAfterRewards
          );
        const eliminationRewardText = eliminatedMajorFaction
          ? formatEliminationRewardMessage(battle.defenderFaction, cur.scenarioId)
          : null;
        const sealUpdate = battle.attackerWon
          ? resolveImperialSealInheritance(
              cur.imperialSealHolder,
              cur.playerFaction,
              battle.defenderFaction,
              citiesAfterRewards
            )
          : {
              nextSealHolder: cur.imperialSealHolder,
              transferred: false,
              previousHolder: null,
            };
        const redHareUpdate = battle.attackerWon
          ? resolveRedHareHalberdInheritance(
              cur.redHareHalberdHolder,
              cur.playerFaction,
              battle.defenderFaction,
              citiesAfterRewards
            )
          : {
              nextHolder: cur.redHareHalberdHolder,
              transferred: false,
              previousHolder: null,
            };
        const taipingUpdate = battle.attackerWon
          ? resolveTaipingTomeInheritance(
              cur.taipingTomeHolder,
              cur.playerFaction,
              battle.defenderFaction,
              citiesAfterRewards
            )
          : {
              nextHolder: cur.taipingTomeHolder,
              transferred: false,
              previousHolder: null,
            };
        const greatFireUpdate = battle.attackerWon
          ? resolveMengHuoDefeatMastery(
              cur.scenarioId,
              cur.playerFaction,
              battle.defenderFaction,
              citiesAfterRewards,
              cur.guaranteedGreatFireFaction
            )
          : {
              acquiredNow: false,
              nextMasteryFaction: cur.guaranteedGreatFireFaction,
              previousHolder: null,
            };
        const ytDefeatUpdate = battle.attackerWon
          ? resolveYellowTurbanDefeat(
              cur.scenarioId,
              cur.playerFaction,
              battle.defenderFaction,
              citiesAfterRewards,
              cur.yellowTurbanDefeatedBy
            )
          : {
              defeatedNow: false,
              yellowTurbanDefeatedBy: cur.yellowTurbanDefeatedBy,
              pendingYellowTurbanSurrender: false,
            };
        const legacyUpdate = battle.attackerWon
          ? resolveMajorLegacyAbsorption(
              cur.scenarioId,
              cur.playerFaction,
              battle.defenderFaction,
              citiesAfterRewards,
              cur.absorbedTraits
            )
          : {
              absorbedNow: false,
              newlyAcquired: [],
              nextAbsorbedTraits: cur.absorbedTraits,
            };
        let nextConquestStacks = conquestGrowth.nextStacks;
        if (legacyUpdate.newlyAcquired.includes('sunce')) {
          nextConquestStacks = { ...nextConquestStacks, [cur.playerFaction]: 0 };
        }
        if (legacyUpdate.newlyAcquired.includes('simayi')) {
          nextStreak = { ...nextStreak, [cur.playerFaction]: 0 };
          nextLost = { ...nextLost, [cur.playerFaction]: false };
        }

        const acquiredRelics: RelicId[] = [];
        if (luzhiUpdate.triggered) acquiredRelics.push('luzhi');
        if (redHareUpdate.transferred) acquiredRelics.push('lubu');
        if (sealUpdate.transferred) acquiredRelics.push('yuanshu');
        if (taipingUpdate.transferred) acquiredRelics.push('yellow_turban');
        if (greatFireUpdate.acquiredNow) acquiredRelics.push('menghuo');
        for (const legacyId of legacyUpdate.newlyAcquired) {
          acquiredRelics.push(legacyId);
        }
        if (acquiredRelics.length > 0) {
          sound.playDrum();
          recordRelicsUnlocked(acquiredRelics);
          setMatchAcquiredRelics((prev) => Array.from(new Set([...prev, ...acquiredRelics])));
        }

        const ytSurrenderNotice = ytDefeatUpdate.defeatedNow
          ? formatYellowTurbanDefeatSurrenderLog(cur.playerFaction, cur.playerFaction)
          : null;

        const capturedDisplayTroops =
          finalCapturedTroops + (luzhiUpdate.triggered ? luzhiUpdate.bonusPerCity : 0);
        const bonusText = battleBonusTags.length > 0 ? ` · ${battleBonusTags.join(' · ')}` : '';
        const failTags: string[] = [];
        if (battle.reliefMilitiaTroops) {
          failTags.push(`수비 용병 +${battle.reliefMilitiaTroops}명 방어`);
        }
        if (battle.fireBonusApplied) {
          failTags.push('화계 +20%');
        }
        const failTagText = failTags.length > 0 ? ` · ${failTags.join(' · ')}` : '';
        const logEntry: ChronicleEntry = {
          id: uid('log'),
          turn: cur.turn,
          text: battle.attackerWon
            ? `${selected.name}군(${res.sentTroops}명)이 ${target.name}을(를) 점령했습니다! (잔여 ${capturedDisplayTroops}${bonusText})`
            : `${target.name} 공격이 실패했습니다 (수비 잔여 ${battle.remainingTroops}${failTagText})`,
          faction: cur.playerFaction,
          highlight: 'battle',
        };

        const extraLogs: ChronicleEntry[] = [logEntry];
        if (battle.attackerWon && conquestGrowth.isNativeSunce) {
          extraLogs.unshift({
            id: uid('sunce-combo'),
            turn: cur.turn,
            text: `⚡ 파죽지세 ${assaultAp.nextSunceStreak}연격! [강습] 공격력 +${conquestGrowth.totalBonusPct}% 누적 · 행동력 유지 연격 가능!`,
            faction: cur.playerFaction,
            highlight: 'event',
          });
        } else if (!battle.attackerWon && assaultAp.forceEndTurn) {
          extraLogs.unshift({
            id: uid('sunce-stop'),
            turn: cur.turn,
            text: `⚡ [강습 저지] ${target.name} 공략 실패로 남은 행동력이 소멸하고 손책군의 턴이 즉시 종료됩니다.`,
            faction: cur.playerFaction,
            highlight: 'event',
          });
        } else if (battle.attackerWon && conquestGrowth.isAbsorbedSunce && assaultAp.recoveredAp) {
          extraLogs.unshift({
            id: uid('absorbed-sunce-ap'),
            turn: cur.turn,
            text: `⚡ [+강습] 이번 턴 첫 성지 함락으로 행동력 +1 회복! (누적 공격력 +${conquestGrowth.totalBonusPct}%)`,
            faction: cur.playerFaction,
            highlight: 'event',
          });
        }
        if (battle.attackerWon && battle.pioneerBonus) {
          extraLogs.unshift({
            id: uid('pioneer'),
            turn: cur.turn,
            text: `🚩 ${target.name} 개척 보급! 중립 지역 성지 점령으로 병력 +${battle.pioneerBonus} 합류`,
            faction: cur.playerFaction,
            highlight: 'event',
          });
        }
        if (legacyUpdate.absorbedNow) {
          extraLogs.unshift({
            id: uid('legacy-log'),
            turn: cur.turn,
            text: formatLegacyAbsorptionLog(
              cur.playerFaction,
              battle.defenderFaction,
              legacyUpdate.newlyAcquired,
              cur.scenarioId,
              cur.playerFaction
            ),
            faction: cur.playerFaction,
            highlight: 'event',
          });
        }
        if (luzhiUpdate.triggered) {
          extraLogs.unshift({
            id: uid('luzhi-surrender-log'),
            turn: cur.turn,
            text: formatLuzhiDefeatSurrenderLog(
              cur.playerFaction,
              cur.playerFaction,
              luzhiUpdate.affectedCityIds.length
            ),
            faction: cur.playerFaction,
            highlight: 'lubu',
          });
        }
        if (sealUpdate.transferred && sealUpdate.previousHolder) {
          extraLogs.unshift({
            id: uid('seal-log'),
            turn: cur.turn,
            text: `👑 [옥새] ${getScenarioFactionLabel(cur.playerFaction, cur.scenarioId)}이(가) ${getScenarioFactionLabel(sealUpdate.previousHolder, cur.scenarioId)}을(를) 토벌하고 전국옥새를 손에 넣었습니다!`,
            faction: cur.playerFaction,
            highlight: 'event',
          });
        }
        if (redHareUpdate.transferred && redHareUpdate.previousHolder) {
          extraLogs.unshift({
            id: uid('halberd-log'),
            turn: cur.turn,
            text: formatRedHareHalberdAiLog(
              cur.playerFaction,
              redHareUpdate.previousHolder,
              cur.scenarioId
            ),
            faction: cur.playerFaction,
            highlight: 'event',
          });
        }
        if (
          taipingUpdate.transferred &&
          taipingUpdate.previousHolder &&
          !ytDefeatUpdate.defeatedNow
        ) {
          extraLogs.unshift({
            id: uid('taiping-log'),
            turn: cur.turn,
            text: formatTaipingTomeAiLog(
              cur.playerFaction,
              taipingUpdate.previousHolder,
              cur.scenarioId
            ),
            faction: cur.playerFaction,
            highlight: 'event',
          });
        }
        if (greatFireUpdate.acquiredNow) {
          extraLogs.unshift({
            id: uid('greatfire-log'),
            turn: cur.turn,
            text: formatGreatFireMasteryAiLog(
              cur.playerFaction,
              greatFireUpdate.previousHolder ?? 'menghuo',
              cur.scenarioId
            ),
            faction: cur.playerFaction,
            highlight: 'great_fire',
          });
        }
        if (eliminationRewardText) {
          extraLogs.unshift({
            id: uid('elim-reward'),
            turn: cur.turn,
            text: eliminationRewardText,
            faction: battle.defenderFaction,
            highlight: battle.defenderFaction === scenario.ambushFaction ? 'lubu' : 'event',
          });
        } else if (!cur.lubuDefeated && defeatedAmbushNow) {
          extraLogs.unshift({
            id: uid('lubu-defeated'),
            turn: cur.turn,
            text: `${FACTIONS[scenario.ambushFaction].name}을(를) 완전히 토벌했습니다! (+1,500점 보너스 확보)`,
            faction: scenario.ambushFaction,
            highlight: 'lubu',
          });
        }
        if (ytSurrenderNotice) {
          extraLogs.unshift({
            id: uid('yt-surrender-reserved'),
            turn: cur.turn,
            text: ytSurrenderNotice,
            faction: cur.playerFaction,
            highlight: 'event',
          });
        }

        const isUnificationVictory = outcome === 'victory';
        if (isUnificationVictory) {
          recordVictoryAchievements({
            scenarioId: cur.scenarioId,
            turn: cur.turn,
            rank: calculateVictoryRank(cur.turn).rank,
            firesUsed: cur.stats.firesUsed,
            citiesLost: playerCitiesLostRef.current,
            lubuDefeated: cur.lubuDefeated || defeatedAmbushNow,
          });
        }
        const deferUnificationForRelics = isUnificationVictory && acquiredRelics.length > 0;
        if (battle.attackerWon) {
          triggerLordReaction(
            'victory',
            !cur.lubuDefeated && defeatedAmbushNow ? 'lubu_defeated' : 'attack_win',
            2400,
            getVoiceLine(cur.playerFaction, isUnificationVictory ? 'unify' : 'victory')
          );
          if (!isUnificationVictory) {
            playVoice(cur.playerFaction, 'victory', DEFAULT_VOICE_DELAY_MS);
          }
          const cutInExtras = battleBonusTags.length > 0 ? ` (${battleBonusTags.join(', ')})` : '';
          const attackerCutInName =
            cur.scenarioId === 'warlords_195' && battle.attackerFaction === 'wei'
              ? getScenarioFactionLabel(battle.attackerFaction, cur.scenarioId)
              : FACTIONS[battle.attackerFaction].ruler;
          showBattleCutIn({
            kind: 'capture',
            cityName: target.name,
            attackerFaction: battle.attackerFaction,
            defenderFaction: battle.defenderFaction,
            attackerEmotion: 'victory',
            defenderEmotion: 'defeat',
            headline: `⚔️ ${target.name} 점령!`,
            subline: `${attackerCutInName} 승 · 잔여 ${capturedDisplayTroops}명${cutInExtras}`,
          });
        } else {
          triggerLordReaction(
            'defeat',
            'attack_lose',
            2400,
            getVoiceLine(cur.playerFaction, 'defeat')
          );
          if (battle.defenderFaction === 'luzhi') {
            playVoice('luzhi', 'defend', DEFAULT_VOICE_DELAY_MS);
          } else {
            playVoice(cur.playerFaction, 'defeat', DEFAULT_VOICE_DELAY_MS);
          }
          const defenderCutInName =
            cur.scenarioId === 'warlords_195' && battle.defenderFaction === 'wei'
              ? getScenarioFactionLabel(battle.defenderFaction, cur.scenarioId)
              : FACTIONS[battle.defenderFaction].ruler;
          showBattleCutIn({
            kind: 'defend',
            cityName: target.name,
            attackerFaction: battle.attackerFaction,
            defenderFaction: battle.defenderFaction,
            attackerEmotion: 'defeat',
            defenderEmotion: 'victory',
            headline: `🛡️ ${target.name} 수성 성공!`,
            subline: `${defenderCutInName} 방어 · 잔여 ${battle.remainingTroops}명`,
            quote: battle.defenderFaction === 'luzhi' ? LUZHI_DIALOGUES.defend : undefined,
          });
        }

        if (isUnificationVictory && !deferUnificationForRelics) {
          sound.playFanfare(0.5);
          playVoice(cur.playerFaction, 'unify', UNIFY_VOICE_DELAY_MS);
        }

        setState((prev) => ({
          ...prev,
          phase: outcome ?? prev.phase,
          cities: citiesAfterRewards,
          ap: assaultAp.nextAp,
          sunceStreakThisTurn: assaultAp.nextSunceStreak,
          absorbedSunceApRecoveredThisTurn: assaultAp.nextAbsorbedRecovered,
          sunceAutoEndTurnPending: assaultAp.forceEndTurn && !outcome,
          conquestGrowthStacks: nextConquestStacks,
          nextTurnBonusAp: reserveVictoryBonusAp(prev.nextTurnBonusAp, eliminatedMajorFaction),
          selectedCityId: battle.attackerWon ? targetId : selected.id,
          commandMode: 'idle',
          lubuDefeated: prev.lubuDefeated || defeatedAmbushNow,
          imperialSealHolder: sealUpdate.nextSealHolder,
          redHareHalberdHolder: redHareUpdate.nextHolder,
          taipingTomeHolder: taipingUpdate.nextHolder,
          guaranteedGreatFireFaction: greatFireUpdate.nextMasteryFaction,
          yellowTurbanDefeatedBy: ytDefeatUpdate.yellowTurbanDefeatedBy,
          pendingYellowTurbanSurrender:
            prev.pendingYellowTurbanSurrender || ytDefeatUpdate.pendingYellowTurbanSurrender,
          luzhiSurrenderGranted: prev.luzhiSurrenderGranted || luzhiUpdate.triggered,
          absorbedTraits: legacyUpdate.nextAbsorbedTraits,
          unbrokenDefenseStreak: nextStreak,
          lostCitySinceLastTurn: nextLost,
          pendingRelics:
            acquiredRelics.length > 0 ? [...prev.pendingRelics, ...acquiredRelics] : prev.pendingRelics,
          chronicle: [...extraLogs, ...prev.chronicle].slice(0, 30),
          stats: {
            ...prev.stats,
            battlesFought: prev.stats.battlesFought + 1,
            battlesWon: prev.stats.battlesWon + (battle.attackerWon ? 1 : 0),
            peakTerritories: Math.max(prev.stats.peakTerritories, counts[cur.playerFaction]),
          },
        }));
        return;
      }

      // Execute Fire Attack if in fire mode & clicking adjacent enemy (Wu or [+화공] 1st fire costs 0 AP!)
      if (
        cur.commandMode === 'fire' &&
        selected &&
        selected.owner === cur.playerFaction &&
        selected.adjacent.includes(targetId) &&
        target.owner !== cur.playerFaction &&
        canUseFireAttack(
          cur.playerFaction,
          cur.ap,
          cur.fireUsesThisTurn,
          cur.maxFireUsesThisTurn,
          cur.scenarioId,
          cur.absorbedTraits
        )
      ) {
        const fireCost = getFireApCost(
          cur.playerFaction,
          cur.fireUsesThisTurn,
          cur.scenarioId,
          cur.absorbedTraits
        );
        const res = executeFireAttack(
          cur.cities,
          selected.id,
          targetId,
          cur.fireBonusRateThisTurn,
          Math.random,
          cur.guaranteedGreatFireFaction
        );
        if (!res) return;

        const lossPct = Math.round(res.lossRate * 100);
        const costTag = fireCost === 0 ? '0 AP' : '1 AP';
        const vineArmorNotice = res.vineArmorAmplified
          ? ' 등갑군에 불길이 번져 피해가 폭증했다!'
          : '';
        const luzhiFireNotice = res.luzhiFireHalved
          ? ' (한실금군 방진 반감!)'
          : res.luzhiFirePierced
            ? ' ([등갑·대화계] 방진 관통!)'
            : '';
        const firePresentation =
          res.grade === 'great'
            ? {
                burstLabel: `대화재! -${lossPct}%`,
                burstColor: '#b91c1c',
                burstDuration: 1550,
                cutInHeadline: `🔥🔥 ${target.name} 대화재! -${lossPct}%`,
                cutInSubline: res.luzhiFirePierced
                  ? `[등갑·대화계] 비기가 노식의 금군 방진을 뚫고 작렬! (-${res.troopsLost}명 · ${costTag})`
                  : res.luzhiFireHalved
                    ? `한실금군 방진으로 화공 피해 반감 (-${res.troopsLost}명 · ${costTag})`
                    : res.vineArmorAmplified
                      ? `등갑군에 불길이 번져 피해가 폭증했다! (-${res.troopsLost}명)`
                      : `맹렬한 화마로 적 병력 -${res.troopsLost}명 괴멸! (${costTag})`,
                logText: `🔥 [대화재!] ${selected.name} → ${target.name} 화공 대성공(-${lossPct}%, ${costTag})! 적 병력 ${res.troopsLost}명을 불태웠습니다!${vineArmorNotice}${luzhiFireNotice}`,
                logHighlight: 'great_fire' as const,
              }
            : res.grade === 'minor'
              ? {
                  burstLabel: `화공(소규모) -${lossPct}%`,
                  burstColor: '#c9641c',
                  burstDuration: 1250,
                  cutInHeadline: `🔥 ${target.name} 화공(소규모) -${lossPct}%`,
                  cutInSubline: res.luzhiFireHalved
                    ? `한실금군 방진으로 화공 피해 반감 (-${res.troopsLost}명 · ${costTag})`
                    : res.vineArmorAmplified
                      ? `등갑군에 불길이 번져 피해가 폭증했다! (-${res.troopsLost}명)`
                      : `적 병력 -${res.troopsLost}명 감소 (${costTag})`,
                  logText: `${selected.name} → ${target.name} 화공(소규모 -${lossPct}%, ${costTag})으로 적 병력 ${res.troopsLost}명을 줄였습니다.${vineArmorNotice}${luzhiFireNotice}`,
                  logHighlight: res.vineArmorAmplified ? ('great_fire' as const) : ('battle' as const),
                }
              : {
                  burstLabel: `화공 성공 -${lossPct}%`,
                  burstColor: '#d9480f',
                  burstDuration: 1300,
                  cutInHeadline: `🔥 ${target.name} 화공 성공! -${lossPct}%`,
                  cutInSubline: res.luzhiFireHalved
                    ? `한실금군 방진으로 화공 피해 반감 (-${res.troopsLost}명 · ${costTag})`
                    : res.vineArmorAmplified
                      ? `등갑군에 불길이 번져 피해가 폭증했다! (-${res.troopsLost}명)`
                      : `적 병력 -${res.troopsLost}명 소멸 (${costTag})`,
                  logText: `${selected.name} → ${target.name} 화공 성공(-${lossPct}%, ${costTag})! 적 병력 ${res.troopsLost}명을 소멸시켰습니다.${vineArmorNotice}${luzhiFireNotice}`,
                  logHighlight: res.vineArmorAmplified ? ('great_fire' as const) : ('battle' as const),
                };

        const fireBurstSubLabel = res.luzhiFireHalved
          ? `-${res.troopsLost}명 · 방진 반감`
          : res.luzhiFirePierced
            ? `-${res.troopsLost}명 · 방진 관통!`
            : res.vineArmorAmplified
              ? `-${res.troopsLost}명 · 등갑 1.5배`
              : `-${res.troopsLost}명`;

        sound.playFire();
        triggerShake();
        spawnBurst(
          targetId,
          'fire',
          firePresentation.burstLabel,
          firePresentation.burstColor,
          firePresentation.burstDuration,
          {
            subLabel: fireBurstSubLabel,
            fireGrade: res.vineArmorAmplified || res.luzhiFirePierced ? 'great' : res.grade,
          }
        );
        triggerLordReaction('fire', 'fire', 2400, getVoiceLine(cur.playerFaction, 'fire'));
        if (res.luzhiFireHalved) {
          playVoice('luzhi', 'defend', DEFAULT_VOICE_DELAY_MS);
        } else {
          playVoice(cur.playerFaction, 'fire', DEFAULT_VOICE_DELAY_MS);
        }
        showBattleCutIn({
          kind: 'fire',
          fireGrade: res.vineArmorAmplified || res.luzhiFirePierced ? 'great' : res.grade,
          cityName: target.name,
          attackerFaction: cur.playerFaction,
          defenderFaction: target.owner,
          attackerEmotion: 'fire',
          defenderEmotion: res.luzhiFireHalved ? 'defend' : 'defeat',
          headline: firePresentation.cutInHeadline,
          subline: firePresentation.cutInSubline,
          quote: res.luzhiFireHalved ? LUZHI_DIALOGUES.defend : undefined,
        });

        const fireAssaultAp = resolveAssaultPostActionAp({
          faction: cur.playerFaction,
          actionKind: 'non_attack',
          currentAp: cur.ap,
          actionCost: fireCost,
          sunceStreakThisTurn: cur.sunceStreakThisTurn,
          absorbedSunceApRecoveredThisTurn: cur.absorbedSunceApRecoveredThisTurn,
        });
        const fireLogs: ChronicleEntry[] = [
          {
            id: uid('log'),
            turn: cur.turn,
            text: `${firePresentation.logText}${
              fireAssaultAp.forceEndTurn ? ' (강습 연격 종료 · 턴 종료)' : ''
            }`,
            faction: cur.playerFaction,
            highlight: firePresentation.logHighlight,
          },
        ];
        if (res.luzhiFireHalved) {
          fireLogs.unshift({
            id: uid('luzhi-fire-half'),
            turn: cur.turn,
            text: '🛡️ 노식의 금군 방진이 화공 피해를 절반으로 줄였습니다! (맹획 토벌 [등갑·대화계]로 관통 가능)',
            faction: 'luzhi',
            highlight: 'lubu',
          });
        } else if (res.luzhiFirePierced) {
          fireLogs.unshift({
            id: uid('luzhi-fire-pierce'),
            turn: cur.turn,
            text: '🔥 [등갑·대화계] 극의가 노식의 금군 방진을 완벽히 관통했습니다!',
            faction: cur.playerFaction,
            highlight: 'great_fire',
          });
        }

        setState((prev) => ({
          ...prev,
          cities: res.cities,
          ap: fireAssaultAp.nextAp,
          sunceStreakThisTurn: fireAssaultAp.nextSunceStreak,
          sunceAutoEndTurnPending: fireAssaultAp.forceEndTurn,
          fireUsesThisTurn: prev.fireUsesThisTurn + 1,
          firedCitiesThisTurn: prev.firedCitiesThisTurn.includes(targetId)
            ? prev.firedCitiesThisTurn
            : [...prev.firedCitiesThisTurn, targetId],
          commandMode: 'idle',
          chronicle: [...fireLogs, ...prev.chronicle].slice(0, 30),
          stats: {
            ...prev.stats,
            firesUsed: prev.stats.firesUsed + 1,
          },
        }));
        return;
      }

      // Default: select clicked city & reset command mode
      sound.playClick();
      setState((prev) => ({
        ...prev,
        selectedCityId: targetId,
        commandMode: 'idle',
      }));
    },
    [showBattleCutIn, spawnArrow, spawnBurst, triggerLordReaction, triggerShake]
  );

  const handleEndTurn = useCallback(async () => {
    const startSnap = stateRef.current;
    if (
      startSnap.phase !== 'playing' ||
      startSnap.isAiTurn ||
      startSnap.pendingEvent ||
      startSnap.pendingRelics.length > 0
    ) {
      return;
    }

    // Signature '딸-깍' on every confirmed turn transition
    sound.playDdalkkak();

    const runToken = ++aiAbortRef.current;
    const scenario = getScenarioConfig(startSnap.scenarioId);
    const ambushFaction = scenario.ambushFaction;

    setState((prev) => ({
      ...prev,
      commandMode: 'idle',
      sunceAutoEndTurnPending: false,
      sunceStreakThisTurn: 0,
      isAiTurn: true,
    }));

    let workingCities = startSnap.cities;
    let workingAmbushDefeated = startSnap.lubuDefeated;
    let workingSealHolder = startSnap.imperialSealHolder;
    let workingRedHareHolder = startSnap.redHareHalberdHolder;
    let workingTaipingHolder = startSnap.taipingTomeHolder;
    let workingGreatFireFaction = startSnap.guaranteedGreatFireFaction;
    let workingYtDefeatedBy = startSnap.yellowTurbanDefeatedBy;
    let workingPendingYtSurrender = startSnap.pendingYellowTurbanSurrender;
    let workingLuzhiSurrenderGranted = startSnap.luzhiSurrenderGranted;
    let workingAbsorbedTraits = startSnap.absorbedTraits;
    let workingConquestStacks = { ...startSnap.conquestGrowthStacks };
    let workingStreak = { ...startSnap.unbrokenDefenseStreak };
    let workingLost = { ...startSnap.lostCitySinceLastTurn };
    const currentTurn = startSnap.turn;
    const playerFaction = startSnap.playerFaction;
    const ambushTargetFaction = startSnap.lubuTargetFaction;

    const aiOrder: FactionId[] = [
      ...scenario.majorFactions.filter((f) => f !== playerFaction),
      ...(startSnap.lubuSpawned ? [ambushFaction] : []),
    ];
    let playerDefeatVoicedThisTurn = false;
    let luzhiAttackVoicedThisTurn = false;
    let workingDefeatedBy: FactionId | null = null;
    let workingPlayerCitiesLost = playerCitiesLostRef.current;

    for (const aiFaction of aiOrder) {
      if (aiAbortRef.current !== runToken) return;
      if (getOwnedCities(workingCities, aiFaction).length === 0) continue;

      const aiWolf = advanceWolfGlanceTurn(
        aiFaction,
        currentTurn,
        startSnap.scenarioId,
        workingAbsorbedTraits,
        workingStreak,
        workingLost
      );
      workingStreak = aiWolf.unbrokenDefenseStreak;
      workingLost = aiWolf.lostCitySinceLastTurn;

      if (aiWolf.triggered) {
        const aiWolfLog: ChronicleEntry = {
          id: uid('ai-wolf'),
          turn: currentTurn,
          text: `⚡ [낭고 대공세] ${getScenarioFactionLabel(aiFaction, startSnap.scenarioId)}이(가) 2턴 연속 무실점 수성에 성공하여 이번 턴 3회 반격에 나섭니다!`,
          faction: aiFaction,
          highlight: 'event',
        };
        setState((prev) => ({
          ...prev,
          activeAiFaction: aiFaction,
          unbrokenDefenseStreak: workingStreak,
          lostCitySinceLastTurn: workingLost,
          chronicle: [aiWolfLog, ...prev.chronicle].slice(0, 30),
        }));
      } else {
        setState((prev) => ({
          ...prev,
          activeAiFaction: aiFaction,
          unbrokenDefenseStreak: workingStreak,
          lostCitySinceLastTurn: workingLost,
        }));
      }

      let aiRemainingAp = getAiMaxActions(aiFaction, aiWolf.triggered);
      let aiSunceStreak = 0;
      let aiAbsorbedSunceRecovered = false;
      const stepDelay = aiFaction === 'luzhi' ? 400 : 260;
      const aiPalette = getScenarioFactionColor(aiFaction, startSnap.scenarioId);
      const aiBurstColor =
        aiFaction === 'yellow_turban' ? aiPalette.darkColor : aiPalette.color;
      let usedFireThisTurn = false;

      for (let step = 0; step < SUNCE_AI_MAX_COMBO_STEPS && aiRemainingAp > 0; step++) {
        if (aiAbortRef.current !== runToken) return;

        const plan = planAiAction(
          workingCities,
          aiFaction,
          ambushTargetFaction,
          playerFaction,
          startSnap.scenarioId,
          workingSealHolder,
          workingRedHareHolder,
          usedFireThisTurn,
          workingGreatFireFaction,
          workingAbsorbedTraits,
          workingConquestStacks
        );
        if (!plan) break;
        let aiForceBreakAfterStep = false;

        if (plan.type === 'fire') {
          usedFireThisTurn = true;
          const fireApUpd = resolveAssaultPostActionAp({
            faction: aiFaction,
            actionKind: 'non_attack',
            currentAp: aiRemainingAp,
            actionCost: 1,
            sunceStreakThisTurn: aiSunceStreak,
            absorbedSunceApRecoveredThisTurn: aiAbsorbedSunceRecovered,
          });
          aiRemainingAp = fireApUpd.nextAp;
          aiSunceStreak = fireApUpd.nextSunceStreak;
          aiForceBreakAfterStep = fireApUpd.forceEndTurn;
          const targetCity = workingCities[plan.toId];
          const fireRes = executeLuzhiAiFire(workingCities, plan.fromId, plan.toId);
          if (fireRes) {
            workingCities = fireRes.cities;
            const lossPct = Math.round(fireRes.lossRate * 100);
            sound.playFire();
            playVoice('luzhi', 'fire', DEFAULT_VOICE_DELAY_MS);
            triggerShake();
            triggerLubuReaction('fire', 1400);
            spawnBurst(
              plan.toId,
              'fire',
              `노식 화공 -${lossPct}%`,
              '#b91c1c',
              1350,
              {
                subLabel: fireRes.vineArmorAmplified
                  ? `-${fireRes.troopsLost}명 · 등갑 1.5배`
                  : `-${fireRes.troopsLost}명`,
                fireGrade: fireRes.vineArmorAmplified ? 'great' : 'normal',
              }
            );
            if (targetCity.owner === playerFaction) {
              triggerLordReaction(
                'defeat',
                'defend_lose',
                1500,
                '노식의 화공에 성지 병력이 큰 피해를 입었소! 전열을 수습하라!'
              );
            }
            showBattleCutIn({
              kind: 'fire',
              fireGrade: fireRes.vineArmorAmplified ? 'great' : 'normal',
              cityName: targetCity.name,
              attackerFaction: 'luzhi',
              defenderFaction: targetCity.owner,
              attackerEmotion: 'fire',
              defenderEmotion: 'defeat',
              headline: `🔥 대장군 노식 화공! -${lossPct}%`,
              subline: fireRes.vineArmorAmplified
                ? `${targetCity.name} 등갑군에 불길 폭증! (-${fireRes.troopsLost}명)`
                : `${targetCity.name} 반란군 병력 -${fireRes.troopsLost}명 소멸!`,
              quote: LUZHI_DIALOGUES.fire,
            });
            const fireLog: ChronicleEntry = {
              id: uid('luzhi-fire'),
              turn: currentTurn,
              text: `🔥 대장군 노식의 화공! ${targetCity.name}의 반란군 ${fireRes.troopsLost}명 소멸!${
                fireRes.vineArmorAmplified ? ' (등갑군 피해 1.5배)' : ''
              }`,
              faction: 'luzhi',
              highlight: 'lubu',
            };
            setState((prev) => ({
              ...prev,
              cities: workingCities,
              chronicle: [fireLog, ...prev.chronicle].slice(0, 30),
            }));
            await delay(400);
          }
        } else if (plan.type === 'attack') {
          const fromName = workingCities[plan.fromId].name;
          const toName = workingCities[plan.toId].name;
          const aiHadAbsorbedSunceBefore = hasAbsorbedTrait(
            aiFaction,
            'sunce',
            startSnap.scenarioId,
            workingAbsorbedTraits
          );
          const res = executeMarchOrTransport(
            workingCities,
            plan.fromId,
            plan.toId,
            plan.ratio,
            Math.random,
            {
              playerFaction,
              scenarioId: startSnap.scenarioId,
              imperialSealHolder: workingSealHolder,
              redHareHalberdHolder: workingRedHareHolder,
              taipingTomeHolder: workingTaipingHolder,
              guaranteedGreatFireFaction: workingGreatFireFaction,
              absorbedTraits: workingAbsorbedTraits,
              conquestGrowthStacks: workingConquestStacks,
            }
          );
          if (res && res.battle) {
            const aiConquestUpd = res.battle.attackerWon
              ? recordConquestGrowthOnCapture(
                  aiFaction,
                  startSnap.scenarioId,
                  workingAbsorbedTraits,
                  workingConquestStacks
                )
              : {
                  nextStacks: workingConquestStacks,
                  gainedPct: 0,
                  totalBonusPct: 0,
                  isNativeSunce: false,
                  isAbsorbedSunce: false,
                };
            workingConquestStacks = aiConquestUpd.nextStacks;
            const aiAssaultAp = resolveAssaultPostActionAp({
              faction: aiFaction,
              actionKind: res.battle.attackerWon ? 'attack_win' : 'attack_fail',
              currentAp: aiRemainingAp,
              actionCost: 1,
              hadAbsorbedSunceBefore: aiHadAbsorbedSunceBefore,
              sunceStreakThisTurn: aiSunceStreak,
              absorbedSunceApRecoveredThisTurn: aiAbsorbedSunceRecovered,
            });
            aiRemainingAp = aiAssaultAp.nextAp;
            aiSunceStreak = aiAssaultAp.nextSunceStreak;
            aiAbsorbedSunceRecovered = aiAssaultAp.nextAbsorbedRecovered;
            aiForceBreakAfterStep = aiAssaultAp.forceEndTurn;

            spawnArrow(plan.fromId, plan.toId, aiFaction, res.sentTroops, 'attack', 550);
            await delay(300);
            if (aiAbortRef.current !== runToken) return;

            workingCities = res.cities;
            if (res.battle.attackerWon) {
              const lossUpd = recordWolfGlanceBattleLoss(
                workingStreak,
                workingLost,
                res.battle.defenderFaction
              );
              workingStreak = lossUpd.unbrokenDefenseStreak;
              workingLost = lossUpd.lostCitySinceLastTurn;
            }

            const luzhiUpdate = res.battle.attackerWon
              ? resolveLuzhiDefeatSurrender(
                  startSnap.scenarioId,
                  aiFaction,
                  res.battle.defenderFaction,
                  workingCities,
                  workingLuzhiSurrenderGranted
                )
              : {
                  triggered: false,
                  cities: workingCities,
                  affectedCityIds: [] as CityId[],
                  bonusPerCity: 0,
                };
            if (luzhiUpdate.triggered) {
              workingCities = luzhiUpdate.cities;
              workingLuzhiSurrenderGranted = true;
              for (const cid of luzhiUpdate.affectedCityIds) {
                if (cid !== plan.toId) {
                  spawnBurst(cid, 'recruit', `+${luzhiUpdate.bonusPerCity} 금군`, '#b45309', 1100);
                }
              }
            }

            if (
              !workingAmbushDefeated &&
              hasDefeatedAmbush(startSnap.lubuSpawned, workingCities, ambushFaction)
            ) {
              workingAmbushDefeated = true;
            }
            const sealUpdate = res.battle.attackerWon
              ? resolveImperialSealInheritance(
                  workingSealHolder,
                  aiFaction,
                  res.battle.defenderFaction,
                  workingCities
                )
              : {
                  nextSealHolder: workingSealHolder,
                  transferred: false,
                  previousHolder: null,
                };
            workingSealHolder = sealUpdate.nextSealHolder;

            const redHareUpdate = res.battle.attackerWon
              ? resolveRedHareHalberdInheritance(
                  workingRedHareHolder,
                  aiFaction,
                  res.battle.defenderFaction,
                  workingCities
                )
              : {
                  nextHolder: workingRedHareHolder,
                  transferred: false,
                  previousHolder: null,
                };
            workingRedHareHolder = redHareUpdate.nextHolder;

            const taipingUpdate = res.battle.attackerWon
              ? resolveTaipingTomeInheritance(
                  workingTaipingHolder,
                  aiFaction,
                  res.battle.defenderFaction,
                  workingCities
                )
              : {
                  nextHolder: workingTaipingHolder,
                  transferred: false,
                  previousHolder: null,
                };
            workingTaipingHolder = taipingUpdate.nextHolder;

            const greatFireUpdate = res.battle.attackerWon
              ? resolveMengHuoDefeatMastery(
                  startSnap.scenarioId,
                  aiFaction,
                  res.battle.defenderFaction,
                  workingCities,
                  workingGreatFireFaction
                )
              : {
                  acquiredNow: false,
                  nextMasteryFaction: workingGreatFireFaction,
                  previousHolder: null,
                };
            workingGreatFireFaction = greatFireUpdate.nextMasteryFaction;

            const ytUpdate = res.battle.attackerWon
              ? resolveYellowTurbanDefeat(
                  startSnap.scenarioId,
                  aiFaction,
                  res.battle.defenderFaction,
                  workingCities,
                  workingYtDefeatedBy
                )
              : {
                  defeatedNow: false,
                  yellowTurbanDefeatedBy: workingYtDefeatedBy,
                  pendingYellowTurbanSurrender: false,
                };
            if (ytUpdate.defeatedNow) {
              workingYtDefeatedBy = ytUpdate.yellowTurbanDefeatedBy;
              workingPendingYtSurrender = true;
            }

            const legacyUpdate = res.battle.attackerWon
              ? resolveMajorLegacyAbsorption(
                  startSnap.scenarioId,
                  aiFaction,
                  res.battle.defenderFaction,
                  workingCities,
                  workingAbsorbedTraits
                )
              : {
                  absorbedNow: false,
                  newlyAcquired: [],
                  nextAbsorbedTraits: workingAbsorbedTraits,
                };
            if (legacyUpdate.absorbedNow) {
              workingAbsorbedTraits = legacyUpdate.nextAbsorbedTraits;
              if (legacyUpdate.newlyAcquired.includes('sunce')) {
                workingConquestStacks = { ...workingConquestStacks, [aiFaction]: 0 };
              }
              if (legacyUpdate.newlyAcquired.includes('simayi')) {
                workingStreak = { ...workingStreak, [aiFaction]: 0 };
                workingLost = { ...workingLost, [aiFaction]: false };
              }
            }

            sound.playClash();
            if (aiFaction === ambushFaction) {
              triggerLubuReaction('attack', 1200);
            }
            const capturedTroops =
              res.battle.remainingTroops +
              (res.battle.plunderBonus ?? 0) +
              (res.battle.pioneerBonus ?? 0) +
              (luzhiUpdate.triggered ? luzhiUpdate.bonusPerCity : 0);
            const aiShortName = getScenarioFactionShortLabel(aiFaction, startSnap.scenarioId);
            const aiCutInName =
              startSnap.scenarioId === 'warlords_195' && aiFaction === 'wei'
                ? getScenarioFactionLabel(aiFaction, startSnap.scenarioId)
                : FACTIONS[aiFaction].ruler;
            const playerCutInName =
              startSnap.scenarioId === 'warlords_195' && playerFaction === 'wei'
                ? getScenarioFactionLabel(playerFaction, startSnap.scenarioId)
                : FACTIONS[playerFaction].ruler;
            if (res.battle.defenderFaction === playerFaction) {
              triggerShake();
              const isLuzhiAttack = aiFaction === 'luzhi';
              const playerEliminatedNow =
                res.battle.attackerWon && checkOutcome(workingCities, playerFaction) === 'defeat';
              if (playerEliminatedNow) {
                workingDefeatedBy = aiFaction;
              }
              const suppressForLuzhiPacify =
                playerEliminatedNow && startSnap.scenarioId === 'if_chaos' && isLuzhiAttack;
              if (isLuzhiAttack && !luzhiAttackVoicedThisTurn && !suppressForLuzhiPacify) {
                luzhiAttackVoicedThisTurn = true;
                playVoice('luzhi', 'attack', DEFAULT_VOICE_DELAY_MS);
              }
              if (res.battle.attackerWon) {
                workingPlayerCitiesLost += 1;
                setPlayerCitiesLost(workingPlayerCitiesLost);
                triggerLordReaction(
                  'defeat',
                  'defend_lose',
                  2400,
                  getVoiceLine(playerFaction, 'defeat')
                );
                if (
                  !isLuzhiAttack &&
                  !playerDefeatVoicedThisTurn &&
                  !suppressForLuzhiPacify
                ) {
                  playerDefeatVoicedThisTurn = true;
                  playVoice(playerFaction, 'defeat', DEFAULT_VOICE_DELAY_MS);
                }
                showBattleCutIn({
                  kind: 'capture',
                  cityName: toName,
                  attackerFaction: aiFaction,
                  defenderFaction: playerFaction,
                  attackerEmotion: 'victory',
                  defenderEmotion: 'defeat',
                  headline: `⚔️ ${toName} 점령!`,
                  subline: `${aiCutInName} 침공 · 잔여 ${capturedTroops}명`,
                  quote: isLuzhiAttack ? LUZHI_DIALOGUES.attack : undefined,
                });
              } else {
                triggerLordReaction('defend', 'defend_win', 1500);
                showBattleCutIn({
                  kind: 'defend',
                  cityName: toName,
                  attackerFaction: aiFaction,
                  defenderFaction: playerFaction,
                  attackerEmotion: 'defeat',
                  defenderEmotion: 'victory',
                  headline: `🛡️ ${toName} 수성 성공!`,
                  subline: `${playerCutInName} 방어 · 잔여 ${res.battle.remainingTroops}명${
                    res.battle.reliefMilitiaTroops
                      ? ` · 수비 용병 +${res.battle.reliefMilitiaTroops}명 방어`
                      : ''
                  }`,
                  quote: isLuzhiAttack ? LUZHI_DIALOGUES.attack : undefined,
                });
              }
            }
            const aiLossTag = aiFaction === 'simayi' ? '낭고' : '맹호';
            const aiBurstSub = res.battle.attackerWon
              ? aiConquestUpd.isNativeSunce
                ? `⚡ ${aiSunceStreak}연격! 공+${aiConquestUpd.totalBonusPct}%`
                : res.battle.pioneerBonus
                  ? `개척 +${res.battle.pioneerBonus}`
                  : res.battle.plunderBonus
                    ? `약탈 +${res.battle.plunderBonus}`
                    : res.battle.lossSaved
                      ? `${aiLossTag} +${res.battle.lossSaved}`
                      : undefined
              : res.battle.reliefMilitiaTroops
                ? `용병 +${res.battle.reliefMilitiaTroops}`
                : undefined;
            spawnBurst(
              plan.toId,
              res.battle.attackerWon ? 'capture' : 'clash',
              res.battle.attackerWon ? `${aiShortName} 점령` : '방어 성공',
              res.battle.attackerWon ? aiBurstColor : '#594b3a',
              950,
              aiBurstSub ? { subLabel: aiBurstSub } : undefined
            );
            const aiLogNotes: string[] = [];
            if (res.battle.attackerWon && aiConquestUpd.isNativeSunce) {
              aiLogNotes.push(`⚡ 파죽지세 ${aiSunceStreak}연격! 공 +${aiConquestUpd.totalBonusPct}%`);
            } else if (res.battle.attackerWon && aiConquestUpd.isAbsorbedSunce) {
              aiLogNotes.push(
                `+강습 공 +${aiConquestUpd.totalBonusPct}%${aiAssaultAp.recoveredAp ? ' · 첫 함락 +1 AP' : ''}`
              );
            }
            if (res.battle.attackerWon && res.battle.lossSaved) {
              aiLogNotes.push(`${aiLossTag} 손실 경감 +${res.battle.lossSaved}`);
            }
            if (res.battle.reliefMilitiaTroops) {
              aiLogNotes.push(`수비 용병 +${res.battle.reliefMilitiaTroops}명 방어`);
            }
            const aiLogSuffix = aiLogNotes.length > 0 ? ` (${aiLogNotes.join(' · ')})` : '';
            const aiBattleLogs: ChronicleEntry[] = [
              {
                id: uid('ailog'),
                turn: currentTurn,
                text: res.battle.attackerWon
                  ? `${aiShortName}(${fromName})이 ${toName}을(를) 점령했습니다.${aiLogSuffix}`
                  : `${aiShortName}의 ${toName} 공격이 격퇴되었습니다.${aiLogSuffix}`,
                faction: aiFaction,
                highlight: res.battle.defenderFaction === playerFaction ? 'battle' : 'normal',
              },
            ];
            if (res.battle.attackerWon && res.battle.pioneerBonus) {
              aiBattleLogs.unshift({
                id: uid('ai-pioneer'),
                turn: currentTurn,
                text: `🚩 ${toName} 개척 보급! 중립 지역 성지 점령으로 병력 +${res.battle.pioneerBonus} 합류`,
                faction: aiFaction,
                highlight: 'event',
              });
            }
            if (legacyUpdate.absorbedNow) {
              aiBattleLogs.unshift({
                id: uid('ai-legacy'),
                turn: currentTurn,
                text: formatLegacyAbsorptionLog(
                  aiFaction,
                  res.battle.defenderFaction,
                  legacyUpdate.newlyAcquired,
                  startSnap.scenarioId,
                  playerFaction
                ),
                faction: aiFaction,
                highlight: 'event',
              });
            }
            if (luzhiUpdate.triggered) {
              aiBattleLogs.unshift({
                id: uid('ai-luzhi-surrender'),
                turn: currentTurn,
                text: formatLuzhiDefeatSurrenderLog(
                  aiFaction,
                  playerFaction,
                  luzhiUpdate.affectedCityIds.length
                ),
                faction: aiFaction,
                highlight: 'lubu',
              });
            }
            if (sealUpdate.transferred && sealUpdate.previousHolder) {
              aiBattleLogs.unshift({
                id: uid('ai-seal'),
                turn: currentTurn,
                text: `👑 [옥새] ${getScenarioFactionLabel(aiFaction, startSnap.scenarioId)}이(가) ${getScenarioFactionLabel(sealUpdate.previousHolder, startSnap.scenarioId)}을(를) 토벌하고 전국옥새를 손에 넣었습니다!`,
                faction: aiFaction,
                highlight: 'event',
              });
            }
            if (redHareUpdate.transferred && redHareUpdate.previousHolder) {
              aiBattleLogs.unshift({
                id: uid('ai-halberd'),
                turn: currentTurn,
                text: formatRedHareHalberdAiLog(
                  aiFaction,
                  redHareUpdate.previousHolder,
                  startSnap.scenarioId
                ),
                faction: aiFaction,
                highlight: 'event',
              });
            }
            if (taipingUpdate.transferred && taipingUpdate.previousHolder && !ytUpdate.defeatedNow) {
              aiBattleLogs.unshift({
                id: uid('ai-taiping'),
                turn: currentTurn,
                text: formatTaipingTomeAiLog(
                  aiFaction,
                  taipingUpdate.previousHolder,
                  startSnap.scenarioId
                ),
                faction: aiFaction,
                highlight: 'event',
              });
            }
            if (greatFireUpdate.acquiredNow) {
              aiBattleLogs.unshift({
                id: uid('ai-greatfire'),
                turn: currentTurn,
                text: formatGreatFireMasteryAiLog(
                  aiFaction,
                  greatFireUpdate.previousHolder ?? 'menghuo',
                  startSnap.scenarioId
                ),
                faction: aiFaction,
                highlight: 'great_fire',
              });
            }
            if (ytUpdate.defeatedNow) {
              aiBattleLogs.unshift({
                id: uid('ai-yt-defeat'),
                turn: currentTurn,
                text: formatYellowTurbanDefeatSurrenderLog(aiFaction, playerFaction),
                faction: aiFaction,
                highlight: 'event',
              });
            }
            setState((prev) => ({
              ...prev,
              cities: workingCities,
              lubuDefeated: workingAmbushDefeated,
              imperialSealHolder: workingSealHolder,
              redHareHalberdHolder: workingRedHareHolder,
              taipingTomeHolder: workingTaipingHolder,
              guaranteedGreatFireFaction: workingGreatFireFaction,
              yellowTurbanDefeatedBy: workingYtDefeatedBy,
              pendingYellowTurbanSurrender: workingPendingYtSurrender,
              luzhiSurrenderGranted: workingLuzhiSurrenderGranted,
              absorbedTraits: workingAbsorbedTraits,
              conquestGrowthStacks: workingConquestStacks,
              unbrokenDefenseStreak: workingStreak,
              lostCitySinceLastTurn: workingLost,
              chronicle: [...aiBattleLogs, ...prev.chronicle].slice(0, 30),
            }));
            await delay(stepDelay);
          } else {
            break;
          }
        } else if (plan.type === 'transport') {
          const transportApUpd = resolveAssaultPostActionAp({
            faction: aiFaction,
            actionKind: 'non_attack',
            currentAp: aiRemainingAp,
            actionCost: 1,
            sunceStreakThisTurn: aiSunceStreak,
            absorbedSunceApRecoveredThisTurn: aiAbsorbedSunceRecovered,
          });
          aiRemainingAp = transportApUpd.nextAp;
          aiSunceStreak = transportApUpd.nextSunceStreak;
          aiForceBreakAfterStep = transportApUpd.forceEndTurn;
          const res = executeMarchOrTransport(
            workingCities,
            plan.fromId,
            plan.toId,
            plan.ratio,
            Math.random,
            {
              scenarioId: startSnap.scenarioId,
              absorbedTraits: workingAbsorbedTraits,
              conquestGrowthStacks: workingConquestStacks,
            }
          );
          if (res) {
            spawnArrow(plan.fromId, plan.toId, aiFaction, res.sentTroops, 'transport', 460);
            await delay(stepDelay);
            if (aiAbortRef.current !== runToken) return;
            workingCities = res.cities;
            setState((prev) => ({ ...prev, cities: workingCities }));
          }
        } else {
          const recruitApUpd = resolveAssaultPostActionAp({
            faction: aiFaction,
            actionKind: 'non_attack',
            currentAp: aiRemainingAp,
            actionCost: 1,
            sunceStreakThisTurn: aiSunceStreak,
            absorbedSunceApRecoveredThisTurn: aiAbsorbedSunceRecovered,
          });
          aiRemainingAp = recruitApUpd.nextAp;
          aiSunceStreak = recruitApUpd.nextSunceStreak;
          aiForceBreakAfterStep = recruitApUpd.forceEndTurn;
          const rec = executeRecruit(workingCities, plan.cityId, startSnap.scenarioId, {
            taipingTomeHolder: workingTaipingHolder,
            absorbedTraits: workingAbsorbedTraits,
          });
          workingCities = rec.cities;
          spawnBurst(plan.cityId, 'recruit', `+${rec.gained}`, aiBurstColor, 750);
          setState((prev) => ({ ...prev, cities: workingCities }));
          await delay(aiFaction === 'luzhi' ? 400 : 220);
        }

        if (checkOutcome(workingCities, playerFaction) === 'defeat') {
          const conqueror = workingDefeatedBy ?? aiFaction;
          const isLuzhiPacification =
            startSnap.scenarioId === 'if_chaos' && conqueror === 'luzhi';
          if (isLuzhiPacification) {
            sound.playDefeat(0.55);
            playVoice('luzhi', 'unify', UNIFY_VOICE_DELAY_MS);
          } else {
            sound.playDefeat();
          }
          setState((prev) => ({
            ...prev,
            phase: 'defeat',
            defeatedByFaction: conqueror,
            cities: workingCities,
            lubuDefeated: workingAmbushDefeated,
            imperialSealHolder: workingSealHolder,
            redHareHalberdHolder: workingRedHareHolder,
            taipingTomeHolder: workingTaipingHolder,
            guaranteedGreatFireFaction: workingGreatFireFaction,
            luzhiSurrenderGranted: workingLuzhiSurrenderGranted,
            absorbedTraits: workingAbsorbedTraits,
            conquestGrowthStacks: workingConquestStacks,
            unbrokenDefenseStreak: workingStreak,
            lostCitySinceLastTurn: workingLost,
            isAiTurn: false,
            activeAiFaction: null,
          }));
          return;
        }

        if (aiForceBreakAfterStep) {
          break;
        }
      }
    }

    if (aiAbortRef.current !== runToken) return;

    const growth = applyEndOfRoundGrowth(
      workingCities,
      startSnap.scenarioId,
      workingSealHolder,
      workingAbsorbedTraits
    );
    workingCities = growth.cities;
    const capitalBurstIds = new Set<CityId>();
    const capitalBurstTag = scenario.capitalCityIds.length > 1 ? '수도' : '황성';
    for (const item of growth.capitalBonusCities) {
      capitalBurstIds.add(item.cityId);
      const alsoSeal = growth.imperialSealBonusCityId === item.cityId;
      spawnBurst(
        item.cityId,
        'recruit',
        `+${item.amount} ${capitalBurstTag}`,
        '#b8860b',
        1050,
        alsoSeal ? { subLabel: '+12 옥새' } : undefined
      );
    }
    for (const bonus of growth.yuanshaoCityBonuses) {
      if (!capitalBurstIds.has(bonus.cityId) && growth.imperialSealBonusCityId !== bonus.cityId) {
        const bonusPalette = getScenarioFactionColor(bonus.owner, startSnap.scenarioId);
        spawnBurst(
          bonus.cityId,
          'recruit',
          `+${bonus.amount} ${bonus.isAbsorbed ? '+명문' : '명문'}`,
          bonusPalette.color,
          900
        );
      }
    }
    for (const cid of growth.yellowTurbanBonusCities) {
      if (!capitalBurstIds.has(cid) && growth.imperialSealBonusCityId !== cid) {
        spawnBurst(cid, 'recruit', '+4 태평도', '#854d0e', 900);
      }
    }
    if (growth.imperialSealBonusCityId && !capitalBurstIds.has(growth.imperialSealBonusCityId)) {
      spawnBurst(growth.imperialSealBonusCityId, 'recruit', '+12 옥새', '#b8860b', 1050);
    }
    if (
      growth.luzhiBonusCityId &&
      growth.luzhiBonusAmount > 0 &&
      !capitalBurstIds.has(growth.luzhiBonusCityId)
    ) {
      spawnBurst(
        growth.luzhiBonusCityId,
        'recruit',
        `+${growth.luzhiBonusAmount} 금군`,
        '#991b1b',
        1050
      );
    }

    const nextTurn = currentTurn + 1;
    let nextAmbushSpawned = startSnap.lubuSpawned;
    let nextAmbushTarget = startSnap.lubuTargetFaction;
    let pendingEvent = null;
    let nextMaxFireUses = BASE_MAX_FIRE_USES;
    let nextFireBonusRate = 0;
    let eventBonusAp = 0;
    const turnStartLogs: ChronicleEntry[] = [];

    const ambushCheck = checkAmbushAppearance(
      workingCities,
      nextTurn,
      nextAmbushSpawned,
      playerFaction,
      startSnap.scenarioId
    );

    if (ambushCheck.triggered && ambushCheck.betrayedCityId && ambushCheck.eventModal) {
      const preAmbushCities = workingCities;
      const preBetrayedIds = ambushCheck.betrayedCityIds ?? [ambushCheck.betrayedCityId];
      const lostCitiesFromAmbush = preBetrayedIds.filter(
        (bid) => preAmbushCities[bid]?.owner === playerFaction
      ).length;
      if (lostCitiesFromAmbush > 0) {
        workingPlayerCitiesLost += lostCitiesFromAmbush;
        setPlayerCitiesLost(workingPlayerCitiesLost);
      }
      workingCities = ambushCheck.cities;
      nextAmbushSpawned = true;
      nextAmbushTarget = ambushCheck.victimFaction ?? null;
      if (ambushCheck.imperialSealHolder) {
        workingSealHolder = ambushCheck.imperialSealHolder;
      }
      if (ambushCheck.redHareHalberdHolder) {
        workingRedHareHolder = ambushCheck.redHareHalberdHolder;
      }
      if (ambushCheck.taipingTomeHolder) {
        workingTaipingHolder = ambushCheck.taipingTomeHolder;
      }
      pendingEvent = ambushCheck.eventModal;

      const spawnedFaction = ambushCheck.ambushFaction ?? ambushFaction;
      const betrayedIds = ambushCheck.betrayedCityIds ?? [ambushCheck.betrayedCityId];
      const burstTitle =
        spawnedFaction === 'yellow_turban'
          ? '황건 봉기!'
          : spawnedFaction === 'yuanshu'
            ? '원술 참칭!'
            : spawnedFaction === 'menghuo'
              ? '남만 봉기!'
              : spawnedFaction === 'luzhi'
                ? '노식 친정!'
                : '여포 출현!';

      sound.playLuBuAlert();
      if (!checkOutcome(workingCities, playerFaction)) {
        playVoice(spawnedFaction, 'appear', DRAMATIC_VOICE_DELAY_MS);
      }
      triggerShake();
      for (const bid of betrayedIds) {
        spawnBurst(bid, 'lubu', burstTitle, FACTIONS[spawnedFaction].color, 1600);
      }
      triggerLubuReaction('appear', 1800);
      triggerLordReaction('defend', 'lubu_spawn', 1800);

      const betrayedNames = betrayedIds.map((id) => `「${workingCities[id].name}」`).join('·');
      turnStartLogs.push({
        id: uid('lubu-log'),
        turn: nextTurn,
        text:
          spawnedFaction === 'luzhi'
            ? `👑 한실 토벌군 대장군 노식이 ${betrayedNames}에 친정했습니다! (낙양 135 · 선봉 105)`
            : `${FACTIONS[spawnedFaction].name}이 ${betrayedNames}에서 궐기했습니다! (${
                betrayedIds.length > 1 ? `각 병력 ${ambushCheck.initialTroops}` : `병력 ${ambushCheck.initialTroops}`
              })`,
        faction: spawnedFaction,
        highlight: 'lubu',
      });
    } else if (nextTurn % 3 === 0) {
      const ev = triggerThreeTurnEvent(
        workingCities,
        playerFaction,
        Math.random,
        startSnap.scenarioId,
        {
          pendingYellowTurbanSurrender: workingPendingYtSurrender,
          yellowTurbanDefeatedBy: workingYtDefeatedBy,
          guaranteedGreatFireFaction: workingGreatFireFaction,
          absorbedTraits: workingAbsorbedTraits,
        }
      );
      if (ev.consumedYellowTurbanSurrender) {
        workingPendingYtSurrender = false;
      }
      workingCities = ev.cities;
      pendingEvent = ev.eventModal;
      nextMaxFireUses = ev.maxFireUsesThisTurn;
      nextFireBonusRate = ev.fireBonusRateThisTurn;
      eventBonusAp = ev.bonusAp;

      if (ev.eventModal.type === 'southeast_wind') {
        sound.playFire();
      } else if (
        ev.eventModal.type === 'yellow_turban_surrender' &&
        ev.eventModal.conquerorFaction === playerFaction
      ) {
        sound.playFanfare();
      } else {
        sound.playDrum();
      }

      if (ev.eventModal.type === 'yellow_turban_surrender' && ev.affectedCityIds?.length) {
        const conquerorColor = ev.eventModal.conquerorFaction
          ? FACTIONS[ev.eventModal.conquerorFaction].color
          : ev.eventModal.accentColor;
        for (const cid of ev.affectedCityIds) {
          spawnBurst(cid, 'recruit', '+20 투항', conquerorColor, 1350);
        }
      } else if (ev.targetCityId) {
        spawnBurst(ev.targetCityId, 'recruit', ev.eventModal.title, ev.eventModal.accentColor, 1200);
      }

      turnStartLogs.push({
        id: uid('ev-log'),
        turn: nextTurn,
        text:
          ev.eventModal.type === 'yellow_turban_surrender'
            ? `${ev.eventModal.title} — ${ev.eventModal.effectSummary}`
            : `[돌발 사건] ${ev.eventModal.title} — ${ev.eventModal.effectSummary}`,
        faction: ev.eventModal.conquerorFaction,
        highlight: 'event',
      });
    }

    const playerWolf = advanceWolfGlanceTurn(
      playerFaction,
      nextTurn,
      startSnap.scenarioId,
      workingAbsorbedTraits,
      workingStreak,
      workingLost
    );
    workingStreak = playerWolf.unbrokenDefenseStreak;
    workingLost = playerWolf.lostCitySinceLastTurn;

    let baseTurnAp = getBaseTurnAp(startSnap.scenarioId, nextTurn);
    const grandOffensive = isGrandOffensiveTurn(startSnap.scenarioId, nextTurn);
    if (grandOffensive) {
      turnStartLogs.unshift({
        id: uid('grand-off'),
        turn: nextTurn,
        text: '⚡ 대란 총공세 턴! 이번 턴 기본 행동력이 3 AP로 증가합니다.',
        highlight: 'event',
      });
    }
    if (playerWolf.triggered) {
      baseTurnAp = Math.max(baseTurnAp, WOLF_GLANCE_COUNTER_AP);
      turnStartLogs.unshift({
        id: uid('wolf-glance'),
        turn: nextTurn,
        text: '⚡ [낭고 대공세] 2턴 연속 무실점 수성 달성! 이번 턴 기본 행동력이 3 AP로 전환됩니다!',
        faction: playerFaction,
        highlight: 'event',
      });
    }

    const apRoll = resolveNextPlayerTurnAp(
      baseTurnAp,
      startSnap.nextTurnBonusAp,
      eventBonusAp
    );

    const finalOutcome = checkOutcome(workingCities, playerFaction);
    const counts = countTerritories(workingCities);
    if (finalOutcome === 'victory') {
      recordVictoryAchievements({
        scenarioId: startSnap.scenarioId,
        turn: nextTurn,
        rank: calculateVictoryRank(nextTurn).rank,
        firesUsed: startSnap.stats.firesUsed,
        citiesLost: workingPlayerCitiesLost,
        lubuDefeated:
          workingAmbushDefeated ||
          hasDefeatedAmbush(nextAmbushSpawned, workingCities, ambushFaction),
      });
      sound.playFanfare(0.5);
      playVoice(playerFaction, 'unify', UNIFY_VOICE_DELAY_MS);
    }
    if (finalOutcome === 'defeat') {
      if (startSnap.scenarioId === 'if_chaos' && workingDefeatedBy === 'luzhi') {
        sound.playDefeat(0.55);
        playVoice('luzhi', 'unify', UNIFY_VOICE_DELAY_MS);
      } else {
        sound.playDefeat();
      }
    }

    const ownedNow = getOwnedCities(workingCities, playerFaction);
    const currentSel = stateRef.current.selectedCityId;
    const nextSelected =
      currentSel && workingCities[currentSel]?.owner === playerFaction
        ? currentSel
        : (ownedNow[0]?.id ?? currentSel);

    setState((prev) => ({
      ...prev,
      phase: finalOutcome ?? prev.phase,
      defeatedByFaction:
        finalOutcome === 'defeat' ? workingDefeatedBy : prev.defeatedByFaction,
      turn: nextTurn,
      ap: apRoll.ap,
      turnMaxAp: apRoll.turnMaxAp,
      nextTurnBonusAp: apRoll.nextTurnBonusAp,
      victoryApBonusActive: apRoll.victoryApBonusActive,
      grandOffensiveActive: grandOffensive,
      wolfGlanceActive: playerWolf.triggered,
      unbrokenDefenseStreak: workingStreak,
      lostCitySinceLastTurn: workingLost,
      fireUsesThisTurn: 0,
      maxFireUsesThisTurn: nextMaxFireUses,
      fireBonusRateThisTurn: nextFireBonusRate,
      freeTransportUsedThisTurn: false,
      firedCitiesThisTurn: [],
      cities: workingCities,
      selectedCityId: nextSelected,
      lubuSpawned: nextAmbushSpawned,
      lubuDefeated:
        workingAmbushDefeated ||
        hasDefeatedAmbush(nextAmbushSpawned, workingCities, ambushFaction),
      lubuTargetFaction: nextAmbushTarget,
      imperialSealHolder: workingSealHolder,
      redHareHalberdHolder: workingRedHareHolder,
      taipingTomeHolder: workingTaipingHolder,
      guaranteedGreatFireFaction: workingGreatFireFaction,
      yellowTurbanDefeatedBy: workingYtDefeatedBy,
      pendingYellowTurbanSurrender: workingPendingYtSurrender,
      luzhiSurrenderGranted: workingLuzhiSurrenderGranted,
      absorbedTraits: workingAbsorbedTraits,
      conquestGrowthStacks: workingConquestStacks,
      sunceStreakThisTurn: 0,
      absorbedSunceApRecoveredThisTurn: false,
      sunceAutoEndTurnPending: false,
      isAiTurn: false,
      activeAiFaction: null,
      pendingEvent: finalOutcome ? null : pendingEvent,
      chronicle: [...turnStartLogs, ...prev.chronicle].slice(0, 30),
      stats: {
        ...prev.stats,
        peakTerritories: Math.max(prev.stats.peakTerritories, counts[playerFaction]),
      },
    }));
  }, [showBattleCutIn, spawnArrow, spawnBurst, triggerLordReaction, triggerLubuReaction, triggerShake]);

  // Sun Ce [강습] automatic immediate turn-end after failed attack or non-attack action
  useEffect(() => {
    if (
      !state.sunceAutoEndTurnPending ||
      state.phase !== 'playing' ||
      state.isAiTurn ||
      state.pendingEvent ||
      state.pendingRelics.length > 0
    ) {
      return;
    }
    const timer = window.setTimeout(() => {
      void handleEndTurn();
    }, 320);
    return () => window.clearTimeout(timer);
  }, [
    handleEndTurn,
    state.isAiTurn,
    state.pendingEvent,
    state.pendingRelics.length,
    state.phase,
    state.sunceAutoEndTurnPending,
  ]);

  const handleRequestEndTurn = useCallback(() => {
    const cur = stateRef.current;
    if (
      cur.phase !== 'playing' ||
      cur.isAiTurn ||
      cur.sunceAutoEndTurnPending ||
      cur.pendingEvent ||
      cur.pendingRelics.length > 0
    ) {
      return;
    }
    if (cur.ap > 0 && cur.playerFaction !== 'sunce') {
      sound.playClick();
      setShowEndTurnConfirm(true);
      return;
    }
    void handleEndTurn();
  }, [handleEndTurn]);

  const handleConfirmEndTurn = useCallback(() => {
    setShowEndTurnConfirm(false);
    void handleEndTurn();
  }, [handleEndTurn]);

  // Global keyboard shortcuts during gameplay & modals
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const cur = stateRef.current;

      if (e.key === 'Escape') {
        if (showUpdates) {
          setShowUpdates(false);
          return;
        }
        if (showCodex) {
          setShowCodex(false);
          return;
        }
        if (showEndTurnConfirm) {
          setShowEndTurnConfirm(false);
          return;
        }
        if (showHallOfFame) {
          setShowHallOfFame(false);
          return;
        }
        if (showRules) {
          setShowRules(false);
          return;
        }
        if (cur.pendingRelics.length > 0) {
          handleConfirmRelicModal();
          return;
        }
        if (cur.pendingEvent) {
          setState((prev) => ({ ...prev, pendingEvent: null }));
          return;
        }
        if (cur.commandMode !== 'idle') {
          setState((prev) => ({ ...prev, commandMode: 'idle' }));
        }
        return;
      }

      if (cur.phase !== 'playing') return;

      if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        toggleMute();
        return;
      }

      if (
        e.key === ' ' &&
        !cur.isAiTurn &&
        !cur.pendingEvent &&
        cur.pendingRelics.length === 0 &&
        !showRules &&
        !showHallOfFame &&
        !showCodex &&
        !showEndTurnConfirm &&
        !showUpdates
      ) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON' || tag === 'INPUT') return;
        e.preventDefault();
        handleRequestEndTurn();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleConfirmRelicModal,
    handleRequestEndTurn,
    showCodex,
    showEndTurnConfirm,
    showHallOfFame,
    showRules,
    showUpdates,
    toggleMute,
  ]);

  const currentScenario = useMemo(() => getScenarioConfig(state.scenarioId), [state.scenarioId]);
  const counts = useMemo(() => countTerritories(state.cities), [state.cities]);
  const playerTotalTroops = useMemo(
    () => countTotalTroops(state.cities, state.playerFaction),
    [state.cities, state.playerFaction]
  );
  const remainingFireUses = Math.max(0, state.maxFireUsesThisTurn - state.fireUsesThisTurn);
  const playerHasGreatFire = state.guaranteedGreatFireFaction === state.playerFaction;
  const fireRange = getFireDamageRange(
    state.fireBonusRateThisTurn,
    state.playerFaction,
    playerHasGreatFire
  );
  const fireDamageRangeText = playerHasGreatFire
    ? `${fireRange.maxPct}% 확정!`
    : `${fireRange.minPct}~${fireRange.maxPct}%`;
  const nextFireApCost = getFireApCost(
    state.playerFaction,
    state.fireUsesThisTurn,
    state.scenarioId,
    state.absorbedTraits
  );
  const southeastWindActive = state.maxFireUsesThisTurn > BASE_MAX_FIRE_USES;

  // Stage 1: Full-screen Splash Screen
  if (state.phase === 'splash') {
    const handleJumpToScenario = (targetScenario: ScenarioId) => {
      setShowUpdates(false);
      markUpdatesSeen();
      setUnreadUpdates(false);
      const cfg = getScenarioConfig(targetScenario);
      resetLordStatus(cfg.defaultFaction);
      setState(createInitialGameState(cfg.defaultFaction, 'lobby', targetScenario));
    };

    const handleEnterLobbyFromUpdates = () => {
      setShowUpdates(false);
      markUpdatesSeen();
      setUnreadUpdates(false);
      handleProceedFromSplash();
    };

    return (
      <>
        <SplashScreen
          onProceed={handleProceedFromSplash}
          hasUnreadUpdate={unreadUpdates}
          disableKeyboardProceed={showUpdates || showCodex}
          onOpenCodex={() => setShowCodex(true)}
          onOpenUpdates={() => {
            setShowUpdates(true);
            markUpdatesSeen();
            setUnreadUpdates(false);
          }}
        />
        {showUpdates && (
          <UpdatesModal
            onClose={() => setShowUpdates(false)}
            onJumpScenario={handleJumpToScenario}
            onEnterLobby={handleEnterLobbyFromUpdates}
          />
        )}
        {showCodex && <CodexModal onClose={() => setShowCodex(false)} />}
      </>
    );
  }

  // Stage 2: Expedition Lobby Screen
  if (state.phase === 'lobby') {
    const handleLobbyJumpScenario = (targetScenario: ScenarioId) => {
      setShowUpdates(false);
      markUpdatesSeen();
      setUnreadUpdates(false);
      handleSelectLobbyScenario(targetScenario);
    };

    return (
      <>
        <LobbyScreen
          selectedScenario={state.scenarioId}
          selectedFaction={state.playerFaction}
          onSelectScenario={handleSelectLobbyScenario}
          onSelectFaction={handleSelectLobbyFaction}
          onStart={handleStartGame}
          onBackToSplash={handleBackToSplash}
          hasUnreadUpdate={unreadUpdates}
          onOpenCodex={() => {
            sound.playClick();
            setShowCodex(true);
          }}
          onOpenUpdates={() => {
            sound.playClick();
            setShowUpdates(true);
            markUpdatesSeen();
            setUnreadUpdates(false);
          }}
          onOpenHallOfFame={() => {
            sound.playClick();
            setShowHallOfFame(true);
          }}
        />
        {showUpdates && (
          <UpdatesModal
            onClose={() => setShowUpdates(false)}
            onJumpScenario={handleLobbyJumpScenario}
            onEnterLobby={() => setShowUpdates(false)}
          />
        )}
        {showCodex && <CodexModal onClose={() => setShowCodex(false)} />}
        {showHallOfFame && (
          <HallOfFameModal
            recentEntry={recentHofEntry}
            onClose={() => setShowHallOfFame(false)}
          />
        )}
      </>
    );
  }

  // Stage 3: Battlefield
  const selectedCity = state.selectedCityId ? state.cities[state.selectedCityId] : null;
  const ambushFaction = currentScenario.ambushFaction;

  return (
    <div className="min-h-[100dvh] w-full hanji-surface flex flex-col">
      {/* Compact Game Top HUD Bar */}
      <header className="w-full bg-[#241e18] text-[#f5ecd8] px-3 py-2 sm:px-5">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-x-2 gap-y-1.5 sm:flex-nowrap sm:gap-3">
          {/* Brand + Scenario Tag */}
          <button
            type="button"
            onClick={handleReturnLobby}
            className="order-1 flex min-w-0 items-center gap-1.5 text-left hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5ecd8] sm:gap-2"
          >
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] bg-[#9e2a22] font-display text-sm font-black text-[#faf3e3]">
              統
            </span>
            <span className="font-display text-base font-bold tracking-tight whitespace-nowrap sm:text-lg">
              딸깍 삼국지
            </span>
            <span
              data-testid="hud-scenario-name"
              className="hidden rounded border border-[#5d4f3d] bg-[#332a21] px-2 py-0.5 text-[11px] font-semibold text-[#e6d5b2] md:inline whitespace-nowrap"
            >
              {currentScenario.name}
            </span>
            <span className="inline rounded border border-[#5d4f3d] bg-[#332a21] px-1.5 py-0.5 text-[10px] font-semibold text-[#e6d5b2] md:hidden whitespace-nowrap">
              {currentScenario.filterLabel}
            </span>
          </button>

          {/* Live Turn & AP Seals — full second row on mobile, inline next to brand on desktop */}
          <div className="order-3 flex w-full flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:order-2 sm:mr-auto sm:w-auto sm:gap-x-3 sm:text-sm">
            <span
              data-testid="hud-turn"
              className="tabular-nums font-display font-bold text-[#f0d58c] whitespace-nowrap"
            >
              제 {state.turn}턴
            </span>
            <span aria-hidden="true" className="text-[#786a56]">
              ·
            </span>
            <span
              data-testid="hud-player-territory"
              className="tabular-nums font-medium text-[#e4d8c0] whitespace-nowrap"
            >
              {getScenarioFactionShortLabel(state.playerFaction, state.scenarioId)}{' '}
              {counts[state.playerFaction]}/15
            </span>
            <span aria-hidden="true" className="text-[#786a56]">
              ·
            </span>

            {/* Action Point (AP) Visual Seal Pips (highlighted during Grand Offensive, Wolf-Glance 3 AP, or Victory +1 AP) */}
            {(() => {
              const apBoosted =
                state.victoryApBonusActive ||
                state.grandOffensiveActive ||
                state.wolfGlanceActive;
              const boostTags: string[] = [];
              if (state.grandOffensiveActive) boostTags.push('총공세');
              if (state.wolfGlanceActive) boostTags.push('낭고 대공세');
              if (state.victoryApBonusActive) boostTags.push('승전 +1');
              return (
                <div
                  className={`flex items-center gap-1.5 whitespace-nowrap ${
                    state.grandOffensiveActive || state.wolfGlanceActive
                      ? 'rounded-md border border-[#f59e0b] bg-gradient-to-r from-[#591c1c] to-[#4a3210] px-2 py-0.5 shadow-[0_0_8px_rgba(245,158,11,0.32)]'
                      : state.victoryApBonusActive
                        ? 'rounded-md border border-[#e3b94f] bg-[#3f3116] px-2 py-0.5 shadow-[0_0_8px_rgba(227,185,79,0.28)]'
                        : ''
                  }`}
                  aria-label={`남은 행동력 ${state.ap}/${state.turnMaxAp}${boostTags.length ? ` (${boostTags.join(' · ')})` : ''}`}
                  data-testid="hud-ap"
                  data-victory-bonus={state.victoryApBonusActive ? 'true' : 'false'}
                  data-grand-offensive={state.grandOffensiveActive ? 'true' : 'false'}
                  data-wolf-glance={state.wolfGlanceActive ? 'true' : 'false'}
                >
                  <span
                    className={`text-[11px] ${
                      apBoosted ? 'font-bold text-[#fde68a]' : 'text-[#cbbca3]'
                    }`}
                  >
                    행동력
                  </span>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: Math.max(state.turnMaxAp, state.ap) }).map((_, idx) => {
                      const filled = idx < state.ap;
                      return (
                        <span
                          key={idx}
                          className={`inline-block h-3.5 w-3.5 rounded-[3px] border transition-colors ${
                            filled
                              ? 'border-[#f7e09e] bg-[#d4a017]'
                              : 'border-[#6b5e4c] bg-transparent'
                          }`}
                          aria-hidden="true"
                        />
                      );
                    })}
                  </div>
                  <span
                    className={`tabular-nums font-bold ${
                      apBoosted ? 'text-[#fef08a]' : 'text-[#faf3e3]'
                    }`}
                  >
                    {state.ap}/{state.turnMaxAp}
                  </span>
                  {boostTags.length > 0 && (
                    <span className="text-[11px] font-bold text-[#fde68a] whitespace-nowrap">
                      · {boostTags.join(' · ')}
                    </span>
                  )}
                </div>
              );
            })()}
          </div>

          {/* Right: Codex + Hall of Fame + Compact Utility Icon Buttons */}
          <div className="order-2 flex shrink-0 items-center gap-1.5 sm:order-3">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setShowCodex(true);
              }}
              aria-label="삼국 도감 보기"
              title="삼국 도감"
              data-testid="hud-codex"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-[#7c6536] bg-[#31281d] px-2.5 text-xs font-bold text-[#f3dca2] transition-colors hover:bg-[#433627] whitespace-nowrap"
            >
              <BookMarked className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">삼국 도감</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setShowHallOfFame(true);
              }}
              aria-label="명예의 전당 보기"
              title="명예의 전당"
              data-testid="hud-hall-of-fame"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-[#7c6536] bg-[#3b3022] px-2.5 text-xs font-bold text-[#f3dca2] transition-colors hover:bg-[#4d3f2c] whitespace-nowrap"
            >
              <Trophy className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">명예의 전당</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setShowRules(true);
              }}
              aria-label="병법서 보기"
              title="병법서"
              className="flex h-9 w-9 items-center justify-center rounded-md border border-[#4a3f32] bg-[#312921] text-[#e8dcc4] transition-colors hover:bg-[#3f352b]"
            >
              <BookOpen className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? '효과음 켜기' : '효과음 음소거'}
              aria-pressed={muted}
              title={muted ? '음소거 해제 (M)' : '음소거 (M)'}
              data-testid="btn-mute"
              className="flex h-9 w-9 items-center justify-center rounded-md border border-[#4a3f32] bg-[#312921] text-[#e8dcc4] transition-colors hover:bg-[#3f352b]"
            >
              {muted ? <VolumeX className="h-4 w-4 text-[#e07a6f]" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={handleRestartSameFaction}
              aria-label="게임 다시 시작"
              title="다시 시작"
              className="flex h-9 w-9 items-center justify-center rounded-md border border-[#4a3f32] bg-[#312921] text-[#e8dcc4] transition-colors hover:bg-[#3f352b]"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Independent Faction Legend Bar — Strictly OUTSIDE & ABOVE the SVG map */}
      <LegendBar
        scenarioId={state.scenarioId}
        counts={counts}
        luoyang={state.cities.luoyang}
        lubuSpawned={state.lubuSpawned}
        playerFaction={state.playerFaction}
        imperialSealHolder={state.imperialSealHolder}
        redHareHalberdHolder={state.redHareHalberdHolder}
        taipingTomeHolder={state.taipingTomeHolder}
        guaranteedGreatFireFaction={state.guaranteedGreatFireFaction}
        absorbedTraits={state.absorbedTraits}
      />

      {/* Slim Lord Portrait & Speech Bubble Bar (+ Active Ambush Alert Badge) — Outside SVG map */}
      <LordStatusBar
        scenarioId={state.scenarioId}
        playerFaction={state.playerFaction}
        lordEmotion={lordEmotion}
        lordLine={lordLine}
        lubuAlive={state.lubuSpawned && counts[ambushFaction] > 0}
        lubuCityCount={counts[ambushFaction]}
        lubuEmotion={lubuEmotion}
        ambushFaction={ambushFaction}
        ambushStatusLabel={currentScenario.ambushStatusLabel}
        fireApCost={nextFireApCost}
        southeastWindActive={southeastWindActive}
        remainingFireUses={remainingFireUses}
        fireDamageRangeText={fireDamageRangeText}
        freeTransportUsedThisTurn={state.freeTransportUsedThisTurn}
        imperialSealHolder={state.imperialSealHolder}
        redHareHalberdHolder={state.redHareHalberdHolder}
        taipingTomeHolder={state.taipingTomeHolder}
        guaranteedGreatFireFaction={state.guaranteedGreatFireFaction}
        absorbedTraits={state.absorbedTraits}
        conquestGrowthStacks={state.conquestGrowthStacks}
        sunceStreakThisTurn={state.sunceStreakThisTurn}
        absorbedSunceApRecoveredThisTurn={state.absorbedSunceApRecoveredThisTurn}
        wolfGlanceActive={state.wolfGlanceActive}
        unbrokenDefenseStreak={state.unbrokenDefenseStreak}
      />

      {/* Main Playfield */}
      <main className="mx-auto grid w-full max-w-[1400px] flex-1 grid-cols-1 items-start gap-2.5 px-1 py-1.5 pb-8 sm:gap-4 sm:px-5 sm:py-3 lg:grid-cols-[minmax(0,1fr)_336px] lg:gap-5 lg:py-4">
        <div className="relative w-full pb-0.5 sm:pb-3 lg:pb-0">
          {battleCutIn && (
            <BattleCutIn
              key={battleCutIn.id}
              scenarioId={state.scenarioId}
              cutIn={battleCutIn}
              onDismiss={dismissBattleCutIn}
            />
          )}
          <StrategyMap
            scenarioId={state.scenarioId}
            cities={state.cities}
            playerFaction={state.playerFaction}
            ap={state.ap}
            freeTransportUsedThisTurn={state.freeTransportUsedThisTurn}
            firedCitiesThisTurn={state.firedCitiesThisTurn}
            imperialSealHolder={state.imperialSealHolder}
            redHareHalberdHolder={state.redHareHalberdHolder}
            guaranteedGreatFireFaction={state.guaranteedGreatFireFaction}
            absorbedTraits={state.absorbedTraits}
            conquestGrowthStacks={state.conquestGrowthStacks}
            selectedCityId={state.selectedCityId}
            commandMode={state.commandMode}
            marchRatio={state.marchRatio}
            marchArrows={marchArrows}
            cityBursts={cityBursts}
            shakeMap={shakeMap}
            onSelectCity={handleSelectCity}
          />
        </div>

        <div className="px-1.5 sm:px-0">
          <CommandPanel
            scenarioId={state.scenarioId}
            selectedCity={selectedCity}
            cities={state.cities}
            playerFaction={state.playerFaction}
            ap={state.ap}
            commandMode={state.commandMode}
            marchRatio={state.marchRatio}
            fireUsesThisTurn={state.fireUsesThisTurn}
            maxFireUsesThisTurn={state.maxFireUsesThisTurn}
            fireBonusRateThisTurn={state.fireBonusRateThisTurn}
            freeTransportUsedThisTurn={state.freeTransportUsedThisTurn}
            imperialSealHolder={state.imperialSealHolder}
            redHareHalberdHolder={state.redHareHalberdHolder}
            taipingTomeHolder={state.taipingTomeHolder}
            guaranteedGreatFireFaction={state.guaranteedGreatFireFaction}
            absorbedTraits={state.absorbedTraits}
            conquestGrowthStacks={state.conquestGrowthStacks}
            sunceStreakThisTurn={state.sunceStreakThisTurn}
            absorbedSunceApRecoveredThisTurn={state.absorbedSunceApRecoveredThisTurn}
            isAiTurn={state.isAiTurn || state.sunceAutoEndTurnPending}
            activeAiFaction={state.activeAiFaction}
            chronicle={state.chronicle}
            onRecruit={handleRecruit}
            onToggleMarchMode={handleToggleMarchMode}
            onToggleFireMode={handleToggleFireMode}
            onChangeMarchRatio={handleChangeMarchRatio}
            onCancelMode={handleCancelMode}
            onEndTurn={handleRequestEndTurn}
          />
        </div>
      </main>

      {/* Remaining AP End-Turn Confirmation Modal */}
      {showEndTurnConfirm && (
        <EndTurnConfirmModal
          remainingAp={state.ap}
          onCancel={() => {
            sound.playClick();
            setShowEndTurnConfirm(false);
          }}
          onConfirm={handleConfirmEndTurn}
        />
      )}

      {/* Spoils of War & Warlord Legacy Acquisition Modal */}
      {state.pendingRelics.length > 0 && (
        <RelicAcquireModal
          relicIds={state.pendingRelics as RelicId[]}
          scenarioId={state.scenarioId}
          isUnificationPending={state.phase === 'victory'}
          onConfirm={handleConfirmRelicModal}
        />
      )}

      {/* Event Modal (3-Turn Events & Scenario Ambush Warning) */}
      {state.pendingEvent && state.pendingRelics.length === 0 && (
        <EventModal
          event={state.pendingEvent}
          onClose={() => setState((prev) => ({ ...prev, pendingEvent: null }))}
        />
      )}

      {/* Victory / Defeat Settlement Modal (deferred until RelicAcquireModal is confirmed) */}
      {(state.phase === 'victory' || state.phase === 'defeat') &&
        state.pendingRelics.length === 0 && (
          <SettlementModal
            scenarioId={state.scenarioId}
            outcome={state.phase}
            turn={state.turn}
            playerFaction={state.playerFaction}
            defeatedByFaction={state.defeatedByFaction}
            totalTroops={playerTotalTroops}
            lubuSpawned={state.lubuSpawned}
            lubuDefeated={state.lubuDefeated}
            stats={state.stats}
            acquiredRelics={matchAcquiredRelics}
            citiesLost={playerCitiesLost}
            hasRegisteredHof={hasRegisteredHof}
            onRegisteredHof={(entry) => {
              setHasRegisteredHof(true);
              setRecentHofEntry(entry);
            }}
            onOpenHallOfFame={() => setShowHallOfFame(true)}
            onRestart={handleRestartSameFaction}
            onReturnLobby={handleReturnLobby}
          />
        )}

      {/* Three Kingdoms Codex Modal */}
      {showCodex && <CodexModal onClose={() => setShowCodex(false)} />}

      {/* Hall of Fame Modal */}
      {showHallOfFame && (
        <HallOfFameModal
          recentEntry={recentHofEntry}
          onClose={() => setShowHallOfFame(false)}
        />
      )}

      {/* Rules Reference Modal */}
      {showRules && (
        <RulesModal
          scenarioId={state.scenarioId}
          onClose={() => setShowRules(false)}
        />
      )}
    </div>
  );
}
