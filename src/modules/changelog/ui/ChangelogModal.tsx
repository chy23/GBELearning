import { BUILD_CREDITS, CHANGELOG_ENTRIES, CURRENT_APP_VERSION } from '@data/changelog/changelogData';
import type { ChangelogItem } from '@data/changelog/changelogData';
import { Cpu, ExternalLink, History, Sparkles, X } from 'lucide-react';

interface ChangelogModalProps {
  audience: 'student' | 'teacher';
  onClose: () => void;
}

const CATEGORY_BADGE: Record<ChangelogItem['category'], string> = {
  功能: 'bg-blue-100 text-blue-700',
  美術: 'bg-pink-100 text-pink-700',
  優化: 'bg-emerald-100 text-emerald-700',
  題庫: 'bg-amber-100 text-amber-800',
  修正: 'bg-slate-200 text-slate-700',
};

/**
 * 雙受眾更新紀錄視窗：
 * - audience="student"：僅呈現版本號、日期與更新項目「重點標題」，保持清爽易讀。
 * - audience="teacher"：呈現完整版本摘要、重點標題與詳細技術／教學說明。
 */
export function ChangelogModal({ audience, onClose }: ChangelogModalProps) {
  const isTeacher = audience === 'teacher';

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div
        className={`max-w-2xl w-full max-h-[86vh] overflow-y-auto p-6 space-y-5 ${
          isTeacher
            ? 'bg-white rounded-2xl border border-teal-200 shadow-xl'
            : 'clay-card'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span
              className={`inline-flex items-center gap-1 text-xs font-extrabold px-2.5 py-0.5 rounded-full ${
                isTeacher
                  ? 'bg-teal-50 text-teal-700 border border-teal-200'
                  : 'bg-blue-50 text-blue-700 border border-blue-200'
              }`}
            >
              {isTeacher ? <History className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
              目前版本 {CURRENT_APP_VERSION}
            </span>
            <h3 className="font-display text-xl font-extrabold text-slate-900 mt-1.5">
              {isTeacher ? '系統版本更新紀錄（教師詳細版）' : '冒險島最新更新公告'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {isTeacher
                ? '依連續版本號記錄每階段新增功能、題庫校對與架構細節。'
                : '看看啟蒙大陸最近多了哪些新冒險與好玩的功能！'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-500 cursor-pointer"
            aria-label="關閉更新紀錄"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 頂部區塊：網站由哪些 AI 軟體、Skills 與開源專案所建立 */}
        <section
          className={`rounded-2xl border p-4 space-y-3 ${
            isTeacher
              ? 'border-teal-200 bg-teal-50/50'
              : 'border-indigo-200 bg-gradient-to-br from-indigo-50/80 via-blue-50/50 to-amber-50/50'
          }`}
        >
          <div className="flex items-center gap-2">
            <Cpu className={`w-4 h-4 ${isTeacher ? 'text-teal-700' : 'text-indigo-600'}`} />
            <h4 className="font-display text-sm font-extrabold text-slate-900">
              本網站開發技術來源（AI 軟體・Skills・參考專案）
            </h4>
          </div>

          <div className="grid sm:grid-cols-3 gap-2.5">
            {BUILD_CREDITS.map((group) => (
              <div
                key={group.title}
                className="rounded-xl bg-white/90 border border-slate-200/80 p-3 space-y-2"
              >
                <div className="text-[11px] font-extrabold text-slate-500">{group.title}</div>
                <ul className="space-y-1.5">
                  {group.items.map((item) => (
                    <li key={item.name} className="text-xs leading-snug">
                      <div className="font-extrabold text-slate-800 flex items-center gap-1 flex-wrap">
                        {item.url ? (
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-blue-700 hover:underline"
                          >
                            {item.name}
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        ) : (
                          <span>{item.name}</span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">{item.role}</p>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <div className="space-y-4">
          {CHANGELOG_ENTRIES.map((release, idx) => (
            <section
              key={release.version}
              className={`rounded-2xl border p-4 space-y-2.5 ${
                idx === 0
                  ? isTeacher
                    ? 'border-teal-300 bg-teal-50/40'
                    : 'border-blue-300 bg-blue-50/50'
                  : 'border-slate-200 bg-slate-50/50'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`font-mono text-xs font-extrabold px-2.5 py-0.5 rounded-lg ${
                      idx === 0
                        ? isTeacher
                          ? 'bg-teal-600 text-white'
                          : 'bg-blue-600 text-white'
                        : 'bg-slate-800 text-white'
                    }`}
                  >
                    {release.version}
                  </span>
                  {idx === 0 && (
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-300 text-slate-900">
                      最新
                    </span>
                  )}
                  {isTeacher && (
                    <span className="text-xs font-extrabold text-slate-800">{release.headline}</span>
                  )}
                </div>
                <span className="text-[11px] font-mono text-slate-500">{release.date}</span>
              </div>

              <ul className="space-y-2">
                {release.items.map((item, i) => (
                  <li
                    key={`${release.version}-${i}`}
                    className={
                      isTeacher
                        ? 'rounded-xl bg-white border border-slate-200/80 p-3 space-y-1'
                        : 'flex items-start gap-2 text-sm text-slate-800 font-bold'
                    }
                  >
                    {isTeacher ? (
                      <>
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${CATEGORY_BADGE[item.category]}`}
                          >
                            {item.category}
                          </span>
                          <span className="text-sm font-extrabold text-slate-900">{item.title}</span>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed pl-1">{item.details}</p>
                      </>
                    ) : (
                      <>
                        <span
                          className={`shrink-0 mt-0.5 text-[10px] font-extrabold px-2 py-0.5 rounded-full ${CATEGORY_BADGE[item.category]}`}
                        >
                          {item.category}
                        </span>
                        <span className="leading-snug">{item.title}</span>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
