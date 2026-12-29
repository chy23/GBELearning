import type { MountState, PlayerProgress, Subject } from '@core/types';
import { getTotalBadges } from '@data/catalogs/equipmentCatalog';
import { MOUNT_BY_ID } from '@data/catalogs/mountCatalog';
import type { CompanionBonus } from '@modules/pet/logic/petEngine';

export function getEquippedMount(progress: PlayerProgress): MountState | null {
  const mounts = progress.mounts ?? [];
  return mounts.find((m) => m.isEquipped) ?? null;
}

export function getEquippedMountBonus(progress: PlayerProgress): CompanionBonus {
  const equipped = getEquippedMount(progress);
  if (!equipped) return { atk: 0, def: 0, luck: 0, hp: 0 };
  const spec = MOUNT_BY_ID[equipped.mountId];
  if (!spec) return { atk: 0, def: 0, luck: 0, hp: 0 };
  return {
    atk: spec.atk,
    def: spec.def,
    luck: spec.luck,
    hp: spec.hp,
  };
}

function deductBadges(badges: Record<Subject, number>, cost: number): Record<Subject, number> {
  const next = { ...badges };
  let remaining = cost;
  for (const subj of ['mandarin', 'math', 'social'] as const) {
    if (remaining <= 0) break;
    const take = Math.min(next[subj] ?? 0, remaining);
    next[subj] = (next[subj] ?? 0) - take;
    remaining -= take;
  }
  return next;
}

export function unlockMount(
  progress: PlayerProgress,
  mountId: string,
  currency: 'coins' | 'badges',
): { ok: boolean; error?: string; nextProgress?: PlayerProgress } {
  const spec = MOUNT_BY_ID[mountId];
  if (!spec) return { ok: false, error: '找不到這隻坐騎' };

  const already = (progress.mounts ?? []).some((m) => m.mountId === mountId);
  if (already) return { ok: false, error: '你已經解鎖這隻坐騎囉！' };

  let nextCoins = progress.coins;
  let nextBadges = progress.badges;

  if (currency === 'coins') {
    if (spec.coinPrice === null) return { ok: false, error: '此稀有度坐騎限用徽章解鎖！' };
    if (progress.coins < spec.coinPrice) {
      return { ok: false, error: `金幣不足！還差 ${spec.coinPrice - progress.coins} 金幣` };
    }
    nextCoins -= spec.coinPrice;
  } else {
    if (spec.badgePrice === null) return { ok: false, error: '此坐騎不支援徽章兌換！' };
    const total = getTotalBadges(progress.badges);
    if (total < spec.badgePrice) {
      return { ok: false, error: `徽章不足！還差 ${spec.badgePrice - total} 枚徽章` };
    }
    nextBadges = deductBadges(progress.badges, spec.badgePrice);
  }

  const nextMounts: MountState[] = (progress.mounts ?? []).map((m) => ({
    ...m,
    isEquipped: false,
  }));
  nextMounts.push({
    mountId,
    unlockedAt: new Date().toISOString(),
    isEquipped: true,
  });

  return {
    ok: true,
    nextProgress: {
      ...progress,
      coins: nextCoins,
      badges: nextBadges,
      mounts: nextMounts,
      updatedAt: new Date().toISOString(),
    },
  };
}

export function equipMount(progress: PlayerProgress, mountId: string | null): PlayerProgress {
  const nextMounts = (progress.mounts ?? []).map((m) => ({
    ...m,
    isEquipped: mountId !== null && m.mountId === mountId,
  }));
  return {
    ...progress,
    mounts: nextMounts,
    updatedAt: new Date().toISOString(),
  };
}
