import type { Question, Subject } from '@core/types';
import { repository } from '@core/repository';

export const QUESTION_BANK_MODULE_ID = 'question-bank' as const;

export { checkQuestionAnswer, normalizeAnswer } from './logic/answerChecker';
export { buildBattleDeck, getQuestionTypeLabel, getSubjectLabel } from './logic/questionSelector';
export { repairSvgMarkup, resolveQuestionImageUrl } from './logic/imageSanitizer';
export { WrongBookView } from './ui/WrongBookView';

/**
 * 100% 讀取使用者（教師）Google 試算表中的雲端題庫；
 * 公開網站專案中不內建任何題庫資料。
 */
export async function loadSubjectQuestions(subject: Subject, token?: string): Promise<Question[]> {
  return repository.fetchQuestions(subject, token);
}
