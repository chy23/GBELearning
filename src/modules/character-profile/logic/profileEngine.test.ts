import { describe, expect, it } from 'vitest';
import { createDefaultProgress } from '@core/types';
import {
  computeCharacterProfileSummary,
  getUnlockedTitles,
  PROFILE_MOTTOS,
  setSelectedProfileMotto,
  setSelectedProfileTitle,
} from './profileEngine';

describe('character-profile/logic/profileEngine', () => {
  it('computes stat breakdown matching combat stats and collection progress', () => {
    const p = createDefaultProgress('stu-profile');
    p.level = 10;
    p.classLocked = true;
    p.heroClass = 'mage';
    p.floors = { mandarin: 6, math: 5, social: 6, demon: 2 };
    p.growth = {
      enhanceLevels: { novice_wood_wand: 5 },
      transmog: {},
      wisdomFruits: 4,
      correctCounterForFruit: 3,
      wrongMasteredTotal: 12,
      recentLoginDates: [],
    };

    const summary = computeCharacterProfileSummary(p);
    expect(summary.isNovice).toBe(false);
    expect(summary.classLabel).toBe('法師');
    expect(summary.totalClearedFloors).toBe(15);
    expect(summary.maxEnhanceLevelOwned).toBe(5);
    expect(summary.wisdomFruits).toBe(4);
    expect(summary.statBreakdown).toHaveLength(5);

    const sumAtk = summary.statBreakdown.reduce((s, r) => s + r.atk, 0);
    expect(sumAtk).toBe(summary.combatStats.attack);
  });

  it('unlocks milestone titles and persists selected title and motto', () => {
    let p = createDefaultProgress('stu-titles');
    p.level = 10;
    p.classLocked = true;
    p.growth = {
      enhanceLevels: { novice_wood_wand: 5 },
      transmog: {},
      wisdomFruits: 1,
      correctCounterForFruit: 0,
      wrongMasteredTotal: 12,
      recentLoginDates: [],
    };

    const titles = getUnlockedTitles(p);
    expect(titles.find((t) => t.id === 'weakness_buster')?.unlocked).toBe(true);
    expect(titles.find((t) => t.id === 'master_smith')?.unlocked).toBe(true);

    p = setSelectedProfileTitle(p, '星光鍛造師');
    p = setSelectedProfileMotto(p, PROFILE_MOTTOS[2]);
    const summary = computeCharacterProfileSummary(p);
    expect(summary.activeTitle).toBe('星光鍛造師');
    expect(summary.activeMotto).toBe(PROFILE_MOTTOS[2]);
  });
});
