import { useMemo, useState } from 'react';
import type { Question, Subject } from '@core/types';
import { repository } from '@core/repository';
import { getSubjectLabel } from '@modules/question-bank';
import {
  DEFAULT_PACK_NAME,
  GRADE_SEMESTERS,
  groupQuestionsByPacks,
  PUBLISHERS,
  QUESTION_SCOPE_KEY,
  saveLocalQuestionScope,
} from '../logic/questionScope';
import type { QuestionPackGroup, QuestionScopeConfig } from '../logic/questionScope';
import {
  CheckSquare,
  ChevronDown,
  ChevronRight,
  FolderKanban,
  Image as ImageIcon,
  Save,
  Square,
  Tag,
  Trash2,
  Upload,
} from 'lucide-react';

interface QuestionBankManagerPanelProps {
  token: string;
  questionSubject: Subject;
  onChangeSubject: (s: Subject) => void;
  cloudQuestions: Record<Subject, Question[]>;
  cloudImporting: boolean;
  cloudImportMsg: string;
  scopeConfig: QuestionScopeConfig;
  onScopeChange: (next: QuestionScopeConfig) => void;
  onUploadWithMeta: (
    file: File,
    meta: { publisher: string; gradeSemester: string; packName: string; unitOverride?: string },
  ) => Promise<void>;
  onRefreshQuestions: () => Promise<void>;
}

export function QuestionBankManagerPanel({
  token,
  questionSubject,
  onChangeSubject,
  cloudQuestions,
  cloudImporting,
  cloudImportMsg,
  scopeConfig,
  onScopeChange,
  onUploadWithMeta,
  onRefreshQuestions,
}: QuestionBankManagerPanelProps) {
  const [publisherPick, setPublisherPick] = useState<string>('康軒');
  const [customPublisher, setCustomPublisher] = useState('');
  const [gradeSemester, setGradeSemester] = useState<string>('六上');
  const [packName, setPackName] = useState<string>('');
  const [unitOverride, setUnitOverride] = useState<string>('');

  const [expandedPacks, setExpandedPacks] = useState<Record<string, boolean>>({});
  const [savingScope, setSavingScope] = useState(false);
  const [scopeMsg, setScopeMsg] = useState('');
  const [batchTagBusy, setBatchTagBusy] = useState(false);
  const [deletingPackKey, setDeletingPackKey] = useState<string | null>(null);
  const [filterPublisher, setFilterPublisher] = useState<string>('all');
  const [filterGrade, setFilterGrade] = useState<string>('all');

  const resolvedPublisher =
    publisherPick === '__custom__' ? customPublisher.trim() || '自編' : publisherPick;

  const packGroups = useMemo(
    () => groupQuestionsByPacks(cloudQuestions[questionSubject]),
    [cloudQuestions, questionSubject],
  );

  const availablePublishers = useMemo(
    () => Array.from(new Set(packGroups.map((p) => p.publisher))),
    [packGroups],
  );
  const availableGrades = useMemo(
    () => Array.from(new Set(packGroups.map((p) => p.gradeSemester))),
    [packGroups],
  );

  const visiblePacks = packGroups.filter((p) => {
    if (filterPublisher !== 'all' && p.publisher !== filterPublisher) return false;
    if (filterGrade !== 'all' && p.gradeSemester !== filterGrade) return false;
    return true;
  });

  const disabledPackSet = new Set(scopeConfig.disabledPackKeys);
  const disabledUnitSet = new Set(scopeConfig.disabledUnitKeys);

  const activeQuestionCount = useMemo(() => {
    let total = 0;
    for (const p of packGroups) {
      if (disabledPackSet.has(p.packKey)) continue;
      for (const u of p.units) {
        if (!disabledUnitSet.has(u.unitKey)) total += u.count;
      }
    }
    return total;
  }, [packGroups, disabledPackSet, disabledUnitSet]);

  function toggleExpand(packKey: string) {
    setExpandedPacks((prev) => ({ ...prev, [packKey]: !prev[packKey] }));
  }

  function togglePackChecked(pack: QuestionPackGroup) {
    const isCurrentlyDisabled = disabledPackSet.has(pack.packKey);
    const nextDisabledPacks = new Set(scopeConfig.disabledPackKeys);
    const nextDisabledUnits = new Set(scopeConfig.disabledUnitKeys);

    if (isCurrentlyDisabled) {
      nextDisabledPacks.delete(pack.packKey);
      for (const u of pack.units) nextDisabledUnits.delete(u.unitKey);
    } else {
      nextDisabledPacks.add(pack.packKey);
    }

    onScopeChange({
      ...scopeConfig,
      disabledPackKeys: Array.from(nextDisabledPacks),
      disabledUnitKeys: Array.from(nextDisabledUnits),
    });
    setScopeMsg('');
  }

  function toggleUnitChecked(pack: QuestionPackGroup, unitKey: string) {
    const nextDisabledPacks = new Set(scopeConfig.disabledPackKeys);
    const nextDisabledUnits = new Set(scopeConfig.disabledUnitKeys);

    if (nextDisabledPacks.has(pack.packKey)) {
      // 展開勾選時先取消整包停用，改為停用其餘單元
      nextDisabledPacks.delete(pack.packKey);
      for (const u of pack.units) {
        if (u.unitKey !== unitKey) nextDisabledUnits.add(u.unitKey);
      }
    } else if (nextDisabledUnits.has(unitKey)) {
      nextDisabledUnits.delete(unitKey);
    } else {
      nextDisabledUnits.add(unitKey);
    }

    onScopeChange({
      ...scopeConfig,
      disabledPackKeys: Array.from(nextDisabledPacks),
      disabledUnitKeys: Array.from(nextDisabledUnits),
    });
    setScopeMsg('');
  }

  function handleSelectAllVisible(enable: boolean) {
    const nextDisabledPacks = new Set(scopeConfig.disabledPackKeys);
    const nextDisabledUnits = new Set(scopeConfig.disabledUnitKeys);
    for (const p of visiblePacks) {
      if (enable) {
        nextDisabledPacks.delete(p.packKey);
        for (const u of p.units) nextDisabledUnits.delete(u.unitKey);
      } else {
        nextDisabledPacks.add(p.packKey);
      }
    }
    onScopeChange({
      ...scopeConfig,
      disabledPackKeys: Array.from(nextDisabledPacks),
      disabledUnitKeys: Array.from(nextDisabledUnits),
    });
    setScopeMsg('');
  }

  async function handleSaveScope() {
    setSavingScope(true);
    setScopeMsg('');
    try {
      const next: QuestionScopeConfig = {
        ...scopeConfig,
        enabled: true,
        updatedAt: new Date().toISOString(),
      };
      saveLocalQuestionScope(next);
      onScopeChange(next);
      const res = await repository.saveAppSettings(
        { [QUESTION_SCOPE_KEY]: JSON.stringify(next) },
        token,
      );
      if (res.ok) {
        setScopeMsg(
          `✅ 已將【${getSubjectLabel(questionSubject)}】勾選學習範圍同步至 Google 試算表！學生端立即只會從已勾選題庫與單元抽題。`,
        );
      } else {
        setScopeMsg(`⚠️ 雲端儲存失敗：${res.error ?? '請稍後再試'}`);
      }
    } finally {
      setSavingScope(false);
    }
  }

  async function handleBatchTagUntagged() {
    const targetPackName = packName.trim() || `${gradeSemester}${resolvedPublisher}${getSubjectLabel(questionSubject)}預設包`;
    setBatchTagBusy(true);
    setScopeMsg('');
    try {
      const res = await repository.batchTagQuestions(
        {
          subject: questionSubject,
          publisher: resolvedPublisher,
          gradeSemester,
          packName: targetPackName,
          onlyUntagged: true,
        },
        token,
      );
      if (res.ok) {
        setScopeMsg(
          `🏷️ 已為 ${res.updatedCount} 題未分類${getSubjectLabel(questionSubject)}舊題目補上「${gradeSemester}・${resolvedPublisher}・${targetPackName}」標籤！`,
        );
        await onRefreshQuestions();
      } else {
        setScopeMsg(`⚠️ 批次補標失敗：${res.error ?? '請確認 GAS 已更新'}`);
      }
    } finally {
      setBatchTagBusy(false);
    }
  }

  async function handleDeletePack(pack: QuestionPackGroup) {
    const ok = window.confirm(
      `確定要從 Google 試算表刪除【${pack.packName}】（共 ${pack.count} 題）嗎？\n刪除後無法復原！`,
    );
    if (!ok) return;
    setDeletingPackKey(pack.packKey);
    setScopeMsg('');
    try {
      const res = await repository.deleteQuestionPack(pack.subject, pack.packName, token);
      if (res.ok) {
        setScopeMsg(`🗑️ 已從試算表刪除【${pack.packName}】共 ${res.deletedCount} 題！`);
        await onRefreshQuestions();
      } else {
        setScopeMsg(`⚠️ 刪除失敗：${res.error ?? '請稍後再試'}`);
      }
    } finally {
      setDeletingPackKey(null);
    }
  }

  async function handleFilePick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const defaultPack =
      packName.trim() ||
      `${gradeSemester}_${resolvedPublisher}_${file.name.replace(/\.(json|csv)$/i, '')}`;
    await onUploadWithMeta(file, {
      publisher: resolvedPublisher,
      gradeSemester,
      packName: defaultPack,
      unitOverride: unitOverride.trim() || undefined,
    });
  }

  return (
    <div className="space-y-4">
      {/* 1. 上傳題庫＋來源標籤設定 */}
      <div className="rounded-2xl bg-indigo-50/90 border border-indigo-200 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-sm font-extrabold text-indigo-950 flex items-center gap-1.5">
              <Upload className="w-4 h-4 text-indigo-600" /> 上傳題庫並自動標記來源（科目／出版社／年級／單元）
            </div>
            <p className="text-[11px] text-indigo-800/80 mt-0.5">
              🔒 公開專案不含任何題庫，所有題目皆存於你的私人 Google 試算表第 1～17 欄。
            </p>
          </div>
          <button
            type="button"
            disabled={batchTagBusy || cloudQuestions[questionSubject].length === 0}
            onClick={() => void handleBatchTagUntagged()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-indigo-100 border border-indigo-300 text-indigo-800 text-xs font-extrabold cursor-pointer disabled:opacity-50"
            title="將目前科目中尚未標記出版社／年級的舊題目一次補齊上方標籤"
          >
            <Tag className="w-3.5 h-3.5" />
            {batchTagBusy ? '補標中…' : '一鍵補標既有未分類題目'}
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <label className="space-y-1">
            <span className="text-[11px] font-bold text-slate-600 block">科目</span>
            <select
              value={questionSubject}
              onChange={(e) => onChangeSubject(e.target.value as Subject)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold"
            >
              <option value="mandarin">國語</option>
              <option value="math">數學</option>
              <option value="social">社會</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-[11px] font-bold text-slate-600 block">出版社</span>
            <select
              value={publisherPick}
              onChange={(e) => setPublisherPick(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold"
            >
              {PUBLISHERS.map((pub) => (
                <option key={pub} value={pub}>
                  {pub}
                </option>
              ))}
              <option value="__custom__">其他（自訂輸入）</option>
            </select>
          </label>

          {publisherPick === '__custom__' && (
            <label className="space-y-1">
              <span className="text-[11px] font-bold text-slate-600 block">自訂出版社名稱</span>
              <input
                type="text"
                value={customPublisher}
                onChange={(e) => setCustomPublisher(e.target.value)}
                placeholder="例如：部編版"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
              />
            </label>
          )}

          <label className="space-y-1">
            <span className="text-[11px] font-bold text-slate-600 block">年級學期</span>
            <select
              value={gradeSemester}
              onChange={(e) => setGradeSemester(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold"
            >
              {GRADE_SEMESTERS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-[11px] font-bold text-slate-600 block">題庫包名稱（選填）</span>
            <input
              type="text"
              value={packName}
              onChange={(e) => setPackName(e.target.value)}
              placeholder="留空自動依檔名命名"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
            />
          </label>

          <label className="space-y-1">
            <span className="text-[11px] font-bold text-slate-600 block">指定單元（選填覆寫）</span>
            <input
              type="text"
              value={unitOverride}
              onChange={(e) => setUnitOverride(e.target.value)}
              placeholder="留空保留原檔單元"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold cursor-pointer shadow-xs">
            <Upload className="w-3.5 h-3.5" />
            {cloudImporting ? '匯入試算表中…' : '選擇 CSV / JSON 檔案匯入試算表'}
            <input
              type="file"
              accept=".csv,.json,text/csv,application/json"
              onChange={(e) => void handleFilePick(e)}
              disabled={cloudImporting}
              className="hidden"
            />
          </label>
          <span className="text-[11px] font-semibold text-slate-600">
            將標記為：<strong>{gradeSemester}</strong>・<strong>{resolvedPublisher}</strong>
            {packName.trim() ? `・${packName.trim()}` : ''}
          </span>
        </div>

        {cloudImportMsg && (
          <div className="rounded-xl bg-white border border-indigo-200 px-3.5 py-2 text-xs font-semibold text-slate-800">
            {cloudImportMsg}
          </div>
        )}
      </div>

      {/* 2. 題庫包＋單元 雙層勾選學習範圍 */}
      <div className="rounded-2xl bg-teal-50/50 border border-teal-200 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-extrabold text-teal-950 flex items-center gap-1.5">
              <FolderKanban className="w-4 h-4 text-teal-600" />
              學習範圍勾選管理（{getSubjectLabel(questionSubject)}：目前啟用 {activeQuestionCount} / {cloudQuestions[questionSubject].length} 題）
            </h4>
            <p className="text-[11px] text-teal-800/80 mt-0.5">
              勾選本週或段考要納入的題庫包與單元，按下「儲存學習範圍」後學生端戰鬥會自動只從勾選範圍出題！
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleSelectAllVisible(true)}
              className="px-2.5 py-1.5 rounded-lg bg-white border border-teal-300 text-teal-800 text-[11px] font-extrabold hover:bg-teal-50 cursor-pointer"
            >
              全選
            </button>
            <button
              type="button"
              onClick={() => handleSelectAllVisible(false)}
              className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-600 text-[11px] font-extrabold hover:bg-slate-50 cursor-pointer"
            >
              全部取消
            </button>
            <button
              type="button"
              disabled={savingScope}
              onClick={() => void handleSaveScope()}
              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-xs font-extrabold cursor-pointer shadow-xs"
            >
              <Save className="w-3.5 h-3.5" />
              {savingScope ? '儲存中…' : '儲存學習範圍'}
            </button>
          </div>
        </div>

        {/* 篩選列 */}
        {packGroups.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filterPublisher}
              onChange={(e) => setFilterPublisher(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold"
            >
              <option value="all">全部出版社 ({availablePublishers.length})</option>
              {availablePublishers.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <select
              value={filterGrade}
              onChange={(e) => setFilterGrade(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold"
            >
              <option value="all">全部年級 ({availableGrades.length})</option>
              {availableGrades.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
        )}

        {scopeMsg && (
          <div className="rounded-xl bg-white border border-teal-200 px-3.5 py-2 text-xs font-bold text-teal-900">
            {scopeMsg}
          </div>
        )}

        {visiblePacks.length === 0 ? (
          <div className="rounded-xl bg-white border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
            目前此科目尚未上傳任何題庫，請於上方選擇檔案匯入至 Google 試算表。
          </div>
        ) : (
          <div className="space-y-2.5">
            {visiblePacks.map((pack) => {
              const packDisabled = disabledPackSet.has(pack.packKey);
              const enabledUnitsCount = packDisabled
                ? 0
                : pack.units.filter((u) => !disabledUnitSet.has(u.unitKey)).length;
              const isExpanded = Boolean(expandedPacks[pack.packKey]);

              return (
                <div
                  key={pack.packKey}
                  className={`rounded-xl border transition ${
                    packDisabled ? 'bg-slate-50 border-slate-200 opacity-75' : 'bg-white border-teal-200/80 shadow-xs'
                  }`}
                >
                  <div className="p-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => togglePackChecked(pack)}
                        className="text-teal-700 hover:text-teal-900 cursor-pointer shrink-0"
                        title={packDisabled ? '點擊啟用此題庫包' : '點擊停用此題庫包'}
                      >
                        {packDisabled ? (
                          <Square className="w-5 h-5 text-slate-400" />
                        ) : (
                          <CheckSquare className="w-5 h-5 text-teal-600" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleExpand(pack.packKey)}
                        className="flex items-center gap-1.5 text-left min-w-0 flex-1 cursor-pointer"
                      >
                        {isExpanded ? (
                          <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-extrabold text-slate-900 truncate">
                              {pack.packName}
                            </span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                              {pack.publisher}
                            </span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                              {pack.gradeSemester}
                            </span>
                            {pack.imageCount > 0 && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                                <ImageIcon className="w-2.5 h-2.5" /> {pack.imageCount} 看圖題
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            共 {pack.count} 題・{pack.units.length} 個單元（已啟用 {enabledUnitsCount} 單元）
                          </div>
                        </div>
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={deletingPackKey === pack.packKey}
                      onClick={() => void handleDeletePack(pack)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                      title={pack.packName === DEFAULT_PACK_NAME ? '刪除此未分類題庫包' : '從試算表刪除此題庫包'}
                    >
                      <Trash2 className="w-3 h-3" /> 刪除整包
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="border-t border-slate-100 px-4 py-2.5 bg-slate-50/70 grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {pack.units.map((u) => {
                        const unitEnabled = !packDisabled && !disabledUnitSet.has(u.unitKey);
                        return (
                          <button
                            key={u.unitKey}
                            type="button"
                            onClick={() => toggleUnitChecked(pack, u.unitKey)}
                            className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-left text-xs transition cursor-pointer ${
                              unitEnabled
                                ? 'bg-white border-teal-300 text-slate-800 font-bold'
                                : 'bg-slate-100 border-slate-200 text-slate-400'
                            }`}
                          >
                            {unitEnabled ? (
                              <CheckSquare className="w-4 h-4 text-teal-600 shrink-0" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-400 shrink-0" />
                            )}
                            <span className="truncate flex-1">{u.unitName}</span>
                            <span className="text-[10px] text-slate-500 shrink-0">{u.count} 題</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
