import { Fragment } from 'react';
import { parseZhuyinSegments } from './zhuyinParser';
import type { ZhuyinSyllableParts } from './zhuyinParser';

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

/** 渲染單一臺灣標準直式注音音節（圖一：符號直排、二三四聲在右、輕聲在正上方） */
export function VerticalZhuyinSyllable({
  syllable,
  polyphone = false,
}: {
  syllable: ZhuyinSyllableParts;
  polyphone?: boolean;
}) {
  return (
    <span
      className={`zhuyin-syllable ${polyphone ? 'zhuyin-polyphone' : ''}`}
      aria-label={syllable.raw}
    >
      <span className="zhuyin-stack">
        {syllable.isNeutral && <span className="zhuyin-neutral">˙</span>}
        {syllable.symbols.map((sym, i) => (
          <span key={i} className="zhuyin-sym">
            {sym}
          </span>
        ))}
      </span>
      {!syllable.isNeutral && syllable.tone && (
        <span className="zhuyin-tone">{syllable.tone}</span>
      )}
    </span>
  );
}

/** 渲染一段可能含注音／國字加注音／破音字的純文字 */
function renderZhuyinRichText(text: string) {
  const segs = parseZhuyinSegments(text);
  if (segs.length === 1 && segs[0].kind === 'text') {
    return text;
  }
  return (
    <>
      {segs.map((seg, idx) => {
        if (seg.kind === 'text') {
          return <Fragment key={idx}>{seg.text}</Fragment>;
        }
        if (seg.kind === 'zhuyin') {
          return (
            <VerticalZhuyinSyllable
              key={idx}
              syllable={seg.syllable}
              polyphone={seg.polyphone}
            />
          );
        }
        // 國字加注音（圖二）與破音字強調（圖三）：國字在左、直式注音緊鄰右旁
        return (
          <span key={idx} className="zhuyin-char-group">
            <span className="zhuyin-char-base">{seg.char}</span>
            <VerticalZhuyinSyllable syllable={seg.syllable} polyphone={seg.polyphone} />
          </span>
        );
      })}
    </>
  );
}

interface MathRichTextProps {
  text: string;
  /** 是否啟用數學「上下分子分母」分數排版（臺灣標準直式注音於所有科目皆自動啟用） */
  enabled?: boolean;
}

/**
 * 臺灣國小課本標準富文本渲染元件：
 * 1. 國語／全科：自動將純注音（如 ㄔㄥˊ）轉為標準直式注音（圖一），
 *    將國字加注音（如 呈(ㄔㄥˊ)、曲(ㄑㄩ)線）轉為國字左＋直式注音右旁（圖二），
 *    破音字自動以課本標準桃紅色標註（圖三，符合教育部簡編本字典）。
 * 2. 數學：將真分數、假分數與帶分數（如 7/8、1又4/17）渲染為標準上下分子分母。
 */
export function MathRichText({ text, enabled = true }: MathRichTextProps) {
  if (!text) return null;
  if (!enabled) {
    return <>{renderZhuyinRichText(text)}</>;
  }
  const segments = parseMathFractions(text);

  return (
    <>
      {segments.map((seg, idx) => {
        if (seg.kind === 'text') {
          return <Fragment key={idx}>{renderZhuyinRichText(seg.text ?? '')}</Fragment>;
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
