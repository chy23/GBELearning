import { describe, expect, it } from 'vitest';
import { createDefaultProgress } from '@core/types';
import { getProgressiveUnlockState } from './progressiveUnlock';

describe('getProgressiveUnlockState (learning_realm only)', () => {
  it('never locks modules when disabled or on non-learning_realm stories', () => {
    const p = createDefaultProgress('u1');
    expect(getProgressiveUnlockState(p, 'learning_realm', false).lockedModules.size).toBe(0);
    expect(getProgressiveUnlockState(p, 'job_life_island', true).lockedModules.size).toBe(0);
    expect(getProgressiveUnlockState(p, 'rhythm_planet', true).lockedModules.size).toBe(0);
  });

  it('progressively unlocks modules by cleared battles in learning_realm', () => {
    const p0 = createDefaultProgress('u1');
    const s0 = getProgressiveUnlockState(p0, 'learning_realm', true);
    expect(s0.active).toBe(true);
    expect(s0.lockedModules.has('equipment')).toBe(true);
    expect(s0.lockedModules.has('pet')).toBe(true);
    expect(s0.nextMilestone?.remaining).toBe(1);

    const p1 = { ...p0, floors: { mandarin: 2, math: 1, social: 1, demon: 1 } };
    const s1 = getProgressiveUnlockState(p1, 'learning_realm', true);
    expect(s1.lockedModules.has('equipment')).toBe(false);
    expect(s1.lockedModules.has('pet')).toBe(true);
    expect(s1.nextMilestone?.remaining).toBe(2);

    const p3 = { ...p0, floors: { mandarin: 3, math: 2, social: 1, demon: 1 } };
    const s3 = getProgressiveUnlockState(p3, 'learning_realm', true);
    expect(s3.lockedModules.has('pet')).toBe(false);
    expect(s3.lockedModules.has('coop-squad')).toBe(true);

    const p5 = { ...p0, floors: { mandarin: 4, math: 3, social: 1, demon: 1 } };
    const s5 = getProgressiveUnlockState(p5, 'learning_realm', true);
    expect(s5.lockedModules.size).toBe(0);
    expect(s5.nextMilestone).toBeNull();
  });
});
