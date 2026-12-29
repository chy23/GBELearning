import { Fragment } from 'react';

export interface MathSegment {
  kind: 'text' | 'fraction';
  text?: string;
  whole?: string;
  numerator?: string;
  denominator?: string;
}

/**
 * 將數學文字中的「帶分數（如 2又1/7、1又5/28）」與「真／假分數（如 3/8、12/17）」
 * 自動解析為上下堆疊分數節點，並避開日期格式（如 5月22日 或 5/22）與速率單位（公尺/分）。
 */
export function parseMathFractions(input: string): MathSegment[] {
  if (!input) return [];

  // 若句子明顯在提示「幾月幾日」日期簡寫（如 5/22），保留原樣不轉成分數
  const isDateContext = /幾月幾日|月\s*\d+\s*日/.test(input);

  // 優先匹配帶分數「整數又分子/分母」，再匹配一般「分子/分母」（前後不可緊接小數點或數字）
  const regex = /(\d+)\s*又\s*(\d+)\s*\/\s*(\d+)|(?<![\d.])(\d+)\s*\/\s*(\d+)(?![\d.])/g;
  const segments: MathSegment[] = [];
  let lastIndex = 0;

  for (const match of input.matchAll(regex)) {
    const start = match.index ?? 0;
    const raw = match[0];

    if (isDateContext && !match[1]) {
      // 日期語境中的單純 a/b（如 5/22）不轉分數
      continue;
    }

    if (start > lastIndex) {
      segments.push({ kind: 'text', text: input.slice(lastIndex, start) });
    }

    if (match[1]) {
      segments.push({
        kind: 'fraction',
        whole: match[1],
        numerator: match[2],
        denominator: match[3],
      });
    } else {
      segments.push({
        kind: 'fraction',
        numerator: match[4],
        denominator: match[5],
      });
    }
    lastIndex = start + raw.length;
  }

  if (lastIndex < input.length) {
    segments.push({ kind: 'text', text: input.slice(lastIndex) });
  }

  return segments.length > 0 ? segments : [{ kind: 'text', text: input }];
}

interface MathRichTextProps {
  text: string;
  enabled?: boolean;
}

/**
 * 臺灣國小數學課本標準「上下分子分母」分數渲染元件（如 7/8、1 4/17）
 */
export function MathRichText({ text, enabled = true }: MathRichTextProps) {
  if (!enabled) return <>{text}</>;
  const segments = parseMathFractions(text);

  return (
    <>
      {segments.map((seg, idx) => {
        if (seg.kind === 'text') {
          return <Fragment key={idx}>{seg.text}</Fragment>;
        }
        return (
          <span
            key={idx}
            className="math-mixed"
            aria-label={
              seg.whole
                ? `${seg.whole}又${seg.denominator}分之${seg.numerator}`
                : `${seg.denominator}分之${seg.numerator}`
            }
          >
            {seg.whole && <span className="math-whole">{seg.whole}</span>}
            <span className="math-frac">
              <span className="math-frac-num">{seg.numerator}</span>
              <span className="math-frac-den">{seg.denominator}</span>
            </span>
          </span>
        );
      })}
    </>
  );
}
