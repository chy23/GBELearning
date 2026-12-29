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

export function parseStudentsFromCsv(content: string): StudentCreateInput[] {
  const rows = parseCsvRows(content);
  if (rows.length === 0) return [];
  const startIdx = rows[0][0]?.includes('座號') || rows[0][0]?.toLowerCase().includes('seat') ? 1 : 0;
  return rows
    .slice(startIdx)
    .filter((r) => r.length >= 3 && r[2])
    .map((r, idx) => ({
      seatNo: r[0] || String(idx + 1).padStart(2, '0'),
      displayName: r[1] || r[2],
      username: r[2],
      password: r[3] || String(1000 + Math.floor(Math.random() * 9000)),
    }));
}
