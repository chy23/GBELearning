export const QUESTION_BANK_MANAGER_MODULE_ID = 'question-bank-manager' as const;

export {
  DEFAULT_GRADE_LABEL,
  DEFAULT_PACK_NAME,
  DEFAULT_PUBLISHER_LABEL,
  DEFAULT_QUESTION_SCOPE,
  GRADE_SEMESTERS,
  PUBLISHERS,
  QUESTION_SCOPE_KEY,
  filterQuestionsByScope,
  getQuestionPackKey,
  getQuestionUnitKey,
  groupQuestionsByPacks,
  loadLocalQuestionScope,
  parseQuestionScope,
  saveLocalQuestionScope,
} from './logic/questionScope';
export type {
  QuestionPackGroup,
  QuestionScopeConfig,
  QuestionUnitGroup,
} from './logic/questionScope';
export { QuestionBankManagerPanel } from './ui/QuestionBankManagerPanel';
