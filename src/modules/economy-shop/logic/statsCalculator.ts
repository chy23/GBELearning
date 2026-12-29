import type { HeroClass, PlayerProgress, Subject } from '@core/types';
import {
  EQUIPMENT_BY_ID,
  EQUIPMENT_CATALOG,
  getTotalBadges,
  HERO_CLASSES,
  STARTER_ITEM_IDS,
} from '@data/catalogs/equipmentCatalog';
import type { GearItem, ItemRarity } from '@data/catalogs/equipmentCatalog';
import { getActivePetBonus } from '@modules/pet/logic/petEngine';
import { getEquippedMountBonus } from '@modules/mount/logic/mountEngine';
import { getIslandBonus } from '@modules/island/logic/islandEngine';

export const DEMON_REALM_REQUIRED_CLEAR_FLOOR = 15;

export interface CombatStats {
  maxHp: number;
  attack: number;
  defense: number;
  luck: number;
  combatPower: number;
  dropChancePct: number;
}

export interface LootRollParams {
  luck: number;
  floor: number;
  isDemonRealm: boolean;
  heroClass: HeroClass;
  ownedIds: string[];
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

export function isDemonRealmUnlocked(progress: PlayerProgress): boolean {
  const f = progress.floors ?? { mandarin: 1, math: 1, social: 1, demon: 1 };
  // 通過第 15 關代表目前樓層已晉升至第 16 層以上
  return (
    (f.mandarin ?? 1) > DEMON_REALM_REQUIRED_CLEAR_FLOOR &&
    (f.math ?? 1) > DEMON_REALM_REQUIRED_CLEAR_FLOOR &&
    (f.social ?? 1) > DEMON_REALM_REQUIRED_CLEAR_FLOOR
  );
}

/**
 * 嚴格遵守 RPG Modifier Stack：基礎等級 + 職業傾向 + 四欄位裝備（武器／防具／衣服／飾品）
 */
export function computeCombatStats(progress: PlayerProgress): CombatStats {
  const level = Math.max(1, progress.level || 1);
  const classInfo = HERO_CLASSES[progress.heroClass ?? 'swordsman'];

  const baseHp = 100 + (level - 1) * 12 + classInfo.bonusHp;
  const baseAtk = 18 + (level - 1) * 3 + classInfo.bonusAtk;
  const baseDef = 6 + (level - 1) * 2 + classInfo.bonusDef;
  const baseLuck = 4 + (level - 1) + classInfo.bonusLuck;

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
    if (gear.classReq !== 'all' && gear.classReq !== (progress.heroClass ?? 'swordsman')) continue;
    mods.push({
      source: `${entry.slot}:${gear.id}`,
      atk: gear.atk,
      def: gear.def,
      luck: gear.luck,
      hp: gear.hp,
    });
  }

  // 加入出戰寵物與騎乘坐騎的屬性加成
  const petBonus = getActivePetBonus(progress);
  if (petBonus.atk || petBonus.def || petBonus.luck || petBonus.hp) {
    mods.push({ source: 'active_pet', ...petBonus });
  }
  const mountBonus = getEquippedMountBonus(progress);
  if (mountBonus.atk || mountBonus.def || mountBonus.luck || mountBonus.hp) {
    mods.push({ source: 'equipped_mount', ...mountBonus });
  }
  const islandBonus = getIslandBonus(progress);
  if (islandBonus.luckBonus || islandBonus.hpBonus) {
    mods.push({ source: 'personal_island', atk: 0, def: 0, luck: islandBonus.luckBonus, hp: islandBonus.hpBonus });
  }

  const attack = baseAtk + mods.reduce((sum, m) => sum + m.atk, 0);
  const defense = baseDef + mods.reduce((sum, m) => sum + m.def, 0);
  const luck = baseLuck + mods.reduce((sum, m) => sum + m.luck, 0);
  const maxHp = baseHp + mods.reduce((sum, m) => sum + m.hp, 0);

  const combatPower = Math.round(attack * 3.5 + defense * 2.5 + luck * 2 + maxHp * 0.5);
  // 採遞減曲線避免後期幸運疊高後場場掉裝：基礎 8%，上限 35%
  const dropChancePct = Math.min(35, Math.round(8 + (luck * 28) / (luck + 45)));

  return { maxHp, attack, defense, luck, combatPower, dropChancePct };
}

export function getOwnedInventorySet(progress: PlayerProgress): Set<string> {
  return new Set<string>([...STARTER_ITEM_IDS, ...(progress.inventoryIds ?? [])]);
}

export function switchHeroClass(progress: PlayerProgress, nextClass: HeroClass): PlayerProgress {
  const owned = getOwnedInventorySet(progress);
  const classWeapons = EQUIPMENT_CATALOG.filter(
    (g) => g.slot === 'weapon' && g.classReq === nextClass && owned.has(g.id),
  ).sort((a, b) => b.atk - a.atk);

  const bestWeaponId = classWeapons[0]?.id ?? HERO_CLASSES[nextClass].starterWeaponId;
  return {
    ...progress,
    heroClass: nextClass,
    equipment: {
      ...progress.equipment,
      weaponId: bestWeaponId,
    },
    updatedAt: new Date().toISOString(),
  };
}

/**
 * 金幣購買（僅限 一般 / 精良 / 稀有）
 */
export function purchaseGearItem(
  progress: PlayerProgress,
  itemId: string,
): { ok: boolean; error?: string; nextProgress?: PlayerProgress } {
  const item = EQUIPMENT_BY_ID[itemId];
  if (!item) return { ok: false, error: '找不到此裝備' };
  if (item.coinPrice === null) {
    return { ok: false, error: '此階級裝備無法使用金幣購買！' };
  }

  const owned = getOwnedInventorySet(progress);
  if (owned.has(itemId)) return { ok: false, error: '你已經擁有這件裝備囉！' };
  if (progress.coins < item.coinPrice) {
    return { ok: false, error: `金幣不足！還差 ${item.coinPrice - progress.coins} 金幣` };
  }

  return {
    ok: true,
    nextProgress: {
      ...progress,
      coins: progress.coins - item.coinPrice,
      inventoryIds: Array.from(new Set([...owned, itemId])),
      updatedAt: new Date().toISOString(),
    },
  };
}

/**
 * 徽章換取（僅限 一般 / 精良 / 稀有 / 史詩 / 傳說；神話與永恆不可換取）
 */
export function exchangeGearWithBadges(
  progress: PlayerProgress,
  itemId: string,
): { ok: boolean; error?: string; nextProgress?: PlayerProgress } {
  const item = EQUIPMENT_BY_ID[itemId];
  if (!item) return { ok: false, error: '找不到此裝備' };
  if (item.badgePrice === null) {
    return { ok: false, error: '神話與永恆裝備無法兌換，僅能透過高層打怪或挑戰魔界掉落！' };
  }

  const owned = getOwnedInventorySet(progress);
  if (owned.has(itemId)) return { ok: false, error: '你已經擁有這件裝備囉！' };

  const total = getTotalBadges(progress.badges);
  if (total < item.badgePrice) {
    return { ok: false, error: `徽章不足！需要 ${item.badgePrice} 枚領域徽章（目前 ${total} 枚）` };
  }

  // 依序從三科徽章扣除
  let remaining = item.badgePrice;
  const nextBadges = { ...progress.badges };
  for (const subj of ['mandarin', 'math', 'social'] as Subject[]) {
    const deduct = Math.min(nextBadges[subj], remaining);
    nextBadges[subj] -= deduct;
    remaining -= deduct;
  }

  return {
    ok: true,
    nextProgress: {
      ...progress,
      badges: nextBadges,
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
    return { ok: false, error: '尚未擁有此裝備！' };
  }

  const heroClass = progress.heroClass ?? 'swordsman';
  if (item.classReq !== 'all' && item.classReq !== heroClass) {
    return { ok: false, error: `這件裝備僅限【${HERO_CLASSES[item.classReq].name}】穿戴，請先切換職業！` };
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
 * 戰鬥勝利掉寶計算（遞減平衡曲線）：
 * - 一般三科副本：基礎 8% + 幸運軟上限加成（最高 35%），維持裝備稀缺與商店消費樂趣。
 * - 魔界副本：中機率（基礎 28% + 幸運軟上限加成，最高 48%）掉落「神話」或「永恆」裝備。
 */
export function rollBattleLoot(
  params: LootRollParams,
  rng: () => number = Math.random,
): LootDropResult {
  const { luck, floor, isDemonRealm, heroClass, ownedIds } = params;

  const dropChance = isDemonRealm
    ? Math.min(0.48, 0.28 + (luck * 0.22) / (luck + 50))
    : Math.min(0.35, 0.08 + (luck * 0.28) / (luck + 45));

  if (rng() > dropChance) {
    return { dropped: false };
  }

  let rarityWeights: Partial<Record<ItemRarity, number>>;
  if (isDemonRealm) {
    // 魔界專屬：中機率出神話與永恆（神話為主、永恆更稀有）
    rarityWeights = {
      mythic: 75,
      eternal: 25 + Math.min(18, floor * 1.5 + luck * 0.12),
    };
  } else {
    rarityWeights = {
      common: Math.max(18, 52 - floor * 2),
      uncommon: 34,
      rare: 16 + Math.min(16, floor * 1.1),
      epic: floor >= 4 ? 3.5 + (floor - 3) * 1.2 : 0,
      legendary: floor >= 8 ? 1 + (floor - 7) * 0.8 : 0,
      mythic: floor >= 12 ? 0.3 + (floor - 11) * 0.2 : 0,
      eternal: floor >= 15 ? 0.1 + (floor - 14) * 0.12 : 0,
    };
  }

  // 優先掉落適合當前職業或全職業通用的非新手裝備
  const eligible = EQUIPMENT_CATALOG.filter((item) => {
    if (STARTER_ITEM_IDS.includes(item.id as (typeof STARTER_ITEM_IDS)[number])) return false;
    if (item.classReq !== 'all' && item.classReq !== heroClass) return false;
    return (rarityWeights[item.rarity] ?? 0) > 0;
  });

  if (eligible.length === 0) return { dropped: false };

  const weighted = eligible.map((item) => ({
    item,
    weight: rarityWeights[item.rarity] ?? 0,
  }));
  const totalWeight = weighted.reduce((sum, e) => sum + e.weight, 0);
  let pick = rng() * totalWeight;
  let chosen = weighted[0].item;
  for (const entry of weighted) {
    pick -= entry.weight;
    if (pick <= 0) {
      chosen = entry.item;
      break;
    }
  }

  const isDuplicate = ownedIds.includes(chosen.id);
  const fallbackVal = chosen.coinPrice ?? (chosen.badgePrice ? chosen.badgePrice * 35 : 400);
  return {
    dropped: true,
    item: chosen,
    isDuplicate,
    bonusCoins: isDuplicate ? Math.max(30, Math.round(fallbackVal * 0.35)) : 0,
  };
}
