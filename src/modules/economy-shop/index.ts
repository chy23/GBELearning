export const ECONOMY_SHOP_MODULE_ID = 'economy-shop' as const;

export type { CombatStats, LootDropResult, LootRollParams } from './logic/statsCalculator';
export {
  canEquipGearForClass,
  computeCombatStats,
  DEMON_REALM_REQUIRED_CLEAR_FLOOR,
  equipBestGearSet,
  equipGearItem,
  exchangeGearWithBadges,
  getOwnedInventorySet,
  isDemonRealmUnlocked,
  isNovicePlayer,
  purchaseGearItem,
  rollBattleLoot,
  switchHeroClass,
} from './logic/statsCalculator';
export type { BackpackCategory, BulkCartEntry, ResolvedBackpackItem } from './logic/backpackEngine';
export {
  bulkBuyItems,
  bulkSellItems,
  getInUseCount,
  getInventoryCounts,
  getMaxSellableCount,
  resolveBackpackItem,
  usePetFoodFromBackpack,
} from './logic/backpackEngine';
export { ShopView } from './ui/ShopView';
export { BackpackView } from './ui/BackpackView';
