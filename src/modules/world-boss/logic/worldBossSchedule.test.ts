import { describe, expect, it } from 'vitest';
import { getWorldBossScheduleStatus } from './worldBossSchedule';

describe('world-boss/logic/worldBossSchedule (Taiwan UTC+8 Sat/Sun 08:00-18:00)', () => {
  it('opens on Saturday and Sunday between 08:00 and 17:59 Taipei time', () => {
    // 2026-12-26 is Saturday; 09:30 UTC+8 = 01:30Z
    const satMorning = Date.parse('2026-12-26T01:30:00Z');
    expect(getWorldBossScheduleStatus(satMorning).isOpen).toBe(true);

    // 2026-12-27 is Sunday; 17:45 UTC+8 = 09:45Z
    const sunAfternoon = Date.parse('2026-12-27T09:45:00Z');
    expect(getWorldBossScheduleStatus(sunAfternoon).isOpen).toBe(true);
  });

  it('closes outside 08:00-18:00 or on weekdays unless teacher forceOpen is enabled', () => {
    // Saturday 18:05 UTC+8 = 10:05Z
    const satEvening = Date.parse('2026-12-26T10:05:00Z');
    expect(getWorldBossScheduleStatus(satEvening).isOpen).toBe(false);

    // Wednesday 12:00 UTC+8 = 04:00Z
    const wedNoon = Date.parse('2026-12-30T04:00:00Z');
    expect(getWorldBossScheduleStatus(wedNoon).isOpen).toBe(false);
    expect(getWorldBossScheduleStatus(wedNoon, true).isOpen).toBe(true);
  });
});
