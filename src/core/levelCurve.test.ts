import { describe, expect, it } from 'vitest';
import { getExpRequiredForLevel } from './levelCurve';

describe('core/levelCurve', () => {
  it('gives steady 1-level-per-battle pacing for Lv.1-5 and reaches Lv.10 at 2000 total EXP', () => {
    let totalToLv10 = 0;
    for (let lv = 1; lv < 10; lv += 1) {
      totalToLv10 += getExpRequiredForLevel(lv);
    }
    expect(getExpRequiredForLevel(1)).toBe(110);
    expect(getExpRequiredForLevel(2)).toBe(135);
    expect(getExpRequiredForLevel(5)).toBe(220);
    expect(getExpRequiredForLevel(9)).toBe(345);
    expect(totalToLv10).toBe(2000);
  });

  it('scales smoothly after Lv.10 to pair with high-floor difficulty EXP bonuses', () => {
    expect(getExpRequiredForLevel(10)).toBe(400);
    expect(getExpRequiredForLevel(15)).toBe(650);
    expect(getExpRequiredForLevel(20)).toBe(900);
  });
});
