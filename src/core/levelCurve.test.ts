import { describe, expect, it } from 'vitest';
import { getExpRequiredForLevel } from './levelCurve';

describe('core/levelCurve', () => {
  it('makes Lv.1 to Lv.10 fast and reachable within ~870 total EXP', () => {
    let totalToLv10 = 0;
    for (let lv = 1; lv < 10; lv += 1) {
      totalToLv10 += getExpRequiredForLevel(lv);
    }
    expect(getExpRequiredForLevel(1)).toBe(30);
    expect(getExpRequiredForLevel(9)).toBe(180);
    expect(totalToLv10).toBe(870);
  });

  it('scales smoothly after Lv.10 without a harsh cliff', () => {
    expect(getExpRequiredForLevel(10)).toBe(220);
    expect(getExpRequiredForLevel(15)).toBe(420);
    expect(getExpRequiredForLevel(20)).toBe(620);
  });
});
