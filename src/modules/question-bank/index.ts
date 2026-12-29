import type { Question, Subject } from '@core/types';
import { repository } from '@core/repository';

export const QUESTION_BANK_MODULE_ID = 'question-bank' as const;

export async function loadSubjectQuestions(subject: Subject): Promise<Question[]> {
  return repository.fetchQuestions(subject);
}
