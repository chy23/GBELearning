import { describe, expect, it } from 'vitest';
import { createDefaultProgress } from '@core/types';
import {
  computeCombatStats,
  equipGearItem,
  purchaseGearItem,
  rollBattleLoot,
} from './statsCalculator';

describe('economy-shop/logic/statsCalculator', () => {
  it('computes base + starter gear stats and restores stats accurately when swapping gear', () => {
    const progress = createDefaultProgress('stu-1');
    const starterStats = computeCombatStats(progress);

    // Give coins and buy hero_sword
    progress.coins = 1000;
    const bought = purchaseGearItem(progress, 'hero_sword');
    expect(bought.ok).toBe(true);
    const equipped = equipGearItem(bought.nextProgress!, 'hero_sword');
    expect(equipped.ok).toBe(true);

    const upgradedStats = computeCombatStats(equipped.nextProgress!);
    expect(upgradedStats.attack).toBeGreaterThan(starterStats.attack);
    expect(upgradedStats.combatPower).toBeGreaterThan(starterStats.combatPower);
    expect(upgradedStats.luck).toBeGreaterThan(starterStats.luck);

    // Swap back to starter_wand and assert exact restoration
    const reverted = equipGearItem(equipped.nextProgress!, 'starter_wand');
    expect(reverted.ok).toBe(true);
    expect(computeCombatStats(reverted.nextProgress!)).toEqual(starterStats);
  });

  it('prevents equipping unowned gear', () => {
    const progress = createDefaultProgress('stu-1');
    const res = equipGearItem(progress, 'hero_sword');
    expect(res.ok).toBe(false);
  });

  it('increases drop chance with higher luck', () => {
    const lowLuck = createDefaultProgress('stu-1');
    const highLuck = { ...lowLuck, equipment: { ...lowLuck.equipment, accessoryId: 'halo' } };
    expect(computeCombatStats(highLuck).dropChancePct).toBeGreaterThan(
      computeCombatStats(lowLuck).dropChancePct,
    );

    const guaranteedDrop = rollBattleLoot(20, [], () => 0.05);
    expect(guaranteedDrop.dropped).toBe(true);
    expect(guaranteedDrop.item).toBeDefined();
  });
});
