import { useEffect, useState } from 'react';
import { repository } from '@core/repository';
import type { ClassSummaryRow } from '@core/repository';
import type { PlayerProgress } from '@core/types';
import { computeSubjectMastery } from '@modules/learning-analytics';
import { getScholarTitle } from '@modules/narrative';
import { Printer, X, FileText, Star } from 'lucide-react';

interface StudentReportCardsModalProps {
  token: string;
  students: ClassSummaryRow[];
  onClose: () => void;
}

interface ReportCardRecord {
  summary: ClassSummaryRow;
  progress: PlayerProgress | null;
}

function buildTeacherComment(summary: ClassSummaryRow, pendingWrong: number): string {
  if (summary.totalAnswered === 0) {
    return '本階段剛加入學習秘境冒險，鼓勵家長陪伴孩子每天利用 10～15 分鐘進行國語、數學與社會闖關練習，建立穩定的自主學習節奏！';
  }
  if (summary.correctRate >= 85 && pendingWrong <= 5) {
    return `表現非常優異！累積作答 ${summary.totalAnswered} 題且正確率高達 ${summary.correctRate}%，展現了紮實的學科基礎與細心度，建議可進一步挑戰高階關卡與守望者小隊團戰！`;
  }
  if (summary.correctRate >= 70) {
    return `學習態度積極穩定，已完成 ${summary.totalAnswered} 題練習（正確率 ${summary.correctRate}%）。建議考前優先使用「弱點解析」消除目前的 ${pendingWrong} 題錯題，成績會更上一層樓！`;
  }
  return `孩子勇於嘗試答題挑戰（累積 ${summary.totalAnswered} 題），目前共有 ${pendingWrong} 題收錄於「弱點解析」。建議家長鼓勵孩子先閱讀錯題詳解再進行錯題複習戰，穩紮穩打進步最快！`;
}

export function StudentReportCardsModal({ token, students, onClose }: StudentReportCardsModalProps) {
  const [selectedUserId, setSelectedUserId] = useState<string>('all');
  const [records, setRecords] = useState<ReportCardRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadedCount, setLoadedCount] = useState(0);

  useEffect(() => {
    let active = true;
    const sorted = [...students].sort((a, b) => Number(a.seatNo || 999) - Number(b.seatNo || 999));

    async function loadAllSnapshots() {
      setLoading(true);
      const out: ReportCardRecord[] = [];
      // 每次併發 5 筆避免觸發試算表尖峰
      for (let i = 0; i < sorted.length; i += 5) {
        const chunk = sorted.slice(i, i + 5);
        const snaps = await Promise.all(
          chunk.map(async (s) => {
            const res = await repository.fetchStudentSnapshot(s.userId, token);
            return { summary: s, progress: res.ok && res.progress ? res.progress : null };
          }),
        );
        if (!active) return;
        out.push(...snaps);
        setLoadedCount(out.length);
      }
      if (active) {
        setRecords(out);
        setLoading(false);
      }
    }

    void loadAllSnapshots();
    return () => {
      active = false;
    };
  }, [students, token]);

  const visibleRecords =
    selectedUserId === 'all' ? records : records.filter((r) => r.summary.userId === selectedUserId);
  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs overflow-y-auto p-4 print:static print:bg-white print:p-0">
      <div className="max-w-4xl mx-auto space-y-4 print:max-w-none print:space-y-0">
        {/* 操作列（列印時自動隱藏） */}
        <div className="sticky top-0 z-20 rounded-2xl bg-white border border-slate-200 shadow-md p-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-600" />
            <div>
              <h3 className="font-extrabold text-slate-900 text-sm">
                親師「學生個人學習成長報告卡」（A4 一人一頁・一鍵列印／另存 PDF）
              </h3>
              <p className="text-xs text-slate-500">
                {loading
                  ? `正在載入全班詳細學習資料（${loadedCount} / ${students.length}）…`
                  : `已載入 ${records.length} 位學生報告卡，按下「列印／存成 PDF」即可輸出！`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-bold bg-white"
            >
              <option value="all">列印全班（{records.length} 份）</option>
              {records.map((r) => (
                <option key={r.summary.userId} value={r.summary.userId}>
                  僅列印：{r.summary.seatNo ? `${r.summary.seatNo}號 ` : ''}
                  {r.summary.displayName}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={loading || visibleRecords.length === 0}
              onClick={() => window.print()}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" /> 列印／另存 PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 一人一頁 A4 親師成長報告卡 */}
        {loading ? (
          <div className="rounded-3xl bg-white p-12 text-center text-sm font-bold text-slate-500">
            正在彙整每位學生的三科熟練度、錯題解析與冒險稱號（{loadedCount} / {students.length}）…
          </div>
        ) : (
          visibleRecords.map(({ summary, progress }) => {
            const mastery = progress ? computeSubjectMastery(progress) : [];
            const titleInfo = getScholarTitle(summary.level);
            const totalPendingWrong = progress ? Object.keys(progress.wrongBook ?? {}).length : 0;
            const totalCleared = mastery.reduce((acc, m) => acc + m.clearedFloors, 0);
            const comment = buildTeacherComment(summary, totalPendingWrong);

            return (
              <article
                key={summary.userId}
                className="bg-white rounded-3xl border-2 border-indigo-200 p-7 space-y-5 shadow-xs print:rounded-none print:border print:border-slate-300 print:shadow-none print:break-after-page"
              >
                {/* 頁首標題 */}
                <div className="flex items-start justify-between border-b-2 border-indigo-100 pb-4">
                  <div>
                    <div className="text-xs font-extrabold text-indigo-600 tracking-wider">
                      GBELearning 學習秘境・親師學習成長報告卡
                    </div>
                    <h2 className="text-2xl font-extrabold text-slate-900 mt-1">
                      {summary.seatNo ? `${summary.seatNo} 號 ` : ''}
                      {summary.displayName}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      冒險帳號：{summary.username}｜稱號：{titleInfo.title}（Lv.{summary.level}）｜製表日期：{todayStr}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="inline-block px-3.5 py-1.5 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-extrabold">
                      總正確率 {summary.correctRate}%
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">累積答題：{summary.totalAnswered} 題</div>
                  </div>
                </div>

                {/* 關鍵學習指標 */}
                <div className="grid grid-cols-4 gap-3 text-center">
                  <div className="rounded-2xl bg-sky-50 border border-sky-200 p-3">
                    <div className="text-[11px] font-bold text-sky-700">目前等級</div>
                    <div className="text-xl font-extrabold text-sky-900">Lv.{summary.level}</div>
                  </div>
                  <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3">
                    <div className="text-[11px] font-bold text-emerald-700">累計通關</div>
                    <div className="text-xl font-extrabold text-emerald-900">{totalCleared} 關</div>
                  </div>
                  <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3">
                    <div className="text-[11px] font-bold text-amber-700">星光碎片</div>
                    <div className="text-xl font-extrabold text-amber-900">{summary.coins}</div>
                  </div>
                  <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3">
                    <div className="text-[11px] font-bold text-rose-700">待解析弱點</div>
                    <div className="text-xl font-extrabold text-rose-800">{totalPendingWrong} 題</div>
                  </div>
                </div>

                {/* 三大領域熟練度分析 */}
                <div className="space-y-2.5">
                  <h4 className="text-sm font-extrabold text-slate-800">📚 三大知識領域學習熟練度</h4>
                  <div className="grid grid-cols-3 gap-3">
                    {mastery.map((m) => (
                      <div key={m.subject} className="rounded-2xl border border-slate-200 p-3.5 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-extrabold text-slate-900 text-sm">{m.label}領域</span>
                          <span className="inline-flex items-center gap-0.5 text-amber-500">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={`w-3.5 h-3.5 ${i < m.stars ? 'fill-amber-400 text-amber-400' : 'text-slate-200'}`}
                              />
                            ))}
                          </span>
                        </div>
                        <div className="text-xs text-slate-600 font-bold">
                          {m.stageName}：{m.clearedFloors} / {m.stageTarget} 關（{m.masteryPct}%）
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div className="h-full rounded-full bg-indigo-500" style={{ width: `${m.masteryPct}%` }} />
                        </div>
                        <div className="flex justify-between text-[11px] text-slate-500 font-semibold">
                          <span>徽章：{m.badges} 枚</span>
                          <span>弱點：{m.pendingWrongCount} 題</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 導師正向評語與學習建議 */}
                <div className="rounded-2xl bg-amber-50/70 border border-amber-200 p-4 space-y-1">
                  <div className="text-xs font-extrabold text-amber-900">✨ 學習診斷與鼓勵評語</div>
                  <p className="text-sm text-slate-800 leading-relaxed font-medium">{comment}</p>
                </div>

                {/* 親師簽名交流欄 */}
                <div className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-200 text-xs text-slate-600">
                  <div className="rounded-2xl border border-dashed border-slate-300 p-3 min-h-[76px] flex flex-col justify-between">
                    <span className="font-bold text-slate-700">導師補充與簽章：</span>
                    <span className="text-right text-slate-400">簽名：________________</span>
                  </div>
                  <div className="rounded-2xl border border-dashed border-slate-300 p-3 min-h-[76px] flex flex-col justify-between">
                    <span className="font-bold text-slate-700">家長閱後鼓勵與簽名：</span>
                    <span className="text-right text-slate-400">簽名：________________</span>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
