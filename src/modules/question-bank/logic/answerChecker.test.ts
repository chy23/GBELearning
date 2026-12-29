import { describe, expect, it } from 'vitest';
import { checkQuestionAnswer, normalizeAnswer } from './answerChecker';
import { buildBattleDeck } from './questionSelector';
import { MATH_QUESTIONS } from '@data/questions/mathQuestions';
import type { Question } from '@core/types';

describe('question-bank/logic', () => {
  it('normalizes full-width digits and whitespace', () => {
    expect(normalizeAnswer(' １２０ 人 ')).toBe('120人');
  });

  it('accepts multiple valid short answers including full-width input', () => {
    const q: Question = {
      id: 'T1',
      subject: 'math',
      unit: '測試',
      type: 'short_answer',
      stem: '12 和 15 在 100~150 的公倍數？',
      options: [],
      answer: '120',
      acceptedAnswers: ['120', '120人'],
      explanation: '最小公倍數 60 × 2 = 120',
      difficulty: 1,
    };

    expect(checkQuestionAnswer(q, '120')).toBe(true);
    expect(checkQuestionAnswer(q, ' １２０人 ')).toBe(true);
    expect(checkQuestionAnswer(q, '60')).toBe(false);
  });

  it('checks true/false answers flexibly', () => {
    const q = MATH_QUESTIONS.find((item) => item.type === 'true_false')!;
    expect(checkQuestionAnswer(q, q.answer)).toBe(true);
  });

  it('builds a balanced deck containing all 3 question types', () => {
    const deck = buildBattleDeck(MATH_QUESTIONS, { count: 6 });
    expect(deck).toHaveLength(6);
    const types = new Set(deck.map((q) => q.type));
    expect(types.has('true_false')).toBe(true);
    expect(types.has('choice')).toBe(true);
    expect(types.has('short_answer')).toBe(true);
  });
});
