import type { Question, Subject } from '@core/types';
import { MANDARIN_QUESTIONS } from './mandarinQuestions';
import { MATH_QUESTIONS } from './mathQuestions';
import { SOCIAL_QUESTIONS } from './socialQuestions';

export const SEED_QUESTIONS: Question[] = [
  ...MANDARIN_QUESTIONS,
  ...MATH_QUESTIONS,
  ...SOCIAL_QUESTIONS,
];

export const SEED_QUESTIONS_BY_SUBJECT: Record<Subject, Question[]> = {
  mandarin: MANDARIN_QUESTIONS,
  math: MATH_QUESTIONS,
  social: SOCIAL_QUESTIONS,
};

// 相容舊名稱匯出
export const SAMPLE_QUESTIONS = SEED_QUESTIONS;
