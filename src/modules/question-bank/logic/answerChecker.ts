import type { Question } from '@core/types';

/**
 * 將全形數字、英文、空白正規化，方便國小學生輸入簡答題時不會因全半形或空白被誤判。
 */
export function normalizeAnswer(input: string): string {
  return input
    .trim()
    .replace(/[\uFF01-\uFF5E]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/\u3000/g, '')
    .replace(/\s+/g, '')
    .toLowerCase();
}

export function checkQuestionAnswer(question: Question, submitted: string): boolean {
  const normSubmitted = normalizeAnswer(submitted);
  if (!normSubmitted) return false;

  if (question.type === 'true_false') {
    const normExpected = normalizeAnswer(question.answer);
    if (normSubmitted === normExpected) return true;
    const isExpectedTrue = normExpected.includes('○') || normExpected.includes('正確') || normExpected === 'o';
    const isSubmittedTrue =
      normSubmitted === '○' || normSubmitted === '○正確' || normSubmitted === '正確' || normSubmitted === 'o' || normSubmitted === '對';
    const isSubmittedFalse =
      normSubmitted === '✕' || normSubmitted === '✕錯誤' || normSubmitted === '錯誤' || normSubmitted === 'x' || normSubmitted === '錯';
    return isExpectedTrue ? isSubmittedTrue : isSubmittedFalse;
  }

  if (question.type === 'short_answer') {
    const candidates = [question.answer, ...(question.acceptedAnswers ?? [])];
    return candidates.some((candidate) => normalizeAnswer(candidate) === normSubmitted);
  }

  return normalizeAnswer(question.answer) === normSubmitted;
}
