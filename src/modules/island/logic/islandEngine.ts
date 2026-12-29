import type { IslandPlacement, PlayerProgress } from '@core/types';
import {
  ISLAND_FURNITURE_BY_ID,
  ISLAND_GRID_COLS,
  ISLAND_GRID_ROWS,
  ISLAND_THEME_BY_ID,
} from '@data/catalogs/islandCatalog';

export interface IslandComfortBonus {
  comfortScore: number;
  luckBonus: number;
  hpBonus: number;
}

export function computeIslandComfortScore(placements: IslandPlacement[]): number {
  return placements.reduce((sum, p) => sum + (ISLAND_FURNITURE_BY_ID[p.itemId]?.comfort ?? 0), 0);
}

/**
 * 小島舒適度提供主角實質 RPG 屬性加成：
 * 每 20 舒適度提供 +1 幸運值、+6 最大血量（上限 +15 幸運、+90 血量）。
 */
export function getIslandBonus(progress: PlayerProgress): IslandComfortBonus {
  const placements = progress.island?.placements ?? [];
  const comfortScore = computeIslandComfortScore(placements);
  const tiers = Math.min(15, Math.floor(comfortScore / 20));
  return {
    comfortScore,
    luckBonus: tiers,
    hpBonus: tiers * 6,
  };
}

export function buyIslandTheme(
  progress: PlayerProgress,
  themeId: string,
): { ok: boolean; error?: string; nextProgress?: PlayerProgress } {
  const theme = ISLAND_THEME_BY_ID[themeId];
  if (!theme) return { ok: false, error: '找不到此小島主題' };

  const owned = new Set(progress.inventoryIds ?? []);
  const isFreeOrOwned = theme.coinPrice === 0 || owned.has(theme.assetId);

  let nextCoins = progress.coins;
  let nextInventory = progress.inventoryIds ?? [];

  if (!isFreeOrOwned) {
    if (progress.coins < theme.coinPrice) {
      return { ok: false, error: `星光碎片不足！還差 ${theme.coinPrice - progress.coins}` };
    }
    nextCoins -= theme.coinPrice;
    nextInventory = [...nextInventory, theme.assetId];
  }

  return {
    ok: true,
    nextProgress: {
      ...progress,
      coins: nextCoins,
      inventoryIds: nextInventory,
      island: {
        ...progress.island,
        themeId: theme.id,
      },
      updatedAt: new Date().toISOString(),
    },
  };
}

export function buyIslandFurniture(
  progress: PlayerProgress,
  itemId: string,
): { ok: boolean; error?: string; nextProgress?: PlayerProgress } {
  const item = ISLAND_FURNITURE_BY_ID[itemId];
  if (!item) return { ok: false, error: '找不到此家具道具' };

  const owned = new Set(progress.inventoryIds ?? []);
  if (owned.has(itemId)) return { ok: false, error: '你已經擁有這件家具了，可直接擺放！' };
  if (progress.coins < item.coinPrice) {
    return { ok: false, error: `星光碎片不足！還差 ${item.coinPrice - progress.coins}` };
  }

  return {
    ok: true,
    nextProgress: {
      ...progress,
      coins: progress.coins - item.coinPrice,
      inventoryIds: [...owned, itemId],
      updatedAt: new Date().toISOString(),
    },
  };
}

export function placeFurnitureOnGrid(
  progress: PlayerProgress,
  itemId: string,
  gridX: number,
  gridY: number,
): { ok: boolean; error?: string; nextProgress?: PlayerProgress } {
  if (gridX < 0 || gridX >= ISLAND_GRID_COLS || gridY < 0 || gridY >= ISLAND_GRID_ROWS) {
    return { ok: false, error: '超出小島網格範圍' };
  }
  const owned = new Set(progress.inventoryIds ?? []);
  if (!owned.has(itemId)) return { ok: false, error: '請先購買此家具！' };

  const existing = progress.island?.placements ?? [];
  if (existing.some((p) => p.gridX === gridX && p.gridY === gridY)) {
    return { ok: false, error: '這個格子已經有擺放家具了！' };
  }

  const nextPlacements: IslandPlacement[] = [
    ...existing,
    {
      instanceId: `isl-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      itemId,
      gridX,
      gridY,
      rotation: 0,
    },
  ];
  const comfortScore = computeIslandComfortScore(nextPlacements);

  return {
    ok: true,
    nextProgress: {
      ...progress,
      island: {
        ...(progress.island ?? { themeId: 'sunny_meadow', comfortScore: 0, placements: [] }),
        comfortScore,
        placements: nextPlacements,
      },
      updatedAt: new Date().toISOString(),
    },
  };
}

export function rotateFurniturePlacement(progress: PlayerProgress, instanceId: string): PlayerProgress {
  const nextPlacements = (progress.island?.placements ?? []).map((p) => {
    if (p.instanceId !== instanceId) return p;
    const nextRot = ((p.rotation + 90) % 360) as 0 | 90 | 180 | 270;
    return { ...p, rotation: nextRot };
  });
  return {
    ...progress,
    island: {
      ...progress.island,
      placements: nextPlacements,
    },
    updatedAt: new Date().toISOString(),
  };
}

export function removeFurniturePlacement(progress: PlayerProgress, instanceId: string): PlayerProgress {
  const nextPlacements = (progress.island?.placements ?? []).filter((p) => p.instanceId !== instanceId);
  return {
    ...progress,
    island: {
      ...progress.island,
      comfortScore: computeIslandComfortScore(nextPlacements),
      placements: nextPlacements,
    },
    updatedAt: new Date().toISOString(),
  };
}
