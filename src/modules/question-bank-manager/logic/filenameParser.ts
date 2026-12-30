import type { Subject } from '@core/types';
import { GRADE_SEMESTERS, PUBLISHERS } from './questionScope';

export interface ParsedFilenameMeta {
  /** 是否完全符合「科目_出版社_年級學期(_題庫包)(_單元)」命名規則 */
  matched: boolean;
  /** 原始檔名（含副檔名） */
  rawName: string;
  /** 偵測到的副檔名（csv / json / 其他） */
  extension: string;
  /** 偵測到的科目 */
  subject?: Subject;
  /** 偵測到的出版社 */
  publisher?: string;
  /** 出版社是否屬於內建預設清單 */
  isBuiltinPublisher?: boolean;
  /** 偵測到的正規化年級學期（如：六下） */
  gradeSemester?: string;
  /** 偵測到的題庫包名稱 */
  packName?: string;
  /** 偵測到的單元名稱（5 段以上檔名才有值） */
  unitOverride?: string;
  /** 不符合規則或部分提示的說明文字 */
  reason?: string;
}

export const BULK_UPLOAD_MAX_FILES = 30;

export const FILENAME_RULE_TEMPLATE = '科目_出版社_年級學期_題庫包_單元.csv';

export const FILENAME_RULE_EXAMPLES = [
  '數學_康軒_六下_第一次段考_第2單元速率.csv',
  '國語_南一_六上_期中評量_L3山中訪友.csv',
  '社會_翰林_五下_期末總複習.json',
] as const;

const SUBJECT_ALIAS_MAP: Record<string, Subject> = {
  國語: 'mandarin',
  國文: 'mandarin',
  語文: 'mandarin',
  國: 'mandarin',
  mandarin: 'mandarin',
  chinese: 'mandarin',
  ch: 'mandarin',
  數學: 'math',
  數: 'math',
  math: 'math',
  mathematics: 'math',
  ma: 'math',
  社會: 'social',
  社: 'social',
  social: 'social',
  so: 'social',
};

const DIGIT_TO_ZH_GRADE: Record<string, string> = {
  '1': '一',
  '2': '二',
  '3': '三',
  '4': '四',
  '5': '五',
  '6': '六',
  一: '一',
  二: '二',
  三: '三',
  四: '四',
  五: '五',
  六: '六',
};

const BUILTIN_PUBLISHER_SET = new Set<string>(PUBLISHERS);
const VALID_GRADE_SET = new Set<string>(GRADE_SEMESTERS);

/**
 * 解析科目別名（支援中文與英文縮寫）
 */
export function parseSubjectToken(token: string): Subject | undefined {
  const cleaned = token.trim().toLowerCase();
  return SUBJECT_ALIAS_MAP[cleaned];
}

/**
 * 解析並正規化年級學期（例如：6下 / 六年級下學期 / 六下 → 六下）
 */
export function normalizeGradeSemesterToken(token: string): string | undefined {
  const cleaned = token.trim().replace(/\s+/g, '');
  if (!cleaned) return undefined;
  if (VALID_GRADE_SET.has(cleaned)) return cleaned;

  const match = cleaned.match(/^([1-6一二三四五六])(?:年級|年)?([上下])(?:學期)?$/);
  if (!match) return undefined;
  const zhGrade = DIGIT_TO_ZH_GRADE[match[1]];
  if (!zhGrade) return undefined;
  const normalized = `${zhGrade}${match[2]}`;
  return VALID_GRADE_SET.has(normalized) ? normalized : undefined;
}

/**
 * 依題庫上傳檔名規則解析：
 * - 完整 5 欄：`科目_出版社_年級學期_題庫包_單元.csv`（或 `.json`）
 * - 精簡 4 欄：`科目_出版社_年級學期_題庫包.csv`（保留檔案內原單元）
 * - 極簡 3 欄：`科目_出版社_年級學期.csv`（自動以「年級學期_出版社_科目」命名題庫包）
 * - 分隔符優先使用 `_`；若檔名不含 `_` 則改用 `-`。
 */
export function parseQuestionFilename(filename: string): ParsedFilenameMeta {
  const rawName = filename.trim();
  const extMatch = rawName.match(/\.([a-zA-Z0-9]+)$/);
  const extension = extMatch ? extMatch[1].toLowerCase() : '';

  if (extension !== 'csv' && extension !== 'json') {
    return {
      matched: false,
      rawName,
      extension,
      reason: '僅支援 .csv 或 .json 題庫檔',
    };
  }

  const baseName = rawName.slice(0, -(extension.length + 1)).trim();
  if (!baseName) {
    return {
      matched: false,
      rawName,
      extension,
      reason: '檔名為空',
    };
  }

  // 格式 B：學年學期-年級-科目-版本（可選 _單元），例如：115上-六-國-翰林.csv 或 115上-六-數-康軒_第1單元質因數.csv
  const termMatch = baseName.match(
    /^(\d{2,3})([上下])[-_]([一二三四五六1-6])[-_](國語?|數學?|社會?)[-_]([^_]+?)(?:_(.+))?$/,
  );
  if (termMatch) {
    const [, year, sem, gradeRaw, subjRaw, pubRaw, unitRaw] = termMatch;
    const zhGrade = DIGIT_TO_ZH_GRADE[gradeRaw];
    const subject = parseSubjectToken(subjRaw);
    const publisher = pubRaw.trim();
    const gradeSemester = zhGrade ? `${zhGrade}${sem}` : undefined;
    if (subject && publisher && gradeSemester && VALID_GRADE_SET.has(gradeSemester)) {
      const packName = `${year}${sem}-${zhGrade}-${subjRaw.slice(0, 1)}-${publisher}`;
      return {
        matched: true,
        rawName,
        extension,
        subject,
        publisher,
        isBuiltinPublisher: BUILTIN_PUBLISHER_SET.has(publisher),
        gradeSemester,
        packName,
        unitOverride: unitRaw?.trim() || undefined,
      };
    }
  }

  const delimiter = baseName.includes('_') ? '_' : baseName.includes('-') ? '-' : '_';
  const segments = baseName
    .split(delimiter)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  if (segments.length < 3) {
    return {
      matched: false,
      rawName,
      extension,
      reason: '檔名段數不足（至少需 3 欄：科目_出版社_年級學期）',
    };
  }

  const [subjectToken, publisherToken, gradeToken, packToken, ...unitTokens] = segments;

  const subject = parseSubjectToken(subjectToken);
  if (!subject) {
    return {
      matched: false,
      rawName,
      extension,
      reason: `第 1 欄科目「${subjectToken}」無法辨識（請用 國語／數學／社會）`,
    };
  }

  const publisher = publisherToken.trim();
  if (!publisher) {
    return {
      matched: false,
      rawName,
      extension,
      subject,
      reason: '第 2 欄出版社不可為空',
    };
  }

  const gradeSemester = normalizeGradeSemesterToken(gradeToken);
  if (!gradeSemester) {
    return {
      matched: false,
      rawName,
      extension,
      subject,
      publisher,
      isBuiltinPublisher: BUILTIN_PUBLISHER_SET.has(publisher),
      reason: `第 3 欄年級學期「${gradeToken}」格式不符（範例：六下、五上、6下）`,
    };
  }

  const subjectZh = subject === 'mandarin' ? '國語' : subject === 'math' ? '數學' : '社會';
  const packName = packToken?.trim() || `${gradeSemester}_${publisher}_${subjectZh}`;
  const unitOverride =
    unitTokens.length > 0 ? unitTokens.join(delimiter).trim() || undefined : undefined;

  return {
    matched: true,
    rawName,
    extension,
    subject,
    publisher,
    isBuiltinPublisher: BUILTIN_PUBLISHER_SET.has(publisher),
    gradeSemester,
    packName,
    unitOverride,
  };
}

export interface BulkValidationSummary {
  total: number;
  matchedCount: number;
  unmatchedCount: number;
  exceededLimit: boolean;
}

export function summarizeBulkParsedFiles(items: ParsedFilenameMeta[]): BulkValidationSummary {
  let matchedCount = 0;
  let unmatchedCount = 0;
  for (const item of items) {
    if (item.matched) matchedCount += 1;
    else unmatchedCount += 1;
  }
  return {
    total: items.length,
    matchedCount,
    unmatchedCount,
    exceededLimit: items.length > BULK_UPLOAD_MAX_FILES,
  };
}
