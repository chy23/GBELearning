import { describe, expect, it } from 'vitest';
import { createDefaultProgress } from '@core/types';
import {
  canEquipGearForClass,
  computeCombatStats,
  equipGearItem,
  exchangeGearWithBadges,
  isDemonRealmUnlocked,
  purchaseGearItem,
  rollBattleLoot,
  switchHeroClass,
} from './statsCalculator';
import { EQUIPMENT_BY_ID } from '@data/catalogs/equipmentCatalog';

describe('economy-shop/logic/statsCalculator (4 classes × 7 tiers × Demon Realm)', () => {
  it('applies class bonuses and restores stats accurately when swapping gear', () => {
    const progress = { ...createDefaultProgress('stu-1'), level: 10, classLocked: true };
    progress.equipment.weaponId = 'sw_common_blade';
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

  it('locks novices (< Lv.10 / not classLocked) to novice & universal gear only', () => {
    const novice = createDefaultProgress('stu-novice');
    expect(novice.level).toBe(1);
    expect(novice.classLocked).toBe(false);
    // 新手不可穿戴任何職業專屬武器（即使是一般或精良級）
    expect(equipGearItem(novice, 'sw_common_blade').ok).toBe(false);
    expect(equipGearItem(novice, 'mg_common_wand').ok).toBe(false);
    novice.inventoryIds.push('sw_uncommon_knight');
    expect(equipGearItem(novice, 'sw_uncommon_knight').ok).toBe(false);
    // 新手可正常穿戴新手與通用裝扮
    expect(equipGearItem(novice, 'novice_trainee_outfit').ok).toBe(true);
    expect(equipGearItem(novice, 'novice_wood_wand').ok).toBe(true);
    // 新手無法於 Lv.10 轉職前任意切換四大職業
    expect(switchHeroClass(novice, 'rogue').heroClass).toBe(novice.heroClass);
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

  it('enforces class-specific weapons after Lv.10 class advancement', () => {
    const rogue = { ...createDefaultProgress('stu-1'), level: 10, classLocked: true, heroClass: 'rogue' as const };
    rogue.equipment.weaponId = 'rg_common_dagger';
    const base = { ...createDefaultProgress('stu-2'), level: 10, classLocked: true, heroClass: 'swordsman' as const };
    expect(computeCombatStats(rogue).luck).toBeGreaterThan(computeCombatStats(base).luck);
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

  it('allows any class to equip Uncommon gear and allows cross-class drops in normal dungeons', () => {
    const mage = { ...createDefaultProgress('stu-m'), level: 10, classLocked: true, heroClass: 'mage' as const };
    const swUncommon = EQUIPMENT_BY_ID.sw_uncommon_knight;
    expect(swUncommon).toBeDefined();
    expect(canEquipGearForClass(swUncommon, 'mage', true)).toBe(true);

    mage.inventoryIds = [...mage.inventoryIds, 'sw_uncommon_knight', 'sw_rare_frost'];
    expect(equipGearItem(mage, 'sw_uncommon_knight').ok).toBe(true);
    expect(equipGearItem(mage, 'sw_rare_frost').ok).toBe(false);

    // 一般關卡掉寶不限定只有自己職業，會掉落跨職業裝備
    const classesSeen = new Set<string>();
    for (let i = 0; i < 60; i++) {
      let step = 0;
      const res = rollBattleLoot(
        { luck: 50, floor: 10, isDemonRealm: false, heroClass: 'swordsman', ownedIds: [] },
        () => (step++ === 0 ? 0.01 : (i + 0.5) / 60),
      );
      if (res.dropped && res.item) classesSeen.add(res.item.classReq);
    }
    expect(classesSeen.size).toBeGreaterThan(2);
  });
});
