import { describe, expect, it } from 'vitest';
import type { Question } from '@core/types';
import { checkQuestionAnswer, normalizeAnswer } from './answerChecker';
import { buildBattleDeck } from './questionSelector';

const TEST_FIXTURES: Question[] = [
  {
    id: 'TF-1',
    subject: 'math',
    unit: '測試',
    type: 'true_false',
    stem: '2 + 2 = 4',
    options: ['○ 正確', '✕ 錯誤'],
    answer: '○ 正確',
    explanation: '2 + 2 = 4',
    difficulty: 1,
  },
  {
    id: 'CH-1',
    subject: 'math',
    unit: '測試',
    type: 'choice',
    stem: '3 × 4 = ?',
    options: ['10', '12', '14', '16'],
    answer: '12',
    explanation: '3 × 4 = 12',
    difficulty: 1,
  },
  {
    id: 'SA-1',
    subject: 'math',
    unit: '測試',
    type: 'short_answer',
    stem: '80 與 20 的最簡整數比是多少？',
    options: [],
    answer: '4:1',
    acceptedAnswers: ['4:1', '4：1'],
    explanation: '80 : 20 = 4 : 1',
    difficulty: 1,
  },
];

describe('question-bank/logic/answerChecker', () => {
  it('normalizes full-width numbers, colons, and whitespace', () => {
    expect(normalizeAnswer(' １２０ 公分 ')).toBe('120公分');
    expect(normalizeAnswer('４：１')).toBe('4:1');
  });

  it('checks true_false answers strictly without false positives', () => {
    const tf = TEST_FIXTURES[0];
    expect(checkQuestionAnswer(tf, '○ 正確')).toBe(true);
    expect(checkQuestionAnswer(tf, '對')).toBe(true);
    expect(checkQuestionAnswer(tf, '✕ 錯誤')).toBe(false);
    expect(checkQuestionAnswer(tf, '絕對錯誤的答案')).toBe(false);
  });

  it('checks short_answer ratios with full-width and half-width colons', () => {
    const sa = TEST_FIXTURES[2];
    expect(checkQuestionAnswer(sa, '4:1')).toBe(true);
    expect(checkQuestionAnswer(sa, '4：1')).toBe(true);
    expect(checkQuestionAnswer(sa, '4')).toBe(false);
  });

  it('builds a battle deck from provided cloud questions', () => {
    const deck = buildBattleDeck(TEST_FIXTURES, { count: 3 });
    expect(deck).toHaveLength(3);
  });
});
