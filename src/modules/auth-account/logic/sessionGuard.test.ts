import { beforeEach, describe, expect, it } from 'vitest';
import {
  EYE_CARE_LIMIT_MS,
  EYE_CARE_REMIND_MS,
  EYE_CARE_REST_MS,
  formatCountdown,
  getEyeCareLockRemainingMs,
  startOrResumeEyeCareSession,
  tickEyeCareSession,
} from './sessionGuard';

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
  };
}

describe('sessionGuard (eye-care & idle helpers)', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', {
      value: createMemoryStorage(),
      configurable: true,
    });
  });

  it('formats countdown cleanly as MM:SS', () => {
    expect(formatCountdown(10 * 60 * 1000)).toBe('10:00');
    expect(formatCountdown(65_000)).toBe('01:05');
    expect(formatCountdown(0)).toBe('00:00');
  });

  it('triggers 30-min reminder once and 60-min mandatory 10-min rest lock', () => {
    const t0 = 1_700_000_000_000;
    const start = startOrResumeEyeCareSession('s01', t0);
    expect(start.blocked).toBe(false);

    // 29 分鐘：不觸發
    expect(tickEyeCareSession('s01', t0 + 29 * 60 * 1000).action).toBe('none');

    // 滿 30 分鐘：觸發一次提醒
    expect(tickEyeCareSession('s01', t0 + EYE_CARE_REMIND_MS).action).toBe('remind_30');
    // 31 分鐘：不重複提醒
    expect(tickEyeCareSession('s01', t0 + EYE_CARE_REMIND_MS + 60_000).action).toBe('none');

    // 滿 60 分鐘：強制休息 10 分鐘
    const res60 = tickEyeCareSession('s01', t0 + EYE_CARE_LIMIT_MS);
    expect(res60.action).toBe('force_rest_60');
    expect(res60.lockUntil).toBe(t0 + EYE_CARE_LIMIT_MS + EYE_CARE_REST_MS);

    // 鎖定期間內嘗試登入會被擋下並回傳剩餘時間
    const midRest = t0 + EYE_CARE_LIMIT_MS + 4 * 60 * 1000;
    expect(getEyeCareLockRemainingMs('s01', midRest)).toBe(6 * 60 * 1000);
    const blockedAttempt = startOrResumeEyeCareSession('s01', midRest);
    expect(blockedAttempt.blocked).toBe(true);
    expect(blockedAttempt.remainingLockMs).toBe(6 * 60 * 1000);

    // 休息滿 10 分鐘後可重新登入並重置計時
    const afterRest = t0 + EYE_CARE_LIMIT_MS + EYE_CARE_REST_MS + 1000;
    const allowed = startOrResumeEyeCareSession('s01', afterRest);
    expect(allowed.blocked).toBe(false);
    expect(allowed.record.sessionStartAt).toBe(afterRest);
  });
});
