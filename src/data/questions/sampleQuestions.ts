import type { Question, Subject } from '@core/types';

/**
 * 基於版權與隱私原則，本公開專案不內建任何課本、習作或考卷題庫資料。
 * 所有題目皆存放於教師私人的 Google 試算表（國語題庫／數學題庫／社會題庫），
 * 由教師於管理後台上傳本機 CSV / JSON 檔匯入至個人試算表後即自動生效。
 */
export const SEED_QUESTIONS: Question[] = [];

export const SEED_QUESTIONS_BY_SUBJECT: Record<Subject, Question[]> = {
  mandarin: [],
  math: [],
  social: [],
};

export const SAMPLE_QUESTIONS: Question[] = [];
