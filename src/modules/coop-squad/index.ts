export const COOP_SQUAD_MODULE_ID = 'coop-squad' as const;

export {
  TACTICAL_ITEMS,
  TACTICAL_ITEM_BY_ID,
  TACTICAL_DROP_CHANCE,
  isTacticalItemId,
  rollTacticalItemDrop,
  pickRandomTacticalItem,
  getTacticalItemCounts,
  consumeTacticalItem,
} from './logic/tacticalCatalog';
export type { TacticalItemSpec, TacticalItemId } from './logic/tacticalCatalog';

export {
  CHEER_PRESETS,
  MAX_DAILY_TRADES,
  TRADE_EXPIRE_MS,
  SQUAD_NPC_LINES,
  getActiveSquadMemberCount,
  computeRaidBossMaxHp,
  computeDailyDamageCap,
  computeShieldMax,
  createRaidBoss,
  rescaleBossForActiveCount,
  buildBalancedSquads,
  applyRelayAttackToSquad,
  isTradeOfferExpired,
  canSwapGearSameTier,
  getTodayDateKey,
} from './logic/squadEngine';
export type {
  Squad,
  SquadBoss,
  ShieldProgress,
  SquadRelayLog,
  MemberContribution,
  TradeOffer,
  TradeOfferKind,
  TradeRequestMode,
} from './logic/squadEngine';

export { SquadHubView } from './ui/SquadHubView';
export { TradingPostView } from './ui/TradingPostView';
export { TeacherSquadAdminTab } from './ui/TeacherSquadAdminTab';
