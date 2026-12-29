import type { Question, Subject } from '@core/types';
import { repository } from '@core/repository';
import { SEED_QUESTIONS_BY_SUBJECT } from '@data/questions/sampleQuestions';

export const QUESTION_BANK_MODULE_ID = 'question-bank' as const;

export { checkQuestionAnswer, normalizeAnswer } from './logic/answerChecker';
export { buildBattleDeck, getQuestionTypeLabel, getSubjectLabel } from './logic/questionSelector';
export { WrongBookView } from './ui/WrongBookView';

export async function loadSubjectQuestions(subject: Subject): Promise<Question[]> {
  try {
    const remote = await repository.fetchQuestions(subject);
    if (remote.length > 0) return remote;
  } catch {
    // Fallback to built-in 6上 seed questions
  }
  return SEED_QUESTIONS_BY_SUBJECT[subject];
}
