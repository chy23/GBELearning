import { useEffect, useState } from 'react';
import {
  clearClassLocalCaches,
  CUSTOM_GAS_URL_KEY,
  getConfiguredGasUrl,
  getSavedPublicSiteUrl,
  normalizePublicSiteUrl,
  repository,
  saveLocalPublicSiteUrl,
} from '@core/repository';
import type { ActiveSessionRow, ClassSummaryRow, ClassWrongStatRow, StudentCreateInput } from '@core/repository';
import { TEACHER_PREVIEW_STORAGE_KEY } from '@core/store';
import { MathRichText } from '@core/zhuyin/MathRichText';
import type { Question, Subject } from '@core/types';
import { getQuestionTypeLabel, getSubjectLabel, resolveQuestionImageUrl } from '@modules/question-bank';
import {
  CORE_REQUIRED_MODULES,
  DEFAULT_MODULE_TOGGLES,
  getSubFeaturesForModule,
  isSubFeatureEnabled,
  loadLocalModuleToggles,
  MODULE_REGISTRY,
  parseModuleToggles,
  saveLocalModuleToggles,
} from '@modules/index';
import type { ModuleId, ModuleToggleMap, SubFeatureId } from '@modules/index';
import { parseQuestionsFromFile, parseStudentsFromCsv } from '../logic/importParsers';
import {
  ALL_STORY_SWITCHED_MODULES,
  getStoryPackById,
  loadLocalStoryConfig,
  parseStoryConfig,
  resolveStorySwitchPlan,
  saveLocalStoryConfig,
  STORY_CONFIG_KEY,
  STORY_PACKS,
  STORY_PROFILE_KEY,
} from '@modules/story-theme';
import type { StoryConfigState } from '@modules/story-theme';
import {
  loadLocalQuestionScope,
  parseQuestionScope,
  QUESTION_SCOPE_KEY,
  QuestionBankManagerPanel,
  saveLocalQuestionScope,
} from '@modules/question-bank-manager';
import type { QuestionScopeConfig } from '@modules/question-bank-manager';
import { StudentSlipsModal } from './StudentSlipsModal';
import { StudentReportCardsModal } from './StudentReportCardsModal';
import { TeacherSquadAdminTab } from '@modules/coop-squad';
import { getStoryCompletionStatus } from '@data/assets/assetManifest';
import gasCodeRaw from '../../../../gas/Code.gs?raw';
import {
  ArrowLeft,
  Users,
  UserPlus,
  Printer,
  Download,
  Upload,
  CloudUpload,
  RefreshCw,
  BookOpen,
  Wand2,
  Trash2,
  CheckCircle2,
  Cloud,
  AlertTriangle,
  Copy,
  KeyRound,
  Settings,
  Eye,
  Dices,
  SlidersHorizontal,
} from 'lucide-react';

/**
 * 產生 6 位小寫英文＋數字混合密碼（避開容易混淆的 0/o/1/l/i，並保證英數混合）
 */
function generateMixed6Password(): string {
  const letters = 'abcdefghjkmnpqrstuvwxyz';
  const digits = '23456789';
  const all = letters + digits;
  const chars: string[] = [
    letters[Math.floor(Math.random() * letters.length)],
    letters[Math.floor(Math.random() * letters.length)],
    digits[Math.floor(Math.random() * digits.length)],
    digits[Math.floor(Math.random() * digits.length)],
    all[Math.floor(Math.random() * all.length)],
    all[Math.floor(Math.random() * all.length)],
  ];
  for (let i = chars.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

interface TeacherDashboardProps {
  token: string;
  onBack: () => void;
  backButtonLabel?: string;
  onSiteUrlChange?: (url: string) => void;
}

const SLIP_DRAFT_KEY = 'gbe_teacher_slip_draft_v1';

function createInitialDraft(): StudentCreateInput[] {
  try {
    // 清除舊版寫入 localStorage 的明文密碼草稿，改用分頁關閉即自動清除的 sessionStorage
    localStorage.removeItem(SLIP_DRAFT_KEY);
    const raw = sessionStorage.getItem(SLIP_DRAFT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StudentCreateInput[];
      const isLegacySample =
        parsed.length === 2 &&
        parsed[0]?.displayName === '王小明' &&
        parsed[0]?.password === '1101' &&
        parsed[1]?.displayName === '陳小美' &&
        parsed[1]?.password === '1102';
      if (!isLegacySample && Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

export function TeacherDashboard({
  token,
  onBack,
  backButtonLabel = '返回大廳',
  onSiteUrlChange,
}: TeacherDashboardProps) {
  const [tab, setTab] = useState<'overview' | 'accounts' | 'questions' | 'squads' | 'modules' | 'settings'>('accounts');
  const [moduleToggles, setModuleToggles] = useState<ModuleToggleMap>(() => loadLocalModuleToggles());
  const [expandedModuleSubs, setExpandedModuleSubs] = useState<Record<string, boolean>>({});
  const [savingModules, setSavingModules] = useState(false);
  const [moduleSaveMsg, setModuleSaveMsg] = useState('');
  const [storyConfig, setStoryConfig] = useState<StoryConfigState>(() => loadLocalStoryConfig());
  const [pendingStoryId, setPendingStoryId] = useState<string | null>(null);
  const [savingStory, setSavingStory] = useState(false);
  const [storySaveMsg, setStorySaveMsg] = useState('');
  const [scopeConfig, setScopeConfig] = useState<QuestionScopeConfig>(() => loadLocalQuestionScope());
  const [summaryRows, setSummaryRows] = useState<ClassSummaryRow[]>([]);
  const [activeSessions, setActiveSessions] = useState<ActiveSessionRow[]>([]);
  const [kickingUserId, setKickingUserId] = useState<string | null>(null);
  const [wrongStats, setWrongStats] = useState<ClassWrongStatRow[]>([]);
  const [wrongSubjectFilter, setWrongSubjectFilter] = useState<'all' | Subject>('all');
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [previewingUserId, setPreviewingUserId] = useState<string | null>(null);
  const [overviewMessage, setOverviewMessage] = useState('');

  const [draftStudents, setDraftStudents] = useState<StudentCreateInput[]>(createInitialDraft);
  const [syncingRoster, setSyncingRoster] = useState(false);
  const [siteUrl, setSiteUrl] = useState(() => getSavedPublicSiteUrl());
  const [savingSiteUrl, setSavingSiteUrl] = useState(false);
  const [siteUrlSavedMsg, setSiteUrlSavedMsg] = useState('');
  const [creating, setCreating] = useState(false);
  const [refreshingGas, setRefreshingGas] = useState(false);
  const [gasRefreshMsg, setGasRefreshMsg] = useState('');
  const [extBankInput, setExtBankInput] = useState('');
  const [extBankStatus, setExtBankStatus] = useState<{
    isExternal: boolean;
    bankId: string;
    bankName: string;
  } | null>(null);
  const [extBankBusy, setExtBankBusy] = useState(false);
  const [extBankMsg, setExtBankMsg] = useState('');
  const [updatingPwds, setUpdatingPwds] = useState(false);
  const [pendingDeleteUsernames, setPendingDeleteUsernames] = useState<string[]>([]);
  const [uniformPasswordDraft, setUniformPasswordDraft] = useState('');
  const [addStudentCount, setAddStudentCount] = useState<number>(5);
  const [createMessage, setCreateMessage] = useState('');
  const [serverPwdCount, setServerPwdCount] = useState<number>(0);
  const [showSlips, setShowSlips] = useState(false);
  const [showReportCards, setShowReportCards] = useState(false);
  const [worldBossForceOpen, setWorldBossForceOpen] = useState(false);
  const [savingWorldBossToggle, setSavingWorldBossToggle] = useState(false);
  const [progressiveUnlockTruthTree, setProgressiveUnlockTruthTree] = useState(false);
  const [savingProgressiveUnlock, setSavingProgressiveUnlock] = useState(false);
  const [questionSubject, setQuestionSubject] = useState<Subject>('mandarin');
  const [questionSearch, setQuestionSearch] = useState('');
  const [questionTypeFilter, setQuestionTypeFilter] = useState<'all' | 'true_false' | 'choice' | 'short_answer'>('all');
  const [onlyImageQuestions, setOnlyImageQuestions] = useState(false);
  const [previewImageQuestion, setPreviewImageQuestion] = useState<Question | null>(null);
  const [gasUrlInput, setGasUrlInput] = useState(() => getConfiguredGasUrl());
  const [copiedGas, setCopiedGas] = useState(false);
  const [syncingGasCore, setSyncingGasCore] = useState(false);
  const [upgradingHeaders, setUpgradingHeaders] = useState(false);
  const [gasSyncFeedback, setGasSyncFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [newTeacherUser, setNewTeacherUser] = useState('');
  const [newTeacherPass, setNewTeacherPass] = useState('');
  const [credMessage, setCredMessage] = useState('');
  const [savingCred, setSavingCred] = useState(false);
  const [cloudImporting, setCloudImporting] = useState(false);
  const [cloudImportMsg, setCloudImportMsg] = useState('');
  const [cloudQuestions, setCloudQuestions] = useState<Record<Subject, Question[]>>({
    mandarin: [],
    math: [],
    social: [],
  });
  const [cloudCounts, setCloudCounts] = useState<Record<Subject, number | null>>({
    mandarin: null,
    math: null,
    social: null,
  });

  async function refreshCloudQuestionCounts() {
    try {
      const [m, ma, s] = await Promise.all([
        repository.fetchQuestions('mandarin', token),
        repository.fetchQuestions('math', token),
        repository.fetchQuestions('social', token),
      ]);
      setCloudQuestions({ mandarin: m, math: ma, social: s });
      setCloudCounts({ mandarin: m.length, math: ma.length, social: s.length });
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    if (tab === 'questions') {
      void refreshCloudQuestionCounts();
      if (repository.mode === 'google_sheets' && repository.getQuestionBankStatus) {
        void repository.getQuestionBankStatus(token).then((res) => {
          if (res.ok) {
            setExtBankStatus({
              isExternal: Boolean(res.isExternal),
              bankId: res.bankId ?? '',
              bankName: res.bankName ?? '',
            });
            if (res.bankId) setExtBankInput(res.bankId);
          }
        });
      }
    }
  }, [tab]);

  async function handleConfirmStorySwitch(continueProgress: boolean) {
    if (!pendingStoryId) return;
    setSavingStory(true);
    setStorySaveMsg('');
    try {
      const next = resolveStorySwitchPlan(storyConfig, pendingStoryId, continueProgress);
      saveLocalStoryConfig(next);
      setStoryConfig(next);
      const pack = getStoryPackById(next.activeStoryId);
      const res = await repository.saveAppSettings(
        {
          [STORY_CONFIG_KEY]: JSON.stringify(next),
          [STORY_PROFILE_KEY]: next.activeProfileId,
        },
        token,
      );
      if (res.ok) {
        setStorySaveMsg(
          continueProgress
            ? `✅ 已切換為【${pack.name}】並延續學生過去全部紀錄（套用新外觀與名稱）！`
            : `✅ 已切換為【${pack.name}】並建立獨立新紀錄槽（${next.activeProfileId}），原始紀錄已安全保留於試算表！`,
        );
      } else {
        setStorySaveMsg(`⚠️ 雲端儲存故事設定失敗：${res.error ?? '請稍後再試'}`);
      }
      setPendingStoryId(null);
    } finally {
      setSavingStory(false);
    }
  }

  async function handleUploadQuestionFileWithMeta(
    file: File,
    meta: {
      subject?: Subject;
      publisher: string;
      gradeSemester: string;
      packName: string;
      unitOverride?: string;
      duplicateMode?: 'append' | 'upsert';
      skipRefresh?: boolean;
    },
  ): Promise<{ ok: boolean; importedCount: number; message: string }> {
    const targetSubject = meta.subject ?? questionSubject;
    const importMode = meta.duplicateMode === 'upsert' ? 'upsert' : 'append';
    setCloudImporting(true);
    if (!meta.skipRefresh) setCloudImportMsg('');
    try {
      const text = await file.text();
      const applyMeta = (qs: Question[]): Question[] =>
        qs.map((q) => ({
          ...q,
          subject: targetSubject,
          publisher: meta.publisher,
          gradeSemester: meta.gradeSemester,
          packName: meta.packName,
          unit: meta.unitOverride || q.unit,
        }));

      // 支援一次上傳「全三科 JSON 題庫包」（{ mandarin: [...], math: [...], social: [...] }）
      if (file.name.toLowerCase().endsWith('.json')) {
        const raw = JSON.parse(text) as unknown;
        if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
          const bundle = raw as Partial<Record<Subject, Question[]>>;
          const subjectsPresent = (['mandarin', 'math', 'social'] as const).filter(
            (s) => Array.isArray(bundle[s]) && (bundle[s]?.length ?? 0) > 0,
          );
          if (subjectsPresent.length > 0) {
            let total = 0;
            for (const subj of subjectsPresent) {
              const tagged = bundle[subj]!.map((q) => ({
                ...q,
                subject: subj,
                publisher: meta.publisher,
                gradeSemester: meta.gradeSemester,
                packName: meta.packName,
                unit: meta.unitOverride || q.unit,
              }));
              const res = await repository.importQuestions(subj, tagged, importMode, token);
              if (!res.ok) {
                const msg = `⚠️ 匯入${getSubjectLabel(subj)}失敗：${res.error ?? '請稍後再試'}`;
                if (!meta.skipRefresh) setCloudImportMsg(msg);
                return { ok: false, importedCount: total, message: msg };
              }
              total += res.importedCount;
            }
            const msg = `✅ 已從「${file.name}」成功匯入共 ${total} 題並標記為【${meta.gradeSemester}・${meta.publisher}・${meta.packName}】（重複題號已自動略過）！`;
            if (!meta.skipRefresh) {
              setCloudImportMsg(msg);
              await refreshCloudQuestionCounts();
            }
            return { ok: true, importedCount: total, message: msg };
          }
        }
      }

      const parsed = parseQuestionsFromFile(text, file.name, targetSubject);
      if (parsed.length === 0) {
        const msg = '⚠️ 檔案中找不到有效題目，請確認 CSV 或 JSON 結構正確。';
        if (!meta.skipRefresh) setCloudImportMsg(msg);
        return { ok: false, importedCount: 0, message: msg };
      }
      const tagged = applyMeta(parsed);
      const res = await repository.importQuestions(targetSubject, tagged, importMode, token);
      if (res.ok) {
        const unitLabel = meta.unitOverride ? `・${meta.unitOverride}` : '';
        const updText = res.updatedCount ? `、覆蓋更新 ${res.updatedCount} 題` : '';
        const msg = `✅ 已從「${file.name}」成功新增 ${res.importedCount} 題${updText}${getSubjectLabel(targetSubject)}題目，並標記為【${meta.gradeSemester}・${meta.publisher}・${meta.packName}${unitLabel}】！`;
        if (!meta.skipRefresh) {
          setCloudImportMsg(msg);
          await refreshCloudQuestionCounts();
        }
        return { ok: true, importedCount: res.importedCount + (res.updatedCount ?? 0), message: msg };
      } else {
        const msg = `⚠️ 雲端匯入失敗：${res.error ?? '請稍後再試'}`;
        if (!meta.skipRefresh) setCloudImportMsg(msg);
        return { ok: false, importedCount: 0, message: msg };
      }
    } catch (err) {
      const msg = `⚠️ 解析檔案失敗：${err instanceof Error ? err.message : '格式錯誤'}`;
      if (!meta.skipRefresh) setCloudImportMsg(msg);
      return { ok: false, importedCount: 0, message: msg };
    } finally {
      setCloudImporting(false);
    }
  }

  async function handleUploadStudentsCsv(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    const parsed = parseStudentsFromCsv(text);
    if (parsed.length === 0) {
      setCreateMessage('⚠️ 找不到有效學生資料，CSV 格式應為：座號,姓名,帳號,密碼');
      return;
    }
    setDraftStudents(parsed);
    setCreateMessage(`✅ 已從「${file.name}」載入 ${parsed.length} 位學生名單，請核對後點選「建立並寫入試算表」！`);
  }

  useEffect(() => {
    try {
      sessionStorage.setItem(SLIP_DRAFT_KEY, JSON.stringify(draftStudents));
    } catch {
      // ignore storage errors
    }
  }, [draftStudents]);

  // 啟動時從雲端試算表讀取「遊戲網站公開網址」並自動同步試算表中的既有學生名單
  useEffect(() => {
    let active = true;
    void (async () => {
      const [settings, rows, pwdRes] = await Promise.all([
        repository.getAppSettings(token),
        repository.fetchClassSummary(token),
        repository.fetchStudentPasswords
          ? repository.fetchStudentPasswords(token)
          : Promise.resolve({ ok: false, passwords: {} as Record<string, string> }),
      ]);
      if (!active) return;
      if (settings.public_site_url) {
        const normalized = saveLocalPublicSiteUrl(settings.public_site_url);
        setSiteUrl(normalized);
        onSiteUrlChange?.(normalized);
      }
      const parsedModules = settings.module_toggles_json
        ? parseModuleToggles(settings.module_toggles_json)
        : { ...DEFAULT_MODULE_TOGGLES };
      setModuleToggles(parsedModules);
      saveLocalModuleToggles(parsedModules);

      const parsedStory = parseStoryConfig(settings[STORY_CONFIG_KEY] ?? null);
      setStoryConfig(parsedStory);
      saveLocalStoryConfig(parsedStory);

      const parsedScope = parseQuestionScope(settings[QUESTION_SCOPE_KEY] ?? null);
      setScopeConfig(parsedScope);
      saveLocalQuestionScope(parsedScope);

      setWorldBossForceOpen(settings.world_boss_force_open === '1');
      setProgressiveUnlockTruthTree(settings.progressive_unlock_truth_tree === '1');
      setSummaryRows(rows);
      const serverPwds = pwdRes.ok ? pwdRes.passwords : {};
      const matchedCount = rows.filter((r) => Boolean(serverPwds[r.username.trim().toLowerCase()]?.trim())).length;
      setServerPwdCount(matchedCount);
      if (rows.length > 0) {
        mergeSheetRowsIntoDraft(rows, serverPwds);
      } else {
        setDraftStudents([]);
      }
    })();
    return () => {
      active = false;
    };
  }, [token]);

  function mergeSheetRowsIntoDraft(
    rows: ClassSummaryRow[],
    serverPasswords?: Record<string, string>,
  ) {
    const sorted = [...rows].sort((a, b) => {
      const na = Number(a.seatNo);
      const nb = Number(b.seatNo);
      if (!Number.isNaN(na) && !Number.isNaN(nb) && na !== nb) return na - nb;
      return a.username.localeCompare(b.username);
    });

    setDraftStudents((prev) => {
      const cachedPwdMap = new Map<string, string>();
      for (const item of prev) {
        const uname = item.username.trim().toLowerCase();
        const pwd = item.password.trim();
        // 避免把舊版預設假資料密碼 1101/1102 帶入真實學生
        const isDummy =
          (item.displayName === '王小明' && pwd === '1101') ||
          (item.displayName === '陳小美' && pwd === '1102');
        if (uname && pwd && !isDummy) {
          cachedPwdMap.set(uname, pwd);
        }
      }

      return sorted.map((r) => {
        const uname = r.username.trim().toLowerCase();
        const serverPwd = serverPasswords?.[uname]?.trim() ?? '';
        return {
          seatNo: r.seatNo ?? '',
          displayName: r.displayName,
          username: r.username,
          password: serverPwd || cachedPwdMap.get(uname) || '',
        };
      });
    });
  }

  async function handleSyncRosterFromSheet() {
    setSyncingRoster(true);
    setCreateMessage('');
    try {
      const [rows, pwdRes] = await Promise.all([
        repository.fetchClassSummary(token),
        repository.fetchStudentPasswords
          ? repository.fetchStudentPasswords(token)
          : Promise.resolve({ ok: false, passwords: {} as Record<string, string> }),
      ]);
      const serverPwds = pwdRes.ok ? pwdRes.passwords : {};
      const loadedPwdCount = rows.filter((r) => Boolean(serverPwds[r.username.trim().toLowerCase()]?.trim())).length;
      setServerPwdCount(loadedPwdCount);
      setSummaryRows(rows);
      if (rows.length > 0) {
        mergeSheetRowsIntoDraft(rows, serverPwds);
        setCreateMessage(
          loadedPwdCount > 0
            ? `✅ 已從試算表同步最新 ${rows.length} 位學生名單，並自動載入 ${loadedPwdCount} 位學生的明碼密碼！`
            : `✅ 已從試算表同步最新 ${rows.length} 位學生名單（尚無雲端備份明碼；輸入或隨機產生密碼後按「✨ 智慧同步至試算表」，未來換電腦登入即會自動顯示）。`,
        );
      } else {
        setDraftStudents([]);
        setCreateMessage('ℹ️ 試算表目前尚無學生帳號，請點選「一鍵產生 1～25 號帳密」或「匯入學生 CSV」建立名單。');
      }
    } finally {
      setSyncingRoster(false);
    }
  }

  async function persistModuleToggles(next: ModuleToggleMap, label: string) {
    setModuleToggles(next);
    saveLocalModuleToggles(next);
    setSavingModules(true);
    setModuleSaveMsg('');
    try {
      const res = await repository.saveAppSettings({ module_toggles_json: JSON.stringify(next) }, token);
      if (res.ok) {
        setModuleSaveMsg(`✅ ${label}（已即時同步至試算表，學生重新整理後立即生效）`);
      } else {
        setModuleSaveMsg(`⚠️ 本機已更新，但寫入試算表失敗：${res.error ?? '請稍後再試'}`);
      }
    } finally {
      setSavingModules(false);
    }
  }

  function handleToggleModule(id: ModuleId) {
    if (CORE_REQUIRED_MODULES.includes(id)) return;
    const next: ModuleToggleMap = { ...moduleToggles, [id]: !moduleToggles[id] };
    const mod = MODULE_REGISTRY.find((m) => m.id === id);
    const stateText = next[id] ? '已開啟' : '已關閉';
    void persistModuleToggles(next, `「${mod?.name ?? id}」${stateText}`);
  }

  function handleToggleSubFeature(subId: SubFeatureId, name: string) {
    const currentlyOn = moduleToggles[subId] !== false;
    const next: ModuleToggleMap = { ...moduleToggles, [subId]: !currentlyOn };
    const stateText = !currentlyOn ? '已開啟' : '已關閉';
    void persistModuleToggles(next, `細部功能「${name}」${stateText}`);
  }

  function handleToggleAllSubFeatures(modId: ModuleId, turnOn: boolean) {
    const subs = getSubFeaturesForModule(modId);
    if (subs.length === 0) return;
    const next: ModuleToggleMap = { ...moduleToggles };
    for (const sf of subs) {
      next[sf.id] = turnOn;
    }
    const mod = MODULE_REGISTRY.find((m) => m.id === modId);
    void persistModuleToggles(
      next,
      `「${mod?.name ?? modId}」全部細部功能已${turnOn ? '開啟' : '關閉'}`,
    );
  }

  function handleApplyModulePreset(preset: 'all_on' | 'focus_quiz') {
    const next: ModuleToggleMap =
      preset === 'all_on'
        ? { ...DEFAULT_MODULE_TOGGLES }
        : {
            ...DEFAULT_MODULE_TOGGLES,
            avatar: false,
            equipment: false,
            skills: false,
            pet: false,
            mount: false,
            shop: false,
            backpack: false,
            island: false,
            'coop-squad': false,
            'honor-board': false,
            'sound-vfx': false,
          };
    const label = preset === 'all_on' ? '已開啟全部冒險功能模組' : '已切換為「專注測驗模式」（僅保留答題戰鬥、題庫錯題與學習歷程）';
    void persistModuleToggles(next, label);
  }

  async function handleToggleProgressiveUnlockTruthTree() {
    setSavingProgressiveUnlock(true);
    try {
      const nextVal = !progressiveUnlockTruthTree;
      const res = await repository.saveAppSettings(
        { progressive_unlock_truth_tree: nextVal ? '1' : '0' },
        token,
      );
      if (res.ok) {
        setProgressiveUnlockTruthTree(nextVal);
        setModuleSaveMsg(
          nextVal
            ? '🌱 已開啟「真理之樹・新手漸進式解鎖」（僅套用於真理之樹故事，其他故事不受影響）！'
            : '✅ 已關閉「真理之樹・新手漸進式解鎖」，學生登入即顯示全部已開啟模組。',
        );
      }
    } finally {
      setSavingProgressiveUnlock(false);
    }
  }

  async function handleToggleWorldBossForceOpen() {
    setSavingWorldBossToggle(true);
    try {
      const nextVal = !worldBossForceOpen;
      const res = await repository.saveAppSettings({ world_boss_force_open: nextVal ? '1' : '0' }, token);
      if (res.ok) {
        setWorldBossForceOpen(nextVal);
        setModuleSaveMsg(
          nextVal
            ? '🔥 已手動開啟「全班世界魔王戰」特別加場（平日也能進場測試／同樂）！'
            : '✅ 已恢復「全班世界魔王戰」為每週六、日 08:00～18:00 限時開放！',
        );
      }
    } finally {
      setSavingWorldBossToggle(false);
    }
  }

  async function handleSaveSiteUrl() {
    setSavingSiteUrl(true);
    setSiteUrlSavedMsg('');
    try {
      const normalized = saveLocalPublicSiteUrl(siteUrl);
      setSiteUrl(normalized);
      onSiteUrlChange?.(normalized);
      const res = await repository.saveAppSettings({ public_site_url: normalized }, token);
      if (res.ok) {
        setSiteUrlSavedMsg(
          repository.mode === 'google_sheets'
            ? '✅ 已儲存至試算表「系統設定 (AppConfig)」並同步套用到通知單、學生網站連結與模擬畫面！'
            : '✅ 已記錄於本機並套用到通知單、學生網站連結與模擬畫面！',
        );
      } else {
        setSiteUrlSavedMsg(`⚠️ 本機已記錄，但寫入試算表失敗：${res.error ?? '請先同步最新 GAS 核心'}`);
      }
    } finally {
      setSavingSiteUrl(false);
    }
  }

  async function loadSummary() {
    setLoadingSummary(true);
    try {
      const [rows, wrongRows, sessRes] = await Promise.all([
        repository.fetchClassSummary(token),
        repository.fetchClassWrongStats(token),
        repository.fetchActiveSessions(token),
      ]);
      setSummaryRows(rows);
      setWrongStats(wrongRows);
      if (sessRes.ok) setActiveSessions(sessRes.sessions ?? []);
      if (cloudQuestions.mandarin.length === 0 && cloudQuestions.math.length === 0 && cloudQuestions.social.length === 0) {
        void refreshCloudQuestionCounts();
      }
    } finally {
      setLoadingSummary(false);
    }
  }

  async function handleKickStudent(targetUserId: string, displayName: string) {
    setKickingUserId(targetUserId);
    try {
      const res = await repository.kickStudentSession(targetUserId, token);
      if (res.ok) {
        setOverviewMessage(`✅ 已強制登出／解鎖【${displayName}】的工作階段，該生現在可於新裝置重新登入。`);
        const sessRes = await repository.fetchActiveSessions(token);
        if (sessRes.ok) setActiveSessions(sessRes.sessions ?? []);
      } else {
        setOverviewMessage(`⚠️ 強制登出失敗：${res.error ?? '請稍後再試'}`);
      }
    } finally {
      setKickingUserId(null);
    }
  }

  useEffect(() => {
    if (tab === 'overview' || tab === 'squads') {
      void loadSummary();
    }
  }, [tab]);

  function handleGenerate25() {
    const generated: StudentCreateInput[] = Array.from({ length: 25 }, (_, i) => {
      const num = String(i + 1).padStart(2, '0');
      return {
        seatNo: num,
        displayName: `${num}號學生`,
        username: `s${num}`,
        password: generateMixed6Password(),
      };
    });
    setDraftStudents(generated);
    setCreateMessage('已產生 1～25 號學生名單與 6 位小寫英數混合密碼，可直接修改姓名或密碼後寫入 Google 試算表！');
  }

  function handleAddMultipleRows(rawCount: number) {
    const count = Math.max(1, Math.min(60, Math.floor(Number(rawCount) || 1)));
    setDraftStudents((prev) => {
      const existingUsernames = new Set(prev.map((s) => s.username.trim().toLowerCase()));
      let maxSeat = prev.reduce((acc, s) => {
        const n = parseInt(String(s.seatNo ?? '').replace(/\D+/g, ''), 10);
        return Number.isFinite(n) && n > acc ? n : acc;
      }, prev.length);

      const appended: StudentCreateInput[] = [];
      for (let i = 0; i < count; i++) {
        maxSeat += 1;
        let numStr = String(maxSeat).padStart(2, '0');
        while (existingUsernames.has(`s${numStr}`)) {
          maxSeat += 1;
          numStr = String(maxSeat).padStart(2, '0');
        }
        existingUsernames.add(`s${numStr}`);
        appended.push({
          seatNo: numStr,
          displayName: `${numStr}號學生`,
          username: `s${numStr}`,
          password: generateMixed6Password(),
        });
      }
      return [...prev, ...appended];
    });
    setCreateMessage(`✅ 已新增 ${count} 位學生（自動接續座號與 6 位英數密碼），核對後請按「建立並寫入試算表」！`);
  }

  function handleRandomizeAllPasswords() {
    setDraftStudents((prev) => prev.map((row) => ({ ...row, password: generateMixed6Password() })));
    setCreateMessage('🎲 已為清單中所有學生重新隨機生成 6 位小寫英數混合密碼（若帳號已存在，請按「同步更新密碼至試算表」生效）！');
  }

  function handleApplyUniformPassword() {
    const pwd = uniformPasswordDraft.trim();
    if (!pwd) {
      setCreateMessage('⚠️ 請先輸入欲統一套用的密碼！');
      return;
    }
    setDraftStudents((prev) => prev.map((row) => ({ ...row, password: pwd })));
    setCreateMessage(`🔑 已將清單中全體學生密碼統一改為「${pwd}」（若帳號已存在，請按「同步更新密碼至試算表」生效）！`);
  }

  async function backupPasswordsToServer(rows: StudentCreateInput[]) {
    if (!repository.saveStudentPasswords) return;
    const map: Record<string, string> = {};
    for (const r of rows) {
      const u = r.username.trim().toLowerCase();
      const p = r.password.trim();
      if (u && p) map[u] = p;
    }
    if (Object.keys(map).length === 0) return;
    const res = await repository.saveStudentPasswords(map, token);
    if (res.ok) {
      setServerPwdCount((prev) => Math.max(prev, Object.keys(map).length));
    }
  }

  async function handleSyncPasswordsToSheet(targetRows?: StudentCreateInput[]) {
    const rows = (targetRows ?? draftStudents).filter((s) => s.username.trim() && s.password.trim());
    if (rows.length === 0) {
      setCreateMessage(
        '⚠️ 沒有填寫新密碼的學生（密碼欄留空代表維持原密碼）。請先輸入新密碼，或按「全部隨機產生 6 位小寫英數密碼」後再同步！',
      );
      return;
    }
    setUpdatingPwds(true);
    setCreateMessage('');
    try {
      const res = await repository.updateStudentPasswords(
        rows.map((r) => ({ username: r.username, password: r.password })),
        token,
      );
      if (res.ok) {
        await backupPasswordsToServer(rows);
        setCreateMessage(
          `✅ 已成功於試算表更新 ${res.updatedCount} 位既有學生的登入密碼，並自動同步跨電腦明碼備份！（別忘了按「匯出個人小通知單」印發新密碼）`,
        );
      } else {
        setCreateMessage(`⚠️ 更新密碼失敗：${res.error ?? '請確認 GAS 核心已同步最新'}`);
      }
    } finally {
      setUpdatingPwds(false);
    }
  }

  function updateRow(idx: number, field: keyof StudentCreateInput, value: string) {
    setDraftStudents((prev) => prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row)));
  }

  function removeRow(idx: number) {
    const removed = draftStudents[idx];
    const uname = removed?.username.trim();
    if (uname) {
      setPendingDeleteUsernames((prev) =>
        prev.includes(uname) ? prev : [...prev, uname],
      );
    }
    setDraftStudents((prev) => prev.filter((_, i) => i !== idx));
  }

  function handleAutoAssignUniqueUsernames() {
    const used = new Set<string>();
    setDraftStudents((prev) =>
      prev.map((row, idx) => {
        const digits = row.seatNo.replace(/\D/g, '');
        const base = `s${digits ? digits.padStart(2, '0') : String(idx + 1).padStart(2, '0')}`;
        let uname = base;
        let suffix = 2;
        while (used.has(uname.toLowerCase())) {
          uname = `${base}_${suffix}`;
          suffix += 1;
        }
        used.add(uname.toLowerCase());
        return { ...row, username: uname };
      }),
    );
    setCreateMessage(
      '✅ 已依座號自動為全班編配唯一登入帳號（s01、s02…）！請按「✨ 智慧同步至試算表」上傳全班資料（先前誤建的「男／女」帳號可於試算表 Users 分頁一併刪除）。',
    );
  }

  async function handleSmartSyncStudentsToSheet() {
    const rowsWithUser = draftStudents.filter((s) => s.username.trim());
    // 檢查是否有重複的登入帳號（例如誤把「性別：男／女」匯入成帳號），若有則立即阻擋並提示一鍵修復
    const countMap = new Map<string, number>();
    for (const r of rowsWithUser) {
      const key = r.username.trim().toLowerCase();
      countMap.set(key, (countMap.get(key) ?? 0) + 1);
    }
    const dupUsers = [...countMap.entries()].filter(([, cnt]) => cnt > 1).map(([u]) => u);
    if (dupUsers.length > 0) {
      setCreateMessage(
        `⚠️ 同步已暫停！偵測到重複的「登入帳號」（${dupUsers.slice(0, 5).join('、')}），同一個帳號只能對應 1 位學生，否則只會寫入這幾個重複帳號！請點擊上方「🔢 依座號自動重編唯一帳號（s01、s02…）」後再按智慧同步。`,
      );
      return;
    }

    const activeSet = new Set(rowsWithUser.map((r) => r.username.trim().toLowerCase()));
    const toDelete = pendingDeleteUsernames.filter((u) => !activeSet.has(u.toLowerCase()));

    if (rowsWithUser.length === 0 && toDelete.length === 0) {
      setCreateMessage('⚠️ 名單中沒有可同步的學生帳號。請先產生或新增學生名單！');
      return;
    }
    if (toDelete.length > 0) {
      const okConfirm = window.confirm(
        `您移除了 ${toDelete.length} 位學生（${toDelete.join('、')}），確定要一併從 Google 試算表刪除這些學生帳號與進度嗎？`,
      );
      if (!okConfirm) return;
    }
    setCreating(true);
    setUpdatingPwds(true);
    setCreateMessage('');
    try {
      // 0. 先從試算表刪除教師在清單中按垃圾桶移除的學生
      let deletedCount = 0;
      if (toDelete.length > 0) {
        const delRes = await repository.deleteStudents(toDelete, token);
        if (!delRes.ok) {
          setCreateMessage(`⚠️ 刪除學生失敗：${delRes.error ?? '請確認 GAS 核心已同步最新'}`);
          return;
        }
        deletedCount = delRes.deletedCount;
        setPendingDeleteUsernames([]);
      }

      // 1. 有填寫密碼的列先嘗試建立尚未存在於試算表的新學生帳號
      const withPwd = rowsWithUser.filter((s) => s.password.trim());
      let createdCount = 0;
      const createdSet = new Set<string>();
      if (withPwd.length > 0) {
        const createRes = await repository.batchCreateStudents(withPwd, token);
        if (!createRes.ok) {
          setCreateMessage(`⚠️ 同步失敗：${createRes.error ?? '請確認 GAS 連線設定'}`);
          return;
        }
        createdCount = createRes.createdCount;
        const skippedSet = new Set((createRes.skippedUsernames ?? []).map((u) => u.trim().toLowerCase()));
        for (const r of withPwd) {
          const uname = r.username.trim().toLowerCase();
          if (!skippedSet.has(uname)) createdSet.add(uname);
        }
      }

      // 2. 針對所有「已存在於試算表」的學生，同步更新姓名暱稱、座號與有填寫的新密碼（密碼留空者維持原密碼）
      const existingToUpdate = rowsWithUser.filter(
        (r) => !createdSet.has(r.username.trim().toLowerCase()),
      );
      let updatedCount = 0;
      if (existingToUpdate.length > 0) {
        const updRes = await repository.updateStudentPasswords(
          existingToUpdate.map((r) => ({
            username: r.username.trim(),
            password: r.password.trim() || undefined,
            displayName: r.displayName.trim() || undefined,
            seatNo: r.seatNo.trim() || undefined,
          })),
          token,
        );
        if (!updRes.ok) {
          setCreateMessage(`⚠️ 更新既有學生姓名／密碼失敗：${updRes.error ?? '請確認 GAS 核心已同步最新'}`);
          return;
        }
        updatedCount = updRes.updatedCount;
      }

      void loadSummary();
      if (withPwd.length > 0) {
        await backupPasswordsToServer(withPwd);
      }

      if (repository.mode === 'google_sheets') {
        setCreateMessage(
          `✅ 智慧同步完成（上傳雲端資料）！新建 ${createdCount} 位、更新 ${updatedCount} 位${
            deletedCount > 0 ? `、刪除 ${deletedCount} 位` : ''
          }學生資料，並已自動同步跨電腦明碼備份！`,
        );
      } else {
        setCreateMessage(
          `⚠️ 目前為【本機測試模式】：已暫存新建 ${createdCount} 位、更新 ${updatedCount} 位${
            deletedCount > 0 ? `、刪除 ${deletedCount} 位` : ''
          }（尚未寫入 Google 試算表，請先在上方貼上 GAS 網址）。`,
        );
      }
    } finally {
      setCreating(false);
      setUpdatingPwds(false);
    }
  }

  function handleExportQuestionsCsv(subject: Subject) {
    const rows = cloudQuestions[subject];
    const header = [
      '題號 (id)', '單元 (unit)', '題型 (type)', '題目內容 (stem)', '注音資料 (zhuyin_json)', '圖片網址 (image_url)',
      '選項A (option_a)', '選項B (option_b)', '選項C (option_c)', '選項D (option_d)',
      '標準答案 (answer)', '錯題說明 (explanation)', '難度 (difficulty)', '簡答同義詞 (accepted_answers)',
    ];
    const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;
    const lines = [
      header.join(','),
      ...rows.map((q) =>
        [
          q.id,
          q.unit,
          q.type,
          q.stem,
          q.zhuyinTokens ? JSON.stringify(q.zhuyinTokens) : '',
          q.imageUrl ?? '',
          q.options[0] ?? '',
          q.options[1] ?? '',
          q.options[2] ?? '',
          q.options[3] ?? '',
          q.answer,
          q.explanation,
          String(q.difficulty),
          (q.acceptedAnswers ?? []).join('|'),
        ]
          .map(escapeCsv)
          .join(','),
      ),
    ];

    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `GBELearning_${subject}_questions.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const totalCloudQuestions =
    cloudQuestions.mandarin.length + cloudQuestions.math.length + cloudQuestions.social.length;

  const filteredQuestions = cloudQuestions[questionSubject].filter((q) => {
    if (questionTypeFilter !== 'all' && q.type !== questionTypeFilter) return false;
    if (onlyImageQuestions && !(q.imageUrl && q.imageUrl.trim())) return false;
    if (questionSearch.trim()) {
      const kw = questionSearch.trim().toLowerCase();
      return (
        q.stem.toLowerCase().includes(kw) ||
        q.unit.toLowerCase().includes(kw) ||
        q.answer.toLowerCase().includes(kw)
      );
    }
    return true;
  });

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-sm font-semibold text-slate-700"
          >
            <ArrowLeft className="w-4 h-4" /> {backButtonLabel}
          </button>
          <div>
            <h2 className="text-xl font-extrabold text-slate-800">老師管理後台</h2>
            <p className="text-xs text-slate-500">
              管理 25 人班級試算表帳號、匯出個人小通知單、檢視全班作答與三科題庫
            </p>
          </div>
        </div>

        <div className="flex gap-2 bg-slate-100 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setTab('accounts')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 ${
              tab === 'accounts' ? 'bg-white text-sky-700 shadow-xs' : 'text-slate-600'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" /> 學生建帳＆小通知單
          </button>
          <button
            type="button"
            onClick={() => setTab('overview')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 ${
              tab === 'overview' ? 'bg-white text-sky-700 shadow-xs' : 'text-slate-600'
            }`}
          >
            <Users className="w-3.5 h-3.5" /> 全班進度總覽
          </button>
          <button
            type="button"
            onClick={() => setTab('questions')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 ${
              tab === 'questions' ? 'bg-white text-sky-700 shadow-xs' : 'text-slate-600'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" /> 試算表題庫 ({totalCloudQuestions})
          </button>
          <button
            type="button"
            onClick={() => setTab('squads')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 ${
              tab === 'squads' ? 'bg-white text-rose-700 shadow-xs' : 'text-slate-600'
            }`}
          >
            <Users className="w-3.5 h-3.5" /> 守望者小隊
          </button>
          <button
            type="button"
            onClick={() => setTab('modules')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 ${
              tab === 'modules' ? 'bg-white text-teal-700 shadow-xs' : 'text-slate-600'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" /> 冒險功能模組
          </button>
          <button
            type="button"
            onClick={() => setTab('settings')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 ${
              tab === 'settings' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600'
            }`}
          >
            <Settings className="w-3.5 h-3.5" /> GAS 程式碼＆教師帳密
          </button>
        </div>
      </div>

      {/* Google 試算表連線狀態與設定區塊 */}
      <div
        className={`rounded-2xl border p-4 space-y-3 ${
          repository.mode === 'google_sheets'
            ? 'bg-emerald-50/80 border-emerald-200'
            : 'bg-amber-50/90 border-amber-300'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-extrabold">
            {repository.mode === 'google_sheets' ? (
              <>
                <Cloud className="w-4 h-4 text-emerald-600" />
                <span className="text-emerald-800">已連線至你的 Google 試算表（所有建帳與進度會即時寫入試算表）</span>
              </>
            ) : (
              <>
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <span className="text-amber-900">
                  目前為「本機測試模式」：資料僅暫存於此瀏覽器，尚未連線至你的 Google 試算表！
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="url"
            value={gasUrlInput}
            onChange={(e) => setGasUrlInput(e.target.value)}
            placeholder="請貼上部署 gas/Code.gs 後的網址（https://script.google.com/macros/s/.../exec）"
            className="flex-1 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono"
          />
          <button
            type="button"
            onClick={() => {
              const cleaned = gasUrlInput.trim();
              clearClassLocalCaches();
              if (cleaned) {
                localStorage.setItem(CUSTOM_GAS_URL_KEY, cleaned);
              } else {
                localStorage.removeItem(CUSTOM_GAS_URL_KEY);
              }
              window.location.reload();
            }}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold shrink-0 cursor-pointer"
          >
            套用 GAS 網址並重新連線
          </button>
          {repository.mode === 'google_sheets' && repository.refreshGasCore && (
            <button
              type="button"
              disabled={refreshingGas}
              onClick={async () => {
                setRefreshingGas(true);
                setGasRefreshMsg('');
                try {
                  const res = await repository.refreshGasCore!(token);
                  setGasRefreshMsg(
                    res.ok
                      ? `✅ ${res.message ?? '已強制從 GitHub 刷新最新 GAS 雲端核心！'}`
                      : `⚠️ 刷新失敗：${res.error ?? '請稍後再試'}`,
                  );
                } finally {
                  setRefreshingGas(false);
                }
              }}
              className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-xs font-bold shrink-0 cursor-pointer"
              title="不必等待 10 分鐘快取，立刻強制讓 Google 試算表載入最新版 gas/core.js"
            >
              {refreshingGas ? '刷新核心中…' : '🔄 立即刷新 GAS 核心'}
            </button>
          )}
        </div>
        {gasRefreshMsg && (
          <div className="rounded-xl bg-teal-50 border border-teal-200 px-3 py-1.5 text-xs font-bold text-teal-800">
            {gasRefreshMsg}
          </div>
        )}

        <p className="text-[11px] text-slate-600 leading-relaxed">
          💡 若要讓全班 25 位學生的電腦／平板打開網址就自動連到你的試算表，請至 GitHub 儲存庫的{' '}
          <code className="bg-white px-1.5 py-0.5 rounded border border-slate-200">
            Settings → Secrets and variables → Actions → Variables
          </code>{' '}
          新增變數{' '}
          <code className="bg-white px-1.5 py-0.5 rounded border border-slate-200">
            {import.meta.env.VITE_APP_CHANNEL === 'beta' ? 'VITE_BETA_GAS_API_URL' : 'VITE_GAS_API_URL'}
          </code>{' '}
          並貼上相同 GAS 網址（重新觸發一次部署即可；正式版與 Beta 版彼此完全隔離，不會互抓資料）。
        </p>
      </div>

      {tab === 'accounts' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-5 shadow-xs">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex-1 min-w-64">
              <label className="block text-xs font-bold text-slate-600 mb-1">
                小通知單 QR Code 網址（預設自動偵測目前網頁路徑；僅供印製通知單與開啟學生端，不會自動新增新網址）
              </label>
              <div className="flex flex-wrap gap-2">
                <input
                  type="url"
                  value={siteUrl}
                  onChange={(e) => {
                    setSiteUrl(e.target.value);
                    setSiteUrlSavedMsg('');
                  }}
                  placeholder="https://twedu-ai.com/GBELearning/"
                  className="flex-1 min-w-56 px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-mono"
                />
                <button
                  type="button"
                  onClick={() => {
                    const detected = new URL('./', window.location.href).toString();
                    setSiteUrl(detected);
                    setSiteUrlSavedMsg('');
                  }}
                  className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
                  title="自動填入目前網站的正確學生端網址"
                >
                  自動偵測
                </button>
                <button
                  type="button"
                  disabled={savingSiteUrl}
                  onClick={() => void handleSaveSiteUrl()}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 disabled:opacity-60 text-white text-xs font-bold shrink-0"
                >
                  {savingSiteUrl ? '儲存中…' : '儲存網址'}
                </button>
              </div>
              {siteUrlSavedMsg && <p className="text-[11px] font-semibold text-emerald-700 mt-1">{siteUrlSavedMsg}</p>}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={syncingRoster}
                onClick={() => void handleSyncRosterFromSheet()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-teal-200 bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-bold disabled:opacity-60"
                title="從 Google 試算表下載最新雲端學生名單到目前畫面（不會覆蓋雲端資料）"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncingRoster ? 'animate-spin' : ''}`} />
                {syncingRoster ? '下載雲端名單中…' : '從試算表同步名單（下載雲端資料）'}
              </button>
              <button
                type="button"
                onClick={handleGenerate25}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold"
              >
                <Wand2 className="w-3.5 h-3.5" /> 一鍵產生 1～25 號帳密
              </button>
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer">
                <Upload className="w-3.5 h-3.5" /> 匯入學生 CSV
                <input type="file" accept=".csv,text/csv" onChange={handleUploadStudentsCsv} className="hidden" />
              </label>
              <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white overflow-hidden">
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={addStudentCount}
                  onChange={(e) => {
                    const v = parseInt(e.target.value, 10);
                    setAddStudentCount(Number.isNaN(v) ? 1 : Math.max(1, Math.min(60, v)));
                  }}
                  aria-label="欲新增學生人數"
                  className="w-14 px-2 py-1.5 text-center text-xs font-extrabold text-slate-800 border-r border-slate-200 focus:outline-none focus:bg-teal-50"
                />
                <button
                  type="button"
                  onClick={() => handleAddMultipleRows(addStudentCount)}
                  className="inline-flex items-center gap-1 px-3 py-2 hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  + 新增 {addStudentCount} 位學生
                </button>
              </div>
              <button
                type="button"
                disabled={creating || updatingPwds}
                onClick={() => void handleSmartSyncStudentsToSheet()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-indigo-600 hover:from-emerald-600 hover:to-indigo-700 disabled:opacity-60 text-white text-xs font-extrabold shadow-xs cursor-pointer"
                title="自動偵測：不存在的帳號直接新建寫入試算表；已存在且有填密碼的帳號自動覆寫更新密碼（留空者維持原密碼）"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {creating || updatingPwds
                  ? '智慧上傳雲端資料中…'
                  : '✨ 智慧同步至試算表（自動建帳＋更新密碼・上傳雲端資料）'}
              </button>
              <button
                type="button"
                onClick={() => setShowSlips(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold shadow-xs"
              >
                <Printer className="w-3.5 h-3.5" /> 匯出個人小通知單
              </button>
            </div>
          </div>

          {/* 密碼與帳號批次管理工具列（依座號重編唯一帳號 ／ 全部隨機生成 6 位英數 ／ 統一修改指定密碼） */}
          <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-slate-50 border border-slate-200 p-3">
            <button
              type="button"
              onClick={handleAutoAssignUniqueUsernames}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-100 hover:bg-teal-200 text-teal-900 text-xs font-extrabold cursor-pointer"
            >
              🔢 依座號自動重編唯一帳號（s01、s02…）
            </button>
            <button
              type="button"
              onClick={handleRandomizeAllPasswords}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-extrabold cursor-pointer"
            >
              <Dices className="w-3.5 h-3.5" /> 全部隨機產生 6 位小寫英數密碼
            </button>
            <div className="flex items-center gap-1.5 flex-1 min-w-[220px]">
              <input
                type="text"
                value={uniformPasswordDraft}
                onChange={(e) => setUniformPasswordDraft(e.target.value)}
                placeholder="輸入統一密碼（例如 abc123）"
                className="flex-1 px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-mono"
              />
              <button
                type="button"
                onClick={handleApplyUniformPassword}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold shrink-0 cursor-pointer"
              >
                統一套用密碼
              </button>
            </div>
          </div>

          {/* 教師專屬 AES-256 加密密碼保險箱（跨電腦查看學生明碼） */}
          <div className="rounded-xl bg-indigo-50/80 border border-indigo-200 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="font-bold text-indigo-950 flex items-center gap-1.5">
              <KeyRound className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>
                已綁定教師 GAS 登入自動顯示明碼密碼（跨電腦免二次解鎖；試算表內仍以密文儲存、學生端無法讀取）
              </span>
            </div>
            <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 shrink-0">
              ☁️ 雲端已備份 {serverPwdCount} 位密碼
            </span>
          </div>

          {createMessage && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm font-semibold text-emerald-800">
              {createMessage}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-600 text-xs">
                  <th className="text-left p-2.5 rounded-tl-xl">座號</th>
                  <th className="text-left p-2.5">學生姓名／暱稱</th>
                  <th className="text-left p-2.5">登入帳號</th>
                  <th className="text-left p-2.5">登入密碼</th>
                  <th className="text-right p-2.5 rounded-tr-xl">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {draftStudents.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-xs text-slate-400">
                      正在從試算表同步班級名單，或尚未建立學生帳號（可點上方「從試算表同步名單」或「一鍵產生 1～25 號帳密」）。
                    </td>
                  </tr>
                )}
                {draftStudents.map((row, idx) => (
                  <tr key={idx}>
                    <td className="p-2 w-24">
                      <input
                        type="text"
                        value={row.seatNo}
                        onChange={(e) => updateRow(idx, 'seatNo', e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-mono"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="text"
                        value={row.displayName}
                        onChange={(e) => updateRow(idx, 'displayName', e.target.value)}
                        placeholder="請輸入姓名"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="text"
                        value={row.username}
                        onChange={(e) => updateRow(idx, 'username', e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-mono"
                      />
                    </td>
                    <td className="p-2">
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          value={row.password}
                          onChange={(e) => updateRow(idx, 'password', e.target.value)}
                          placeholder="已設定（留空不改）"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => updateRow(idx, 'password', generateMixed6Password())}
                          className="p-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 shrink-0 cursor-pointer"
                          title="個別隨機產生 6 位小寫英數密碼"
                        >
                          <Dices className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                    <td className="p-2 text-right whitespace-nowrap">
                      <button
                        type="button"
                        disabled={updatingPwds}
                        onClick={() => void handleSyncPasswordsToSheet([row])}
                        className="px-2 py-1 mr-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold cursor-pointer"
                        title="僅將這位學生的密碼更新寫入試算表"
                      >
                        改密碼
                      </button>
                      <button
                        type="button"
                        onClick={() => removeRow(idx)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                        title="刪除此列"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'overview' && (
        <>
        {/* 線上裝置防重複登入與異地 IP 異常監控卡片 */}
        <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-extrabold text-slate-800 flex items-center gap-2">
                🛡️ 線上裝置＆異地 IP 防代打監控（單一登入鎖定）
                <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  目前在線：{activeSessions.filter((s) => s.isOnline).length} / 30 人
                </span>
                {activeSessions.some((s) => s.alertNote) && (
                  <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700">
                    🚨 異常警示：{activeSessions.filter((s) => s.alertNote).length} 筆
                  </span>
                )}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                同帳號 15 分鐘內禁止於第二台裝置重複登入；若偵測到不同 IP 登入或重複登入攔截會顯示警示。若學生誤關視窗卡住，可點右側「強制登出／解鎖」。
              </p>
            </div>
          </div>

          {activeSessions.length === 0 ? (
            <p className="text-xs text-slate-400 py-2">尚無學生登入紀錄（學生登入後會即時顯示 IP、裝置與異常狀態）。</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 text-slate-600">
                    <th className="text-left p-2">學生</th>
                    <th className="text-left p-2">狀態</th>
                    <th className="text-left p-2">目前 IP</th>
                    <th className="text-left p-2">裝置指紋</th>
                    <th className="text-left p-2">IP／重複登入警示</th>
                    <th className="text-right p-2">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeSessions.map((s) => (
                    <tr key={s.userId} className={s.alertNote ? 'bg-rose-50/50' : ''}>
                      <td className="p-2 font-extrabold text-slate-800">{s.displayName}</td>
                      <td className="p-2">
                        {s.isOnline ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                            ● 在線中
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 font-semibold">
                            已離線
                          </span>
                        )}
                      </td>
                      <td className="p-2 font-mono text-slate-700">{s.ipAddress}</td>
                      <td className="p-2 font-mono text-slate-500">{s.deviceId.slice(0, 8)}</td>
                      <td className="p-2 font-bold text-rose-700">{s.alertNote || '正常'}</td>
                      <td className="p-2 text-right">
                        {s.isOnline && (
                          <button
                            type="button"
                            disabled={kickingUserId === s.userId}
                            onClick={() => void handleKickStudent(s.userId, s.displayName)}
                            className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-extrabold cursor-pointer"
                          >
                            {kickingUserId === s.userId ? '解鎖中…' : '強制登出／解鎖'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-extrabold text-slate-800">全班學生進度與答對率</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                點擊任一學生姓名，即可在新分頁模擬該學生當下進入網站的完整遊戲畫面（唯讀模擬，不影響真實存檔）
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={summaryRows.length === 0}
                onClick={() => setShowReportCards(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-extrabold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> 匯出親師成長報告卡 (PDF)
              </button>
              <button
                type="button"
                onClick={() => void loadSummary()}
                className="text-xs font-bold text-sky-600 hover:underline cursor-pointer"
              >
                重新整理
              </button>
            </div>
          </div>
          {overviewMessage && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs font-semibold text-rose-700">
              {overviewMessage}
            </div>
          )}
          {loadingSummary ? (
            <p className="text-sm text-slate-500 py-8 text-center">載入全班資料中…</p>
          ) : summaryRows.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">尚未建立學生帳號，請先至「學生建帳＆小通知單」新增學生。</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 text-xs">
                    <th className="text-left p-2.5">座號</th>
                    <th className="text-left p-2.5">姓名（點擊模擬學生畫面）</th>
                    <th className="text-left p-2.5">帳號</th>
                    <th className="text-right p-2.5">等級</th>
                    <th className="text-right p-2.5">金幣</th>
                    <th className="text-right p-2.5">答題數</th>
                    <th className="text-right p-2.5">正確率</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {summaryRows.map((row) => (
                    <tr key={row.userId} className="hover:bg-indigo-50/40 transition">
                      <td className="p-2.5 font-mono text-xs">{row.seatNo || '-'}</td>
                      <td className="p-2.5">
                        <button
                          type="button"
                          disabled={previewingUserId === row.userId}
                          onClick={async () => {
                            setPreviewingUserId(row.userId);
                            setOverviewMessage('');
                            try {
                              const res = await repository.fetchStudentSnapshot(row.userId, token);
                              if (!res.ok || !res.user || !res.progress) {
                                setOverviewMessage(`⚠️ 無法載入「${row.displayName}」的遊戲畫面：${res.error ?? '請確認 GAS 核心已同步最新'}`);
                                return;
                              }
                              localStorage.setItem(
                                TEACHER_PREVIEW_STORAGE_KEY,
                                JSON.stringify({ user: res.user, progress: res.progress, createdAt: Date.now() }),
                              );
                              const targetBase = normalizePublicSiteUrl(siteUrl);
                              const previewUrl = new URL('?preview=1', targetBase).toString();
                              window.open(previewUrl, '_blank');
                            } finally {
                              setPreviewingUserId(null);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 font-bold text-indigo-700 hover:text-indigo-900 hover:underline disabled:opacity-60 text-left"
                        >
                          <Eye className="w-4 h-4 shrink-0" />
                          <span>{row.displayName}</span>
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                            {previewingUserId === row.userId ? '載入中…' : '模擬畫面'}
                          </span>
                        </button>
                      </td>
                      <td className="p-2.5 font-mono text-xs text-slate-500">{row.username}</td>
                      <td className="p-2.5 text-right">Lv.{row.level}</td>
                      <td className="p-2.5 text-right font-bold text-amber-700">{row.coins}</td>
                      <td className="p-2.5 text-right">{row.totalAnswered}</td>
                      <td className="p-2.5 text-right font-bold text-emerald-700">{row.correctRate}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* 🔥 全班高頻錯題排行榜（課堂檢討專用） */}
        <div className="mt-6 bg-white rounded-3xl border border-rose-200/80 p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-extrabold text-slate-800 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-500" />
                全班高頻錯題排行榜（Top 30・課堂檢討專用）
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                自動彙整全班作答紀錄與錯題本，一眼找出最多同學答錯的題目與迷思概念（支援數學上下分數與題目附圖顯示）。
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(['all', 'mandarin', 'math', 'social'] as const).map((subj) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setWrongSubjectFilter(subj)}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
                    wrongSubjectFilter === subj
                      ? 'bg-rose-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {subj === 'all' ? `全部 (${wrongStats.length})` : getSubjectLabel(subj)}
                </button>
              ))}
            </div>
          </div>

          {(() => {
            const qMap = new Map<string, Question>();
            for (const q of [...cloudQuestions.mandarin, ...cloudQuestions.math, ...cloudQuestions.social]) {
              qMap.set(q.id, q);
            }
            const visibleStats = wrongStats.filter(
              (r) => wrongSubjectFilter === 'all' || r.subject === wrongSubjectFilter,
            );

            if (loadingSummary) {
              return <p className="text-sm text-slate-500 py-6 text-center">統計全班錯題中…</p>;
            }
            if (visibleStats.length === 0) {
              return (
                <p className="text-sm text-slate-500 py-6 text-center">
                  目前此篩選尚無全班錯題紀錄（學生開始闖關作答後會自動彙整排行）。
                </p>
              );
            }

            return (
              <div className="space-y-3">
                {visibleStats.map((stat, idx) => {
                  const q = qMap.get(stat.questionId);
                  return (
                    <div
                      key={stat.questionId}
                      className="rounded-2xl border border-rose-100 bg-rose-50/30 p-4 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="w-6 h-6 rounded-full bg-rose-600 text-white text-xs font-extrabold flex items-center justify-center">
                            {idx + 1}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800 text-[11px] font-extrabold">
                            {getSubjectLabel(stat.subject)}
                          </span>
                          <span className="font-mono text-xs font-bold text-slate-500">{stat.questionId}</span>
                          {q && <span className="text-xs text-slate-500">{q.unit}</span>}
                        </div>
                        <div className="flex items-center gap-2 text-xs font-extrabold">
                          <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700">
                            累計錯 {stat.wrongCount} 次
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                            {stat.uniqueStudents} 位同學曾答錯
                          </span>
                        </div>
                      </div>

                      {q ? (
                        <div className="space-y-2">
                          <p className="text-sm font-bold text-slate-800 leading-relaxed">
                            <MathRichText text={q.stem} enabled={q.subject === 'math'} />
                          </p>
                          {q.imageUrl && (
                            <img
                              src={resolveQuestionImageUrl(q.imageUrl)}
                              alt="題目附圖"
                              className="max-h-40 rounded-xl border border-slate-200 bg-white p-1 object-contain"
                            />
                          )}
                          <div className="flex flex-wrap gap-3 text-xs">
                            <span className="font-extrabold text-emerald-700">
                              正解：<MathRichText text={q.answer} enabled={q.subject === 'math'} />
                            </span>
                            {q.explanation && (
                              <span className="text-amber-900">
                                💡 解析：<MathRichText text={q.explanation} enabled={q.subject === 'math'} />
                              </span>
                            )}
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500">（題目尚未載入於試算表題庫，題號：{stat.questionId}）</p>
                      )}

                      {stat.studentNames.length > 0 && (
                        <div className="text-[11px] text-slate-600 pt-1 border-t border-rose-100/80">
                          <span className="font-bold text-slate-700">曾答錯學生：</span>
                          {stat.studentNames.join('、')}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>
        </>
      )}

      {tab === 'questions' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-extrabold text-indigo-900 flex items-center gap-2">
              <CloudUpload className="w-4 h-4 text-indigo-600" />
              雲端題庫管理模組（科目／出版社／年級／題庫包／單元）
              {repository.mode === 'google_sheets' && (
                <span className="font-normal text-indigo-700">
                  ｜目前題數：國語 {cloudCounts.mandarin ?? '…'}・數學 {cloudCounts.math ?? '…'}・社會{' '}
                  {cloudCounts.social ?? '…'}
                </span>
              )}
            </div>
            {repository.mode === 'google_sheets' && (
              <button
                type="button"
                onClick={() => void refreshCloudQuestionCounts()}
                className="inline-flex items-center gap-1 text-xs font-bold text-indigo-700 hover:underline cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" /> 重新讀取雲端題庫
              </button>
            )}
          </div>

          {/* 📚 方案 A：外部共用題庫試算表設定（跨班／換學年免重建題庫） */}
          {repository.mode === 'google_sheets' && repository.setQuestionBankSpreadsheet && (
            <div className="rounded-2xl border-2 border-indigo-200 bg-gradient-to-r from-indigo-50/80 via-white to-sky-50/70 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-extrabold text-indigo-950 flex items-center gap-1.5">
                    🌐 外部共用題庫試算表（換班級／新學年免重建題庫）
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                        extBankStatus?.isExternal
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : 'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}
                    >
                      {extBankStatus?.isExternal
                        ? `已連線外部題庫：${extBankStatus.bankName}`
                        : '目前使用本班試算表'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    建立一份獨立的 Google 試算表放共用題庫（<strong>完全不用部署 GAS</strong>），在此貼上網址即可讓多班級共用同一份題庫；學生端無法看到題庫網址，安全且享 5 分鐘分段快取！
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={extBankInput}
                  onChange={(e) => setExtBankInput(e.target.value)}
                  placeholder="貼上共用題庫 Google 試算表網址（https://docs.google.com/spreadsheets/d/...）或試算表 ID"
                  className="flex-1 px-3 py-2 rounded-xl border border-indigo-200 bg-white text-xs font-mono"
                />
                <button
                  type="button"
                  disabled={extBankBusy || !extBankInput.trim()}
                  onClick={async () => {
                    setExtBankBusy(true);
                    setExtBankMsg('');
                    try {
                      const res = await repository.setQuestionBankSpreadsheet!(extBankInput.trim(), token);
                      if (res.ok) {
                        setExtBankStatus({
                          isExternal: Boolean(res.isExternal),
                          bankId: res.bankId ?? '',
                          bankName: res.bankName ?? '',
                        });
                        setExtBankMsg(
                          `✅ 已切換至外部共用題庫【${res.bankName}】（國語 ${res.counts?.mandarin ?? 0}・數學 ${res.counts?.math ?? 0}・社會 ${res.counts?.social ?? 0} 題）！`,
                        );
                        void refreshCloudQuestionCounts();
                      } else {
                        setExtBankMsg(`⚠️ ${res.error ?? '連線外部題庫失敗'}`);
                      }
                    } finally {
                      setExtBankBusy(false);
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-extrabold shrink-0 cursor-pointer"
                >
                  {extBankBusy ? '連線中…' : '🔗 套用共用題庫'}
                </button>
                {extBankStatus?.isExternal && (
                  <>
                    <button
                      type="button"
                      disabled={extBankBusy}
                      onClick={async () => {
                        if (!window.confirm('確定要將「本班試算表」的既有題庫複製到外部共用題庫（已存在的題號會自動去重略過）嗎？')) return;
                        setExtBankBusy(true);
                        setExtBankMsg('');
                        try {
                          const res = await repository.migrateLocalQuestionsToExternal!(token);
                          if (res.ok) {
                            setExtBankMsg(
                              `📤 搬移完成！共複製 ${res.totalCopied ?? 0} 題至【${res.bankName}】（國 ${res.copiedCounts?.mandarin ?? 0}・數 ${res.copiedCounts?.math ?? 0}・社 ${res.copiedCounts?.social ?? 0}）！`,
                            );
                            void refreshCloudQuestionCounts();
                          } else {
                            setExtBankMsg(`⚠️ ${res.error ?? '搬移失敗'}`);
                          }
                        } finally {
                          setExtBankBusy(false);
                        }
                      }}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-extrabold shrink-0 cursor-pointer"
                    >
                      📤 一鍵複製本表題庫過去
                    </button>
                    <button
                      type="button"
                      disabled={extBankBusy}
                      onClick={async () => {
                        setExtBankBusy(true);
                        setExtBankMsg('');
                        try {
                          const res = await repository.setQuestionBankSpreadsheet!('', token);
                          if (res.ok) {
                            setExtBankStatus({ isExternal: false, bankId: '', bankName: res.bankName ?? '' });
                            setExtBankInput('');
                            setExtBankMsg('↩️ 已切回使用本班試算表內的題庫。');
                            void refreshCloudQuestionCounts();
                          }
                        } finally {
                          setExtBankBusy(false);
                        }
                      }}
                      className="px-3 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold shrink-0 cursor-pointer"
                    >
                      ↩️ 切回本表
                    </button>
                  </>
                )}
              </div>

              {extBankMsg && (
                <div className="rounded-xl bg-white border border-indigo-200 px-3 py-2 text-xs font-bold text-indigo-900">
                  {extBankMsg}
                </div>
              )}
            </div>
          )}

          <QuestionBankManagerPanel
            token={token}
            questionSubject={questionSubject}
            onChangeSubject={setQuestionSubject}
            cloudQuestions={cloudQuestions}
            cloudImporting={cloudImporting}
            cloudImportMsg={cloudImportMsg}
            scopeConfig={scopeConfig}
            onScopeChange={setScopeConfig}
            onUploadWithMeta={handleUploadQuestionFileWithMeta}
            onRefreshQuestions={refreshCloudQuestionCounts}
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              {(['mandarin', 'math', 'social'] as const).map((subj) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setQuestionSubject(subj)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold ${
                    questionSubject === subj ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {getSubjectLabel(subj)}（{cloudQuestions[subj].length} 題）
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => handleExportQuestionsCsv(questionSubject)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold"
            >
              <Download className="w-3.5 h-3.5" /> 匯出{getSubjectLabel(questionSubject)}題庫 CSV（貼入 Google 試算表）
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={questionSearch}
              onChange={(e) => setQuestionSearch(e.target.value)}
              placeholder="搜尋題目關鍵字、單元或答案…"
              className="flex-1 min-w-52 px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
            />
            {(['all', 'true_false', 'choice', 'short_answer'] as const).map((tp) => (
              <button
                key={tp}
                type="button"
                onClick={() => setQuestionTypeFilter(tp)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                  questionTypeFilter === tp
                    ? 'bg-sky-50 border-sky-400 text-sky-800'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                {tp === 'all' ? '全部題型' : getQuestionTypeLabel(tp)}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setOnlyImageQuestions((v) => !v)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                onlyImageQuestions
                  ? 'bg-amber-100 border-amber-400 text-amber-900'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              🖼️ 只看有圖題（{cloudQuestions[questionSubject].filter((q) => Boolean(q.imageUrl?.trim())).length}）
            </button>
            <span className="text-xs text-slate-500 ml-auto">符合 {filteredQuestions.length} 題（顯示前 60 題）</span>
          </div>

          <div className="space-y-3">
            {filteredQuestions.slice(0, 60).map((q) => {
              const resolvedImg = resolveQuestionImageUrl(q.imageUrl);
              return (
                <div key={q.id} className="rounded-2xl border border-slate-200 p-4 space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-bold text-slate-500">{q.id}</span>
                    <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-700 font-bold">
                      {getQuestionTypeLabel(q.type)}
                    </span>
                    <span className="text-slate-500">{q.unit}</span>
                    {resolvedImg && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">
                        🖼️ 看圖題（點圖放大）
                      </span>
                    )}
                  </div>
                  <div className="flex flex-col sm:flex-row gap-3 items-start">
                    {resolvedImg && (
                      <button
                        type="button"
                        onClick={() => setPreviewImageQuestion(q)}
                        className="shrink-0 rounded-xl border-2 border-slate-200 hover:border-indigo-400 bg-white p-1.5 shadow-2xs transition cursor-zoom-in"
                        title="點擊放大檢視題目配圖"
                      >
                        <img
                          src={resolvedImg}
                          alt={q.id}
                          className="w-40 h-24 object-contain"
                        />
                      </button>
                    )}
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <p className="font-bold text-slate-800 text-sm">{q.stem}</p>
                      <p className="text-xs text-emerald-700 font-bold">正解：{q.answer}</p>
                      <p className="text-xs text-amber-900 bg-amber-50 rounded-lg px-2.5 py-1.5">
                        解析：{q.explanation}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 題目配圖放大檢視燈箱 */}
          {previewImageQuestion && (
            <div
              className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4"
              onClick={() => setPreviewImageQuestion(null)}
            >
              <div
                className="bg-white rounded-3xl max-w-2xl w-full p-5 shadow-2xl space-y-3 border border-slate-200"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-extrabold text-indigo-900 flex items-center gap-2">
                    <span className="font-mono bg-indigo-50 px-2 py-0.5 rounded-lg border border-indigo-200">
                      {previewImageQuestion.id}
                    </span>
                    <span>{previewImageQuestion.unit}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewImageQuestion(null)}
                    className="px-3 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold cursor-pointer"
                  >
                    ✕ 關閉
                  </button>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 flex items-center justify-center">
                  <img
                    src={resolveQuestionImageUrl(previewImageQuestion.imageUrl)}
                    alt={previewImageQuestion.id}
                    className="max-h-[55vh] w-auto object-contain rounded-lg bg-white"
                  />
                </div>
                <p className="text-sm font-bold text-slate-800">{previewImageQuestion.stem}</p>
                <p className="text-xs font-extrabold text-emerald-700">正解：{previewImageQuestion.answer}</p>
                <p className="text-xs text-amber-900 bg-amber-50 rounded-xl px-3 py-2">
                  解析：{previewImageQuestion.explanation}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'squads' && <TeacherSquadAdminTab token={token} students={summaryRows} />}

      {tab === 'modules' && (
        <div className="space-y-5">
          {/* 故事（遊戲情境）模組切換卡片 */}
          <div className="bg-white rounded-3xl border border-indigo-200 p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <h3 className="text-base font-extrabold text-indigo-950 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-indigo-600" />
                  故事（遊戲情境）模組設定
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  切換故事模組會同步更換以下 <strong>9 大表現模組</strong>（外觀、名稱、NPC、配樂），學習題庫與成績紀錄完全不受影響。每次切換時皆會先與你確認要「延續過去紀錄」還是「保留原始紀錄並開新紀錄」。
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-extrabold">
                目前紀錄模式：
                {storyConfig.continueProgress ? '延續紀錄' : '獨立新紀錄'}（槽位：{storyConfig.activeProfileId}）
              </span>
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <label className="flex-1 min-w-60 space-y-1">
                <span className="text-[11px] font-bold text-slate-600 block">目前啟用的故事模組</span>
                <select
                  value={storyConfig.activeStoryId}
                  onChange={(e) => setPendingStoryId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-extrabold text-slate-800"
                >
                  {STORY_PACKS.map((pack) => {
                    const st = getStoryCompletionStatus(pack.id);
                    return (
                      <option key={pack.id} value={pack.id}>
                        {pack.name}（{pack.subtitle}）
                        {st.completed ? '' : `〔未完工 ${st.pct}%〕`}
                      </option>
                    );
                  })}
                </select>
              </label>
              <button
                type="button"
                disabled={savingStory}
                onClick={() => setPendingStoryId(storyConfig.activeStoryId)}
                className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-extrabold cursor-pointer"
              >
                確認／變更紀錄延續方式
              </button>
            </div>

            {(() => {
              const activePack = getStoryPackById(storyConfig.activeStoryId);
              return (
                <div className="rounded-2xl bg-indigo-50/60 border border-indigo-100 p-4 space-y-2.5">
                  <div className="text-xs font-bold text-indigo-900">
                    【{activePack.name}】— {activePack.description}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {ALL_STORY_SWITCHED_MODULES.map((m) => (
                      <span
                        key={m.id}
                        className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white border border-indigo-200 text-indigo-800"
                      >
                        🎨 {m.label}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })()}

            {storySaveMsg && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-bold text-emerald-800">
                {storySaveMsg}
              </div>
            )}
          </div>

          <div className="bg-white rounded-3xl border border-orange-200 p-5 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-orange-950">
                🔥 週末限時「全班世界魔王戰」排程控制（綁定於「守望者小隊組隊」模組・預設週六、日 08:00～18:00）
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {moduleToggles['coop-squad'] !== false
                  ? '若想於平日課堂測試或加開班級同樂場，可手動開啟「特別加場」；關閉後即自動回歸每週六、日 08:00～18:00 開放。'
                  : '目前「守望者小隊組隊＆週末世界王」模組已關閉，世界魔王戰已同步停用（重新開啟小隊模組後即可控制）。'}
              </p>
            </div>
            <button
              type="button"
              disabled={savingWorldBossToggle || moduleToggles['coop-squad'] === false}
              onClick={() => void handleToggleWorldBossForceOpen()}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                worldBossForceOpen
                  ? 'bg-orange-500 hover:bg-orange-600 text-white'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              {moduleToggles['coop-squad'] === false
                ? '已隨小隊模組關閉'
                : worldBossForceOpen
                  ? '🔥 特別加場開放中（點擊回歸週末排程）'
                  : '目前依週末排程（點擊開啟平日加場）'}
            </button>
          </div>

          <div className="bg-white rounded-3xl border border-emerald-200 p-5 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-emerald-900">
                🌱 真理之樹「新手漸進式解鎖」引導模式（僅限真理之樹）
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                開啟後僅在「真理之樹」故事生效（夢想打工島、律動星系等其他故事不受影響）：新手先專注答題 → 通關 1 場解鎖裝備／換裝／技能 → 通關 3 場解鎖寵物／商店／小島 → 通關 5 場解鎖小隊與榮譽榜。
              </p>
            </div>
            <button
              type="button"
              disabled={savingProgressiveUnlock}
              onClick={() => void handleToggleProgressiveUnlockTruthTree()}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer disabled:opacity-45 ${
                progressiveUnlockTruthTree
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              {progressiveUnlockTruthTree
                ? '🌱 漸進式解鎖已開啟（點擊關閉）'
                : '目前全模組直接開放（點擊開啟漸進解鎖）'}
            </button>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold text-slate-800 flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-teal-600" />
                冒險功能模組開關控制（同步至全班學生端）
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                可依課堂節奏隨時開啟或暫時隱藏學生端功能模組（例如測驗時暫關捏臉、小島、寵物或音效），設定會自動存入 Google 試算表。
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={savingModules}
                onClick={() => handleApplyModulePreset('all_on')}
                className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-extrabold cursor-pointer disabled:opacity-60"
              >
                全部開啟
              </button>
              <button
                type="button"
                disabled={savingModules}
                onClick={() => handleApplyModulePreset('focus_quiz')}
                className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-extrabold cursor-pointer disabled:opacity-60"
              >
                專注測驗模式
              </button>
            </div>
          </div>

          {moduleSaveMsg && (
            <div className="rounded-xl bg-teal-50 border border-teal-200 px-4 py-2.5 text-xs font-bold text-teal-800">
              {moduleSaveMsg}
            </div>
          )}

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
            {MODULE_REGISTRY.filter((m) => !m.teacherOnly).map((mod) => {
              const isCore = CORE_REQUIRED_MODULES.includes(mod.id);
              const enabled = isCore || moduleToggles[mod.id] !== false;
              const subFeatures = getSubFeaturesForModule(mod.id);
              const activeSubCount = subFeatures.filter((sf) =>
                isSubFeatureEnabled(moduleToggles, sf.id),
              ).length;
              const isExpanded = Boolean(expandedModuleSubs[mod.id]);
              return (
                <div
                  key={mod.id}
                  className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition ${
                    enabled ? 'bg-white border-slate-200 shadow-xs' : 'bg-slate-50 border-slate-200/80 opacity-75'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-slate-800 text-sm">{mod.name}</span>
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full shrink-0 ${
                          isCore
                            ? 'bg-sky-100 text-sky-700'
                            : enabled
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {isCore ? '核心常駐' : enabled ? '已開啟' : '已關閉'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 leading-relaxed">{mod.description}</p>
                  </div>

                  <div className="space-y-2.5 pt-2 border-t border-slate-100">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-slate-500">
                        {isCore ? '登入與雲端存檔必備模組' : enabled ? '學生端正常顯示' : '學生端已隱藏'}
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={enabled}
                        disabled={isCore || savingModules}
                        onClick={() => handleToggleModule(mod.id)}
                        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                          isCore
                            ? 'bg-sky-400 cursor-not-allowed opacity-70'
                            : enabled
                              ? 'bg-teal-600 cursor-pointer'
                              : 'bg-slate-300 cursor-pointer'
                        }`}
                        title={isCore ? '核心模組不可關閉' : enabled ? '點擊關閉此模組' : '點擊開啟此模組'}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                            enabled ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>

                    {subFeatures.length > 0 && (
                      <div className="pt-1.5 border-t border-slate-100/80 space-y-2">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedModuleSubs((prev) => ({
                              ...prev,
                              [mod.id]: !prev[mod.id],
                            }))
                          }
                          className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-slate-50 hover:bg-teal-50/70 text-[11px] font-extrabold text-slate-700 transition cursor-pointer"
                        >
                          <span>
                            ⚙️ 細部功能開關（{activeSubCount}/{subFeatures.length}）
                          </span>
                          <span>{isExpanded ? '▲ 收合' : '▼ 展開'}</span>
                        </button>

                        {isExpanded && (
                          <div className="space-y-1.5 pt-1">
                            {!enabled && (
                              <div className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1">
                                主模組目前已關閉，所有細部功能將一併暫停；開啟主模組後下方設定即生效。
                              </div>
                            )}
                            <div className="flex items-center justify-end gap-1.5 pb-0.5">
                              <button
                                type="button"
                                disabled={!enabled || savingModules}
                                onClick={() => handleToggleAllSubFeatures(mod.id, true)}
                                className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 hover:bg-emerald-100 disabled:opacity-40 cursor-pointer"
                              >
                                子項全開
                              </button>
                              <button
                                type="button"
                                disabled={!enabled || savingModules}
                                onClick={() => handleToggleAllSubFeatures(mod.id, false)}
                                className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-40 cursor-pointer"
                              >
                                子項全關
                              </button>
                            </div>
                            {subFeatures.map((sf) => {
                              const subOn = moduleToggles[sf.id] !== false;
                              return (
                                <div
                                  key={sf.id}
                                  className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-slate-50/90 border border-slate-100"
                                >
                                  <div className="min-w-0">
                                    <div className="text-[11px] font-extrabold text-slate-800 truncate">
                                      {sf.name}
                                    </div>
                                    <div className="text-[10px] text-slate-500 leading-tight">
                                      {sf.description}
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    role="switch"
                                    aria-checked={enabled && subOn}
                                    disabled={!enabled || savingModules}
                                    onClick={() => handleToggleSubFeature(sf.id, sf.name)}
                                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors disabled:opacity-40 ${
                                      enabled && subOn
                                        ? 'bg-teal-600 cursor-pointer'
                                        : 'bg-slate-300 cursor-pointer'
                                    }`}
                                    title={subOn ? `關閉「${sf.name}」` : `開啟「${sf.name}」`}
                                  >
                                    <span
                                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                                        enabled && subOn ? 'translate-x-4.5' : 'translate-x-0.5'
                                      }`}
                                    />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          </div>

          {/* 切換故事模組：確認是否延續學生過去紀錄彈窗 */}
          {pendingStoryId && (
            <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl border border-indigo-200 shadow-2xl max-w-lg w-full p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-lg font-extrabold text-slate-900">
                      是否延續學生過去的遊戲紀錄？
                    </h4>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      即將套用故事模組：<strong>【{getStoryPackById(pendingStoryId).name}】</strong>。
                      請選擇是否保留全班學生既有的等級、金幣、裝備、關卡、寵物、坐騎與技能紀錄：
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    disabled={savingStory}
                    onClick={() => void handleConfirmStorySwitch(true)}
                    className="w-full text-left p-4 rounded-2xl border-2 border-emerald-300 bg-emerald-50 hover:bg-emerald-100 transition cursor-pointer"
                  >
                    <div className="text-sm font-extrabold text-emerald-900">
                      ✅ 同意延續過去紀錄
                    </div>
                    <p className="text-xs text-emerald-800 mt-0.5 leading-relaxed">
                      學生所有等級、金幣、裝備、關卡與技能皆完整保留，僅切換為新故事的所有美術外觀與名稱。
                    </p>
                  </button>

                  <button
                    type="button"
                    disabled={savingStory}
                    onClick={() => void handleConfirmStorySwitch(false)}
                    className="w-full text-left p-4 rounded-2xl border-2 border-indigo-300 bg-indigo-50 hover:bg-indigo-100 transition cursor-pointer"
                  >
                    <div className="text-sm font-extrabold text-indigo-900">
                      🆕 不同意（保留原始紀錄，建立新紀錄）
                    </div>
                    <p className="text-xs text-indigo-800 mt-0.5 leading-relaxed">
                      原本故事的進度紀錄會安全保留在試算表中（絕不刪除），並為此故事建立全新的獨立紀錄槽；未來隨時可切回原故事還原紀錄。
                    </p>
                  </button>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    disabled={savingStory}
                    onClick={() => setPendingStoryId(null)}
                    className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-600 cursor-pointer"
                  >
                    取消
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'settings' && (
        <div className="space-y-6">
          {/* 區塊一：一鍵複製 GAS 程式碼 */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-800">
                  首次使用：複製 GAS 永久啟動器（Code.gs，只需部署一次！）
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  本啟動器會自動從你的 GitHub 抓取最新 <code className="bg-slate-100 px-1 rounded">gas/core.js</code> 並快取 10 分鐘，以後平台更新功能時<strong>完全不用再重新複製或新增部署作業</strong>。
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {repository.mode === 'google_sheets' && (
                  <>
                    <button
                      type="button"
                      disabled={syncingGasCore || upgradingHeaders}
                      onClick={async () => {
                        const url = getConfiguredGasUrl();
                        if (!url) {
                          setGasSyncFeedback({ ok: false, text: '⚠️ 尚未設定 GAS 試算表網址，無法同步。' });
                          return;
                        }
                        setSyncingGasCore(true);
                        setGasSyncFeedback({ ok: true, text: '⏳ 正在向 Google Apps Script 發送強制更新指令，請稍候 1～3 秒…' });
                        try {
                          const r = await fetch(url, {
                            method: 'POST',
                            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                            body: JSON.stringify({ action: 'refreshRemote' }),
                          });
                          const data = (await r.json()) as { ok?: boolean; message?: string; error?: string };
                          const ts = new Date().toLocaleTimeString('zh-TW', { hour12: false });
                          const msg = data.ok
                            ? `✅ [${ts}] ${data.message ?? '已強制刷新雲端核心！'}`
                            : `⚠️ [${ts}] ${data.error ?? '刷新失敗'}`;
                          setGasSyncFeedback({ ok: Boolean(data.ok), text: msg });
                          setCredMessage(msg);
                        } catch (err) {
                          const msg = `⚠️ 無法連線至 GAS 網址：${err instanceof Error ? err.message : '網路錯誤'}`;
                          setGasSyncFeedback({ ok: false, text: msg });
                          setCredMessage(msg);
                        } finally {
                          setSyncingGasCore(false);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-60 text-white text-xs font-extrabold shadow-xs shrink-0 cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${syncingGasCore ? 'animate-spin' : ''}`} />
                      {syncingGasCore ? '同步 GAS 核心中…' : '立即同步最新 GAS 核心'}
                    </button>
                    <button
                      type="button"
                      disabled={syncingGasCore || upgradingHeaders}
                      onClick={async () => {
                        const url = getConfiguredGasUrl();
                        if (!url) {
                          setGasSyncFeedback({ ok: false, text: '⚠️ 尚未設定 GAS 試算表網址，無法套用標題。' });
                          return;
                        }
                        setUpgradingHeaders(true);
                        setGasSyncFeedback({ ok: true, text: '⏳ 正在同步核心並更新試算表中英雙語標題，請稍候…' });
                        try {
                          await fetch(url, {
                            method: 'POST',
                            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                            body: JSON.stringify({ action: 'refreshRemote' }),
                          });
                          const r = await fetch(url, {
                            method: 'POST',
                            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                            body: JSON.stringify({ action: 'upgradeBilingualHeaders', token }),
                          });
                          const data = (await r.json()) as { ok?: boolean; message?: string; error?: string };
                          const ts = new Date().toLocaleTimeString('zh-TW', { hour12: false });
                          const msg = data.ok
                            ? `✅ [${ts}] ${data.message ?? '已更新為中英雙語標題！'}`
                            : `⚠️ [${ts}] ${data.error ?? '更新失敗'}`;
                          setGasSyncFeedback({ ok: Boolean(data.ok), text: msg });
                          setCredMessage(msg);
                        } catch (err) {
                          const msg = `⚠️ 無法連線至 GAS 網址：${err instanceof Error ? err.message : '網路錯誤'}`;
                          setGasSyncFeedback({ ok: false, text: msg });
                          setCredMessage(msg);
                        } finally {
                          setUpgradingHeaders(false);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white text-xs font-extrabold shadow-xs shrink-0 cursor-pointer"
                    >
                      {upgradingHeaders ? '⏳ 套用標題中…' : '🏷️ 套用「中文 (英文)」試算表標題'}
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(gasCodeRaw);
                    setCopiedGas(true);
                    setTimeout(() => setCopiedGas(false), 2500);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold shadow-xs shrink-0"
                >
                  <Copy className="w-4 h-4" /> {copiedGas ? '已複製永久啟動器！' : '一鍵複製 Code.gs（僅部署一次）'}
                </button>
              </div>
            </div>

            {gasSyncFeedback && (
              <div
                className={`rounded-xl px-3.5 py-2.5 text-xs font-extrabold border ${
                  gasSyncFeedback.ok
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                {gasSyncFeedback.text}
              </div>
            )}

            <pre className="bg-slate-900 text-slate-100 rounded-2xl p-4 text-[11px] font-mono overflow-x-auto max-h-80 leading-relaxed">
              <code>{gasCodeRaw}</code>
            </pre>
          </div>

          {/* 區塊二：修改教師後台帳密（寫入試算表 Users 分頁） */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-indigo-600" />
              <div>
                <h3 className="text-base font-extrabold text-slate-800">修改教師後台登入帳號與密碼</h3>
                <p className="text-xs text-slate-500">
                  更新後的教師帳密會直接加密寫入 Google 試算表 <code className="bg-slate-100 px-1 rounded">Users</code> 分頁，不會顯示在任何登入畫面上。
                </p>
              </div>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingCred(true);
                setCredMessage('');
                try {
                  const res = await repository.updateTeacherCredentials(newTeacherUser, newTeacherPass, token);
                  if (res.ok) {
                    setCredMessage(
                      repository.mode === 'google_sheets'
                        ? '✅ 已成功更新教師後台帳密並加密寫入 Google 試算表！下次登入請使用新帳密。'
                        : '⚠️ 已在本機測試模式更新教師帳密（尚未連線至 Google 試算表）。',
                    );
                    setNewTeacherPass('');
                  } else {
                    setCredMessage(`⚠️ 更新失敗：${res.error ?? '請稍後再試'}`);
                  }
                } finally {
                  setSavingCred(false);
                }
              }}
              className="grid sm:grid-cols-3 gap-3 items-end"
            >
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">新教師帳號</label>
                <input
                  type="text"
                  required
                  value={newTeacherUser}
                  onChange={(e) => setNewTeacherUser(e.target.value)}
                  placeholder="輸入自訂教師帳號"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">新教師密碼</label>
                <input
                  type="password"
                  required
                  value={newTeacherPass}
                  onChange={(e) => setNewTeacherPass(e.target.value)}
                  placeholder="輸入新密碼"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={savingCred}
                className="py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-60 text-white text-sm font-extrabold"
              >
                {savingCred ? '儲存中…' : '儲存教師帳密至試算表'}
              </button>
            </form>

            {credMessage && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-semibold text-emerald-800">
                {credMessage}
              </div>
            )}
          </div>
        </div>
      )}

      {showSlips && (
        <StudentSlipsModal
          students={draftStudents}
          siteUrl={normalizePublicSiteUrl(siteUrl)}
          onClose={() => setShowSlips(false)}
        />
      )}

      {showReportCards && (
        <StudentReportCardsModal
          token={token}
          students={summaryRows}
          onClose={() => setShowReportCards(false)}
        />
      )}
    </div>
  );
}
