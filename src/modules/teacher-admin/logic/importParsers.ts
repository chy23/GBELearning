import type { Question, Subject } from '@core/types';
import type { StudentCreateInput } from '@core/repository';

/**
 * 簡易 RFC-4180 CSV 解析器（支援雙引號與逗號跳脫）
 */
export function parseCsvRows(text: string): string[][] {
  const cleaned = text.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    const next = cleaned[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && next === '\n') i++;
      row.push(cell.trim());
      if (row.some((v) => v !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    if (row.some((v) => v !== '')) rows.push(row);
  }
  return rows;
}

export function parseQuestionsFromFile(content: string, filename: string, subject: Subject): Question[] {
  if (filename.toLowerCase().endsWith('.json')) {
    const parsed = JSON.parse(content) as Partial<Question>[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((q) => q && typeof q.stem === 'string' && typeof q.answer === 'string')
      .map((q, idx) => ({
        id: q.id || `${subject.toUpperCase()}-IMP-${Date.now()}-${idx}`,
        subject,
        unit: q.unit || '自訂匯入',
        type: q.type === 'true_false' || q.type === 'short_answer' ? q.type : 'choice',
        stem: q.stem!,
        options: Array.isArray(q.options) ? q.options : [],
        answer: q.answer!,
        acceptedAnswers: Array.isArray(q.acceptedAnswers) ? q.acceptedAnswers : undefined,
        explanation: q.explanation || `正確答案為「${q.answer}」。`,
        difficulty: q.difficulty === 2 || q.difficulty === 3 ? q.difficulty : 1,
      }));
  }

  // CSV 格式（對應匯出的 14 欄標題）
  const rows = parseCsvRows(content);
  if (rows.length <= 1) return [];
  const dataRows = rows.slice(1);
  return dataRows
    .filter((r) => r.length >= 11 && r[3] && r[10])
    .map((r, idx) => {
      const options = [r[6], r[7], r[8], r[9]].filter((v) => Boolean(v && v.trim()));
      const rawType = r[2];
      const type = rawType === 'true_false' || rawType === 'short_answer' ? rawType : 'choice';
      const accepted = r[13]
        ? r[13]
            .split('|')
            .map((s) => s.trim())
            .filter(Boolean)
        : undefined;
      return {
        id: r[0] || `${subject.toUpperCase()}-CSV-${Date.now()}-${idx}`,
        subject,
        unit: r[1] || '匯入單元',
        type,
        stem: r[3],
        imageUrl: r[5] || undefined,
        options,
        answer: r[10],
        explanation: r[11] || `正確答案為「${r[10]}」。`,
        difficulty: Number(r[12]) === 2 ? 2 : Number(r[12]) === 3 ? 3 : 1,
        acceptedAnswers: accepted,
      };
    });
}

const GENDER_VALUES = new Set(['男', '女', 'm', 'f', 'male', 'female', 'boy', 'girl']);

function randomSixCharPwd(): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

/**
 * 智慧解析班級學生名單 CSV：
 * - 自動辨識標題列（座號／姓名／帳號／密碼），並自動略過常見的「性別（男／女）」欄位
 * - 支援只有「座號, 姓名」或「座號, 姓名, 性別」的學校名冊，會自動依座號產生唯一登入帳號（s01、s02…）
 * - 確保匯入後的每一筆登入帳號皆不重複
 */
export function parseStudentsFromCsv(content: string): StudentCreateInput[] {
  const rows = parseCsvRows(content);
  if (rows.length === 0) return [];

  const firstRow = rows[0].map((c) => c.trim());
  const firstLower = firstRow.map((c) => c.toLowerCase());
  const hasHeader = firstRow.some((c, i) =>
    /座號|姓名|暱稱|帳號|密碼|性別|編號/.test(c) ||
    /seat|name|user|account|pass|pwd|gender|sex/.test(firstLower[i]),
  );

  let seatIdx = 0;
  let nameIdx = 1;
  let userIdx = 2;
  let pwdIdx = 3;

  if (hasHeader) {
    const findCol = (re: RegExp, excludeRe?: RegExp) =>
      firstRow.findIndex((c, i) => {
        if (excludeRe && (excludeRe.test(c) || excludeRe.test(firstLower[i]))) return false;
        return re.test(c) || re.test(firstLower[i]);
      });

    const sIdx = findCol(/座號|編號|seat|^no\.?$/);
    const nIdx = findCol(/姓名|暱稱|學生|name/);
    const uIdx = findCol(/帳號|學號|username|account|^id$/, /性別|gender|sex/);
    const pIdx = findCol(/密碼|password|pwd/);

    seatIdx = sIdx >= 0 ? sIdx : 0;
    nameIdx = nIdx >= 0 ? nIdx : 1;
    userIdx = uIdx; // 若標題列沒有帳號欄，設為 -1，改依座號自動產生 s01、s02…
    pwdIdx = pIdx;
  }

  const dataRows = rows.slice(hasHeader ? 1 : 0).filter((r) => {
    const nameVal = (r[nameIdx] ?? '').trim();
    const userVal = userIdx >= 0 ? (r[userIdx] ?? '').trim() : '';
    return Boolean(nameVal || userVal);
  });

  // 無標題列時，偵測第 3 欄是否其實是「男／女」性別欄
  if (!hasHeader && dataRows.length > 0) {
    const col2Vals = dataRows.map((r) => (r[2] ?? '').trim().toLowerCase()).filter(Boolean);
    const looksLikeGender =
      col2Vals.length > 0 && col2Vals.every((v) => GENDER_VALUES.has(v));
    if (looksLikeGender) {
      userIdx = -1;
      pwdIdx = 3;
    }
  }

  const usedUsernames = new Set<string>();
  return dataRows.map((r, idx) => {
    const rawSeat = (r[seatIdx] ?? '').trim();
    const seatDigits = rawSeat.replace(/\D/g, '');
    const seatNo = rawSeat || String(idx + 1).padStart(2, '0');
    const displayName = (r[nameIdx] ?? '').trim() || `學生${seatNo}`;

    let candidateUser = userIdx >= 0 ? (r[userIdx] ?? '').trim() : '';
    if (!candidateUser || GENDER_VALUES.has(candidateUser.toLowerCase())) {
      const numStr = seatDigits ? seatDigits.padStart(2, '0') : String(idx + 1).padStart(2, '0');
      candidateUser = `s${numStr}`;
    }

    // 確保帳號不重複
    let uniqueUser = candidateUser;
    let suffix = 2;
    while (usedUsernames.has(uniqueUser.toLowerCase())) {
      uniqueUser = `${candidateUser}_${suffix}`;
      suffix += 1;
    }
    usedUsernames.add(uniqueUser.toLowerCase());

    const rawPwd = pwdIdx >= 0 ? (r[pwdIdx] ?? '').trim() : '';
    return {
      seatNo,
      displayName,
      username: uniqueUser,
      password: rawPwd || randomSixCharPwd(),
    };
  });
}
