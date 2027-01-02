/**
 * 臺灣國小國語課本標準「直式注音」解析引擎與教育部《國語辭典簡編本》破音字對照表。
 * 參考標準：https://dict.concised.moe.edu.tw/search.jsp?la=0&powerMode=0
 *
 * 支援三種課本標準呈現：
 * 1. 純注音（圖一）：ㄔㄥˊ → 直排「ㄔ」「ㄥ」，二三四聲在右方，輕聲「˙」在正上方。
 * 2. 國字加注音（圖二）：呈(ㄔㄥˊ) / 呈（ㄔㄥˊ） / 呈[ㄔㄥˊ] → 國字在左，直式注音在右旁。
 * 3. 破音字標示（圖三）：如 曲(ㄑㄩ)線 → 若該國字為教育部簡編本常見破音字，或使用 [注音] 標記，
 *    右側直式注音自動以課本標準桃紅色（#D61F69）強調提醒！
 */

export interface ZhuyinSyllableParts {
  raw: string;
  /** 聲母／介母／韻母（依序由上而下直排） */
  symbols: string[];
  /** 聲調符號（ˊ ˇ ˋ 置於右側；˙ 輕聲置於正上方；一聲為空字串） */
  tone: '' | 'ˊ' | 'ˇ' | 'ˋ' | '˙';
  isNeutral: boolean;
}

export type ZhuyinSegment =
  | { kind: 'text'; text: string }
  | { kind: 'zhuyin'; syllable: ZhuyinSyllableParts; polyphone?: boolean }
  | { kind: 'annotated'; char: string; syllable: ZhuyinSyllableParts; polyphone: boolean };

/**
 * 臺灣教育部《國語辭典簡編本》國小常見破音字集合。
 * 凡搭配注音出現的下列國字，自動套用課本破音字桃紅色標記（如 圖三「曲ㄑㄩ線」）。
 */
export const MOE_POLYPHONE_CHARS = new Set<string>([
  '曲', '行', '長', '重', '樂', '數', '發', '著', '為', '好', '看', '相', '當', '中',
  '分', '切', '差', '傳', '倒', '彈', '調', '度', '惡', '縫', '更', '供', '觀', '冠',
  '還', '號', '和', '喝', '橫', '華', '會', '幾', '濟', '假', '間', '將', '教', '覺',
  '結', '禁', '盡', '勁', '卷', '空', '量', '露', '落', '埋', '悶', '模', '磨', '難',
  '寧', '泡', '鋪', '奇', '強', '悄', '親', '塞', '散', '喪', '掃', '舍', '盛', '省',
  '似', '宿', '率', '挑', '吐', '瓦', '系', '鮮', '纖', '降', '肖', '興', '旋', '血',
  '壓', '咽', '要', '應', '與', '載', '臟', '藏', '曾', '扎', '炸', '占', '漲', '爪',
  '折', '正', '只', '種', '轉', '鑽', '作', '屏', '薄', '剝', '泊', '參', '稱', '乘',
  '創', '處', '答', '擔', '得', '的', '地', '釘', '都', '斗', '佛', '服', '幹', '給',
  '嚇', '核', '哄', '晃', '混', '夾', '監', '見', '角', '校', '解', '卡', '殼', '累',
  '溜', '論', '綠', '蒙', '抹', '泥', '粘', '弄', '噴', '片', '漂', '撇', '僕', '圈',
  '任', '撒', '色', '煞', '扇', '少', '什', '熟', '說', '遂', '縮', '踏', '提', '帖',
  '通', '囤', '葉', '暈', '背', '奔', '便', '屏', '藏', '朝', '稱', '澄', '臭', '畜',
  '創', '撮', '單', '當', '倒', '提', '調', '釘', '度', '囤', '發', '坊', '分', '縫',
  '服', '荷', '橫', '哄', '糊', '華', '晃', '混', '豁', '積', '奇', '系', '假', '間',
]);

/**
 * 臺灣教育部《國語辭典簡編本》國小高頻易錯破音詞彙標準讀音對照表（供題庫校對與出題檢核）
 */
export const MOE_POLYPHONE_WORD_READINGS: Record<string, Record<string, string>> = {
  曲線: { 曲: 'ㄑㄩ' },
  彎曲: { 曲: 'ㄑㄩ' },
  曲折: { 曲: 'ㄑㄩ' },
  歌曲: { 曲: 'ㄑㄩˇ' },
  樂曲: { 樂: 'ㄩㄝˋ', 曲: 'ㄑㄩˇ' },
  銀行: { 行: 'ㄏㄤˊ' },
  行業: { 行: 'ㄏㄤˊ' },
  行走: { 行: 'ㄒㄧㄥˊ' },
  行動: { 行: 'ㄒㄧㄥˊ' },
  長大: { 長: 'ㄓㄤˇ' },
  生長: { 長: 'ㄓㄤˇ' },
  長短: { 長: 'ㄔㄤˊ' },
  重要: { 重: 'ㄓㄨㄥˋ' },
  重量: { 重: 'ㄓㄨㄥˋ' },
  重複: { 重: 'ㄔㄨㄥˊ' },
  重新: { 重: 'ㄔㄨㄥˊ' },
  快樂: { 樂: 'ㄌㄜˋ' },
  音樂: { 樂: 'ㄩㄝˋ' },
  數學: { 數: 'ㄕㄨˋ' },
  數字: { 數: 'ㄕㄨˋ' },
  數數: { 數: 'ㄕㄨˇ' },
  數不清: { 數: 'ㄕㄨˇ' },
  友好: { 好: 'ㄏㄠˇ' },
  好奇: { 好: 'ㄏㄠˋ', 奇: 'ㄑㄧˊ' },
  愛好: { 好: 'ㄏㄠˋ' },
  傳說: { 傳: 'ㄔㄨㄢˊ' },
  自傳: { 傳: 'ㄓㄨㄢˋ' },
  傳記: { 傳: 'ㄓㄨㄢˋ' },
  彈琴: { 彈: 'ㄊㄢˊ' },
  子彈: { 彈: 'ㄉㄢˋ' },
  調整: { 調: 'ㄊㄧㄠˊ' },
  調查: { 調: 'ㄉㄧㄠˋ' },
  音調: { 調: 'ㄉㄧㄠˋ' },
  和諧: { 和: 'ㄏㄜˊ' },
  暖和: { 和: 'ㄏㄨㄛ˙' },
  附和: { 和: 'ㄏㄜˋ' },
  假期: { 假: 'ㄐㄧㄚˋ' },
  真假: { 假: 'ㄐㄧㄚˇ' },
  校對: { 校: 'ㄐㄧㄠˋ' },
  學校: { 校: 'ㄒㄧㄠˋ' },
  主角: { 角: 'ㄐㄩㄝˊ' },
  角色: { 角: 'ㄐㄩㄝˊ' },
  角落: { 角: 'ㄐㄧㄠˇ' },
  友誼: { 誼: 'ㄧˊ' },
  友愛: { 友: 'ㄧㄡˇ' },
  友伴: { 友: 'ㄧㄡˇ' },
  盛開: { 盛: 'ㄕㄥˋ' },
  盛飯: { 盛: 'ㄔㄥˊ' },
  反省: { 省: 'ㄒㄧㄥˇ' },
  節省: { 省: 'ㄕㄥˇ' },
  轉彎: { 轉: 'ㄓㄨㄢˇ' },
  旋轉: { 轉: 'ㄓㄨㄢˇ' },
  轉動: { 轉: 'ㄓㄨㄢˇ' },
  鑽石: { 鑽: 'ㄗㄨㄢˋ' },
  鑽研: { 鑽: 'ㄗㄨㄢ' },
  載重: { 載: 'ㄗㄞˋ', 重: 'ㄓㄨㄥˋ' },
  記載: { 載: 'ㄗㄞˇ' },
  藏書: { 藏: 'ㄘㄤˊ' },
  寶藏: { 藏: 'ㄗㄤˋ' },
};

/**
 * 依臺灣注音聲韻結構（聲母 ㄅ-ㄙ、介母 ㄧㄨㄩ、韻母 ㄚ-ㄦ）拆解單一音節，
 * 避免連續兩個一聲音節（如 ㄑㄩㄒㄧㄢˋ）被錯誤合併。
 */
const SINGLE_SYLLABLE_BODY =
  '(?:[\\u3105-\\u3119][\\u3127-\\u3129]?[\\u311A-\\u3126]?|[\\u3127-\\u3129][\\u311A-\\u3126]?|[\\u311A-\\u3126])';

const SINGLE_SYLLABLE_PATTERN = `(?:˙${SINGLE_SYLLABLE_BODY}|${SINGLE_SYLLABLE_BODY}[ˊˇˋ˙]?)`;

/**
 * 將單一注音音節字串拆解成「符號陣列＋聲調＋是否輕聲」
 */
export function parseSingleSyllable(raw: string): ZhuyinSyllableParts | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const isLeadingNeutral = trimmed.startsWith('˙');
  const isTrailingNeutral = trimmed.endsWith('˙');
  const isNeutral = isLeadingNeutral || isTrailingNeutral;

  let tone: ZhuyinSyllableParts['tone'] = '';
  let core = trimmed;
  if (isLeadingNeutral) {
    tone = '˙';
    core = trimmed.slice(1);
  } else if (isTrailingNeutral) {
    tone = '˙';
    core = trimmed.slice(0, -1);
  } else {
    const last = trimmed[trimmed.length - 1];
    if (last === 'ˊ' || last === 'ˇ' || last === 'ˋ') {
      tone = last;
      core = trimmed.slice(0, -1);
    }
  }

  const symbols = [...core].filter((ch) => /[\u3105-\u3129]/.test(ch));
  if (symbols.length === 0) return null;

  return {
    raw: trimmed,
    symbols,
    tone,
    isNeutral,
  };
}

/**
 * 將任意包含注音的文字解析成三類節點：
 * 1. `annotated`：國字＋括號／方括號注音（如 `呈(ㄔㄥˊ)`、`呈（ㄔㄥˊ）`、`曲[ㄑㄩ]`）→ 圖二／圖三
 * 2. `zhuyin`：獨立注音音節（如 `ㄔㄥˊ`、`ㄑㄩ`、`˙ㄉㄜ`）→ 圖一
 * 3. `text`：一般文字
 */
export function parseZhuyinSegments(input: string): ZhuyinSegment[] {
  if (!input) return [];
  // 快速跳過不含任何注音符號的純文字（零效能負擔）
  if (!/[\u3105-\u3129]/.test(input)) {
    return [{ kind: 'text', text: input }];
  }

  // 1. 優先匹配「單一國字 + 括號/方括號單一注音」（如 呈(ㄔㄥˊ)、呈（ㄔㄥˊ）、曲[ㄑㄩ]、曲*(ㄑㄩ)）
  // 2. 否則匹配「獨立單一注音音節」（如 ㄔㄥˊ、ㄑㄩ、˙ㄉㄜ）
  const combinedRegex = new RegExp(
    `([\\u4E00-\\u9FFF])(\\*?)\\s*([（(\\[])\\s*(${SINGLE_SYLLABLE_PATTERN})\\s*[）)\\]]|(${SINGLE_SYLLABLE_PATTERN})`,
    'g',
  );

  const segments: ZhuyinSegment[] = [];
  let lastIndex = 0;

  for (const match of input.matchAll(combinedRegex)) {
    const start = match.index ?? 0;
    const full = match[0];

    if (start > lastIndex) {
      segments.push({ kind: 'text', text: input.slice(lastIndex, start) });
    }

    if (match[1] && match[4]) {
      const char = match[1];
      const explicitStar = match[2] === '*';
      const openBracket = match[3];
      const syllable = parseSingleSyllable(match[4]);
      if (syllable) {
        const isPolyphone =
          explicitStar || openBracket === '[' || MOE_POLYPHONE_CHARS.has(char);
        segments.push({
          kind: 'annotated',
          char,
          syllable,
          polyphone: isPolyphone,
        });
      } else {
        segments.push({ kind: 'text', text: full });
      }
    } else if (match[5]) {
      const syllable = parseSingleSyllable(match[5]);
      if (syllable) {
        segments.push({ kind: 'zhuyin', syllable });
      } else {
        segments.push({ kind: 'text', text: full });
      }
    }

    lastIndex = start + full.length;
  }

  if (lastIndex < input.length) {
    segments.push({ kind: 'text', text: input.slice(lastIndex) });
  }

  return segments.length > 0 ? segments : [{ kind: 'text', text: input }];
}
