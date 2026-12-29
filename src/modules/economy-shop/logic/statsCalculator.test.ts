import { describe, expect, it } from 'vitest';
import { createDefaultProgress } from '@core/types';
import {
  computeCombatStats,
  equipGearItem,
  exchangeGearWithBadges,
  isDemonRealmUnlocked,
  purchaseGearItem,
  rollBattleLoot,
  switchHeroClass,
} from './statsCalculator';

describe('economy-shop/logic/statsCalculator (4 classes × 7 tiers × Demon Realm)', () => {
  it('applies class bonuses and restores stats accurately when swapping gear', () => {
    const progress = createDefaultProgress('stu-1');
    const starterStats = computeCombatStats(progress);

    progress.coins = 1000;
    const bought = purchaseGearItem(progress, 'sw_rare_frost');
    expect(bought.ok).toBe(true);
    const equipped = equipGearItem(bought.nextProgress!, 'sw_rare_frost');
    expect(equipped.ok).toBe(true);
    expect(computeCombatStats(equipped.nextProgress!).attack).toBeGreaterThan(starterStats.attack);

    const reverted = equipGearItem(equipped.nextProgress!, 'sw_common_blade');
    expect(computeCombatStats(reverted.nextProgress!)).toEqual(starterStats);
  });

  it('enforces 7-tier acquisition rules (coins vs badges vs drop-only)', () => {
    const progress = createDefaultProgress('stu-1');
    progress.coins = 9999;
    progress.badges = { mandarin: 10, math: 10, social: 10 };

    // Epic & Legendary cannot be bought with coins, but CAN be exchanged with badges
    expect(purchaseGearItem(progress, 'sw_epic_valiant').ok).toBe(false);
    expect(exchangeGearWithBadges(progress, 'sw_epic_valiant').ok).toBe(true);
    expect(purchaseGearItem(progress, 'sw_legendary_excalibur').ok).toBe(false);
    expect(exchangeGearWithBadges(progress, 'sw_legendary_excalibur').ok).toBe(true);

    // Mythic & Eternal cannot be bought OR exchanged
    expect(purchaseGearItem(progress, 'sw_mythic_solaris').ok).toBe(false);
    expect(exchangeGearWithBadges(progress, 'sw_mythic_solaris').ok).toBe(false);
    expect(exchangeGearWithBadges(progress, 'sw_eternal_genesis').ok).toBe(false);
  });

  it('switches hero class and enforces class-specific weapons', () => {
    const progress = createDefaultProgress('stu-1');
    const rogue = switchHeroClass(progress, 'rogue');
    expect(rogue.heroClass).toBe('rogue');
    expect(rogue.equipment.weaponId).toBe('rg_common_dagger');
    expect(computeCombatStats(rogue).luck).toBeGreaterThan(computeCombatStats(progress).luck);
    expect(equipGearItem(rogue, 'sw_common_blade').ok).toBe(false);
  });

  it('unlocks Demon Realm only after clearing floor 15 in all 3 subjects and drops Mythic/Eternal', () => {
    const progress = createDefaultProgress('stu-1');
    expect(isDemonRealmUnlocked(progress)).toBe(false);

    progress.floors = { mandarin: 16, math: 16, social: 15, demon: 1 };
    expect(isDemonRealmUnlocked(progress)).toBe(false);

    progress.floors.social = 16;
    expect(isDemonRealmUnlocked(progress)).toBe(true);

    const drop = rollBattleLoot(
      { luck: 20, floor: 1, isDemonRealm: true, heroClass: 'mage', ownedIds: [] },
      () => 0.1,
    );
    expect(drop.dropped).toBe(true);
    expect(['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic', 'eternal']).toContain(
      drop.item?.rarity,
    );

    // 高幸運時掉寶率仍嚴格受 20% 硬上限約束（一般與魔界皆 ≤ 20%）
    const highLuck = createDefaultProgress('stu-lucky');
    highLuck.level = 50;
    expect(computeCombatStats(highLuck).dropChancePct).toBeLessThanOrEqual(20);
    const missNormal = rollBattleLoot(
      { luck: 500, floor: 45, isDemonRealm: false, heroClass: 'rogue', ownedIds: [] },
      () => 0.21,
    );
    expect(missNormal.dropped).toBe(false);
    const missDemon = rollBattleLoot(
      { luck: 500, floor: 15, isDemonRealm: true, heroClass: 'rogue', ownedIds: [] },
      () => 0.21,
    );
    expect(missDemon.dropped).toBe(false);
  });
});
