import { describe, expect, it } from 'vitest';
import { parseMathFractions } from './MathRichText';

describe('core/zhuyin/MathRichText', () => {
  it('parses simple and mixed fractions into stacked segments', () => {
    const segs = parseMathFractions('將 3/7 ÷ 4/11 ＝ 1又5/28 倍');
    const fracs = segs.filter((s) => s.kind === 'fraction');
    expect(fracs).toHaveLength(3);
    expect(fracs[0]).toMatchObject({ numerator: '3', denominator: '7' });
    expect(fracs[1]).toMatchObject({ numerator: '4', denominator: '11' });
    expect(fracs[2]).toMatchObject({ whole: '1', numerator: '5', denominator: '28' });
  });

  it('preserves date hints and speed units without corrupting them into fractions', () => {
    const dateSegs = parseMathFractions('下一次同時跑步是幾月幾日？（請輸入如 5月22日 或 5/22）');
    expect(dateSegs.every((s) => s.kind === 'text')).toBe(true);

    const speedSegs = parseMathFractions('速率是 55 公尺/分');
    expect(speedSegs.every((s) => s.kind === 'text')).toBe(true);
  });
});
