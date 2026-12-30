import type { Question, Subject } from '@core/types';

export const PUBLISHERS = ['康軒', '南一', '翰林', '自編'] as const;
export const GRADE_SEMESTERS = [
  '一上',
  '一下',
  '二上',
  '二下',
  '三上',
  '三下',
  '四上',
  '四下',
  '五上',
  '五下',
  '六上',
  '六下',
] as const;

export const DEFAULT_PACK_NAME = '未分類預設題庫';
export const DEFAULT_PUBLISHER_LABEL = '未分類';
export const DEFAULT_GRADE_LABEL = '未分類';

export const QUESTION_SCOPE_KEY = 'active_question_scope_json';
import { getChannelStorageSuffix } from '@core/channelStorage';

const CHANNEL_SUFFIX = getChannelStorageSuffix();
const LOCAL_QUESTION_SCOPE_KEY = `gbe_question_scope_v1${CHANNEL_SUFFIX}`;

/**
 * 題庫學習範圍設定（採 opt-out 停用清單設計）：
 * - 既有題庫與新上傳題庫預設全部「已勾選啟用」，不會因未設定而突然讓學生無題可答。
 * - 教師取消勾選某個「題庫包」或「單元」後，會加入 disabledPackKeys / disabledUnitKeys。
 */
export interface QuestionScopeConfig {
  enabled: boolean;
  disabledPackKeys: string[];
  disabledUnitKeys: string[];
  updatedAt?: string;
}

export interface QuestionUnitGroup {
  unitKey: string;
  unitName: string;
  count: number;
  imageCount: number;
}

export interface QuestionPackGroup {
  packKey: string;
  subject: Subject;
  publisher: string;
  gradeSemester: string;
  packName: string;
  count: number;
  imageCount: number;
  units: QuestionUnitGroup[];
}

export const DEFAULT_QUESTION_SCOPE: QuestionScopeConfig = {
  enabled: true,
  disabledPackKeys: [],
  disabledUnitKeys: [],
};

export function getQuestionPackKey(q: Question): string {
  const pub = q.publisher?.trim() || DEFAULT_PUBLISHER_LABEL;
  const grade = q.gradeSemester?.trim() || DEFAULT_GRADE_LABEL;
  const pack = q.packName?.trim() || DEFAULT_PACK_NAME;
  return `${q.subject}::${pub}::${grade}::${pack}`;
}

export function getQuestionUnitKey(q: Question): string {
  const unit = q.unit?.trim() || '綜合單元';
  return `${getQuestionPackKey(q)}::${unit}`;
}

/**
 * 將題庫清單依「科目 → 出版社 → 年級學期 → 題庫包 → 單元」分層彙整。
 */
export function groupQuestionsByPacks(questions: Question[]): QuestionPackGroup[] {
  const packMap = new Map<
    string,
    {
      packKey: string;
      subject: Subject;
      publisher: string;
      gradeSemester: string;
      packName: string;
      count: number;
      imageCount: number;
      unitMap: Map<string, QuestionUnitGroup>;
    }
  >();

  for (const q of questions) {
    const pub = q.publisher?.trim() || DEFAULT_PUBLISHER_LABEL;
    const grade = q.gradeSemester?.trim() || DEFAULT_GRADE_LABEL;
    const pack = q.packName?.trim() || DEFAULT_PACK_NAME;
    const unit = q.unit?.trim() || '綜合單元';
    const packKey = getQuestionPackKey(q);
    const unitKey = getQuestionUnitKey(q);
    const hasImg = Boolean(q.imageUrl && q.imageUrl.trim());

    let pGroup = packMap.get(packKey);
    if (!pGroup) {
      pGroup = {
        packKey,
        subject: q.subject,
        publisher: pub,
        gradeSemester: grade,
        packName: pack,
        count: 0,
        imageCount: 0,
        unitMap: new Map(),
      };
      packMap.set(packKey, pGroup);
    }
    pGroup.count += 1;
    if (hasImg) pGroup.imageCount += 1;

    let uGroup = pGroup.unitMap.get(unitKey);
    if (!uGroup) {
      uGroup = { unitKey, unitName: unit, count: 0, imageCount: 0 };
      pGroup.unitMap.set(unitKey, uGroup);
    }
    uGroup.count += 1;
    if (hasImg) uGroup.imageCount += 1;
  }

  return Array.from(packMap.values())
    .map((p) => ({
      packKey: p.packKey,
      subject: p.subject,
      publisher: p.publisher,
      gradeSemester: p.gradeSemester,
      packName: p.packName,
      count: p.count,
      imageCount: p.imageCount,
      units: Array.from(p.unitMap.values()).sort((a, b) =>
        a.unitName.localeCompare(b.unitName, 'zh-Hant'),
      ),
    }))
    .sort((a, b) => {
      if (a.subject !== b.subject) return a.subject.localeCompare(b.subject);
      if (a.gradeSemester !== b.gradeSemester) return a.gradeSemester.localeCompare(b.gradeSemester, 'zh-Hant');
      if (a.publisher !== b.publisher) return a.publisher.localeCompare(b.publisher, 'zh-Hant');
      return a.packName.localeCompare(b.packName, 'zh-Hant');
    });
}

/**
 * 依教師勾選的學習範圍過濾題目。
 * - 若過濾後為 0 題（例如老師誤將所有範圍都取消勾選），安全退回全部題目避免學生卡關。
 */
export function filterQuestionsByScope(
  questions: Question[],
  scope: QuestionScopeConfig,
): Question[] {
  if (!scope.enabled || (scope.disabledPackKeys.length === 0 && scope.disabledUnitKeys.length === 0)) {
    return questions;
  }
  const disabledPacks = new Set(scope.disabledPackKeys);
  const disabledUnits = new Set(scope.disabledUnitKeys);

  const filtered = questions.filter((q) => {
    const pKey = getQuestionPackKey(q);
    if (disabledPacks.has(pKey)) return false;
    const uKey = getQuestionUnitKey(q);
    if (disabledUnits.has(uKey)) return false;
    return true;
  });

  return filtered.length > 0 ? filtered : questions;
}

export function parseQuestionScope(raw?: string | null): QuestionScopeConfig {
  if (!raw) return { ...DEFAULT_QUESTION_SCOPE };
  try {
    const parsed = JSON.parse(raw) as Partial<QuestionScopeConfig>;
    return {
      enabled: parsed.enabled !== false,
      disabledPackKeys: Array.isArray(parsed.disabledPackKeys)
        ? parsed.disabledPackKeys.filter((v): v is string => typeof v === 'string')
        : [],
      disabledUnitKeys: Array.isArray(parsed.disabledUnitKeys)
        ? parsed.disabledUnitKeys.filter((v): v is string => typeof v === 'string')
        : [],
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : undefined,
    };
  } catch {
    return { ...DEFAULT_QUESTION_SCOPE };
  }
}

export function loadLocalQuestionScope(): QuestionScopeConfig {
  try {
    return parseQuestionScope(localStorage.getItem(LOCAL_QUESTION_SCOPE_KEY));
  } catch {
    return { ...DEFAULT_QUESTION_SCOPE };
  }
}

export function saveLocalQuestionScope(scope: QuestionScopeConfig): void {
  try {
    localStorage.setItem(LOCAL_QUESTION_SCOPE_KEY, JSON.stringify(scope));
  } catch {
    // ignore storage errors
  }
}
