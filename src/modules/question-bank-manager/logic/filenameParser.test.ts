import { describe, expect, it } from 'vitest';
import {
  normalizeGradeSemesterToken,
  parseQuestionFilename,
  parseSubjectToken,
  summarizeBulkParsedFiles,
} from './filenameParser';

describe('question-bank-manager filenameParser', () => {
  it('parses full 5-segment standard filename with underscore', () => {
    const res = parseQuestionFilename('數學_康軒_六下_第一次段考_第2單元速率.csv');
    expect(res.matched).toBe(true);
    expect(res.subject).toBe('math');
    expect(res.publisher).toBe('康軒');
    expect(res.isBuiltinPublisher).toBe(true);
    expect(res.gradeSemester).toBe('六下');
    expect(res.packName).toBe('第一次段考');
    expect(res.unitOverride).toBe('第2單元速率');
  });

  it('parses 4-segment filename without unit override and supports hyphen delimiter', () => {
    const res = parseQuestionFilename('國語-南一-6上-期中複習.json');
    expect(res.matched).toBe(true);
    expect(res.subject).toBe('mandarin');
    expect(res.publisher).toBe('南一');
    expect(res.gradeSemester).toBe('六上');
    expect(res.packName).toBe('期中複習');
    expect(res.unitOverride).toBeUndefined();
  });

  it('parses 3-segment minimal filename and synthesizes packName', () => {
    const res = parseQuestionFilename('social_自編_五年級下學期.csv');
    expect(res.matched).toBe(true);
    expect(res.subject).toBe('social');
    expect(res.publisher).toBe('自編');
    expect(res.gradeSemester).toBe('五下');
    expect(res.packName).toBe('五下_自編_社會');
    expect(res.unitOverride).toBeUndefined();
  });

  it('joins extra underscore segments into unitOverride and detects custom publisher', () => {
    const res = parseQuestionFilename('數學_部編版_四上_月考一_U2_角度與三角形.csv');
    expect(res.matched).toBe(true);
    expect(res.publisher).toBe('部編版');
    expect(res.isBuiltinPublisher).toBe(false);
    expect(res.gradeSemester).toBe('四上');
    expect(res.packName).toBe('月考一');
    expect(res.unitOverride).toBe('U2_角度與三角形');
  });

  it('rejects filenames that violate extension, segment count, subject, or grade rules', () => {
    expect(parseQuestionFilename('數學_康軒_六下.xlsx').matched).toBe(false);
    expect(parseQuestionFilename('隨便命名.csv').matched).toBe(false);
    expect(parseQuestionFilename('英文_康軒_六下_段考.csv').matched).toBe(false);
    expect(parseQuestionFilename('數學_康軒_七上_段考.csv').matched).toBe(false);
  });

  it('normalizes subject and grade aliases cleanly', () => {
    expect(parseSubjectToken('國文')).toBe('mandarin');
    expect(parseSubjectToken('MATH')).toBe('math');
    expect(parseSubjectToken('社')).toBe('social');
    expect(normalizeGradeSemesterToken('3年級上')).toBe('三上');
    expect(normalizeGradeSemesterToken('6下')).toBe('六下');
    expect(normalizeGradeSemesterToken('9上')).toBeUndefined();
  });

  it('parses academic-term tab format (115上-六-國-翰林 and with unit suffix)', () => {
    const tabOnly = parseQuestionFilename('115上-六-國-翰林.csv');
    expect(tabOnly.matched).toBe(true);
    expect(tabOnly.subject).toBe('mandarin');
    expect(tabOnly.publisher).toBe('翰林');
    expect(tabOnly.gradeSemester).toBe('六上');
    expect(tabOnly.packName).toBe('115上-六-國-翰林');
    expect(tabOnly.unitOverride).toBeUndefined();

    const withUnit = parseQuestionFilename('115上-六-數-康軒_第1單元質因數分解.csv');
    expect(withUnit.matched).toBe(true);
    expect(withUnit.subject).toBe('math');
    expect(withUnit.publisher).toBe('康軒');
    expect(withUnit.gradeSemester).toBe('六上');
    expect(withUnit.packName).toBe('115上-六-數-康軒');
    expect(withUnit.unitOverride).toBe('第1單元質因數分解');
  });

  it('summarizes bulk parsed files accurately', () => {
    const list = [
      parseQuestionFilename('國語_康軒_六下_段考_L1.csv'),
      parseQuestionFilename('random_quiz.csv'),
      parseQuestionFilename('社會_翰林_五上_期末.json'),
    ];
    const summary = summarizeBulkParsedFiles(list);
    expect(summary).toEqual({
      total: 3,
      matchedCount: 2,
      unmatchedCount: 1,
      exceededLimit: false,
    });
  });
});
