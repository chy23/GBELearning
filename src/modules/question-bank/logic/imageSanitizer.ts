/**
 * 題目配圖安全解析與自動修復器：
 * - 自動修復舊批次看圖題 SVG 中因未加引號的 font-family 屬性導致瀏覽器 XML 嚴格解析破圖的問題
 * - 不需教師重新匯入 Google 試算表，前端即時轉為標準 UTF-8 SVG Data URI 清晰渲染
 */

function decodeBase64Utf8(b64: string): string {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder('utf-8').decode(bytes);
}

export function repairSvgMarkup(svg: string): string {
  // 1. 修復未加外層引號或引號被截斷的 font-family=... 屬性
  let fixed = svg.replace(
    /font-family=([^>]+?)(?=\s+[a-zA-Z_:][\w:.-]*=|\s*\/?>)/g,
    (_match, rawVal: string) => {
      const cleaned = rawVal
        .trim()
        .replace(/^['"]|['"]$/g, '')
        .replace(/["']/g, '');
      return `font-family="${cleaned}"`;
    },
  );
  // 2. 修復 SVG 文字中未跳脫的孤立 & 符號
  fixed = fixed.replace(/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/g, '&amp;');
  // 3. 防禦縱深：剝除潛在惡意 <script> 與 inline on*= 事件屬性
  fixed = fixed.replace(/<script[\s\S]*?<\/script>/gi, '');
  fixed = fixed.replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  return fixed;
}

export function resolveQuestionImageUrl(rawUrl?: string): string | undefined {
  if (!rawUrl) return undefined;
  const trimmed = rawUrl.trim();
  if (!trimmed) return undefined;

  const b64Prefix = 'data:image/svg+xml;base64,';
  if (trimmed.startsWith(b64Prefix)) {
    try {
      const decoded = decodeBase64Utf8(trimmed.slice(b64Prefix.length));
      if (decoded.includes('<svg')) {
        const repaired = repairSvgMarkup(decoded);
        return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(repaired)}`;
      }
    } catch {
      return trimmed;
    }
  }
  return trimmed;
}
