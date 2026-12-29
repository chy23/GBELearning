import type { PlayerProgress } from '@core/types';
import {
  EQUIPMENT_BY_ID,
  EQUIPMENT_CATALOG,
  STARTER_ITEM_IDS,
} from '@data/catalogs/equipmentCatalog';
import type { GearItem, ItemRarity } from '@data/catalogs/equipmentCatalog';

export interface CombatStats {
  maxHp: number;
  attack: number;
  defense: number;
  luck: number;
  /** 綜合戰鬥力（CP） */
  combatPower: number;
  /** 勝利時觸發掉寶的機率（%） */
  dropChancePct: number;
}

export interface LootDropResult {
  dropped: boolean;
  item?: GearItem;
  isDuplicate?: boolean;
  bonusCoins?: number;
}

interface StatModifier {
  source: string;
  atk: number;
  def: number;
  luck: number;
  hp: number;
}

/**
 * 嚴格遵守 RPG Modifier Stack 設計：
 * 基礎屬性由等級決定，裝備（武器、防具、衣服、飾品）各自以獨立 source 加入修飾值，
 * 替換或卸下裝備時即時重算，絕不會產生數值殘留錯誤。
 */
export function computeCombatStats(progress: PlayerProgress): CombatStats {
  const level = Math.max(1, progress.level || 1);
  const baseHp = 100 + (level - 1) * 12;
  const baseAtk = 20 + (level - 1) * 3;
  const baseDef = 8 + (level - 1) * 2;
  const baseLuck = 5 + (level - 1);

  const equippedIds: Array<{ slot: string; id: string | null | undefined }> = [
    { slot: 'weapon', id: progress.equipment?.weaponId },
    { slot: 'armor', id: progress.equipment?.armorId },
    { slot: 'outfit', id: progress.avatar?.outfitId },
    { slot: 'accessory', id: progress.equipment?.accessoryId },
  ];

  const mods: StatModifier[] = [];
  for (const entry of equippedIds) {
    if (!entry.id) continue;
    const gear = EQUIPMENT_BY_ID[entry.id];
    if (!gear) continue;
    mods.push({
      source: `${entry.slot}:${gear.id}`,
      atk: gear.atk,
      def: gear.def,
      luck: gear.luck,
      hp: gear.hp,
    });
  }

  const attack = baseAtk + mods.reduce((sum, m) => sum + m.atk, 0);
  const defense = baseDef + mods.reduce((sum, m) => sum + m.def, 0);
  const luck = baseLuck + mods.reduce((sum, m) => sum + m.luck, 0);
  const maxHp = baseHp + mods.reduce((sum, m) => sum + m.hp, 0);

  // 綜合戰鬥力公式
  const combatPower = Math.round(attack * 3.5 + defense * 2.5 + luck * 2 + maxHp * 0.5);
  // 掉寶機率：基礎 20% + 每點幸運值 +1.2%，最高 85%
  const dropChancePct = Math.min(85, Math.round(20 + luck * 1.2));

  return { maxHp, attack, defense, luck, combatPower, dropChancePct };
}

export function getOwnedInventorySet(progress: PlayerProgress): Set<string> {
  return new Set<string>([...STARTER_ITEM_IDS, ...(progress.inventoryIds ?? [])]);
}

export function purchaseGearItem(
  progress: PlayerProgress,
  itemId: string,
): { ok: boolean; error?: string; nextProgress?: PlayerProgress } {
  const item = EQUIPMENT_BY_ID[itemId];
  if (!item) return { ok: false, error: '找不到此商品' };

  const owned = getOwnedInventorySet(progress);
  if (owned.has(itemId)) return { ok: false, error: '你已經擁有這件裝備囉！' };
  if (progress.coins < item.price) {
    return { ok: false, error: `金幣不足！還差 ${item.price - progress.coins} 金幣` };
  }

  return {
    ok: true,
    nextProgress: {
      ...progress,
      coins: progress.coins - item.price,
      inventoryIds: Array.from(new Set([...owned, itemId])),
      updatedAt: new Date().toISOString(),
    },
  };
}

export function equipGearItem(
  progress: PlayerProgress,
  itemId: string,
): { ok: boolean; error?: string; nextProgress?: PlayerProgress } {
  const item = EQUIPMENT_BY_ID[itemId];
  if (!item) return { ok: false, error: '找不到此裝備' };

  const owned = getOwnedInventorySet(progress);
  if (!owned.has(itemId)) {
    return { ok: false, error: '尚未擁有此裝備，請先到商店購買或打寶取得！' };
  }

  if (item.slot === 'outfit') {
    return {
      ok: true,
      nextProgress: {
        ...progress,
        avatar: { ...progress.avatar, outfitId: item.id },
        updatedAt: new Date().toISOString(),
      },
    };
  }

  const slotKey =
    item.slot === 'weapon' ? 'weaponId' : item.slot === 'armor' ? 'armorId' : 'accessoryId';

  return {
    ok: true,
    nextProgress: {
      ...progress,
      equipment: {
        ...progress.equipment,
        [slotKey]: item.id,
      },
      updatedAt: new Date().toISOString(),
    },
  };
}

/**
 * 戰鬥勝利掉寶計算：幸運值越高，觸發掉寶機率越高、抽中稀有以上裝備的權重也越高！
 */
export function rollBattleLoot(
  luck: number,
  ownedIds: string[],
  rng: () => number = Math.random,
): LootDropResult {
  const dropChance = Math.min(0.85, 0.2 + luck * 0.012);
  if (rng() > dropChance) {
    return { dropped: false };
  }

  const droppable = EQUIPMENT_CATALOG.filter((item) => item.rarity !== 'starter');
  if (droppable.length === 0) return { dropped: false };

  // 幸運值越高，高稀有度權重越高
  const rarityWeights: Record<Exclude<ItemRarity, 'starter'>, number> = {
    common: 55,
    rare: 28 + Math.min(20, luck * 0.4),
    epic: 12 + Math.min(18, luck * 0.35),
    legendary: 3 + Math.min(12, luck * 0.25),
  };

  const weightedPool = droppable.map((item) => ({
    item,
    weight: rarityWeights[item.rarity as Exclude<ItemRarity, 'starter'>] ?? 10,
  }));
  const totalWeight = weightedPool.reduce((s, e) => s + e.weight, 0);
  let pick = rng() * totalWeight;
  let chosen = weightedPool[0].item;
  for (const entry of weightedPool) {
    pick -= entry.weight;
    if (pick <= 0) {
      chosen = entry.item;
      break;
    }
  }

  const isDuplicate = ownedIds.includes(chosen.id);
  return {
    dropped: true,
    item: chosen,
    isDuplicate,
    bonusCoins: isDuplicate ? Math.max(25, Math.round(chosen.price * 0.35)) : 0,
  };
}
