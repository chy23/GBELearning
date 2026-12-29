import { describe, expect, it } from 'vitest';
import { createDefaultProgress } from '@core/types';
import { equipMount, getEquippedMountBonus, unlockMount } from './mountEngine';

describe('mount/logic/mountEngine', () => {
  it('unlocks a mount, equips it automatically, and removes bonus cleanly when unequipped', () => {
    const base = createDefaultProgress('stu-mnt-1');
    base.coins = 500;
    expect(getEquippedMountBonus(base)).toEqual({ atk: 0, def: 0, luck: 0, hp: 0 });

    const unlocked = unlockMount(base, 'mnt_corgi', 'coins');
    expect(unlocked.ok).toBe(true);
    const p1 = unlocked.nextProgress!;
    expect(p1.mounts).toHaveLength(1);
    expect(p1.mounts[0].isEquipped).toBe(true);
    expect(getEquippedMountBonus(p1).hp).toBeGreaterThan(0);

    const dismounted = equipMount(p1, null);
    expect(getEquippedMountBonus(dismounted)).toEqual({ atk: 0, def: 0, luck: 0, hp: 0 });
  });
});
