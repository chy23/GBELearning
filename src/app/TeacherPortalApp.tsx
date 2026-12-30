import { useState } from 'react';
import { getSavedPublicSiteUrl } from '@core/repository';
import { useAppStore } from '@core/store/useAppStore';
import { appStore } from '@core/store';
import { AuthGate } from '@modules/auth-account';
import { CHANGELOG_ENTRIES, ChangelogModal, CURRENT_APP_VERSION } from '@modules/changelog';
import { TeacherDashboard } from '@modules/teacher-admin';
import { ExternalLink, GraduationCap, History, LogOut } from 'lucide-react';

/**
 * 獨立的教師管理後台網站（teacher.html）。
 * 僅允許教師登入，並提供「前往學生遊戲網站」連結；學生端網站無法反向進入此後台。
 */
export function TeacherPortalApp() {
  const { user, token } = useAppStore();
  const [studentUrl, setStudentUrl] = useState<string>(() => getSavedPublicSiteUrl());
  const [showChangelog, setShowChangelog] = useState(false);

  if (!user || !token || user.role !== 'teacher') {
    return <AuthGate portal="teacher" />;
  }

  const isBeta = import.meta.env.VITE_APP_CHANNEL === 'beta';
  const classLabel =
    typeof window !== 'undefined'
      ? (window.__GBE_CLASS_CONFIG__?.name || window.__GBE_CLASS_CONFIG__?.slug || '').trim()
      : '';
  const latestRelease = CHANGELOG_ENTRIES[0];

  return (
    <div className="min-h-screen bg-[#F0FDFA] text-[#134E4A]">
      {isBeta && (
        <div className="bg-gradient-to-r from-amber-500 to-orange-500 text-white text-center px-3 py-1 text-xs font-extrabold tracking-wide print:hidden">
          🧪 BETA 測試版教師後台（新內容僅先發布於此，確認沒問題後再合併至正式版）
        </div>
      )}
      <header className="sticky top-0 z-10 bg-white border-b border-teal-200 print:hidden">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display font-bold text-[#134E4A] tracking-tight">
                  GBELearning 教師管理後台
                </h1>
                <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-teal-100 text-teal-800">
                  {CURRENT_APP_VERSION}
                </span>
                {classLabel && (
                  <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-indigo-600 text-white">
                    🏫 {classLabel}
                  </span>
                )}
                {isBeta && (
                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-orange-500 text-white">
                    BETA
                  </span>
                )}
              </div>
              <p className="text-xs text-teal-700/80">
                目前登入：{user.displayName}（{user.username}）
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowChangelog(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-teal-200 bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-bold transition cursor-pointer"
            >
              <History className="w-3.5 h-3.5" /> 更新紀錄 ({CURRENT_APP_VERSION})
            </button>

            <a
              href={isBeta ? './' : studentUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition"
            >
              <ExternalLink className="w-3.5 h-3.5" /> {isBeta ? '前往 Beta 學生網站' : '前往學生遊戲網站'}
            </a>

            <button
              type="button"
              onClick={() => appStore.logout()}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-teal-200 hover:bg-teal-50 text-teal-800 text-xs font-semibold transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" /> 登出
            </button>
          </div>
        </div>
      </header>

      <TeacherDashboard
        token={token}
        onBack={() => {
          window.open(studentUrl, '_blank', 'noopener,noreferrer');
        }}
        backButtonLabel="開啟學生遊戲網站"
        onSiteUrlChange={(nextUrl) => setStudentUrl(nextUrl)}
      />

      {/* 教師端詳細系統更新紀錄區塊 */}
      <section className="max-w-6xl mx-auto px-4 pb-10 print:hidden">
        <div className="lms-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-teal-600" />
              <h2 className="font-display text-base font-bold text-[#134E4A]">
                系統更新紀錄（教師詳細版）
              </h2>
              <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-teal-600 text-white">
                {latestRelease.version}
              </span>
              <span className="text-xs font-bold text-slate-600">{latestRelease.headline}</span>
            </div>
            <button
              type="button"
              onClick={() => setShowChangelog(true)}
              className="text-xs font-bold text-teal-700 hover:text-teal-900 cursor-pointer"
            >
              檢視完整連續版本紀錄 ({CHANGELOG_ENTRIES.length} 版) ▸
            </button>
          </div>

          <div className="grid md:grid-cols-3 gap-3">
            {latestRelease.items.map((item, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-teal-100 bg-teal-50/30 p-3.5 space-y-1.5"
              >
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-100 text-teal-800">
                    {item.category}
                  </span>
                  <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{item.details}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {showChangelog && (
        <ChangelogModal audience="teacher" onClose={() => setShowChangelog(false)} />
      )}
    </div>
  );
}
