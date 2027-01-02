import type { ZhuyinToken } from '../types';
import { MOE_POLYPHONE_CHARS, parseSingleSyllable } from './zhuyinParser';
import { MathRichText, VerticalZhuyinSyllable } from './MathRichText';

interface ZhuyinTextProps {
  tokens?: ZhuyinToken[];
  fallbackText: string;
  className?: string;
}

/**
 * 臺灣標準直式注音排版元件（國字在左、直式注音在右旁，破音字自動桃紅色強調）。
 * 若題目尚未附帶 zhuyinTokens，則自動解析文字內的直式注音與國字加注音格式。
 */
export function ZhuyinText({ tokens, fallbackText, className = '' }: ZhuyinTextProps) {
  if (!tokens || tokens.length === 0) {
    return (
      <span className={className}>
        <MathRichText text={fallbackText} enabled={false} />
      </span>
    );
  }

  return (
    <span className={`inline-flex flex-wrap items-center gap-x-0.5 leading-loose ${className}`}>
      {tokens.map((token, idx) => {
        const parsed = token.zhuyin ? parseSingleSyllable(token.zhuyin) : null;
        if (!parsed) {
          return <span key={idx}>{token.char}</span>;
        }
        return (
          <span key={idx} className="zhuyin-char-group">
            <span className="zhuyin-char-base">{token.char}</span>
            <VerticalZhuyinSyllable
              syllable={parsed}
              polyphone={MOE_POLYPHONE_CHARS.has(token.char)}
            />
          </span>
        );
      })}
    </span>
  );
}
