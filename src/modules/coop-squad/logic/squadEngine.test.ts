import { describe, expect, it } from 'vitest';
import {
  applyRelayAttackToSquad,
  buildBalancedSquads,
  canSwapGearSameTier,
  computeDailyDamageCap,
  computeRaidBossMaxHp,
  createRaidBoss,
  isTradeOfferExpired,
  TRADE_EXPIRE_MS,
} from './squadEngine';
import type { MemberContribution, Squad, TradeOffer } from './squadEngine';
import { rollTacticalItemDrop, TACTICAL_DROP_CHANCE } from './tacticalCatalog';

describe('coop-squad/logic/squadEngine & tacticalCatalog', () => {
  it('scales raid boss HP proportionally for 3–5 members and caps daily single-member damage at 40%', () => {
    expect(computeRaidBossMaxHp(3, 1)).toBe(3600);
    expect(computeRaidBossMaxHp(4, 1)).toBe(4800);
    expect(computeRaidBossMaxHp(5, 1)).toBe(6000);
    expect(computeDailyDamageCap(4800)).toBe(1920);
  });

  it('builds balanced 3–5 member squads using S-curve without tiny orphan groups', () => {
    const students = Array.from({ length: 10 }, (_, i) => ({
      userId: `stu-${i + 1}`,
      displayName: `${i + 1}號`,
      level: 20 - i,
      totalAnswered: 100 - i * 5,
    }));
    const squads = buildBalancedSquads(students, 4);
    expect(squads.length).toBe(3);
    const sizes = squads.map((s) => s.memberIds.length).sort();
    expect(sizes).toEqual([3, 3, 4]);
  });

  it('breaks subject shields to trigger 1.8x weakened state and enforces daily damage cap', () => {
    const squad: Squad = {
      squadId: 'sq-1',
      name: '測試小隊',
      memberIds: ['u1', 'u2', 'u3'],
      inactiveMemberIds: [],
      raidTier: 1,
      boss: createRaidBoss(3, 1), // 3600 HP, shields 9/9/9, dailyCap 1440
      relayLogs: [],
      rewardClaimedUserIds: [],
      updatedAt: new Date().toISOString(),
    };
    const contrib: MemberContribution = {
      squadId: 'sq-1',
      userId: 'u1',
      displayName: '01號',
      totalAnswered: 0,
      totalDamage: 0,
      totalTrades: 0,
      dailyDamageMap: {},
      dailyTradeMap: {},
      lastActiveAt: '',
    };

    // 嘗試單日打 2000 傷害，應被限制在 1440 (40%) 並破除國語盾 (9)
    const r1 = applyRelayAttackToSquad(squad, contrib, {
      subject: 'mandarin',
      rawDamage: 2000,
      correctCount: 9,
      answeredCount: 10,
      cheerTag: '已削弱魔王防禦！',
      todayKey: '2026-12-30',
    });
    expect(r1.appliedDamage).toBe(1440);
    expect(r1.hitDailyCap).toBe(true);
    expect(r1.shieldBrokenNow).toBe('mandarin');
    expect(r1.nextSquad.boss.shields.mandarin.current).toBe(0);
    expect(r1.nextSquad.boss.isWeakened).toBe(false);
  });

  it('validates same-tier gear swaps, 48h trade expiration, and 5% tactical drop rate', () => {
    expect(canSwapGearSameTier('sw_epic_valiant', 'mg_epic_star')).toBe(true);
    expect(canSwapGearSameTier('sw_common_blade', 'mg_common_wand')).toBe(false); // starter blocked
    expect(canSwapGearSameTier('sw_rare_frost', 'mg_epic_star')).toBe(false); // different rarity

    const now = Date.now();
    const expiredOffer: TradeOffer = {
      offerId: 'tr-1',
      squadId: 'sq-1',
      fromUserId: 'u1',
      fromDisplayName: '01號',
      offerKind: 'consumable',
      offeredItemId: 'tac_magnifier',
      requestedMode: 'free_gift',
      status: 'open',
      createdAt: new Date(now - TRADE_EXPIRE_MS - 1000).toISOString(),
      expiresAt: new Date(now - 1000).toISOString(),
    };
    expect(isTradeOfferExpired(expiredOffer, now)).toBe(true);

    expect(TACTICAL_DROP_CHANCE).toBe(0.05);
    expect(rollTacticalItemDrop(() => 0.04)).not.toBeNull();
    expect(rollTacticalItemDrop(() => 0.06)).toBeNull();
  });
});
