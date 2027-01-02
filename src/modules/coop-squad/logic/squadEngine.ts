import type { Subject } from '@core/types';
import { EQUIPMENT_BY_ID, STARTER_ITEM_IDS } from '@data/catalogs/equipmentCatalog';
import type { ItemRarity } from '@data/catalogs/equipmentCatalog';

export const MAX_DAILY_TRADES = 3;
export const TRADE_EXPIRE_MS = 48 * 60 * 60 * 1000; // 48 小時無人交換自動退回

export const CHEER_PRESETS = [
  '已削弱魔王防禦！換你接力啦！',
  '加油！差一點點就破盾了！',
  '我先輸出這波，換你收尾啦！',
  '大家一起衝！驅散遺忘之霧！',
  '剛才連擊超順，把好運傳給你！',
  '神隊友集合，真理之樹亮起來！',
] as const;

export const SQUAD_NPC_LINES = {
  teammate_progress: '剛才你的隊友已經幫魔王削掉一大截血量了！快趁現在接力補刀！',
  trade_received: '叮咚！小隊物資箱有新包裹，你的隊友寄來了戰術道具，真是神隊友！',
  daily_cap_reached: '你今天的能量已經全力輸出囉！把接力棒交給隊友，明天再一起來看戰況吧！',
  boss_defeated: '全隊大勝利！遺忘之霧被你們這群守望者徹底驅散啦，快去領取全隊獎勵！',
} as const;

export interface ShieldProgress {
  current: number;
  max: number;
}

export interface SquadBoss {
  bossId: string;
  name: string;
  maxHp: number;
  currentHp: number;
  shields: Record<Subject, ShieldProgress>;
  isWeakened: boolean;
  defeatedAt: string | null;
}

export interface SquadRelayLog {
  logId: string;
  userId: string;
  displayName: string;
  subject: Subject;
  damageDealt: number;
  answeredCount: number;
  shieldBroken?: Subject | null;
  cheerTag: string;
  createdAt: string;
}

export interface Squad {
  squadId: string;
  name: string;
  memberIds: string[];
  inactiveMemberIds: string[];
  raidTier: number;
  boss: SquadBoss;
  relayLogs: SquadRelayLog[];
  rewardClaimedUserIds: string[];
  updatedAt: string;
}

export interface MemberContribution {
  squadId: string;
  userId: string;
  displayName: string;
  totalAnswered: number;
  totalDamage: number;
  totalTrades: number;
  dailyDamageMap: Record<string, number>;
  dailyTradeMap: Record<string, number>;
  lastActiveAt: string;
}

export type TradeOfferKind = 'consumable' | 'same_tier_gear';
export type TradeRequestMode = 'specific' | 'free_gift' | 'same_rarity_any';

export interface TradeOffer {
  offerId: string;
  squadId: string;
  fromUserId: string;
  fromDisplayName: string;
  offerKind: TradeOfferKind;
  offeredItemId: string;
  offeredRarity?: ItemRarity | null;
  requestedMode: TradeRequestMode;
  requestedItemId?: string | null;
  status: 'open' | 'completed' | 'expired' | 'cancelled';
  createdAt: string;
  expiresAt: string;
  completedByUserId?: string | null;
  completedByDisplayName?: string | null;
}

export function getTodayDateKey(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/** 計算小隊有效活躍人數（扣除請假／轉學標記，保底 1 人） */
export function getActiveSquadMemberCount(squad: Pick<Squad, 'memberIds' | 'inactiveMemberIds'>): number {
  const inactiveSet = new Set(squad.inactiveMemberIds ?? []);
  const active = (squad.memberIds ?? []).filter((id) => !inactiveSet.has(id)).length;
  return Math.max(1, active);
}

/** 魔王動態總血量公式：依活躍人數（3–5 人）等比例縮放 */
export function computeRaidBossMaxHp(activeMemberCount: number, raidTier = 1): number {
  const n = Math.max(1, Math.floor(activeMemberCount));
  const tier = Math.max(1, Math.floor(raidTier));
  const hpPerMember = 1200 + (tier - 1) * 350;
  return n * hpPerMember;
}

/** 單人每日傷害貢獻上限（魔王總血量 40%，防止單人刷爆，至少需 3 人接力討伐） */
export function computeDailyDamageCap(bossMaxHp: number, ratio = 0.4): number {
  return Math.max(300, Math.ceil(bossMaxHp * ratio));
}

/**
 * 小隊缺席保底支援（與 GAS 端公式完全一致）：
 * 若隊內已有活動紀錄且有隊員超過 3 天（72 小時）未出擊，自動放寬活躍隊員單日輸出上限（40% → 最多 75%）。
 */
export function computeEffectiveDailyDamageCap(
  bossMaxHp: number,
  memberIds: string[],
  contributions: MemberContribution[],
  nowMs = Date.now(),
): { dailyCap: number; capRatio: number; inactiveCount: number } {
  if (memberIds.length <= 1) {
    return { dailyCap: computeDailyDamageCap(bossMaxHp, 0.4), capRatio: 0.4, inactiveCount: 0 };
  }
  const lastActiveMap = new Map<string, string>();
  for (const c of contributions) {
    if (c.lastActiveAt) lastActiveMap.set(c.userId, c.lastActiveAt);
  }
  if (lastActiveMap.size === 0) {
    return { dailyCap: computeDailyDamageCap(bossMaxHp, 0.4), capRatio: 0.4, inactiveCount: 0 };
  }
  const cutoffMs = nowMs - 72 * 3600 * 1000;
  let inactiveCount = 0;
  for (const uid of memberIds) {
    const ts = Date.parse(lastActiveMap.get(uid) ?? '');
    if (Number.isNaN(ts) || ts < cutoffMs) inactiveCount += 1;
  }
  const capRatio = inactiveCount > 0 ? Math.min(0.75, 0.4 + inactiveCount * 0.125) : 0.4;
  return { dailyCap: computeDailyDamageCap(bossMaxHp, capRatio), capRatio, inactiveCount };
}

/** 各科迷霧護盾總量（每科需累計答對 N * 3 題，三盾全破進入 1.8x 虛弱狀態） */
export function computeShieldMax(activeMemberCount: number): number {
  return Math.max(6, Math.ceil(Math.max(1, activeMemberCount) * 3));
}

export function createRaidBoss(activeMemberCount: number, raidTier = 1): SquadBoss {
  const maxHp = computeRaidBossMaxHp(activeMemberCount, raidTier);
  const shieldMax = computeShieldMax(activeMemberCount);
  const bossNames = [
    '混淆巨獸・迷霧化身',
    '萬象亂序魔神',
    '虛空考卷巨像',
    '遺忘深淵領主',
  ];
  const baseName = bossNames[(Math.max(1, raidTier) - 1) % bossNames.length];
  return {
    bossId: 'raid_chaos_behemoth',
    name: `${baseName}（第 ${raidTier} 階）`,
    maxHp,
    currentHp: maxHp,
    shields: {
      mandarin: { current: shieldMax, max: shieldMax },
      math: { current: shieldMax, max: shieldMax },
      social: { current: shieldMax, max: shieldMax },
    },
    isWeakened: false,
    defeatedAt: null,
  };
}

/**
 * 依學生等級與作答數執行 S 型蛇形平衡分組（每組 3～5 人，避免產生 1～2 人孤兒小隊）
 */
export function buildBalancedSquads(
  students: Array<{ userId: string; displayName: string; level: number; totalAnswered?: number }>,
  preferredSize: 3 | 4 | 5 = 4,
): Squad[] {
  if (students.length === 0) return [];
  const sorted = [...students].sort((a, b) => {
    if (b.level !== a.level) return b.level - a.level;
    return (b.totalAnswered ?? 0) - (a.totalAnswered ?? 0);
  });

  const total = sorted.length;
  let numGroups = Math.max(1, Math.round(total / preferredSize));
  if (total >= 3 && Math.floor(total / numGroups) < 3) {
    numGroups = Math.max(1, Math.floor(total / 3));
  }

  const buckets: string[][] = Array.from({ length: numGroups }, () => []);
  // S 型蛇形分配，讓每一組的強弱實力平均
  for (let i = 0; i < sorted.length; i++) {
    const cycle = Math.floor(i / numGroups);
    const pos = i % numGroups;
    const groupIdx = cycle % 2 === 0 ? pos : numGroups - 1 - pos;
    buckets[groupIdx].push(sorted[i].userId);
  }

  const now = new Date().toISOString();
  return buckets.map((memberIds, idx) => ({
    squadId: `sq-${Date.now()}-${idx + 1}`,
    name: `守望者第 ${idx + 1} 小隊`,
    memberIds,
    inactiveMemberIds: [],
    raidTier: 1,
    boss: createRaidBoss(memberIds.length, 1),
    relayLogs: [],
    rewardClaimedUserIds: [],
    updatedAt: now,
  }));
}

/**
 * 結算單次接力討伐傷害、學科破盾與單日傷害上限（供測試與本機模式使用）
 */
export function applyRelayAttackToSquad(
  squad: Squad,
  contrib: MemberContribution,
  params: {
    subject: Subject;
    rawDamage: number;
    correctCount: number;
    answeredCount: number;
    cheerTag: string;
    todayKey?: string;
  },
): {
  nextSquad: Squad;
  nextContrib: MemberContribution;
  appliedDamage: number;
  hitDailyCap: boolean;
  bossDefeatedNow: boolean;
  shieldBrokenNow: Subject | null;
} {
  const today = params.todayKey ?? getTodayDateKey();
  const dailyCap = computeDailyDamageCap(squad.boss.maxHp);
  const alreadyToday = contrib.dailyDamageMap[today] ?? 0;
  const remainingQuota = Math.max(0, dailyCap - alreadyToday);

  // 虛弱狀態全隊傷害 × 1.8
  const effectiveRaw = squad.boss.isWeakened ? Math.round(params.rawDamage * 1.8) : Math.round(params.rawDamage);
  const appliedDamage = Math.min(remainingQuota, Math.max(0, effectiveRaw), squad.boss.currentHp);
  const hitDailyCap = alreadyToday + appliedDamage >= dailyCap;

  const prevShield = squad.boss.shields[params.subject];
  const nextShieldCurrent = Math.max(0, prevShield.current - Math.max(0, params.correctCount));
  const shieldBrokenNow = prevShield.current > 0 && nextShieldCurrent === 0 ? params.subject : null;

  const nextShields: Record<Subject, ShieldProgress> = {
    ...squad.boss.shields,
    [params.subject]: { ...prevShield, current: nextShieldCurrent },
  };
  const allBroken =
    nextShields.mandarin.current === 0 &&
    nextShields.math.current === 0 &&
    nextShields.social.current === 0;

  const nextHp = Math.max(0, squad.boss.currentHp - appliedDamage);
  const bossDefeatedNow = squad.boss.currentHp > 0 && nextHp === 0;
  const nowIso = new Date().toISOString();

  const newLog: SquadRelayLog = {
    logId: `rl-${Date.now()}`,
    userId: contrib.userId,
    displayName: contrib.displayName,
    subject: params.subject,
    damageDealt: appliedDamage,
    answeredCount: params.answeredCount,
    shieldBroken: shieldBrokenNow,
    cheerTag: params.cheerTag || CHEER_PRESETS[0],
    createdAt: nowIso,
  };

  const nextSquad: Squad = {
    ...squad,
    boss: {
      ...squad.boss,
      currentHp: nextHp,
      shields: nextShields,
      isWeakened: squad.boss.isWeakened || allBroken,
      defeatedAt: bossDefeatedNow ? nowIso : squad.boss.defeatedAt,
    },
    relayLogs: [newLog, ...(squad.relayLogs ?? [])].slice(0, 30),
    updatedAt: nowIso,
  };

  const nextContrib: MemberContribution = {
    ...contrib,
    totalAnswered: contrib.totalAnswered + params.answeredCount,
    totalDamage: contrib.totalDamage + appliedDamage,
    dailyDamageMap: {
      ...contrib.dailyDamageMap,
      [today]: alreadyToday + appliedDamage,
    },
    lastActiveAt: nowIso,
  };

  return {
    nextSquad,
    nextContrib,
    appliedDamage,
    hitDailyCap,
    bossDefeatedNow,
    shieldBrokenNow,
  };
}

export function isTradeOfferExpired(offer: TradeOffer, nowMs = Date.now()): boolean {
  if (offer.status !== 'open') return false;
  const exp = Date.parse(offer.expiresAt);
  return Number.isFinite(exp) && nowMs >= exp;
}

/** 當教師調整小隊人數或請假標記時，依實際活躍人數等比例縮放魔王血量與剩餘血量 */
export function rescaleBossForActiveCount(
  boss: SquadBoss,
  raidTier: number,
  activeMemberCount: number,
): SquadBoss {
  const nextMaxHp = computeRaidBossMaxHp(activeMemberCount, raidTier);
  const ratio = boss.maxHp > 0 ? boss.currentHp / boss.maxHp : 1;
  const nextCurrentHp = boss.currentHp <= 0 ? 0 : Math.max(1, Math.round(nextMaxHp * ratio));
  return {
    ...boss,
    maxHp: nextMaxHp,
    currentHp: Math.min(nextMaxHp, nextCurrentHp),
  };
}

/** 驗證兩件裝備是否符合「同稀有度且非新手基礎裝」之交換條件 */
export function canSwapGearSameTier(offeredGearId: string, receivedGearId: string): boolean {
  if (
    STARTER_ITEM_IDS.includes(offeredGearId as (typeof STARTER_ITEM_IDS)[number]) ||
    STARTER_ITEM_IDS.includes(receivedGearId as (typeof STARTER_ITEM_IDS)[number])
  ) {
    return false;
  }
  const a = EQUIPMENT_BY_ID[offeredGearId];
  const b = EQUIPMENT_BY_ID[receivedGearId];
  if (!a || !b) return false;
  return a.rarity === b.rarity;
}
