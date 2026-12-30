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
import { getEnhanceMultiplier, getGearEnhanceLevel } from '@modules/growth-synergy/logic/growthEngine';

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
/**
 * 判斷玩家是否仍為「見習新手」（未達 Lv.10 或尚未完成 Lv.10 正式選擇職業）
 */
export function isNovicePlayer(progress: Pick<PlayerProgress, 'level' | 'classLocked'>): boolean {
  return progress.level < 10 || !progress.classLocked;
}

/**
 * 判斷指定職業是否可穿戴此裝備：
 * - 若為見習新手（未選好職業，classLocked = false）：僅能穿戴「全職業通用／新手裝扮（classReq === 'all'）」，不可穿任何職業專屬裝備或裝扮！
 * - 完成 Lv.10 正式轉職後：
 *   - 通用裝備（classReq === 'all'）全職業皆可穿戴
 *   - 精良級裝備（rarity === 'uncommon'）不限職業，全職業皆可穿戴
 *   - 其餘稀有度須符合裝備限定職業
 */
export function canEquipGearForClass(
  item: GearItem,
  heroClass: HeroClass,
  classLocked = true,
): boolean {
  if (!classLocked) {
    return item.classReq === 'all';
  }
  if (item.classReq === 'all') return true;
  if (item.rarity === 'uncommon') return true;
  return item.classReq === heroClass;
}

export function computeCombatStats(progress: PlayerProgress): CombatStats {
  const level = Math.max(1, progress.level || 1);
  const novice = isNovicePlayer(progress);
  const classInfo = HERO_CLASSES[progress.heroClass ?? 'swordsman'];

  const baseHp = 100 + (level - 1) * 12 + (novice ? 15 : classInfo.bonusHp);
  const baseAtk = 18 + (level - 1) * 3 + (novice ? 6 : classInfo.bonusAtk);
  const baseDef = 6 + (level - 1) * 2 + (novice ? 4 : classInfo.bonusDef);
  const baseLuck = 4 + (level - 1) + (novice ? 6 : classInfo.bonusLuck);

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
    if (!canEquipGearForClass(gear, progress.heroClass ?? 'swordsman', !novice)) continue;
    const enhMult = getEnhanceMultiplier(getGearEnhanceLevel(progress, gear.id));
    mods.push({
      source: `${entry.slot}:${gear.id}`,
      atk: Math.round(gear.atk * enhMult),
      def: Math.round(gear.def * enhMult),
      luck: Math.round(gear.luck * enhMult),
      hp: Math.round(gear.hp * enhMult),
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
  // 掉寶率重新設計：基礎 4% 起跳，隨幸運值遞減曲線成長，硬上限嚴格鎖定 20%
  const dropChancePct = Math.min(20, Math.round(4 + (luck * 16) / (luck + 60)));

  return { maxHp, attack, defense, luck, combatPower, dropChancePct };
}

export function getOwnedInventorySet(progress: PlayerProgress): Set<string> {
  return new Set<string>([...STARTER_ITEM_IDS, ...(progress.inventoryIds ?? [])]);
}

export function switchHeroClass(progress: PlayerProgress, nextClass: HeroClass): PlayerProgress {
  if (isNovicePlayer(progress)) {
    return progress;
  }
  if (progress.classLocked && progress.heroClass !== nextClass) {
    return progress;
  }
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
  const novice = isNovicePlayer(progress);
  if (!canEquipGearForClass(item, heroClass, !novice)) {
    if (novice) {
      return {
        ok: false,
        error: `🔒 你目前還是「見習新手」（Lv.${progress.level}），無法穿戴【${HERO_CLASSES[item.classReq as HeroClass].name}】專屬裝扮與裝備！請升至 Lv.10 並於「技能」頁選好正式職業後即可穿戴。`,
      };
    }
    return {
      ok: false,
      error: `這件裝備僅限【${HERO_CLASSES[item.classReq as HeroClass].name}】穿戴（目前可於背包賣出，亦可至小隊物資架交換同階級裝備）！`,
    };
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
 * 戰鬥勝利掉寶計算（嚴格上限 20%）：
 * - 一般三科副本：基礎 4% + 幸運遞減加成，最高 20%。
 * - 魔界副本：基礎 8% + 幸運遞減加成，最高 20%，可掉落全七階（一般～永恆）與全職業所有裝備（神話／永恆機率大幅提高）。
 */
export function rollBattleLoot(
  params: LootRollParams,
  rng: () => number = Math.random,
): LootDropResult {
  const { luck, floor, isDemonRealm, ownedIds } = params;

  const dropChance = isDemonRealm
    ? Math.min(0.2, 0.08 + (luck * 0.12) / (luck + 50))
    : Math.min(0.2, 0.04 + (luck * 0.16) / (luck + 60));

  if (rng() > dropChance) {
    return { dropped: false };
  }

  let rarityWeights: Partial<Record<ItemRarity, number>>;
  if (isDemonRealm) {
    // 魔界副本：可掉落全七階（一般～永恆）所有裝備，且高階神話／永恆權重顯著提升
    rarityWeights = {
      common: 8,
      uncommon: 12,
      rare: 16,
      epic: 20,
      legendary: 18,
      mythic: 16 + Math.min(10, floor * 0.8),
      eternal: 10 + Math.min(10, floor * 0.6 + luck * 0.05),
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

  // 關卡掉落物不限自己職業！所有非新手裝備（四大職業與通用）皆有機會掉落，
  // 跨職業裝備目前可於背包賣出，未來開放 3～5 人組隊後亦可與隊友以同等級裝備交換。
  const eligible = EQUIPMENT_CATALOG.filter((item) => {
    if (STARTER_ITEM_IDS.includes(item.id as (typeof STARTER_ITEM_IDS)[number])) return false;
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

/**
 * 一鍵穿戴各部位戰鬥力最高的已擁有裝備（自動遵守新手／職業穿戴規則，並完全保留外觀幻化設定）
 */
export function equipBestGearSet(progress: PlayerProgress): {
  changedCount: number;
  nextProgress: PlayerProgress;
} {
  const novice = isNovicePlayer(progress);
  const heroClass = progress.heroClass ?? 'swordsman';
  const ownedSet = getOwnedInventorySet(progress);

  function scoreItem(item: GearItem): number {
    const mult = getEnhanceMultiplier(getGearEnhanceLevel(progress, item.id));
    return Math.round(
      item.atk * mult * 4 + item.def * mult * 3 + item.luck * mult * 2 + item.hp * mult * 0.6,
    );
  }

  function pickBest(slot: GearItem['slot'], fallbackId: string | null): string | null {
    const candidates = EQUIPMENT_CATALOG.filter(
      (g) => g.slot === slot && ownedSet.has(g.id) && canEquipGearForClass(g, heroClass, !novice),
    );
    if (candidates.length === 0) return fallbackId;
    candidates.sort((a, b) => scoreItem(b) - scoreItem(a));
    return candidates[0].id;
  }

  const bestWeapon = pickBest('weapon', progress.equipment?.weaponId ?? null);
  const bestArmor = pickBest('armor', progress.equipment?.armorId ?? null);
  const bestOutfit = pickBest('outfit', progress.avatar?.outfitId ?? null) ?? progress.avatar.outfitId;
  const bestAccessory = pickBest('accessory', progress.equipment?.accessoryId ?? null);

  let changedCount = 0;
  if (bestWeapon !== (progress.equipment?.weaponId ?? null)) changedCount += 1;
  if (bestArmor !== (progress.equipment?.armorId ?? null)) changedCount += 1;
  if (bestOutfit !== progress.avatar.outfitId) changedCount += 1;
  if (bestAccessory !== (progress.equipment?.accessoryId ?? null)) changedCount += 1;

  return {
    changedCount,
    nextProgress: {
      ...progress,
      equipment: {
        ...progress.equipment,
        weaponId: bestWeapon,
        armorId: bestArmor,
        accessoryId: bestAccessory,
      },
      avatar: {
        ...progress.avatar,
        outfitId: bestOutfit,
      },
      updatedAt: new Date().toISOString(),
    },
  };
}
