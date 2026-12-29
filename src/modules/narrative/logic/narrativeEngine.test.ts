import { describe, expect, it } from 'vitest';
import { createDefaultProgress } from '@core/types';
import {
  computeTruthTreeProgress,
  CONTINENT_LORE_CARDS,
  getCurrentStoryChapter,
  getNpcLine,
  getScholarTitle,
  getThemedMonsterName,
} from '../data/loreData';

describe('narrative/data/loreData', () => {
  it('advances scholar title cleanly with player level', () => {
    expect(getScholarTitle(1).title).toBe('見習學者');
    expect(getScholarTitle(6).title).toBe('破霧旅人');
    expect(getScholarTitle(11).title).toBe('領域騎士');
    expect(getScholarTitle(16).title).toBe('真理守護者');
  });

  it('returns themed learning-pain-point monster names and boss on 5th floors', () => {
    expect(getThemedMonsterName('mandarin', 1)).toContain('無點史萊姆');
    expect(getThemedMonsterName('mandarin', 5)).toContain('文墨靈狐');
    expect(getThemedMonsterName('math', 1)).toContain('漏算哥布林');
    expect(getThemedMonsterName('demon', 1)).toContain('混淆領主');
  });

  it('tracks story chapters, truth tree progress, and lore card unlocks', () => {
    const p = createDefaultProgress('stu-lore');
    expect(getCurrentStoryChapter(p)).toBe(1);
    expect(CONTINENT_LORE_CARDS.filter((c) => c.isUnlocked(p))).toHaveLength(1);

    p.floors = { mandarin: 16, math: 16, social: 16, demon: 1 };
    expect(getCurrentStoryChapter(p)).toBe(3);
    expect(computeTruthTreeProgress(p).percent).toBe(100);
    expect(CONTINENT_LORE_CARDS.filter((c) => c.isUnlocked(p))).toHaveLength(5);

    const line = getNpcLine('combo_3');
    expect(line.text.length).toBeGreaterThan(5);
  });
});
