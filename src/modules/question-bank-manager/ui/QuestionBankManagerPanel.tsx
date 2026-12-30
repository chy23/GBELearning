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
  BULK_UPLOAD_MAX_FILES,
  FILENAME_RULE_EXAMPLES,
  FILENAME_RULE_TEMPLATE,
  parseQuestionFilename,
  summarizeBulkParsedFiles,
} from '../logic/filenameParser';
import type { ParsedFilenameMeta } from '../logic/filenameParser';
import {
  AlertTriangle,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  FileSpreadsheet,
  Files,
  FolderKanban,
  HelpCircle,
  Image as ImageIcon,
  Save,
  Sparkles,
  Square,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

export interface UploadQuestionMeta {
  subject?: Subject;
  publisher: string;
  gradeSemester: string;
  packName: string;
  unitOverride?: string;
  duplicateMode?: 'append' | 'upsert';
  skipRefresh?: boolean;
}

export interface UploadQuestionResult {
  ok: boolean;
  importedCount: number;
  message: string;
}

interface BulkQueueItem {
  id: string;
  file: File;
  parsed: ParsedFilenameMeta;
  selected: boolean;
  subject: Subject;
  publisher: string;
  gradeSemester: string;
  packName: string;
  unitOverride: string;
  status: 'pending' | 'uploading' | 'success' | 'error';
  resultMsg?: string;
  importedCount?: number;
}

interface QuestionBankManagerPanelProps {
  token: string;
  questionSubject: Subject;
  onChangeSubject: (s: Subject) => void;
  cloudQuestions: Record<Subject, Question[]>;
  cloudImporting: boolean;
  cloudImportMsg: string;
  scopeConfig: QuestionScopeConfig;
  onScopeChange: (next: QuestionScopeConfig) => void;
  onUploadWithMeta: (file: File, meta: UploadQuestionMeta) => Promise<UploadQuestionResult>;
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
  const [uploadMode, setUploadMode] = useState<'single' | 'bulk'>('single');
  const [duplicateMode, setDuplicateMode] = useState<'append' | 'upsert'>('append');
  const [showRuleGuide, setShowRuleGuide] = useState(true);

  const [publisherPick, setPublisherPick] = useState<string>('康軒');
  const [customPublisher, setCustomPublisher] = useState('');
  const [gradeSemester, setGradeSemester] = useState<string>('六上');
  const [packName, setPackName] = useState<string>('');
  const [unitOverride, setUnitOverride] = useState<string>('');

  // 單檔待確認狀態（選檔後先依檔名自動帶入表單，老師可微調再按確認匯入）
  const [stagedFile, setStagedFile] = useState<File | null>(null);
  const [stagedParse, setStagedParse] = useState<ParsedFilenameMeta | null>(null);

  // 大量上傳佇列狀態
  const [bulkQueue, setBulkQueue] = useState<BulkQueueItem[]>([]);
  const [bulkRunning, setBulkRunning] = useState(false);
  const [bulkProgressText, setBulkProgressText] = useState('');
  const [bulkSummaryMsg, setBulkSummaryMsg] = useState('');

  const [expandedPacks, setExpandedPacks] = useState<Record<string, boolean>>({});
  const [savingScope, setSavingScope] = useState(false);
  const [scopeMsg, setScopeMsg] = useState('');
  const [batchTagBusy, setBatchTagBusy] = useState(false);
  const [deletingPackKey, setDeletingPackKey] = useState<string | null>(null);
  const [deletingUnitKey, setDeletingUnitKey] = useState<string | null>(null);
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

  const bulkSummary = useMemo(
    () => summarizeBulkParsedFiles(bulkQueue.map((item) => item.parsed)),
    [bulkQueue],
  );
  const bulkSelectedCount = useMemo(
    () => bulkQueue.filter((item) => item.selected && item.status !== 'success').length,
    [bulkQueue],
  );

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
    const targetPackName =
      packName.trim() || `${gradeSemester}${resolvedPublisher}${getSubjectLabel(questionSubject)}預設包`;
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

  async function handleDeleteUnit(pack: QuestionPackGroup, unitName: string, unitKey: string, count: number) {
    const ok = window.confirm(
      `確定要從 Google 試算表刪除【${pack.packName} › ${unitName}】（共 ${count} 題）嗎？\n只會刪除此單元的題目，其他單元不受影響；刪除後無法復原！`,
    );
    if (!ok) return;
    setDeletingUnitKey(unitKey);
    setScopeMsg('');
    try {
      const res = await repository.deleteQuestionPack(pack.subject, pack.packName, token, unitName);
      if (res.ok) {
        setScopeMsg(`🗑️ 已從試算表刪除單元【${unitName}】共 ${res.deletedCount} 題！`);
        await onRefreshQuestions();
      } else {
        setScopeMsg(`⚠️ 刪除單元失敗：${res.error ?? '請稍後再試'}`);
      }
    } finally {
      setDeletingUnitKey(null);
    }
  }

  /**
   * 單檔選取：立刻解析檔名並自動帶入「科目／出版社／年級學期／題庫包／單元」，再由老師確認匯入。
   */
  function handleSingleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const parsed = parseQuestionFilename(file.name);
    setStagedFile(file);
    setStagedParse(parsed);

    if (parsed.matched) {
      if (parsed.subject) onChangeSubject(parsed.subject);
      if (parsed.publisher) {
        if (parsed.isBuiltinPublisher) {
          setPublisherPick(parsed.publisher);
          setCustomPublisher('');
        } else {
          setPublisherPick('__custom__');
          setCustomPublisher(parsed.publisher);
        }
      }
      if (parsed.gradeSemester) setGradeSemester(parsed.gradeSemester);
      if (parsed.packName) setPackName(parsed.packName);
      setUnitOverride(parsed.unitOverride ?? '');
    }
  }

  async function handleConfirmSingleUpload() {
    if (!stagedFile) return;
    const defaultPack =
      packName.trim() ||
      `${gradeSemester}_${resolvedPublisher}_${stagedFile.name.replace(/\.(json|csv)$/i, '')}`;
    const res = await onUploadWithMeta(stagedFile, {
      subject: questionSubject,
      publisher: resolvedPublisher,
      gradeSemester,
      packName: defaultPack,
      unitOverride: unitOverride.trim() || undefined,
      duplicateMode,
    });
    if (res.ok) {
      setStagedFile(null);
      setStagedParse(null);
    }
  }

  /**
   * 大量選檔：支援一次選擇多份 .csv / .json 檔案，依規則自動帶入各檔欄位。
   * 未符規則檔案預設取消勾選，避免誤匯入錯科目／年級。
   */
  function handleBulkFilesSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const fileList = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (fileList.length === 0) return;

    setBulkSummaryMsg('');
    const sliced = fileList.slice(0, BULK_UPLOAD_MAX_FILES);
    if (fileList.length > BULK_UPLOAD_MAX_FILES) {
      setBulkSummaryMsg(
        `⚠️ 單次大量上傳上限為 ${BULK_UPLOAD_MAX_FILES} 份，已自動截取前 ${BULK_UPLOAD_MAX_FILES} 份檔案。`,
      );
    }

    const items: BulkQueueItem[] = sliced.map((file, idx) => {
      const parsed = parseQuestionFilename(file.name);
      const baseNoExt = file.name.replace(/\.(json|csv)$/i, '');
      return {
        id: `${Date.now()}-${idx}-${file.name}`,
        file,
        parsed,
        selected: parsed.matched,
        subject: parsed.subject ?? questionSubject,
        publisher: parsed.publisher ?? resolvedPublisher,
        gradeSemester: parsed.gradeSemester ?? gradeSemester,
        packName: parsed.packName ?? `${gradeSemester}_${resolvedPublisher}_${baseNoExt}`,
        unitOverride: parsed.unitOverride ?? '',
        status: 'pending',
      };
    });

    setBulkQueue(items);
  }

  function updateBulkItem(id: string, patch: Partial<BulkQueueItem>) {
    setBulkQueue((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }

  function removeBulkItem(id: string) {
    setBulkQueue((prev) => prev.filter((item) => item.id !== id));
  }

  function handleApplyDefaultsToUnmatched() {
    setBulkQueue((prev) =>
      prev.map((item) => {
        if (item.parsed.matched || item.status === 'success') return item;
        const baseNoExt = item.file.name.replace(/\.(json|csv)$/i, '');
        return {
          ...item,
          selected: true,
          subject: questionSubject,
          publisher: resolvedPublisher,
          gradeSemester,
          packName: packName.trim() || `${gradeSemester}_${resolvedPublisher}_${baseNoExt}`,
          unitOverride: unitOverride.trim(),
        };
      }),
    );
  }

  async function handleRunBulkUpload() {
    const targets = bulkQueue.filter((item) => item.selected && item.status !== 'success');
    if (targets.length === 0) return;

    setBulkRunning(true);
    setBulkSummaryMsg('');
    let okFiles = 0;
    let failedFiles = 0;
    let totalQuestions = 0;

    try {
      for (let i = 0; i < targets.length; i += 1) {
        const item = targets[i];
        setBulkProgressText(`正在匯入 ${i + 1} / ${targets.length}：${item.file.name}`);
        updateBulkItem(item.id, { status: 'uploading', resultMsg: '寫入雲端中…' });

        const res = await onUploadWithMeta(item.file, {
          subject: item.subject,
          publisher: item.publisher.trim() || '自編',
          gradeSemester: item.gradeSemester,
          packName: item.packName.trim() || `${item.gradeSemester}_${item.publisher}_題庫`,
          unitOverride: item.unitOverride.trim() || undefined,
          duplicateMode,
          skipRefresh: true,
        });

        if (res.ok) {
          okFiles += 1;
          totalQuestions += res.importedCount;
          updateBulkItem(item.id, {
            status: 'success',
            importedCount: res.importedCount,
            resultMsg: `成功（${res.importedCount} 題）`,
          });
        } else {
          failedFiles += 1;
          updateBulkItem(item.id, {
            status: 'error',
            resultMsg: res.message,
          });
        }
      }

      if (okFiles > 0) {
        await onRefreshQuestions();
      }
      setBulkSummaryMsg(
        failedFiles === 0
          ? `🎉 大量匯入完成！共成功 ${okFiles} 份檔案、寫入 ${totalQuestions} 題至雲端試算表！`
          : `⚠️ 大量匯入完成：成功 ${okFiles} 份（共 ${totalQuestions} 題），失敗 ${failedFiles} 份（請查看列表紅字原因）。`,
      );
    } finally {
      setBulkRunning(false);
      setBulkProgressText('');
    }
  }

  return (
    <div className="space-y-4">
      {/* 1. 上傳題庫＋檔名規則自動帶入＋大量上傳 */}
      <div className="rounded-2xl bg-indigo-50/90 border border-indigo-200 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-sm font-extrabold text-indigo-950 flex items-center gap-1.5">
              <Upload className="w-4 h-4 text-indigo-600" /> 上傳題庫並自動標記來源（科目／出版社／年級／題庫包／單元）
            </div>
            <p className="text-[11px] text-indigo-800/80 mt-0.5">
              🔒 公開專案不含任何題庫，所有題目皆存於你的私人 Google 試算表第 1～17 欄。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowRuleGuide((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-xs font-extrabold cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              {showRuleGuide ? '隱藏檔名規則' : '查看檔名規則'}
            </button>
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
        </div>

        {/* 📋 檔名自動辨識規則說明卡 */}
        {showRuleGuide && (
          <div className="rounded-xl bg-white/95 border border-indigo-200/90 p-3 text-xs space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-extrabold text-indigo-950 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                檔名自動辨識規則（單檔＆大量上傳皆適用）
              </div>
              <code className="px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-800 font-bold text-[11px] border border-indigo-200">
                {FILENAME_RULE_TEMPLATE}
              </code>
            </div>
            <div className="grid md:grid-cols-2 gap-2 text-[11px] text-slate-700">
              <ul className="space-y-1 list-disc list-inside">
                <li>
                  <strong>5 欄完整版</strong>：<code>科目_出版社_年級學期_題庫包_單元.csv</code>（自動填滿全部 5 欄，單元會覆寫寫入）
                </li>
                <li>
                  <strong>4 欄精簡版</strong>：<code>科目_出版社_年級學期_題庫包.csv</code>（自動填前 4 欄，保留檔案內原單元）
                </li>
                <li>
                  <strong>3 欄極簡版</strong>：<code>科目_出版社_年級學期.csv</code>（自動組裝題庫包名稱）
                </li>
                <li>
                  分隔符支援底線 <code>_</code> 或連字號 <code>-</code>；科目支援 <code>國語/數學/社會</code>（或 <code>mandarin/math/social</code>）；年級支援 <code>六下</code>、<code>6下</code>、<code>六年級下</code>。
                </li>
              </ul>
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-2 space-y-1">
                <div className="font-bold text-slate-700">✅ 合法檔名範例：</div>
                {FILENAME_RULE_EXAMPLES.map((ex) => (
                  <div key={ex} className="font-mono text-[11px] text-emerald-700 truncate">
                    {ex}
                  </div>
                ))}
                <div className="pt-1 border-t border-slate-200 text-slate-600">
                  📦 <strong>大量上傳規則</strong>：單次最多 <strong>{BULK_UPLOAD_MAX_FILES} 份</strong>（.csv / .json）；符合規則自動勾選並帶入各檔標籤，未符規則會標示警示並預設取消勾選，確認或微調後再一鍵匯入。
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 模式切換：單檔上傳 / 大量批次上傳 */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setUploadMode('single')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer transition ${
              uploadMode === 'single'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> 單檔上傳（自動帶入確認）
          </button>
          <button
            type="button"
            onClick={() => setUploadMode('bulk')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer transition ${
              uploadMode === 'bulk'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Files className="w-3.5 h-3.5" /> 大量批次上傳（最多 {BULK_UPLOAD_MAX_FILES} 份）
          </button>

          <div className="ml-auto flex items-center gap-1.5 bg-white border border-indigo-200 rounded-xl px-2.5 py-1">
            <span className="text-[11px] font-bold text-slate-600">重複題號：</span>
            <button
              type="button"
              onClick={() => setDuplicateMode('append')}
              className={`px-2 py-0.5 rounded-lg text-[11px] font-extrabold cursor-pointer ${
                duplicateMode === 'append'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              略過重複（預設）
            </button>
            <button
              type="button"
              onClick={() => setDuplicateMode('upsert')}
              className={`px-2 py-0.5 rounded-lg text-[11px] font-extrabold cursor-pointer ${
                duplicateMode === 'upsert'
                  ? 'bg-amber-500 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
              title="若試算表已有相同題號 (id)，直接以新檔案內容覆蓋更新"
            >
              覆蓋更新同題號
            </button>
          </div>
        </div>

        {/* 共用預設標籤表單（單檔模式為主要欄位；大量模式作為未符規則檔案的預設套用值） */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <label className="space-y-1">
            <span className="text-[11px] font-bold text-slate-600 block">
              科目{uploadMode === 'bulk' ? '（預設值）' : ''}
            </span>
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
            <span className="text-[11px] font-bold text-slate-600 block">
              出版社{uploadMode === 'bulk' ? '（預設值）' : ''}
            </span>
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
            <span className="text-[11px] font-bold text-slate-600 block">
              年級學期{uploadMode === 'bulk' ? '（預設值）' : ''}
            </span>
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

        {/* 單檔上傳區 */}
        {uploadMode === 'single' && (
          <div className="space-y-2.5 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold cursor-pointer shadow-xs">
                <Upload className="w-3.5 h-3.5" />
                {stagedFile ? '重新選擇 CSV / JSON 檔案' : '選擇 CSV / JSON 檔案（依檔名自動帶入）'}
                <input
                  type="file"
                  accept=".csv,.json,text/csv,application/json"
                  onChange={handleSingleFileSelect}
                  disabled={cloudImporting}
                  className="hidden"
                />
              </label>
              <span className="text-[11px] font-semibold text-slate-600">
                目前標籤：<strong>{getSubjectLabel(questionSubject)}</strong>・
                <strong>{gradeSemester}</strong>・<strong>{resolvedPublisher}</strong>
                {packName.trim() ? `・${packName.trim()}` : ''}
                {unitOverride.trim() ? `・單元：${unitOverride.trim()}` : ''}
              </span>
            </div>

            {stagedFile && stagedParse && (
              <div
                className={`rounded-xl border p-3 flex flex-wrap items-center justify-between gap-2.5 ${
                  stagedParse.matched
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                    : 'bg-amber-50 border-amber-300 text-amber-950'
                }`}
              >
                <div className="space-y-0.5 min-w-0 flex-1">
                  <div className="text-xs font-extrabold flex items-center gap-1.5">
                    {stagedParse.matched ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>已依檔名規則自動帶入：{stagedFile.name}</span>
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                        <span>檔名未符規則（將套用上方手動選擇的標籤）：{stagedFile.name}</span>
                      </>
                    )}
                  </div>
                  <div className="text-[11px] opacity-85">
                    {stagedParse.matched
                      ? `確認上方欄位無誤（可微調），點擊右側「確認匯入試算表」即可寫入雲端。`
                      : `原因：${stagedParse.reason}。你仍可直接確認匯入，或先在上方選好科目／出版社／年級／題庫包／單元。`}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={cloudImporting}
                    onClick={() => void handleConfirmSingleUpload()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-extrabold cursor-pointer shadow-xs"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {cloudImporting ? '匯入試算表中…' : '確認匯入試算表'}
                  </button>
                  <button
                    type="button"
                    disabled={cloudImporting}
                    onClick={() => {
                      setStagedFile(null);
                      setStagedParse(null);
                    }}
                    className="p-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-600 cursor-pointer"
                    title="取消此檔案"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {cloudImportMsg && (
              <div className="rounded-xl bg-white border border-indigo-200 px-3.5 py-2 text-xs font-semibold text-slate-800">
                {cloudImportMsg}
              </div>
            )}
          </div>
        )}

        {/* 大量批次上傳區 */}
        {uploadMode === 'bulk' && (
          <div className="space-y-3 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold cursor-pointer shadow-xs">
                  <Files className="w-3.5 h-3.5" />
                  選擇多份 CSV / JSON 檔案（最多 {BULK_UPLOAD_MAX_FILES} 份）
                  <input
                    type="file"
                    multiple
                    accept=".csv,.json,text/csv,application/json"
                    onChange={handleBulkFilesSelect}
                    disabled={bulkRunning}
                    className="hidden"
                  />
                </label>

                {bulkQueue.length > 0 && bulkSummary.unmatchedCount > 0 && (
                  <button
                    type="button"
                    disabled={bulkRunning}
                    onClick={handleApplyDefaultsToUnmatched}
                    className="px-3 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-900 text-xs font-extrabold cursor-pointer disabled:opacity-50"
                  >
                    未符規則檔（{bulkSummary.unmatchedCount}）套用上方預設並勾選
                  </button>
                )}

                {bulkQueue.length > 0 && (
                  <button
                    type="button"
                    disabled={bulkRunning}
                    onClick={() => {
                      setBulkQueue([]);
                      setBulkSummaryMsg('');
                    }}
                    className="px-3 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-600 text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    清空清單
                  </button>
                )}
              </div>

              {bulkQueue.length > 0 && (
                <button
                  type="button"
                  disabled={bulkRunning || bulkSelectedCount === 0}
                  onClick={() => void handleRunBulkUpload()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-extrabold cursor-pointer shadow-xs"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {bulkRunning
                    ? bulkProgressText || '大量匯入中…'
                    : `🚀 開始大量匯入（已勾選 ${bulkSelectedCount} 份）`}
                </button>
              )}
            </div>

            {bulkQueue.length > 0 && (
              <div className="rounded-xl bg-white border border-indigo-200 overflow-hidden">
                <div className="px-3 py-2 bg-indigo-50/70 border-b border-indigo-100 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-indigo-950">
                  <span>
                    待匯入佇列共 {bulkSummary.total} 份：
                    <span className="text-emerald-700 ml-1">✅ 符合規則 {bulkSummary.matchedCount} 份</span>
                    <span className="text-amber-700 ml-2">⚠️ 未符規則 {bulkSummary.unmatchedCount} 份</span>
                  </span>
                  <span className="text-slate-500">可於下表逐列微調科目／出版社／年級／題庫包／單元</span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[11px] text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="py-2 px-2 w-8 text-center">選</th>
                        <th className="py-2 px-2 min-w-[180px]">檔名與規則辨識</th>
                        <th className="py-2 px-2 w-24">科目</th>
                        <th className="py-2 px-2 w-24">出版社</th>
                        <th className="py-2 px-2 w-20">年級</th>
                        <th className="py-2 px-2 min-w-[130px]">題庫包</th>
                        <th className="py-2 px-2 min-w-[120px]">指定單元</th>
                        <th className="py-2 px-2 w-28">狀態</th>
                        <th className="py-2 px-2 w-8" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {bulkQueue.map((item) => (
                        <tr
                          key={item.id}
                          className={
                            item.status === 'success'
                              ? 'bg-emerald-50/40'
                              : item.status === 'error'
                                ? 'bg-rose-50/40'
                                : !item.parsed.matched
                                  ? 'bg-amber-50/30'
                                  : ''
                          }
                        >
                          <td className="py-2 px-2 text-center">
                            <input
                              type="checkbox"
                              checked={item.selected}
                              disabled={bulkRunning || item.status === 'success'}
                              onChange={(e) => updateBulkItem(item.id, { selected: e.target.checked })}
                              className="w-4 h-4 accent-indigo-600 cursor-pointer"
                            />
                          </td>
                          <td className="py-2 px-2">
                            <div className="font-bold text-slate-800 break-all">{item.file.name}</div>
                            {item.parsed.matched ? (
                              <div className="text-[10px] font-bold text-emerald-700 flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3 shrink-0" /> 符合規則・自動帶入
                              </div>
                            ) : (
                              <div className="text-[10px] font-semibold text-amber-700 flex items-center gap-1">
                                <AlertTriangle className="w-3 h-3 shrink-0" /> {item.parsed.reason}
                              </div>
                            )}
                          </td>
                          <td className="py-2 px-2">
                            <select
                              value={item.subject}
                              disabled={bulkRunning || item.status === 'success'}
                              onChange={(e) =>
                                updateBulkItem(item.id, { subject: e.target.value as Subject })
                              }
                              className="w-full px-1.5 py-1 rounded-lg border border-slate-300 bg-white text-[11px] font-bold"
                            >
                              <option value="mandarin">國語</option>
                              <option value="math">數學</option>
                              <option value="social">社會</option>
                            </select>
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="text"
                              value={item.publisher}
                              disabled={bulkRunning || item.status === 'success'}
                              onChange={(e) => updateBulkItem(item.id, { publisher: e.target.value })}
                              className="w-full px-1.5 py-1 rounded-lg border border-slate-300 bg-white text-[11px]"
                            />
                          </td>
                          <td className="py-2 px-2">
                            <select
                              value={item.gradeSemester}
                              disabled={bulkRunning || item.status === 'success'}
                              onChange={(e) =>
                                updateBulkItem(item.id, { gradeSemester: e.target.value })
                              }
                              className="w-full px-1.5 py-1 rounded-lg border border-slate-300 bg-white text-[11px] font-bold"
                            >
                              {GRADE_SEMESTERS.map((g) => (
                                <option key={g} value={g}>
                                  {g}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="text"
                              value={item.packName}
                              disabled={bulkRunning || item.status === 'success'}
                              onChange={(e) => updateBulkItem(item.id, { packName: e.target.value })}
                              className="w-full px-1.5 py-1 rounded-lg border border-slate-300 bg-white text-[11px]"
                            />
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="text"
                              value={item.unitOverride}
                              disabled={bulkRunning || item.status === 'success'}
                              placeholder="保留原檔"
                              onChange={(e) =>
                                updateBulkItem(item.id, { unitOverride: e.target.value })
                              }
                              className="w-full px-1.5 py-1 rounded-lg border border-slate-300 bg-white text-[11px]"
                            />
                          </td>
                          <td className="py-2 px-2 text-[11px] font-bold">
                            {item.status === 'pending' && (
                              <span className="text-slate-400">
                                {item.selected ? '待匯入' : '已略過'}
                              </span>
                            )}
                            {item.status === 'uploading' && (
                              <span className="text-indigo-600">匯入中…</span>
                            )}
                            {item.status === 'success' && (
                              <span className="text-emerald-700">✅ {item.resultMsg}</span>
                            )}
                            {item.status === 'error' && (
                              <span className="text-rose-700" title={item.resultMsg}>
                                ❌ 失敗
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-2 text-center">
                            <button
                              type="button"
                              disabled={bulkRunning}
                              onClick={() => removeBulkItem(item.id)}
                              className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer disabled:opacity-40"
                              title="移出佇列"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {bulkSummaryMsg && (
              <div className="rounded-xl bg-white border border-indigo-200 px-3.5 py-2 text-xs font-bold text-slate-800">
                {bulkSummaryMsg}
              </div>
            )}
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
                        const isDeletingUnit = deletingUnitKey === u.unitKey;
                        return (
                          <div
                            key={u.unitKey}
                            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs transition ${
                              unitEnabled
                                ? 'bg-white border-teal-300 text-slate-800 font-bold'
                                : 'bg-slate-100 border-slate-200 text-slate-400'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => toggleUnitChecked(pack, u.unitKey)}
                              className="flex items-center gap-2 text-left min-w-0 flex-1 cursor-pointer"
                            >
                              {unitEnabled ? (
                                <CheckSquare className="w-4 h-4 text-teal-600 shrink-0" />
                              ) : (
                                <Square className="w-4 h-4 text-slate-400 shrink-0" />
                              )}
                              <span className="truncate flex-1">{u.unitName}</span>
                              <span className="text-[10px] text-slate-500 shrink-0">{u.count} 題</span>
                            </button>
                            <button
                              type="button"
                              disabled={isDeletingUnit}
                              onClick={() => void handleDeleteUnit(pack, u.unitName, u.unitKey, u.count)}
                              className="p-1 rounded-md text-rose-400 hover:text-rose-700 hover:bg-rose-50 cursor-pointer disabled:opacity-40 shrink-0"
                              title={`刪除此單元【${u.unitName}】的全部 ${u.count} 題`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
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
