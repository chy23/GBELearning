import { describe, expect, it } from 'vitest';
import { createDefaultProgress } from '@core/types';
import {
  applyBattleGrowthProgress,
  enhanceGearItem,
  evaluateActiveSynergies,
  feedPetWithWisdomFruit,
  getEnhanceCost,
  getEnhanceMultiplier,
  getGearEnhanceLevel,
  getMountPatrolBonusPct,
  getPetEvolutionStage,
  getPetMood,
  getSpecComboMultiplier,
  MAX_ENHANCE_LEVEL,
  setTransmogSkin,
} from './growthEngine';

describe('growth-synergy/logic/growthEngine', () => {
  it('enhances gear from +0 to +10 with 100% no-break guarantee and scales multiplier', () => {
    let p = createDefaultProgress('stu-g1');
    p.coins = 5000;
    expect(getGearEnhanceLevel(p, 'novice_wood_wand')).toBe(0);
    expect(getEnhanceMultiplier(0)).toBe(1);

    for (let lv = 0; lv < MAX_ENHANCE_LEVEL; lv++) {
      const cost = getEnhanceCost(lv);
      const res = enhanceGearItem(p, 'novice_wood_wand');
      expect(res.ok).toBe(true);
      expect(res.cost).toBe(cost);
      expect(res.nextLevel).toBe(lv + 1);
      p = res.nextProgress!;
    }
    expect(getGearEnhanceLevel(p, 'novice_wood_wand')).toBe(10);
    expect(getEnhanceMultiplier(10)).toBe(2);
    // +10 已滿級不可再強化
    expect(enhanceGearItem(p, 'novice_wood_wand').ok).toBe(false);
  });

  it('earns wisdom fruits from every 10 correct answers and 3 mastered wrong questions, and evolves pets', () => {
    let p = createDefaultProgress('stu-g2');
    p.pets = [{ petId: 'p1', speciesId: 'pet_owl', nickname: '小智', level: 4, affection: 100, outfitId: null, accessoryId: null, isActive: true }];

    const gained = applyBattleGrowthProgress(p, { correctCount: 12, masteredWrongCount: 3 });
    // 12 correct -> 1 fruit (rem 2); 3 mastered -> 1 fruit => total 2 fruits earned
    expect(gained.fruitsEarned).toBe(2);
    expect(gained.nextGrowth.correctCounterForFruit).toBe(2);
    expect(gained.nextGrowth.wrongMasteredTotal).toBe(3);

    p = { ...p, growth: gained.nextGrowth };
    const mood = getPetMood(p);
    expect(mood.mood).toBe('energetic');
    expect(mood.coinBonusPct).toBe(0.1);

    const fed = feedPetWithWisdomFruit(p);
    expect(fed.ok).toBe(true);
    expect(getPetEvolutionStage(1).stage).toBe('baby');
    expect(getPetEvolutionStage(5).stage).toBe('growth');
    expect(getPetEvolutionStage(10).stage).toBe('awakened');
    expect(getPetEvolutionStage(10).skillBoostMult).toBe(1.5);
  });

  it('activates set synergies, transmog skins, mount patrol bonus, and spec combo multiplier', () => {
    let p = createDefaultProgress('stu-g3');
    p.pets = [{ petId: 'p1', speciesId: 'pet_shiba', nickname: '阿柴', level: 3, affection: 0, outfitId: null, accessoryId: null, isActive: true }];
    const syns = evaluateActiveSynergies(p);
    expect(syns.some((s) => s.id === 'syn_forest')).toBe(true);

    p = setTransmogSkin(p, 'outfit', 'adventurer_cape');
    expect(p.growth?.transmog.outfitSkinId).toBe('adventurer_cape');

    expect(getMountPatrolBonusPct('mnt_scooter')).toBe(0.1);
    expect(getMountPatrolBonusPct('mnt_cloud')).toBe(0.15);
    expect(getMountPatrolBonusPct('mnt_mechadragon')).toBe(0.25);

    expect(getSpecComboMultiplier(2)).toBe(1.0);
    expect(getSpecComboMultiplier(3)).toBe(1.2);
    expect(getSpecComboMultiplier(5, 0.1)).toBe(1.6);
  });
});
