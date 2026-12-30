import { describe, expect, it } from 'vitest';
import { repairSvgMarkup, resolveQuestionImageUrl } from './imageSanitizer';

describe('question-bank/logic/imageSanitizer', () => {
  it('repairs unquoted font-family attributes in base64 SVG question diagrams', () => {
    const brokenSvg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 150">' +
      '<text x="45" y="116" text-anchor="middle" font-family=DFKai-SB, BiauKai, "Noto Serif TC", "Microsoft JhengHei", serif font-size="12" fill="#231F20">小明家</text>' +
      '<text x="86" y="66" text-anchor="middle" font-family="Times New Roman", Times, serif font-size="14" fill="#0369A1">3 cm</text>' +
      '</svg>';

    const repaired = repairSvgMarkup(brokenSvg);
    expect(repaired).toContain('font-family="DFKai-SB, BiauKai, Noto Serif TC, Microsoft JhengHei, serif" font-size="12"');
    expect(repaired).toContain('font-family="Times New Roman, Times, serif" font-size="14"');

    const b64 = Buffer.from(brokenSvg, 'utf-8').toString('base64');
    const resolved = resolveQuestionImageUrl(`data:image/svg+xml;base64,${b64}`);
    expect(resolved?.startsWith('data:image/svg+xml;charset=utf-8,')).toBe(true);
    expect(decodeURIComponent(resolved!.split(',')[1])).toContain(
      'font-family="Times New Roman, Times, serif" font-size="14"',
    );
  });

  it('passes through normal http/webp/png image URLs unchanged', () => {
    expect(resolveQuestionImageUrl('data:image/webp;base64,UklGR==')).toBe('data:image/webp;base64,UklGR==');
    expect(resolveQuestionImageUrl('https://example.com/a.png')).toBe('https://example.com/a.png');
  });
});
