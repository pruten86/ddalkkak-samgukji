import { useMemo, useState } from 'react';
import { Award, BookMarked, Check, Copy, Download, Lock, Upload, X } from 'lucide-react';
import {
  ACHIEVEMENT_TITLES,
  ACHIEVEMENT_TITLE_ORDER,
  CODEX_RELIC_ORDER,
  RELIC_UNLOCK_CONDITIONS,
  encodeCodexBackupCode,
  getEquippedTitleId,
  getUnlockedRelicCount,
  importCodexBackupCode,
  loadCodexState,
  saveEquippedTitleId,
  type AchievementTitleId,
  type CodexState,
} from '../game/codex';
import { RELIC_DEFINITIONS } from '../game/relics';
import { SCENARIO_ORDER, getScenarioConfig } from '../game/scenarios';
import { sound } from '../game/sound';
import { RelicMiniIcon } from './RelicIllustration';

interface CodexModalProps {
  onClose: () => void;
}

export function CodexModal({ onClose }: CodexModalProps) {
  const [codex, setCodex] = useState<CodexState>(() => loadCodexState());
  const [activeTab, setActiveTab] = useState<'relics' | 'titles'>('relics');
  const [equippedTitle, setEquippedTitle] = useState<AchievementTitleId | null>(() =>
    getEquippedTitleId()
  );
  const [showImportBox, setShowImportBox] = useState(false);
  const [importInput, setImportInput] = useState('');
  const [backupNotice, setBackupNotice] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);

  const unlockedRelicCount = useMemo(() => getUnlockedRelicCount(codex), [codex]);
  const unlockedTitleCount = codex.unlockedTitles.length;

  const handleCopyBackupCode = async () => {
    sound.playClick();
    const code = encodeCodexBackupCode(codex);
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
      } else {
        const ta = document.createElement('textarea');
        ta.value = code;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setBackupNotice({
        kind: 'ok',
        text: '도감 백업 코드가 클립보드에 복사되었습니다. 다른 기기에서 [코드 불러오기]로 복원하세요.',
      });
    } catch {
      setShowImportBox(true);
      setImportInput(code);
      setBackupNotice({
        kind: 'ok',
        text: '아래 입력창의 도감 코드를 직접 복사해 두세요.',
      });
    }
  };

  const handleImportCode = () => {
    sound.playClick();
    const res = importCodexBackupCode(importInput, 'merge');
    if (!res.ok) {
      setBackupNotice({ kind: 'err', text: res.error });
      return;
    }
    setCodex(res.state);
    setEquippedTitle(getEquippedTitleId());
    setImportInput('');
    setShowImportBox(false);
    setBackupNotice({
      kind: 'ok',
      text: `도감 데이터를 성공적으로 복원했습니다! (전리품 ${getUnlockedRelicCount(res.state)}/15 · 칭호 ${res.state.unlockedTitles.length}/7)`,
    });
  };

  const handleToggleEquipTitle = (titleId: AchievementTitleId) => {
    if (!codex.unlockedTitles.includes(titleId)) return;
    sound.playClick();
    const next = equippedTitle === titleId ? null : titleId;
    const saved = saveEquippedTitleId(next);
    setEquippedTitle(saved);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="codex-modal-title"
      data-testid="codex-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 sm:p-4"
    >
      <div className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border-2 border-[#b49b6c] bg-[#faf3e3] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[#dfd0b3] bg-[#f2e6ce] px-4 py-3.5 sm:px-5">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#7c2d12] text-[#fde68a] shadow-sm"
              aria-hidden="true"
            >
              <BookMarked className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2
                id="codex-modal-title"
                className="font-display text-lg font-black text-[#1f1a14] sm:text-xl"
              >
                삼국 도감
              </h2>
              <p className="text-[11px] font-semibold text-[#6e5838]">
                전리품 {unlockedRelicCount}/15 · 업적 칭호 {unlockedTitleCount}/7 (브라우저 영구 보관)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            aria-label="삼국 도감 닫기"
            data-testid="btn-close-codex-x"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[#5c4f3d] hover:bg-[#e4d5b6]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="border-b border-[#dfd0b3] bg-[#f5ebd6] px-4 py-2.5 sm:px-5">
          <div
            role="tablist"
            aria-label="삼국 도감 분류"
            className="grid grid-cols-2 gap-1.5 rounded-md border border-[#cbb792] bg-[#e9dcc1] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'relics'}
              data-testid="codex-tab-relics"
              onClick={() => {
                sound.playClick();
                setActiveTab('relics');
              }}
              className={`inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded px-3 py-1.5 font-display text-xs font-bold transition-colors sm:text-sm ${
                activeTab === 'relics'
                  ? 'bg-[#231f1a] text-[#faf3e3] shadow-xs'
                  : 'text-[#4d4132] hover:bg-[#f6eedc]'
              }`}
            >
              <span>전리품 도감</span>
              <span
                className={`rounded px-1.5 py-0.5 font-sans text-[10px] font-extrabold ${
                  activeTab === 'relics'
                    ? 'bg-[#d4a017] text-[#1f1a14]'
                    : 'bg-[#d8c7a6] text-[#3d3123]'
                }`}
              >
                {unlockedRelicCount}/15
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'titles'}
              data-testid="codex-tab-titles"
              onClick={() => {
                sound.playClick();
                setActiveTab('titles');
              }}
              className={`inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded px-3 py-1.5 font-display text-xs font-bold transition-colors sm:text-sm ${
                activeTab === 'titles'
                  ? 'bg-[#231f1a] text-[#faf3e3] shadow-xs'
                  : 'text-[#4d4132] hover:bg-[#f6eedc]'
              }`}
            >
              <span>업적 칭호</span>
              <span
                className={`rounded px-1.5 py-0.5 font-sans text-[10px] font-extrabold ${
                  activeTab === 'titles'
                    ? 'bg-[#b91c1c] text-[#fef3c7]'
                    : 'bg-[#d8c7a6] text-[#3d3123]'
                }`}
              >
                {unlockedTitleCount}/7
              </span>
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5">
          {activeTab === 'relics' ? (
            <div
              data-testid="codex-relics-grid"
              className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
            >
              {CODEX_RELIC_ORDER.map((relicId) => {
                const count = codex.relicCounts[relicId] ?? 0;
                const unlocked = count > 0;
                const def = RELIC_DEFINITIONS[relicId];
                const unlockHint = RELIC_UNLOCK_CONDITIONS[relicId];

                return (
                  <div
                    key={relicId}
                    data-testid={`codex-relic-card-${relicId}`}
                    data-unlocked={unlocked ? 'true' : 'false'}
                    className={`flex items-center gap-3 rounded-lg border p-2.5 transition-colors sm:p-3 ${
                      unlocked
                        ? 'border-[#c89b3c] bg-gradient-to-br from-[#fdf7e7] to-[#f4e6c6] shadow-2xs'
                        : 'border-[#d5c7ad] bg-[#ede3ce]/85'
                    }`}
                  >
                    <div className="relative shrink-0">
                      <RelicMiniIcon
                        relicId={relicId}
                        sizePx={64}
                        locked={!unlocked}
                        className="rounded-lg border-2"
                      />
                      {!unlocked && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 flex items-center justify-center"
                        >
                          <span className="flex h-6 w-6 items-center justify-center rounded-full border border-[#a89576]/70 bg-[#1a140e]/85 text-[#d7c6a8]">
                            <Lock className="h-3.5 w-3.5" />
                          </span>
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      {unlocked ? (
                        <>
                          <div className="flex flex-wrap items-center justify-between gap-1">
                            <span className="font-display text-sm font-black text-[#1f1a14] break-keep">
                              {def.name}
                            </span>
                            <span
                              data-testid={`codex-relic-count-${relicId}`}
                              className="shrink-0 rounded border border-[#c89b3c]/70 bg-[#fbf0d1] px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums text-[#6b4b12]"
                            >
                              획득 {count}회
                            </span>
                          </div>
                          <p className="mt-1 text-[11.5px] font-semibold leading-snug text-[#4e3f2c] break-keep">
                            {def.effectSummary}
                          </p>
                        </>
                      ) : (
                        <>
                          <div className="flex items-center gap-1.5">
                            <span className="font-display text-sm font-bold text-[#6e5f4b]">
                              미해금 전리품
                            </span>
                          </div>
                          <p
                            data-testid={`codex-relic-lock-hint-${relicId}`}
                            className="mt-1 text-xs font-semibold text-[#7a6a54] break-keep"
                          >
                            {unlockHint}
                          </p>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div data-testid="codex-titles-list" className="space-y-2.5">
              {/* Scenario SS Progress Bar for 천하무쌍 */}
              <div className="rounded-lg border border-[#d6c4a0] bg-[#f4ead4] px-3.5 py-2.5">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="text-xs font-bold text-[#4a3b28]">
                    전 시나리오 SS등급 달성 현황 (천하무쌍)
                  </span>
                  <span className="text-xs font-extrabold tabular-nums text-[#7c2d12]">
                    {codex.ssScenarios.length} / {SCENARIO_ORDER.length}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {SCENARIO_ORDER.map((sid) => {
                    const cleared = codex.ssScenarios.includes(sid);
                    const cfg = getScenarioConfig(sid);
                    return (
                      <span
                        key={sid}
                        className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-bold ${
                          cleared
                            ? 'border-[#b45309] bg-[#fef3c7] text-[#78350f]'
                            : 'border-[#cfc0a3] bg-[#ebe0c9] text-[#7a6b56]'
                        }`}
                      >
                        {cleared && <Check className="h-3 w-3 shrink-0 text-[#b45309]" />}
                        <span>{cfg.filterLabel}</span>
                      </span>
                    );
                  })}
                </div>
              </div>

              {ACHIEVEMENT_TITLE_ORDER.map((titleId) => {
                const def = ACHIEVEMENT_TITLES[titleId];
                const unlocked = codex.unlockedTitles.includes(titleId);
                const isEquipped = unlocked && equippedTitle === titleId;

                return (
                  <div
                    key={titleId}
                    data-testid={`codex-title-card-${titleId}`}
                    data-unlocked={unlocked ? 'true' : 'false'}
                    className={`flex items-center justify-between gap-3 rounded-lg border px-3.5 py-3 ${
                      unlocked
                        ? 'border-[#c89b3c] bg-gradient-to-r from-[#fdf7e7] to-[#f5e8cb]'
                        : 'border-[#d5c7ad] bg-[#ede3ce]/85'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="inline-flex h-8 min-w-[68px] shrink-0 items-center justify-center rounded border px-2 font-display text-xs font-black tracking-wide shadow-2xs"
                        style={
                          unlocked
                            ? {
                                backgroundColor: def.sealBg,
                                borderColor: def.sealBorder,
                                color: def.sealText,
                              }
                            : {
                                backgroundColor: '#cfc2aa',
                                borderColor: '#b5a589',
                                color: '#6b5d49',
                              }
                        }
                      >
                        {unlocked ? def.label : '미해금'}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-display text-sm font-black text-[#1f1a14]">
                            {def.label}
                          </span>
                          {unlocked ? (
                            <span className="inline-flex items-center gap-0.5 rounded bg-[#dcfce7] px-1.5 py-0.5 text-[10px] font-extrabold text-[#166534]">
                              <Award className="h-2.5 w-2.5" />
                              해금 완료
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-0.5 rounded bg-[#e2d6bf] px-1.5 py-0.5 text-[10px] font-bold text-[#6e5e48]">
                              <Lock className="h-2.5 w-2.5" />
                              잠김
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-[#544635] break-keep">{def.condition}</p>
                      </div>
                    </div>

                    {unlocked && (
                      <button
                        type="button"
                        onClick={() => handleToggleEquipTitle(titleId)}
                        data-testid={`btn-codex-equip-${titleId}`}
                        className={`min-h-[34px] shrink-0 rounded-md border px-2.5 py-1 text-xs font-bold transition-colors whitespace-nowrap ${
                          isEquipped
                            ? 'border-[#8f1d1d] bg-[#9e2a22] text-[#fef3c7]'
                            : 'border-[#bfa67a] bg-[#faf3e3] text-[#3a2f22] hover:bg-[#efe1c1]'
                        }`}
                      >
                        {isEquipped ? '장착 중' : '기본 장착'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom Compact Device Transfer Backup Bar + Close */}
        <div className="space-y-2 border-t border-[#dfd0b3] bg-[#f2e6ce] px-4 py-3 sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-[#5e4c35]">
              기기 이동용 도감 백업
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => void handleCopyBackupCode()}
                data-testid="btn-codex-copy-code"
                className="inline-flex min-h-[32px] items-center gap-1 rounded border border-[#bfa67a] bg-[#faf3e3] px-2.5 py-1 text-[11px] font-bold text-[#34291d] transition-colors hover:bg-[#efe1c1] whitespace-nowrap"
              >
                <Copy className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>도감 코드 복사</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setShowImportBox((v) => !v);
                  setBackupNotice(null);
                }}
                data-testid="btn-codex-toggle-import"
                className="inline-flex min-h-[32px] items-center gap-1 rounded border border-[#bfa67a] bg-[#faf3e3] px-2.5 py-1 text-[11px] font-bold text-[#34291d] transition-colors hover:bg-[#efe1c1] whitespace-nowrap"
              >
                <Upload className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>코드 불러오기</span>
              </button>
            </div>
          </div>

          {showImportBox && (
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={importInput}
                onChange={(e) => setImportInput(e.target.value)}
                placeholder="TK25-... 도감 백업 코드 붙여넣기"
                aria-label="도감 백업 코드 입력"
                data-testid="input-codex-backup-code"
                className="min-h-[36px] min-w-0 flex-1 rounded border border-[#bda884] bg-[#fffcf5] px-2.5 font-mono text-xs text-[#1f1a14] placeholder:font-sans placeholder:text-[#9c8d77] focus:border-[#231f1a] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleImportCode}
                data-testid="btn-codex-apply-import"
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded bg-[#7c2d12] px-3 py-1.5 text-xs font-bold text-[#fef3c7] hover:brightness-110 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>복원</span>
              </button>
            </div>
          )}

          {backupNotice && (
            <p
              role="status"
              data-testid="codex-backup-notice"
              className={`rounded border px-2.5 py-1.5 text-[11px] font-semibold break-keep ${
                backupNotice.kind === 'ok'
                  ? 'border-[#86efac] bg-[#f0fdf4] text-[#166534]'
                  : 'border-[#fca5a5] bg-[#fef2f2] text-[#991b1b]'
              }`}
            >
              {backupNotice.text}
            </p>
          )}

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            data-testid="btn-close-codex"
            className="min-h-[40px] w-full rounded-md bg-[#231f1a] px-4 py-2 font-display text-sm font-bold text-[#faf4e6] hover:bg-[#383128]"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}
