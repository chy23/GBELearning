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
export {
  BULK_UPLOAD_MAX_FILES,
  FILENAME_RULE_EXAMPLES,
  FILENAME_RULE_TEMPLATE,
  normalizeGradeSemesterToken,
  parseQuestionFilename,
  parseSubjectToken,
  summarizeBulkParsedFiles,
} from './logic/filenameParser';
export type { BulkValidationSummary, ParsedFilenameMeta } from './logic/filenameParser';
export { QuestionBankManagerPanel } from './ui/QuestionBankManagerPanel';
