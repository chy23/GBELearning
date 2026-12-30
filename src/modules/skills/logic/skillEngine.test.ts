import { describe, expect, it } from 'vitest';
import { createDefaultProgress } from '@core/types';
import {
  canChooseClassAdvancement,
  computeSkillStats,
  getAvailableSkillPoints,
  getTotalEarnedSkillPoints,
  getUnlockedBattleSkills,
  lockInClassAdvancement,
  resetAllSkillPoints,
  upgradeSkillLevel,
} from './skillEngine';
import { SKILL_BY_ID } from './skillCatalog';

describe('skillEngine (novice skills, Lv.10 class lock, SP upgrades)', () => {
  it('grants Lv.1 novice heal, Lv.5 novice attack, and 2 SP per level-up', () => {
    const lv1 = createDefaultProgress('u1');
    expect(getTotalEarnedSkillPoints(1)).toBe(0);
    expect(getUnlockedBattleSkills(lv1).map((s) => s.skill.id)).toEqual(['sk_novice_heal']);

    const lv5 = { ...lv1, level: 5 };
    expect(getTotalEarnedSkillPoints(5)).toBe(8);
    expect(getAvailableSkillPoints(lv5)).toBe(8);
    expect(getUnlockedBattleSkills(lv5).map((s) => s.skill.id)).toEqual([
      'sk_novice_heal',
      'sk_novice_strike',
    ]);
  });

  it('enforces Lv.10 class advancement and permanently locks class after choosing', () => {
    const lv9 = { ...createDefaultProgress('u1'), level: 9 };
    expect(canChooseClassAdvancement(lv9)).toBe(false);
    expect(lockInClassAdvancement(lv9, 'mage').ok).toBe(false);

    const lv10 = { ...lv9, level: 10 };
    expect(canChooseClassAdvancement(lv10)).toBe(true);

    const chosen = lockInClassAdvancement(lv10, 'mage');
    expect(chosen.ok).toBe(true);
    expect(chosen.nextProgress?.classLocked).toBe(true);
    expect(chosen.nextProgress?.heroClass).toBe('mage');

    // 轉職後不可再更換職業
    const secondTry = lockInClassAdvancement(chosen.nextProgress!, 'archer');
    expect(secondTry.ok).toBe(false);

    // 轉職後 Lv.10 解鎖法師初級技能；Lv.50 解鎖全部 5 階職業技＋2 個新手技 = 7 個技能
    expect(getUnlockedBattleSkills(chosen.nextProgress!).map((s) => s.skill.id)).toContain('sk_mg_10');
    const lv50Mage = { ...chosen.nextProgress!, level: 50 };
    expect(getUnlockedBattleSkills(lv50Mage)).toHaveLength(7);
  });

  it('upgrades skills using SP and supports full SP reset', () => {
    const base = { ...createDefaultProgress('u1'), level: 10, classLocked: true, heroClass: 'swordsman' as const };
    expect(getAvailableSkillPoints(base)).toBe(18);

    const beforeStats = computeSkillStats(base, SKILL_BY_ID.sk_sw_10);
    const up = upgradeSkillLevel(base, 'sk_sw_10');
    expect(up.ok).toBe(true);
    expect(getAvailableSkillPoints(up.nextProgress!)).toBe(17);

    const afterStats = computeSkillStats(up.nextProgress!, SKILL_BY_ID.sk_sw_10);
    expect(afterStats.level).toBe(2);
    expect(afterStats.damageMultiplier).toBeGreaterThan(beforeStats.damageMultiplier);

    const reset = resetAllSkillPoints(up.nextProgress!);
    expect(getAvailableSkillPoints(reset)).toBe(18);
  });
});
