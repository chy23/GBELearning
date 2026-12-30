import { useEffect, useState } from 'react';
import type { Question, Subject, WrongBookEntry } from '@core/types';
import { repository } from '@core/repository';
import { MathRichText } from '@core/zhuyin/MathRichText';
import { getStoryWorldRuntime } from '@modules/story-theme';
import { getQuestionTypeLabel, getSubjectLabel } from '../logic/questionSelector';
import { resolveQuestionImageUrl } from '../logic/imageSanitizer';
import { BookMarked, Swords, CheckCircle2, ArrowLeft, AlertCircle } from 'lucide-react';

interface WrongBookViewProps {
  wrongBook: Record<string, WrongBookEntry>;
  token?: string;
  battleEnabled?: boolean;
  onStartReviewBattle: (subject: Subject) => void;
  onBack: () => void;
}

export function WrongBookView({
  wrongBook,
  token,
  battleEnabled = true,
  onStartReviewBattle,
  onBack,
}: WrongBookViewProps) {
  const [filter, setFilter] = useState<'all' | Subject>('all');
  const [cloudQuestions, setCloudQuestions] = useState<Question[]>([]);

  useEffect(() => {
    let active = true;
    void Promise.all([
      repository.fetchQuestions('mandarin', token),
      repository.fetchQuestions('math', token),
      repository.fetchQuestions('social', token),
    ]).then(([m, ma, s]) => {
      if (active) setCloudQuestions([...m, ...ma, ...s]);
    });
    return () => {
      active = false;
    };
  }, [token]);

  const questionMap = new Map<string, Question>(cloudQuestions.map((q) => [q.id, q]));
  const entries = Object.values(wrongBook)
    .filter((entry) => filter === 'all' || entry.subject === filter)
    .sort((a, b) => b.wrongCount - a.wrongCount);

  const countBySubject: Record<Subject, number> = {
    mandarin: Object.values(wrongBook).filter((e) => e.subject === 'mandarin').length,
    math: Object.values(wrongBook).filter((e) => e.subject === 'math').length,
    social: Object.values(wrongBook).filter((e) => e.subject === 'social').length,
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-sm font-semibold text-slate-700"
          >
            <ArrowLeft className="w-4 h-4" /> 返回大廳
          </button>
          <div>
            <h2 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
              <BookMarked className="w-5 h-5 text-rose-500" /> {getStoryWorldRuntime().terms.wrongBookName}
            </h2>
            <p className="text-xs text-slate-500">
              {getStoryWorldRuntime().id === 'job_life_island'
                ? '每次客訴與工作失誤都會收錄在「SOP 失誤筆記」！複習答對即可消除紀錄並領雙倍薪資，每訂正 3 題再送 1 顆智慧果實！'
                : '答錯的題目都會自動收錄在這裡！透過「錯題複習戰」答對即可消除錯題並獲得雙倍獎勵，每訂正 3 題再送 1 顆寵物智慧果實！'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {battleEnabled ? (
            (['mandarin', 'math', 'social'] as const).map((subj) => (
              <button
                key={subj}
                type="button"
                disabled={countBySubject[subj] === 0}
                onClick={() => onStartReviewBattle(subj)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-bold shadow-xs transition"
              >
                <Swords className="w-3.5 h-3.5" />
                {getSubjectLabel(subj)}錯題複習戰 ({countBySubject[subj]})
              </button>
            ))
          ) : (
            <span className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-600 text-xs font-bold">
              目前為純錯題閱讀模式（戰鬥模組已由教師暫停）
            </span>
          )}
        </div>
      </div>

      <div className="flex gap-2">
        {(['all', 'mandarin', 'math', 'social'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
              filter === tab
                ? 'bg-slate-800 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {tab === 'all' ? `全部 (${Object.keys(wrongBook).length})` : `${getSubjectLabel(tab)} (${countBySubject[tab]})`}
          </button>
        ))}
      </div>

      {entries.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-2">
          <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
          <p className="font-extrabold text-slate-800">目前沒有待複習的錯題！</p>
          <p className="text-sm text-slate-500">太棒了！繼續挑戰三大領域副本累積實力吧。</p>
        </div>
      ) : (
        <div className="space-y-4">
          {entries.map((entry) => {
            const q = questionMap.get(entry.questionId);
            if (!q) return null;
            return (
              <div
                key={entry.questionId}
                className="bg-white rounded-2xl border border-rose-200/80 p-5 shadow-xs space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-sky-100 text-sky-700">
                      {getSubjectLabel(q.subject)}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                      {getQuestionTypeLabel(q.type)}
                    </span>
                    <span className="text-xs text-slate-500">{q.unit}</span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 bg-rose-50 px-2.5 py-1 rounded-full">
                    <AlertCircle className="w-3.5 h-3.5" /> 累計答錯 {entry.wrongCount} 次
                  </span>
                </div>

                <p className="font-bold text-slate-800 leading-relaxed">
                  <MathRichText text={q.stem} enabled={q.subject === 'math'} />
                </p>

                {q.imageUrl && (
                  <img
                    src={resolveQuestionImageUrl(q.imageUrl)}
                    alt="題目附圖"
                    className="max-h-56 rounded-xl border border-slate-200 bg-white p-1 object-contain"
                  />
                )}

                <div className="grid sm:grid-cols-2 gap-2 text-xs">
                  <div className="bg-rose-50 border border-rose-200 rounded-xl px-3 py-2 text-rose-800">
                    <span className="font-bold">上次作答：</span>
                    <MathRichText text={entry.lastSelected || '（未填答）'} enabled={q.subject === 'math'} />
                  </div>
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 text-emerald-800">
                    <span className="font-bold">正確答案：</span>
                    <MathRichText text={q.answer} enabled={q.subject === 'math'} />
                  </div>
                </div>

                <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-3 text-sm text-amber-950 leading-relaxed">
                  <span className="font-extrabold text-amber-800">💡 弱點解析：</span>
                  <MathRichText text={q.explanation} enabled={q.subject === 'math'} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
