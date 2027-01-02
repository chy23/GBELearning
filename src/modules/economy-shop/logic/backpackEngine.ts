import type { PlayerProgress } from '@core/types';
import {
  EQUIPMENT_BY_ID,
  getRarityLabel,
  getSlotLabel,
  STARTER_ITEM_IDS,
} from '@data/catalogs/equipmentCatalog';
import type { ItemRarity } from '@data/catalogs/equipmentCatalog';
import {
  PET_COSMETIC_BY_ID,
  PET_FOOD_BY_ID,
} from '@data/catalogs/petCatalog';
import {
  ISLAND_FURNITURE_BY_ID,
  ISLAND_THEME_BY_ID,
} from '@data/catalogs/islandCatalog';
import { TACTICAL_ITEM_BY_ID } from '@modules/coop-squad/logic/tacticalCatalog';
import { getPetLevelThreshold } from '@modules/pet/logic/petEngine';
import { localizeGearItem } from '@modules/story-theme/logic/storyGearLocalization';

export type BackpackCategory =
  | 'equipment'
  | 'tactical'
  | 'pet_food'
  | 'pet_cosmetic'
  | 'island_furniture'
  | 'island_theme';

export interface ResolvedBackpackItem {
  id: string;
  name: string;
  description: string;
  category: BackpackCategory;
  categoryLabel: string;
  rarity?: ItemRarity;
  rarityLabel?: string;
  buyPrice: number | null;
  sellPrice: number;
  isStarter: boolean;
  statsSummary: string[];
}

export interface BulkCartEntry {
  itemId: string;
  quantity: number;
}

const RARITY_FALLBACK_SELL_PRICE: Record<ItemRarity, number> = {
  common: 25,
  uncommon: 60,
  rare: 120,
  epic: 220,
  legendary: 400,
  mythic: 700,
  eternal: 1200,
};

/**
 * 解析任意物品 ID 的完整資訊（裝備、寵物點心、寵物服飾、小島家具與主題）
 */
export function resolveBackpackItem(itemId: string): ResolvedBackpackItem | null {
  const gear = EQUIPMENT_BY_ID[itemId];
  if (gear) {
    const isStarter = (STARTER_ITEM_IDS as readonly string[]).includes(gear.id);
    const sellPrice = isStarter
      ? 0
      : gear.coinPrice !== null && gear.coinPrice > 0
        ? Math.max(10, Math.floor(gear.coinPrice * 0.5))
        : RARITY_FALLBACK_SELL_PRICE[gear.rarity];
    const stats: string[] = [];
    if (gear.atk > 0) stats.push(`攻 +${gear.atk}`);
    if (gear.def > 0) stats.push(`防 +${gear.def}`);
    if (gear.luck > 0) stats.push(`幸 +${gear.luck}`);
    if (gear.hp > 0) stats.push(`血 +${gear.hp}`);

    const localized = localizeGearItem(gear);
    return {
      id: gear.id,
      name: localized.name,
      description: localized.description,
      category: 'equipment',
      categoryLabel: getSlotLabel(gear.slot),
      rarity: gear.rarity,
      rarityLabel: getRarityLabel(gear.rarity),
      buyPrice: gear.coinPrice,
      sellPrice,
      isStarter,
      statsSummary: stats,
    };
  }

  const food = PET_FOOD_BY_ID[itemId];
  if (food) {
    return {
      id: food.id,
      name: food.name,
      description: food.description,
      category: 'pet_food',
      categoryLabel: '寵物點心',
      buyPrice: food.coinPrice,
      sellPrice: Math.max(5, Math.floor(food.coinPrice * 0.5)),
      isStarter: false,
      statsSummary: [`親密度 +${food.affectionGain}`],
    };
  }

  const cosmetic = PET_COSMETIC_BY_ID[itemId];
  if (cosmetic) {
    const stats: string[] = [];
    if (cosmetic.atk > 0) stats.push(`攻 +${cosmetic.atk}`);
    if (cosmetic.def > 0) stats.push(`防 +${cosmetic.def}`);
    if (cosmetic.luck > 0) stats.push(`幸 +${cosmetic.luck}`);
    if (cosmetic.hp > 0) stats.push(`血 +${cosmetic.hp}`);
    return {
      id: cosmetic.id,
      name: cosmetic.name,
      description: cosmetic.description,
      category: 'pet_cosmetic',
      categoryLabel: cosmetic.slot === 'outfit' ? '寵物服裝' : '寵物配件',
      buyPrice: cosmetic.coinPrice,
      sellPrice: Math.max(10, Math.floor(cosmetic.coinPrice * 0.5)),
      isStarter: false,
      statsSummary: stats,
    };
  }

  const furniture = ISLAND_FURNITURE_BY_ID[itemId];
  if (furniture) {
    return {
      id: furniture.id,
      name: furniture.name,
      description: furniture.description,
      category: 'island_furniture',
      categoryLabel: '小島家具',
      buyPrice: furniture.coinPrice,
      sellPrice: Math.max(10, Math.floor(furniture.coinPrice * 0.5)),
      isStarter: false,
      statsSummary: [`舒適度 +${furniture.comfort}`],
    };
  }

  const theme = Object.values(ISLAND_THEME_BY_ID).find(
    (t) => t.assetId === itemId || t.id === itemId,
  );
  if (theme) {
    return {
      id: theme.assetId,
      name: `${theme.name}（小島主題）`,
      description: theme.description,
      category: 'island_theme',
      categoryLabel: '小島主題',
      buyPrice: theme.coinPrice,
      sellPrice: 0,
      isStarter: theme.coinPrice === 0,
      statsSummary: ['浮空島景觀主題'],
    };
  }

  const tactical = TACTICAL_ITEM_BY_ID[itemId];
  if (tactical) {
    return {
      id: tactical.id,
      name: tactical.name,
      description: tactical.description,
      category: 'tactical',
      categoryLabel: '戰術道具',
      buyPrice: null,
      sellPrice: 0,
      isStarter: false,
      statsSummary: [tactical.shortEffect, '小隊物資交換架可交換'],
    };
  }

  return null;
}

/**
 * 統計背包中每種物品的持有數量（新手基礎裝備保證至少持有 1 件）
 */
export function getInventoryCounts(progress: PlayerProgress): Map<string, number> {
  const counts = new Map<string, number>();
  for (const id of progress.inventoryIds ?? []) {
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  for (const starterId of STARTER_ITEM_IDS) {
    if (!counts.has(starterId)) {
      counts.set(starterId, 1);
    }
  }
  return counts;
}

/**
 * 計算該物品目前有多少件正在被穿戴／擺放中（保護不可賣出）
 */
export function getInUseCount(progress: PlayerProgress, itemId: string): number {
  let inUse = 0;
  if (progress.equipment?.weaponId === itemId) inUse += 1;
  if (progress.equipment?.armorId === itemId) inUse += 1;
  if (progress.equipment?.accessoryId === itemId) inUse += 1;
  if (progress.avatar?.outfitId === itemId) inUse += 1;

  for (const pet of progress.pets ?? []) {
    if (pet.outfitId === itemId) inUse += 1;
    if (pet.accessoryId === itemId) inUse += 1;
  }

  const placedCount = (progress.island?.placements ?? []).filter((p) => p.itemId === itemId).length;
  if (placedCount > 0) inUse += 1;

  return inUse;
}

/**
 * 計算該物品可賣出的最大數量（扣除新手裝、不可售主題、以及目前穿戴／擺放中的保護數量）
 */
export function getMaxSellableCount(progress: PlayerProgress, itemId: string): number {
  const meta = resolveBackpackItem(itemId);
  if (!meta || meta.isStarter || meta.sellPrice <= 0) return 0;

  const counts = getInventoryCounts(progress);
  const owned = counts.get(itemId) ?? 0;
  const inUse = getInUseCount(progress, itemId);
  return Math.max(0, owned - inUse);
}

/**
 * 批量買入物品（支援裝備、寵物點心、寵物服飾、小島家具）
 */
export function bulkBuyItems(
  progress: PlayerProgress,
  cart: BulkCartEntry[],
): { ok: boolean; error?: string; totalCost?: number; totalItems?: number; nextProgress?: PlayerProgress } {
  const validEntries = cart.filter((c) => Number.isInteger(c.quantity) && c.quantity > 0);
  if (validEntries.length === 0) {
    return { ok: false, error: '請先用 ＋ 選擇要購買的物品數量！' };
  }

  let totalCost = 0;
  let totalItems = 0;
  const additions: string[] = [];

  for (const entry of validEntries) {
    const meta = resolveBackpackItem(entry.itemId);
    if (!meta) return { ok: false, error: `找不到物品：${entry.itemId}` };
    if (meta.buyPrice === null || meta.buyPrice <= 0) {
      return { ok: false, error: `【${meta.name}】無法使用星光碎片購買！` };
    }
    totalCost += meta.buyPrice * entry.quantity;
    totalItems += entry.quantity;
    for (let i = 0; i < entry.quantity; i++) {
      additions.push(entry.itemId);
    }
  }

  if (progress.coins < totalCost) {
    return {
      ok: false,
      error: `星光碎片不足！共需 ${totalCost}，目前僅有 ${progress.coins}（還差 ${totalCost - progress.coins}）`,
    };
  }

  return {
    ok: true,
    totalCost,
    totalItems,
    nextProgress: {
      ...progress,
      coins: progress.coins - totalCost,
      inventoryIds: [...(progress.inventoryIds ?? []), ...additions],
      updatedAt: new Date().toISOString(),
    },
  };
}

/**
 * 批量賣出背包物品（依各物品 50% 回收價或稀有度估價換回星光碎片）
 */
export function bulkSellItems(
  progress: PlayerProgress,
  cart: BulkCartEntry[],
): { ok: boolean; error?: string; totalEarned?: number; totalItems?: number; nextProgress?: PlayerProgress } {
  const validEntries = cart.filter((c) => Number.isInteger(c.quantity) && c.quantity > 0);
  if (validEntries.length === 0) {
    return { ok: false, error: '請先用 ＋ 選擇要賣出的物品數量！' };
  }

  // 合併相同 itemId
  const requestedMap = new Map<string, number>();
  for (const entry of validEntries) {
    requestedMap.set(entry.itemId, (requestedMap.get(entry.itemId) ?? 0) + entry.quantity);
  }

  let totalEarned = 0;
  let totalItems = 0;

  for (const [itemId, qty] of requestedMap.entries()) {
    const meta = resolveBackpackItem(itemId);
    if (!meta) return { ok: false, error: `找不到物品：${itemId}` };
    const maxSellable = getMaxSellableCount(progress, itemId);
    if (qty > maxSellable) {
      return {
        ok: false,
        error: `【${meta.name}】最多只能賣出 ${maxSellable} 件（裝備中／擺放中或新手專屬物品受保護）`,
      };
    }
    totalEarned += meta.sellPrice * qty;
    totalItems += qty;
  }

  // 從 inventoryIds 精準移除對應數量
  const remainingToRemove = new Map(requestedMap);
  const nextInventory: string[] = [];
  for (const id of progress.inventoryIds ?? []) {
    const rem = remainingToRemove.get(id) ?? 0;
    if (rem > 0) {
      remainingToRemove.set(id, rem - 1);
    } else {
      nextInventory.push(id);
    }
  }

  return {
    ok: true,
    totalEarned,
    totalItems,
    nextProgress: {
      ...progress,
      coins: progress.coins + totalEarned,
      inventoryIds: nextInventory,
      updatedAt: new Date().toISOString(),
    },
  };
}

/**
 * 從背包直接使用已購買的寵物點心餵食出戰寵物
 */
export function usePetFoodFromBackpack(
  progress: PlayerProgress,
  foodId: string,
  quantity = 1,
): { ok: boolean; error?: string; leveledUp?: boolean; nextProgress?: PlayerProgress } {
  const food = PET_FOOD_BY_ID[foodId];
  if (!food) return { ok: false, error: '找不到此寵物點心' };
  if (quantity <= 0) return { ok: false, error: '使用數量需大於 0' };

  const counts = getInventoryCounts(progress);
  const owned = counts.get(foodId) ?? 0;
  if (owned < quantity) {
    return { ok: false, error: `背包中的【${food.name}】數量不足（目前持有 ${owned} 個）` };
  }

  const pets = progress.pets ?? [];
  const activePet = pets.find((p) => p.isActive) ?? pets[0];
  if (!activePet) {
    return { ok: false, error: '你還沒有領養寵物喔！請先到「寵物」頁面領養一隻夥伴。' };
  }

  let toRemove = quantity;
  const nextInventory: string[] = [];
  for (const id of progress.inventoryIds ?? []) {
    if (id === foodId && toRemove > 0) {
      toRemove -= 1;
    } else {
      nextInventory.push(id);
    }
  }

  let nextLevel = activePet.level || 1;
  let nextAffection = (activePet.affection || 0) + food.affectionGain * quantity;
  let leveledUp = false;
  while (nextAffection >= getPetLevelThreshold(nextLevel)) {
    nextAffection -= getPetLevelThreshold(nextLevel);
    nextLevel += 1;
    leveledUp = true;
  }

  const nextPets = pets.map((p) =>
    p.petId === activePet.petId ? { ...p, level: nextLevel, affection: nextAffection } : p,
  );

  return {
    ok: true,
    leveledUp,
    nextProgress: {
      ...progress,
      inventoryIds: nextInventory,
      pets: nextPets,
      updatedAt: new Date().toISOString(),
    },
  };
}
