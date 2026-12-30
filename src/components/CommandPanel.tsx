import { Flame, Shield, Swords, Users } from 'lucide-react';
import {
  AUTO_RECRUIT_CITY_CAP,
  getScenarioFactionColor,
  getScenarioFactionLabel,
  getScenarioFactionStats,
} from '../game/data';
import {
  canUseFireAttack,
  canUseFreeTransport,
  getAttackLossReduction,
  getFireApCost,
  getFireDamageRange,
  getMinGarrisonTroops,
  getRecruitAmount,
  getSendTroops,
  getSunceAttackBonus,
  getTigerDefenseMilitia,
  getTigerMilitiaFloor,
  hasAbsorbedTrait,
} from '../game/engine';
import {
  RELIC_DEFINITIONS,
  isMajorLegacyFactionId,
  type MajorLegacyFactionId,
} from '../game/relics';
import { getScenarioConfig } from '../game/scenarios';
import type {
  ChronicleEntry,
  CityId,
  CityState,
  CommandMode,
  FactionId,
  MarchRatio,
  PlayableFactionId,
  ScenarioId,
} from '../game/types';

interface CommandPanelProps {
  scenarioId: ScenarioId;
  selectedCity: CityState | null;
  cities: Record<CityId, CityState>;
  playerFaction: PlayableFactionId;
  ap: number;
  commandMode: CommandMode;
  marchRatio: MarchRatio;
  fireUsesThisTurn: number;
  maxFireUsesThisTurn: number;
  fireBonusRateThisTurn: number;
  freeTransportUsedThisTurn: boolean;
  imperialSealHolder?: FactionId | null;
  redHareHalberdHolder?: FactionId | null;
  taipingTomeHolder?: FactionId | null;
  guaranteedGreatFireFaction?: FactionId | null;
  absorbedTraits?: Record<string, string[]>;
  conquestGrowthStacks?: Record<string, number>;
  sunceStreakThisTurn?: number;
  absorbedSunceApRecoveredThisTurn?: boolean;
  isAiTurn: boolean;
  activeAiFaction: FactionId | null;
  chronicle: ChronicleEntry[];
  onRecruit: () => void;
  onToggleMarchMode: () => void;
  onToggleFireMode: () => void;
  onChangeMarchRatio: (ratio: MarchRatio) => void;
  onCancelMode: () => void;
  onEndTurn: () => void;
}

const RATIO_OPTIONS: Array<{ value: MarchRatio; label: string }> = [
  { value: 0.5, label: '50%' },
  { value: 0.8, label: '80%' },
  { value: 0.95, label: '총공격 95%' },
];

export function CommandPanel({
  scenarioId,
  selectedCity,
  cities,
  playerFaction,
  ap,
  commandMode,
  marchRatio,
  fireUsesThisTurn,
  maxFireUsesThisTurn,
  fireBonusRateThisTurn,
  freeTransportUsedThisTurn,
  imperialSealHolder = null,
  redHareHalberdHolder = null,
  taipingTomeHolder = null,
  guaranteedGreatFireFaction = null,
  absorbedTraits = {},
  conquestGrowthStacks = {},
  sunceStreakThisTurn = 0,
  absorbedSunceApRecoveredThisTurn = false,
  isAiTurn,
  activeAiFaction,
  chronicle,
  onRecruit,
  onToggleMarchMode,
  onToggleFireMode,
  onChangeMarchRatio,
  onCancelMode,
  onEndTurn,
}: CommandPanelProps) {
  const scenario = getScenarioConfig(scenarioId);
  const isMultiCapital = scenario.capitalCityIds.length > 1;
  const isSelectedCapital = selectedCity
    ? scenario.capitalCityIds.includes(selectedCity.id)
    : false;
  const selectedHasImperialSeal = Boolean(
    selectedCity && imperialSealHolder && selectedCity.owner === imperialSealHolder
  );
  const selectedHasRedHare = Boolean(
    selectedCity && redHareHalberdHolder && selectedCity.owner === redHareHalberdHolder
  );
  const selectedHasTaipingTome = Boolean(
    selectedCity && taipingTomeHolder && selectedCity.owner === taipingTomeHolder
  );
  const selectedHasGreatFire = Boolean(
    selectedCity && guaranteedGreatFireFaction && selectedCity.owner === guaranteedGreatFireFaction
  );
  const selectedAbsorbedList: MajorLegacyFactionId[] =
    selectedCity && scenarioId !== 'if_chaos'
      ? (absorbedTraits[selectedCity.owner] ?? []).filter(isMajorLegacyFactionId)
      : [];
  const selectedMilitiaFloor = selectedCity
    ? getTigerMilitiaFloor(selectedCity.owner, scenarioId, absorbedTraits)
    : 0;
  const selectedDefenseMilitia = selectedCity
    ? getTigerDefenseMilitia(selectedCity, scenarioId, absorbedTraits)
    : 0;
  const selectedHasAbsorbedTiger = Boolean(
    selectedCity && hasAbsorbedTrait(selectedCity.owner, 'sunjian', scenarioId, absorbedTraits)
  );
  const selectedHasAbsorbedNoble = Boolean(
    selectedCity && hasAbsorbedTrait(selectedCity.owner, 'yuanshao', scenarioId, absorbedTraits)
  );
  const selectedHasNobleClan = Boolean(
    selectedCity && (selectedCity.owner === 'yuanshao' || selectedHasAbsorbedNoble)
  );
  const isSunCePlayer = playerFaction === 'sunce';
  const isSunCeComboActive = isSunCePlayer && sunceStreakThisTurn > 0;
  const selectedHasAbsorbedSunce = Boolean(
    selectedCity && hasAbsorbedTrait(selectedCity.owner, 'sunce', scenarioId, absorbedTraits)
  );
  const selectedSunceBonusPct = selectedCity
    ? Math.round(
        getSunceAttackBonus(
          selectedCity.owner,
          scenarioId,
          absorbedTraits,
          conquestGrowthStacks
        ) * 100
      )
    : 0;
  const playerAttackLossRedPct = Math.round(
    getAttackLossReduction(playerFaction, scenarioId, absorbedTraits) * 100
  );
  const adjacentEnemyMilitiaFloor =
    selectedCity && selectedCity.owner === playerFaction
      ? selectedCity.adjacent.reduce((maxFlr, adjId) => {
          const adjCity = cities[adjId];
          if (adjCity.owner === playerFaction) return maxFlr;
          const m = getTigerDefenseMilitia(adjCity, scenarioId, absorbedTraits);
          if (m <= 0) return maxFlr;
          return Math.max(maxFlr, getTigerMilitiaFloor(adjCity.owner, scenarioId, absorbedTraits));
        }, 0)
      : 0;
  const playerHasGreatFire = guaranteedGreatFireFaction === playerFaction;
  const capitalDefensePct = Math.round(scenario.capitalDefenseBonus * 100);
  const isPlayerCity = selectedCity?.owner === playerFaction;
  const canAct = !isAiTurn && ap > 0 && isPlayerCity;
  const recruitGain = getRecruitAmount(playerFaction, scenarioId, {
    taipingTomeHolder,
    absorbedTraits,
  });
  const minGarrison = getMinGarrisonTroops(playerFaction, scenarioId, absorbedTraits);

  const sendPreview =
    selectedCity && isPlayerCity
      ? getSendTroops(selectedCity.troops, marchRatio, playerFaction, scenarioId, absorbedTraits)
      : 0;
  const freeTransportReady = canUseFreeTransport(
    playerFaction,
    freeTransportUsedThisTurn,
    cities,
    selectedCity?.id ?? null,
    scenarioId,
    absorbedTraits
  );
  const canMarch =
    !isAiTurn &&
    isPlayerCity &&
    (selectedCity?.troops ?? 0) > minGarrison &&
    (ap > 0 || freeTransportReady);

  const hasAdjacentEnemy =
    selectedCity && isPlayerCity
      ? selectedCity.adjacent.some((adjId) => cities[adjId].owner !== playerFaction)
      : false;
  const fireCost = getFireApCost(playerFaction, fireUsesThisTurn, scenarioId, absorbedTraits);
  const remainingFireUses = Math.max(0, maxFireUsesThisTurn - fireUsesThisTurn);
  const fireRange = getFireDamageRange(fireBonusRateThisTurn, playerFaction, playerHasGreatFire);
  const fireRangeText = playerHasGreatFire
    ? `-${fireRange.maxPct}% 확정!`
    : `-${fireRange.minPct}~${fireRange.maxPct}%`;
  const isFreeFireAvailable = remainingFireUses > 0 && fireCost === 0;
  const canFire =
    !isAiTurn &&
    isPlayerCity &&
    hasAdjacentEnemy &&
    canUseFireAttack(
      playerFaction,
      ap,
      fireUsesThisTurn,
      maxFireUsesThisTurn,
      scenarioId,
      absorbedTraits
    );

  const selectedPalette = selectedCity
    ? getScenarioFactionColor(selectedCity.owner, scenarioId)
    : null;
  const selectedStats = selectedCity
    ? getScenarioFactionStats(selectedCity.owner, scenarioId)
    : null;

  const sunCeRecruitEndsTurn = isSunCePlayer && (isSunCeComboActive || ap <= 1);
  const sunCeTransportCost = freeTransportReady ? 0 : 1;
  const sunCeTransportEndsTurn =
    isSunCePlayer && (isSunCeComboActive || (ap > 0 && ap - sunCeTransportCost <= 0));
  const sunCeFireEndsTurn =
    isSunCePlayer && (isSunCeComboActive || (ap > 0 && ap - fireCost <= 0));

  const marchExtraHints: string[] = [];
  if (playerAttackLossRedPct > 0 && ap > 0) {
    marchExtraHints.push(`공격 손실 ${playerAttackLossRedPct}% 경감`);
  }
  if (adjacentEnemyMilitiaFloor > 0 && ap > 0) {
    marchExtraHints.push(`적 용병 방어 ${adjacentEnemyMilitiaFloor} 보장`);
  }
  const marchExtraSuffix = marchExtraHints.length > 0 ? ` · ${marchExtraHints.join(' · ')}` : '';

  return (
    <aside
      aria-label="군사 명령 및 전황"
      className="flex w-full flex-col gap-3 rounded-lg border border-[#c6b391] bg-[#faf4e6] p-4 shadow-sm"
    >
      {/* Selected City Header */}
      <div className="border-b border-[#dfd1b5] pb-3">
        {selectedCity && selectedPalette && selectedStats ? (
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="inline-block h-3.5 w-3.5 shrink-0 rounded-[3px] border"
                  style={{
                    background: selectedPalette.isImperialGold
                      ? 'linear-gradient(135deg, #fef08a 0%, #d97706 48%, #78350f 100%)'
                      : selectedPalette.color,
                    borderColor: selectedPalette.isImperialGold
                      ? '#991b1b'
                      : 'rgba(0, 0, 0, 0.25)',
                  }}
                  aria-hidden="true"
                />
                <h2
                  data-testid="selected-city-name"
                  className="font-display text-lg font-bold text-[#1f1a14] truncate"
                >
                  {selectedCity.name}
                  {isSelectedCapital ? (isMultiCapital ? ' (수도)' : ' (황성)') : ''}
                </h2>
              </div>
              <span className="tabular-nums font-display text-xl font-black text-[#231f1a] whitespace-nowrap">
                {selectedCity.troops}
                <span className="ml-0.5 text-xs font-sans font-medium text-[#6b5d4a]">명</span>
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#635542]">
              <span data-testid="selected-city-owner">
                {getScenarioFactionLabel(selectedCity.owner, scenarioId)}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                [{selectedStats.traitName}] {selectedStats.traitSummary}
              </span>
            </div>
            {isSelectedCapital && (
              <p
                data-testid="selected-city-capital-perk"
                className="mt-1.5 text-xs font-semibold text-[#8c6509]"
              >
                {isMultiCapital
                  ? `삼국 수도 특전: 매 턴 +${scenario.capitalSupplyPerTurn} 병력 · ${selectedCity.name} 수성 방어력 +${capitalDefensePct}%`
                  : `황성 특전: 매 턴 +${scenario.capitalSupplyPerTurn} 병력 · 낙양 수성 방어력 +${capitalDefensePct}%`}
              </p>
            )}
            {selectedHasImperialSeal && (
              <p
                data-testid="selected-city-seal-perk"
                className="mt-1.5 rounded border border-[#d6b254] bg-[#fbf0cc] px-2 py-1 text-xs font-bold text-[#6e4c05]"
              >
                👑 [옥새] 보유: 성지 방어력 +10% · 매 턴 본진 병력 +12 자동 충원
              </p>
            )}
            {selectedHasRedHare && (
              <p
                data-testid="selected-city-halberd-perk"
                className="mt-1.5 rounded border border-[#c85a4a] bg-[#fae8e2] px-2 py-1 text-xs font-bold text-[#7d1810]"
              >
                🐎 [적토·화극] 보유: 모든 공격 전투력 +15% 영구 보너스
              </p>
            )}
            {selectedHasTaipingTome && (
              <p
                data-testid="selected-city-tome-perk"
                className="mt-1.5 rounded border border-[#c79a26] bg-[#fef3c7] px-2 py-1 text-xs font-bold text-[#713f12]"
              >
                📜 [태평요술서] 보유: 기본 징병 페널티(100% 미만) 완전 해소
              </p>
            )}
            {selectedHasGreatFire && (
              <p
                data-testid="selected-city-greatfire-perk"
                className="mt-1.5 rounded border border-[#d96b27] bg-[#fdebd8] px-2 py-1 text-xs font-bold text-[#9a230b]"
              >
                🔥 [등갑·대화계] 체득: 성지 방어력 +15% · 모든 화공 100% 대화재 발동
              </p>
            )}
            {selectedAbsorbedList.length > 0 && (
              <p
                data-testid="selected-city-absorbed-perks"
                className="mt-1.5 rounded border border-[#c4a15a] bg-[#fdf3d7] px-2 py-1 text-xs font-bold text-[#5c3d08] break-keep"
              >
                🏆 계승 유산:{' '}
                {selectedAbsorbedList
                  .map((tid) => RELIC_DEFINITIONS[tid].shortBadge)
                  .join(' · ')}
              </p>
            )}
            {selectedDefenseMilitia > 0 && (
              <p
                data-testid="selected-city-tiger-relief"
                className="mt-1.5 rounded border border-[#c84b31]/55 bg-[#fbe8e3] px-2 py-1 text-xs font-bold text-[#8b301d] break-keep"
              >
                🛡️ {selectedHasAbsorbedTiger ? '[+맹호]' : '[맹호]'} 용병 방어 {selectedMilitiaFloor} 보장
                (실병력 {selectedCity.troops} + 수비 용병 {selectedDefenseMilitia})
              </p>
            )}
            {selectedHasNobleClan && selectedCity.troops >= AUTO_RECRUIT_CITY_CAP && (
              <p
                data-testid="selected-city-noble-cap"
                className="mt-1.5 rounded border border-[#137a63]/55 bg-[#e1f2ee] px-2 py-1 text-xs font-bold text-[#0c5242] break-keep"
              >
                🏛️ {selectedHasAbsorbedNoble ? '[+명문]' : '[명문]'} 자동 충원 최대 {AUTO_RECRUIT_CITY_CAP}명
                도달 (수동 징병·수송 가능)
              </p>
            )}
            {(selectedCity.owner === 'sunce' || selectedHasAbsorbedSunce) && (
              <p
                data-testid="selected-city-sunce-growth"
                className="mt-1.5 rounded border border-[#d94826]/55 bg-[#fde8e2] px-2 py-1 text-xs font-bold text-[#942d15] break-keep"
              >
                {selectedCity.owner === 'sunce'
                  ? `⚡ [강습] 정복 성장: 공격력 +${selectedSunceBonusPct}% / +28%${
                      isPlayerCity && sunceStreakThisTurn > 0
                        ? ` · 강습 ${sunceStreakThisTurn}연격 중(실패·비공격 시 턴 종료)`
                        : ' · 기본 행동력 2 · 함락 시 무한 연격'
                    }`
                  : `⚡ [+강습] 정복 성장: 공격력 +${selectedSunceBonusPct}% / +14%${
                      isPlayerCity
                        ? absorbedSunceApRecoveredThisTurn
                          ? ' · 첫 함락 +1 AP 완료'
                          : ' · 첫 함락 시 +1 AP 회복'
                        : ''
                    }`}
              </p>
            )}
            {selectedCity.owner === 'luzhi' && (
              <p
                data-testid="selected-city-luzhi-perk"
                className="mt-1.5 rounded border border-[#b45309] bg-gradient-to-r from-[#fef3c7] to-[#fde68a] px-2 py-1 text-xs font-bold text-[#78350f] break-keep"
              >
                🛡️ [한실금군] 일반 화공 피해 50% 반감 · [등갑·대화계]로 관통 가능 · 토벌 시 전 성지 +15 귀순
              </p>
            )}
            {selectedCity.owner === 'neutral' && (
              <p
                data-testid="selected-city-neutral-pioneer"
                className="mt-1.5 inline-flex items-center rounded border border-[#cbb487] bg-[#f4e8ce] px-2 py-1 text-xs font-bold text-[#5e3f10] break-keep"
              >
                🚩 중립 지역 성지 · 점령 시 개척 보급 +10
              </p>
            )}
            {!isPlayerCity && (
              <p className="mt-1.5 text-xs text-[#7c5c32] break-keep">
                {selectedCity.owner === 'neutral'
                  ? '아군 성지를 선택한 뒤 출진이나 화공으로 공략하세요.'
                  : '적 성지입니다. 아군 성지를 선택한 뒤 출진이나 화공을 실행하세요.'}
              </p>
            )}
          </div>
        ) : (
          <p className="text-sm text-[#635542]">지도에서 아군 성지를 선택하세요.</p>
        )}
      </div>

      {/* Contextual Target Selection Guidance */}
      {commandMode !== 'idle' && selectedCity && (
        <div className="flex items-center justify-between gap-2 rounded-md border border-[#c99b49] bg-[#f7ecd2] px-3 py-2 text-xs text-[#4a3610]">
          <span className="font-medium break-keep">
            {commandMode === 'march'
              ? isSunCeComboActive
                ? `지도에서 강습 연격 출진(함락 시 AP 유지 · 실패 시 턴 종료) 또는 아군 수송(실행 후 턴 종료)할 인접 성지를 선택하세요 (${sendPreview}명 파병${marchExtraSuffix})`
                : isSunCePlayer
                  ? `지도에서 강습 출진(함락 시 AP 유지 무한 연격 · 실패 시 1 AP) 또는 아군 수송(${sunCeTransportCost} AP${sunCeTransportEndsTurn ? ' · 실행 후 턴 종료' : ''})할 인접 성지를 선택하세요 (${sendPreview}명 파병${marchExtraSuffix})`
                  : ap === 0 && freeTransportReady
                    ? `지도에서 무료 수송(0 AP)할 인접 아군 성지를 선택하세요 (${sendPreview}명 수송)`
                    : freeTransportReady
                      ? `지도에서 출진(1 AP) 또는 무료 수송(0 AP)할 인접 성지를 선택하세요 (${sendPreview}명 파병${marchExtraSuffix})`
                      : `지도에서 출진·수송할 인접 성지를 선택하세요 (${sendPreview}명 파병${marchExtraSuffix})`
              : `지도에서 화공을 펼칠 인접 적 성지를 선택하세요 (${fireCost} AP · ${fireRangeText}${
                  maxFireUsesThisTurn > 1 ? ` · ${remainingFireUses}회 남음` : ''
                }${sunCeFireEndsTurn ? ' · 실행 후 턴 종료' : ''})`}
          </span>
          <button
            type="button"
            onClick={onCancelMode}
            className="shrink-0 font-semibold text-[#8a2e22] underline underline-offset-2 hover:text-[#631c13]"
          >
            취소
          </button>
        </div>
      )}

      {/* 3 Primary Tactical Commands */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={onRecruit}
          disabled={!canAct}
          data-testid="cmd-recruit"
          title={
            isSunCeComboActive
              ? '강습 연격 중: 징병 실행 후 연격 해제 및 즉시 턴 종료'
              : sunCeRecruitEndsTurn
                ? '마지막 행동력 1 소모 · 실행 후 턴 종료'
                : undefined
          }
          className="flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-md border border-[#bda884] bg-[#f3ead6] px-2 py-2 text-center transition-colors hover:bg-[#e8dcc2] disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#231f1a]"
        >
          <Users className="h-4 w-4 text-[#2e7d4f]" aria-hidden="true" />
          <span className="text-xs font-bold text-[#1f1a14] whitespace-nowrap">징병</span>
          <span className="tabular-nums text-[10.5px] font-medium text-[#5c4f3d] whitespace-nowrap">
            {sunCeRecruitEndsTurn ? `+${recruitGain} · 실행 후 턴종료` : `+${recruitGain} · 1AP`}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleMarchMode}
          disabled={!canMarch}
          aria-pressed={commandMode === 'march'}
          data-testid="cmd-march"
          title={
            isSunCeComboActive
              ? '강습 연격 중: 성지 함락 시 행동력 유지 무한 연격 · 공격 실패 또는 아군 수송 실행 후 즉시 턴 종료'
              : isSunCePlayer
                ? '성지 함락 시 행동력 유지 무한 연격 · 연격 발동 전 실패 또는 수송 시 1 AP 소모'
                : undefined
          }
          className={`flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-md border px-1.5 py-2 text-center transition-colors disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#231f1a] ${
            commandMode === 'march'
              ? 'border-[#255a8a] bg-[#255a8a] text-white'
              : freeTransportReady && canMarch
                ? 'border-[#1e7a53] bg-[#eaf5ef] text-[#1f1a14] hover:bg-[#dceee4]'
                : 'border-[#bda884] bg-[#f3ead6] text-[#1f1a14] hover:bg-[#e8dcc2]'
          }`}
        >
          <Swords
            className={`h-4 w-4 ${
              commandMode === 'march'
                ? 'text-white'
                : freeTransportReady && canMarch
                  ? 'text-[#1e7a53]'
                  : 'text-[#255a8a]'
            }`}
            aria-hidden="true"
          />
          <span className="text-xs font-bold whitespace-nowrap">
            {ap === 0 && freeTransportReady ? '수송' : '출진/수송'}
          </span>
          <span
            data-testid="cmd-march-meta"
            className={`tabular-nums text-[10.5px] font-medium leading-tight whitespace-nowrap ${
              commandMode === 'march'
                ? 'text-white/95'
                : freeTransportReady && canMarch
                  ? 'font-bold text-[#14553a]'
                  : 'text-[#5c4f3d]'
            }`}
          >
            {isSunCePlayer
              ? sunCeTransportEndsTurn
                ? `${Math.round(marchRatio * 100)}% · 함락연격/수송후종료`
                : `${Math.round(marchRatio * 100)}% · 1AP · 함락연격`
              : freeTransportReady
                ? ap === 0
                  ? '첫 수송 0 AP'
                  : '수송 0AP · 1AP'
                : `${Math.round(marchRatio * 100)}% · 1AP`}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleFireMode}
          disabled={!canFire}
          aria-pressed={commandMode === 'fire'}
          data-testid="cmd-fire"
          title={
            isSunCeComboActive
              ? '강습 연격 중: 화공 실행 후 연격 해제 및 즉시 턴 종료'
              : sunCeFireEndsTurn
                ? '마지막 행동력 소모 · 실행 후 턴 종료'
                : undefined
          }
          className={`flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-md border px-1.5 py-2 text-center transition-colors disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#231f1a] ${
            commandMode === 'fire'
              ? 'border-[#b5382a] bg-[#b5382a] text-white'
              : (isFreeFireAvailable || playerHasGreatFire) && canFire
                ? 'border-[#c94a16] bg-[#fbeee3] text-[#1f1a14] hover:bg-[#f6e0ce]'
                : 'border-[#bda884] bg-[#f3ead6] text-[#1f1a14] hover:bg-[#e8dcc2]'
          }`}
        >
          <Flame
            className={`h-4 w-4 ${commandMode === 'fire' ? 'text-white' : 'text-[#c94a16]'}`}
            aria-hidden="true"
          />
          <span className="text-xs font-bold whitespace-nowrap">
            {maxFireUsesThisTurn > 1 && remainingFireUses > 0
              ? `화공 · ${remainingFireUses}회`
              : '화공'}
          </span>
          <span
            data-testid="cmd-fire-meta"
            className={`tabular-nums text-[10.5px] font-medium leading-tight whitespace-nowrap ${
              commandMode === 'fire'
                ? 'text-white/95'
                : (isFreeFireAvailable || playerHasGreatFire) && canFire
                  ? 'font-bold text-[#9e2a22]'
                  : 'text-[#5c4f3d]'
            }`}
          >
            {remainingFireUses <= 0
              ? '사용 완료'
              : sunCeFireEndsTurn
                ? `${fireRangeText} · 실행 후 턴종료`
                : `${fireCost} AP · ${fireRangeText}`}
          </span>
        </button>
      </div>

      {/* March Ratio Segmented Selector */}
      <div className="flex items-center justify-between gap-2 border-t border-[#e5d8be] pt-2.5">
        <span className="text-xs font-semibold text-[#5a4d3b] whitespace-nowrap">
          파병 비율
        </span>
        <div
          role="group"
          aria-label="파병 병력 비율"
          className="inline-flex rounded-md border border-[#cbb998] bg-[#ede2cc] p-0.5"
        >
          {RATIO_OPTIONS.map((opt) => {
            const active = marchRatio === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChangeMarchRatio(opt.value)}
                aria-pressed={active}
                data-testid={`ratio-${Math.round(opt.value * 100)}`}
                className={`min-h-[32px] rounded px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#231f1a] text-[#faf4e6]'
                    : 'text-[#524636] hover:text-[#1f1a14]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* End Turn CTA — Subdued while AP remains, vivid seal-red highlight once AP is 0 */}
      <button
        type="button"
        onClick={onEndTurn}
        disabled={isAiTurn}
        data-testid="btn-end-turn"
        data-ap-empty={ap === 0 ? 'true' : 'false'}
        className={`flex min-h-[46px] w-full items-center justify-center gap-2 rounded-md px-4 py-2.5 font-display text-sm font-bold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#231f1a] whitespace-nowrap ${
          isAiTurn
            ? 'cursor-wait border border-[#c6b391] bg-[#e6dac2] text-[#635542]'
            : ap === 0
              ? 'border border-[#7e1f18] bg-[#9e2a22] text-[#faf5ea] shadow-md hover:bg-[#b23128]'
              : 'border border-[#cbb895] bg-[#efe5d0] text-[#5e513e] hover:bg-[#e6d8bc] hover:text-[#2c241b]'
        }`}
      >
        {isAiTurn ? (
          <span>
            {activeAiFaction
              ? `${getScenarioFactionLabel(activeAiFaction, scenarioId)} 행동 중...`
              : '적군 행동 중...'}
          </span>
        ) : (
          <>
            <Shield className="h-4 w-4" aria-hidden="true" />
            <span>{ap === 0 ? '행동력 소진 · 턴 종료' : '턴 종료'}</span>
          </>
        )}
      </button>

      {/* Compact Battle Chronicle (visible cleanly below commands) */}
      <div className="border-t border-[#dfd1b5] pt-3">
        <div className="mb-1.5 flex items-center justify-between">
          <h3 className="font-display text-xs font-bold text-[#4a3e2e]">전황 기록</h3>
          <span className="text-[11px] text-[#786853]">최근 6건</span>
        </div>
        <ul
          aria-label="최근 전황 기록"
          className="space-y-1.5 max-h-36 overflow-y-auto pr-1 text-xs leading-snug"
        >
          {chronicle.slice(0, 6).map((entry) => (
            <li
              key={entry.id}
              className={`flex items-start gap-1.5 ${
                entry.highlight === 'great_fire'
                  ? 'rounded border border-[#e3b24c]/80 bg-[#fcecd5]/90 px-1.5 py-1 font-bold text-[#9e1c14]'
                  : entry.highlight === 'lubu'
                    ? 'font-semibold text-[#581c5c]'
                    : entry.highlight === 'event'
                      ? 'font-medium text-[#8c4b14]'
                      : 'text-[#43392c]'
              }`}
            >
              <span
                className={`tabular-nums shrink-0 font-semibold ${
                  entry.highlight === 'great_fire' ? 'text-[#b45309]' : 'text-[#7a6b56]'
                }`}
              >
                {entry.turn}T
              </span>
              <span>{entry.text}</span>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
