import type { ZhuyinToken } from '../types';

interface ZhuyinTextProps {
  tokens?: ZhuyinToken[];
  fallbackText: string;
  className?: string;
}

/**
 * 臺灣標準直式注音排版元件。
 * 若題目尚未附帶 zhuyinTokens，則自動降級顯示一般國字。
 */
export function ZhuyinText({ tokens, fallbackText, className = '' }: ZhuyinTextProps) {
  if (!tokens || tokens.length === 0) {
    return <span className={className}>{fallbackText}</span>;
  }

  return (
    <span className={`inline-flex flex-wrap items-center gap-x-0.5 leading-loose ${className}`}>
      {tokens.map((token, idx) =>
        token.zhuyin ? (
          <ruby key={idx} className="zhuyin-ruby">
            {token.char}
            <rt className="zhuyin-rt">{token.zhuyin}</rt>
          </ruby>
        ) : (
          <span key={idx}>{token.char}</span>
        ),
      )}
    </span>
  );
}
