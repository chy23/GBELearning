import { describe, expect, it } from 'vitest';
import { createDefaultProgress } from '@core/types';
import {
  buyIslandFurniture,
  getIslandBonus,
  placeFurnitureOnGrid,
  removeFurniturePlacement,
  rotateFurniturePlacement,
} from './islandEngine';

describe('island/logic/islandEngine', () => {
  it('buys, places, rotates, and removes furniture while updating comfort & RPG bonus', () => {
    const base = createDefaultProgress('stu-isl-1');
    base.coins = 500;

    const bought = buyIslandFurniture(base, 'isl_fountain');
    expect(bought.ok).toBe(true);
    const p1 = bought.nextProgress!;

    const placed = placeFurnitureOnGrid(p1, 'isl_fountain', 3, 2);
    expect(placed.ok).toBe(true);
    const p2 = placed.nextProgress!;
    expect(p2.island.comfortScore).toBe(32);
    expect(getIslandBonus(p2).luckBonus).toBe(1);
    expect(getIslandBonus(p2).hpBonus).toBe(6);

    // Prevent placing on an occupied tile
    const blocked = placeFurnitureOnGrid(p2, 'isl_fountain', 3, 2);
    expect(blocked.ok).toBe(false);

    const instId = p2.island.placements[0].instanceId;
    const rotated = rotateFurniturePlacement(p2, instId);
    expect(rotated.island.placements[0].rotation).toBe(90);

    const removed = removeFurniturePlacement(rotated, instId);
    expect(removed.island.placements).toHaveLength(0);
    expect(removed.island.comfortScore).toBe(0);
  });
});
