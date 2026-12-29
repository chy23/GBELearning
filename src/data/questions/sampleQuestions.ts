import type { Question, Subject } from '@core/types';
import { MANDARIN_QUESTIONS } from './mandarinQuestions';
import { MATH_QUESTIONS } from './mathQuestions';
import { SOCIAL_QUESTIONS } from './socialQuestions';
import mandarinExtracted from './mandarinExtracted.json';
import mathExtracted from './mathExtracted.json';
import socialExtracted from './socialExtracted.json';

function mergeUnique(curated: Question[], extracted: Question[]): Question[] {
  const seen = new Set(curated.map((q) => q.stem.replace(/\s+/g, '').slice(0, 32)));
  const merged = [...curated];
  for (const q of extracted) {
    const key = q.stem.replace(/\s+/g, '').slice(0, 32);
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(q);
  }
  return merged;
}

const ALL_MANDARIN = mergeUnique(MANDARIN_QUESTIONS, mandarinExtracted as Question[]);
const ALL_MATH = mergeUnique(MATH_QUESTIONS, mathExtracted as Question[]);
const ALL_SOCIAL = mergeUnique(SOCIAL_QUESTIONS, socialExtracted as Question[]);

export const SEED_QUESTIONS: Question[] = [
  ...ALL_MANDARIN,
  ...ALL_MATH,
  ...ALL_SOCIAL,
];

export const SEED_QUESTIONS_BY_SUBJECT: Record<Subject, Question[]> = {
  mandarin: ALL_MANDARIN,
  math: ALL_MATH,
  social: ALL_SOCIAL,
};

export const SAMPLE_QUESTIONS = SEED_QUESTIONS;
