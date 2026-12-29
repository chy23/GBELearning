export const ECONOMY_SHOP_MODULE_ID = 'economy-shop' as const;

export type { CombatStats, LootDropResult } from './logic/statsCalculator';
export {
  computeCombatStats,
  equipGearItem,
  getOwnedInventorySet,
  purchaseGearItem,
  rollBattleLoot,
} from './logic/statsCalculator';
export { ShopView } from './ui/ShopView';
