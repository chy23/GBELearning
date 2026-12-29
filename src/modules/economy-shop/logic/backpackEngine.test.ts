import { describe, expect, it } from 'vitest';
import { createDefaultProgress } from '@core/types';
import {
  bulkBuyItems,
  bulkSellItems,
  getInventoryCounts,
  getMaxSellableCount,
  resolveBackpackItem,
  usePetFoodFromBackpack,
} from './backpackEngine';

describe('backpackEngine', () => {
  it('supports bulk buying multiple quantities across gear, pet food, and island furniture', () => {
    const base = { ...createDefaultProgress('stu-bp-1'), coins: 1000 };
    const res = bulkBuyItems(base, [
      { itemId: 'food_cookie', quantity: 3 },
      { itemId: 'isl_flowerbed', quantity: 2 },
    ]);

    expect(res.ok).toBe(true);
    expect(res.totalItems).toBe(5);
    expect(res.nextProgress).toBeDefined();

    const counts = getInventoryCounts(res.nextProgress!);
    expect(counts.get('food_cookie')).toBe(3);
    expect(counts.get('isl_flowerbed')).toBe(2);
    expect(res.nextProgress!.coins).toBe(1000 - res.totalCost!);
  });

  it('prevents selling starter or currently equipped items while allowing bulk selling extra copies', () => {
    const base = {
      ...createDefaultProgress('stu-bp-2'),
      coins: 100,
      inventoryIds: ['sw_common_blade', 'food_cookie', 'food_cookie', 'food_cookie', 'isl_flowerbed'],
    };

    // 新手武器不可賣出
    expect(getMaxSellableCount(base, 'sw_common_blade')).toBe(0);
    // 3 個寵物餅乾皆可賣出
    expect(getMaxSellableCount(base, 'food_cookie')).toBe(3);

    const sellRes = bulkSellItems(base, [
      { itemId: 'food_cookie', quantity: 2 },
      { itemId: 'isl_flowerbed', quantity: 1 },
    ]);

    expect(sellRes.ok).toBe(true);
    expect(sellRes.totalItems).toBe(3);
    expect(sellRes.totalEarned).toBeGreaterThan(0);

    const afterCounts = getInventoryCounts(sellRes.nextProgress!);
    expect(afterCounts.get('food_cookie')).toBe(1);
    expect(afterCounts.get('isl_flowerbed')).toBeUndefined();
    expect(sellRes.nextProgress!.coins).toBe(100 + sellRes.totalEarned!);
  });

  it('consumes pet food from backpack to increase active pet affection and level', () => {
    const foodMeta = resolveBackpackItem('food_star_treat');
    expect(foodMeta?.category).toBe('pet_food');

    const base = {
      ...createDefaultProgress('stu-bp-3'),
      inventoryIds: ['food_star_treat', 'food_star_treat'],
      pets: [
        {
          petId: 'p1',
          speciesId: 'pet_shiba',
          nickname: '小柴',
          level: 1,
          affection: 0,
          outfitId: null,
          accessoryId: null,
          isActive: true,
        },
      ],
    };

    const res = usePetFoodFromBackpack(base, 'food_star_treat', 2);
    expect(res.ok).toBe(true);
    expect(res.leveledUp).toBe(true);
    expect(getInventoryCounts(res.nextProgress!).get('food_star_treat')).toBeUndefined();
    expect(res.nextProgress!.pets[0].level).toBeGreaterThan(1);
  });
});
