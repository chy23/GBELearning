import type { Question, Subject, WrongBookEntry } from '@core/types';

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export interface DeckOptions {
  count?: number;
  unit?: string;
  wrongBookOnly?: boolean;
  wrongBook?: Record<string, WrongBookEntry>;
}

/**
 * 挑選一場戰鬥的題目牌組：
 * - 若開啟 wrongBookOnly，優先抽出該領域錯題本中的題目
 * - 一般模式則盡量均衡涵蓋 是非題、選擇題、簡答題
 */
export function buildBattleDeck(allQuestions: Question[], options: DeckOptions = {}): Question[] {
  const count = options.count ?? 5;
  let pool = options.unit
    ? allQuestions.filter((q) => q.unit === options.unit)
    : [...allQuestions];

  if (options.wrongBookOnly && options.wrongBook) {
    const wrongIds = new Set(Object.keys(options.wrongBook));
    pool = pool.filter((q) => wrongIds.has(q.id));
    return shuffle(pool).slice(0, count);
  }

  const tf = shuffle(pool.filter((q) => q.type === 'true_false'));
  const ch = shuffle(pool.filter((q) => q.type === 'choice'));
  const sa = shuffle(pool.filter((q) => q.type === 'short_answer'));

  const picked: Question[] = [];
  const buckets = [tf, ch, sa];
  let idx = 0;

  while (picked.length < count && buckets.some((b) => b.length > 0)) {
    const bucket = buckets[idx % buckets.length];
    if (bucket.length > 0) {
      picked.push(bucket.shift()!);
    }
    idx++;
  }

  return shuffle(picked);
}

export function getSubjectLabel(subject: Subject): string {
  switch (subject) {
    case 'mandarin':
      return '國語';
    case 'math':
      return '數學';
    case 'social':
      return '社會';
  }
}

export function getQuestionTypeLabel(type: Question['type']): string {
  switch (type) {
    case 'true_false':
      return '是非題';
    case 'choice':
      return '選擇題';
    case 'short_answer':
      return '簡答題';
  }
}
