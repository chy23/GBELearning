export const ECONOMY_SHOP_MODULE_ID = 'economy-shop' as const;

export type { CombatStats, LootDropResult, LootRollParams } from './logic/statsCalculator';
export {
  computeCombatStats,
  DEMON_REALM_REQUIRED_CLEAR_FLOOR,
  equipGearItem,
  exchangeGearWithBadges,
  getOwnedInventorySet,
  isDemonRealmUnlocked,
  purchaseGearItem,
  rollBattleLoot,
  switchHeroClass,
} from './logic/statsCalculator';
export { ShopView } from './ui/ShopView';
