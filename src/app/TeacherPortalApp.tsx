import { useState } from 'react';
import { getSavedPublicSiteUrl } from '@core/repository';
import { useAppStore } from '@core/store/useAppStore';
import { appStore } from '@core/store';
import { AuthGate } from '@modules/auth-account';
import { TeacherDashboard } from '@modules/teacher-admin';
import { ExternalLink, GraduationCap, LogOut } from 'lucide-react';

/**
 * 獨立的教師管理後台網站（teacher.html）。
 * 僅允許教師登入，並提供「前往學生遊戲網站」連結；學生端網站無法反向進入此後台。
 */
export function TeacherPortalApp() {
  const { user, token } = useAppStore();
  const [studentUrl, setStudentUrl] = useState<string>(() => getSavedPublicSiteUrl());

  if (!user || !token || user.role !== 'teacher') {
    return <AuthGate portal="teacher" />;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-slate-200 print:hidden">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-extrabold text-slate-800">GBELearning 教師管理後台</h1>
              <p className="text-xs text-slate-500">目前登入：{user.displayName}（{user.username}）</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <a
              href={studentUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold shadow-xs transition"
            >
              <ExternalLink className="w-3.5 h-3.5" /> 前往學生遊戲網站
            </a>

            <button
              type="button"
              onClick={() => appStore.logout()}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 text-xs font-semibold transition"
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
    </div>
  );
}
