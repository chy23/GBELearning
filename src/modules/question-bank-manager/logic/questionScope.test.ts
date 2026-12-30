import { describe, expect, it } from 'vitest';
import type { Question } from '@core/types';
import {
  DEFAULT_QUESTION_SCOPE,
  filterQuestionsByScope,
  getQuestionPackKey,
  getQuestionUnitKey,
  groupQuestionsByPacks,
} from './questionScope';

const SAMPLE_QS: Question[] = [
  {
    id: 'm1',
    subject: 'math',
    unit: '第1單元 分數除法',
    type: 'choice',
    stem: '1/2 ÷ 1/4 = ?',
    options: ['1', '2', '3', '4'],
    answer: '2',
    explanation: '乘倒數',
    difficulty: 1,
    publisher: '康軒',
    gradeSemester: '六上',
    packName: '六上康軒數學_期中',
  },
  {
    id: 'm2',
    subject: 'math',
    unit: '第2單元 速率',
    type: 'choice',
    stem: '100m / 10s = ?',
    options: ['5', '10', '15', '20'],
    answer: '10',
    explanation: '距離除以時間',
    difficulty: 2,
    publisher: '康軒',
    gradeSemester: '六上',
    packName: '六上康軒數學_期中',
    imageUrl: 'data:image/svg+xml;base64,AAA',
  },
  {
    id: 'm3',
    subject: 'math',
    unit: '第1單元 比與比值',
    type: 'choice',
    stem: '4:2 最簡整數比',
    options: ['2:1', '1:2', '4:1', '2:2'],
    answer: '2:1',
    explanation: '同除 2',
    difficulty: 1,
    publisher: '南一',
    gradeSemester: '六上',
    packName: '六上南一數學_隨堂',
  },
];

describe('question-bank-manager/logic/questionScope', () => {
  it('groups questions by publisher, grade, pack, and unit with image counts', () => {
    const groups = groupQuestionsByPacks(SAMPLE_QS);
    expect(groups).toHaveLength(2);
    const kangxuan = groups.find((g) => g.publisher === '康軒')!;
    expect(kangxuan.count).toBe(2);
    expect(kangxuan.imageCount).toBe(1);
    expect(kangxuan.units).toHaveLength(2);
  });

  it('filters out disabled packs and disabled individual units', () => {
    expect(filterQuestionsByScope(SAMPLE_QS, DEFAULT_QUESTION_SCOPE)).toHaveLength(3);

    const nanyiPackKey = getQuestionPackKey(SAMPLE_QS[2]);
    const withoutNanyi = filterQuestionsByScope(SAMPLE_QS, {
      enabled: true,
      disabledPackKeys: [nanyiPackKey],
      disabledUnitKeys: [],
    });
    expect(withoutNanyi.map((q) => q.id)).toEqual(['m1', 'm2']);

    const speedUnitKey = getQuestionUnitKey(SAMPLE_QS[1]);
    const withoutSpeedUnit = filterQuestionsByScope(SAMPLE_QS, {
      enabled: true,
      disabledPackKeys: [nanyiPackKey],
      disabledUnitKeys: [speedUnitKey],
    });
    expect(withoutSpeedUnit.map((q) => q.id)).toEqual(['m1']);
  });

  it('falls back safely to all questions if everything is unchecked', () => {
    const allPackKeys = Array.from(new Set(SAMPLE_QS.map(getQuestionPackKey)));
    const safe = filterQuestionsByScope(SAMPLE_QS, {
      enabled: true,
      disabledPackKeys: allPackKeys,
      disabledUnitKeys: [],
    });
    expect(safe).toHaveLength(3);
  });
});
