import { describe, expect, it } from 'vitest';
import {
  MOE_POLYPHONE_WORD_READINGS,
  parseSingleSyllable,
  parseZhuyinSegments,
} from './zhuyinParser';

describe('core/zhuyin/zhuyinParser', () => {
  it('parses standalone vertical bopomofo with tone on right and neutral tone on top', () => {
    const cheng = parseSingleSyllable('ㄔㄥˊ');
    expect(cheng).toEqual({
      raw: 'ㄔㄥˊ',
      symbols: ['ㄔ', 'ㄥ'],
      tone: 'ˊ',
      isNeutral: false,
    });

    const qu = parseSingleSyllable('ㄑㄩ');
    expect(qu).toEqual({
      raw: 'ㄑㄩ',
      symbols: ['ㄑ', 'ㄩ'],
      tone: '',
      isNeutral: false,
    });

    const deLeading = parseSingleSyllable('˙ㄉㄜ');
    expect(deLeading).toEqual({
      raw: '˙ㄉㄜ',
      symbols: ['ㄉ', 'ㄜ'],
      tone: '˙',
      isNeutral: true,
    });

    const deTrailing = parseSingleSyllable('ㄉㄜ˙');
    expect(deTrailing?.isNeutral).toBe(true);
    expect(deTrailing?.symbols).toEqual(['ㄉ', 'ㄜ']);
  });

  it('distinguishes standalone zhuyin, hanzi+zhuyin, and polyphone emphasis', () => {
    const segs = parseZhuyinSegments('「呈(ㄔㄥˊ)」與「曲(ㄑㄩ)線」的讀音是ㄔㄥˊ和ㄑㄩ');
    expect(segs.filter((s) => s.kind === 'annotated')).toHaveLength(2);

    const annotated = segs.filter((s) => s.kind === 'annotated');
    expect(annotated[0]).toMatchObject({
      kind: 'annotated',
      char: '呈',
      polyphone: false,
      syllable: { symbols: ['ㄔ', 'ㄥ'], tone: 'ˊ' },
    });
    expect(annotated[1]).toMatchObject({
      kind: 'annotated',
      char: '曲',
      polyphone: true,
      syllable: { symbols: ['ㄑ', 'ㄩ'], tone: '' },
    });

    const standalone = segs.filter((s) => s.kind === 'zhuyin');
    expect(standalone).toHaveLength(2);
    expect(standalone[0]).toMatchObject({ syllable: { symbols: ['ㄔ', 'ㄥ'], tone: 'ˊ' } });
    expect(standalone[1]).toMatchObject({ syllable: { symbols: ['ㄑ', 'ㄩ'], tone: '' } });
  });

  it('splits consecutive first-tone bopomofo syllables cleanly using Taiwan phonotactics', () => {
    const segs = parseZhuyinSegments('ㄑㄩㄒㄧㄢˋ');
    expect(segs).toHaveLength(2);
    expect(segs[0]).toMatchObject({ kind: 'zhuyin', syllable: { symbols: ['ㄑ', 'ㄩ'], tone: '' } });
    expect(segs[1]).toMatchObject({ kind: 'zhuyin', syllable: { symbols: ['ㄒ', 'ㄧ', 'ㄢ'], tone: 'ˋ' } });
  });

  it('aligns polyphone readings with Taiwan MOE Concised Dictionary', () => {
    expect(MOE_POLYPHONE_WORD_READINGS['曲線']['曲']).toBe('ㄑㄩ');
    expect(MOE_POLYPHONE_WORD_READINGS['歌曲']['曲']).toBe('ㄑㄩˇ');
    expect(MOE_POLYPHONE_WORD_READINGS['銀行']['行']).toBe('ㄏㄤˊ');
    expect(MOE_POLYPHONE_WORD_READINGS['行走']['行']).toBe('ㄒㄧㄥˊ');
  });
});
