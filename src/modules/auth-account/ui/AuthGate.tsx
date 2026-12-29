import { useEffect, useRef, useState } from 'react';
import { repository } from '@core/repository';
import { appStore } from '@core/store';
import { parseQuickLoginFromSearch } from '../logic/quickLoginLink';
import { LogIn, GraduationCap, Sparkles, Cloud, HardDrive, Loader2 } from 'lucide-react';

export function AuthGate() {
  const [loginTab, setLoginTab] = useState<'student' | 'teacher'>('student');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [autoLoggingIn, setAutoLoggingIn] = useState(false);
  const attemptedQuickLogin = useRef(false);

  // 偵測個人小通知單上的快速登入連結 (?ql=...)
  useEffect(() => {
    if (attemptedQuickLogin.current) return;
    const creds = parseQuickLoginFromSearch(window.location.search);
    if (!creds) return;
    attemptedQuickLogin.current = true;

    const cleanUrl = window.location.origin + window.location.pathname;
    window.history.replaceState({}, document.title, cleanUrl);

    setAutoLoggingIn(true);
    void (async () => {
      try {
        const result = await repository.login(creds);
        if (result.ok && result.user && result.token && result.progress) {
          appStore.setSession(result.user, result.token, result.progress, {
            needsIdentityConfirm: true,
          });
        } else {
          setUsername(creds.username);
          setError(result.error ?? '通知單快速登入失敗，請改用個人帳號密碼登入');
        }
      } finally {
        setAutoLoggingIn(false);
      }
    })();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const result = await repository.login({ username, password });

      if (!result.ok || !result.user || !result.token || !result.progress) {
        setError(result.error ?? '帳號或密碼錯誤，請再試一次');
        return;
      }

      if (loginTab === 'teacher' && result.user.role !== 'teacher') {
        setError('此帳號為學生身分，請切換至「學生登入」分頁登入');
        return;
      }

      appStore.setSession(result.user, result.token, result.progress, {
        needsIdentityConfirm: false,
      });
    } finally {
      setSubmitting(false);
    }
  }

  if (autoLoggingIn) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-sky-100 via-amber-50 to-emerald-100">
        <div className="bg-white rounded-3xl shadow-xl p-8 text-center space-y-3 max-w-sm w-full">
          <Loader2 className="w-10 h-10 text-sky-500 animate-spin mx-auto" />
          <p className="font-extrabold text-slate-800">正在透過個人通知單登入…</p>
          <p className="text-xs text-slate-500">正在從試算表載入你的學習冒險進度</p>
        </div>
      </div>
    );
  }

  const isTeacherTab = loginTab === 'teacher';

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-sky-100 via-amber-50 to-emerald-100">
      <div className="w-full max-w-md bg-white/95 backdrop-blur rounded-3xl shadow-xl border border-white p-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-11 h-11 rounded-2xl text-white flex items-center justify-center shadow-md ${
                isTeacherTab ? 'bg-indigo-500' : 'bg-amber-400'
              }`}
            >
              {isTeacherTab ? <GraduationCap className="w-6 h-6" /> : <Sparkles className="w-6 h-6" />}
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-800 tracking-tight">GBELearning</h1>
              <p className="text-xs text-slate-500">
                {isTeacherTab ? '教師管理後台入口' : '遊戲式學習冒險島'}
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ${
              repository.mode === 'google_sheets'
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-slate-100 text-slate-600 border border-slate-200'
            }`}
          >
            {repository.mode === 'google_sheets' ? (
              <>
                <Cloud className="w-3.5 h-3.5" /> 試算表雲端模式
              </>
            ) : (
              <>
                <HardDrive className="w-3.5 h-3.5" /> 本機測試模式
              </>
            )}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl mb-6">
          <button
            type="button"
            onClick={() => {
              setLoginTab('student');
              setError('');
            }}
            className={`py-2 text-sm font-semibold rounded-lg transition ${
              !isTeacherTab ? 'bg-white text-sky-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            學生登入
          </button>
          <button
            type="button"
            onClick={() => {
              setLoginTab('teacher');
              setError('');
            }}
            className={`py-2 text-sm font-semibold rounded-lg transition inline-flex items-center justify-center gap-1.5 ${
              isTeacherTab ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <GraduationCap className="w-4 h-4" /> 教師後台
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              {isTeacherTab ? '教師帳號' : '學生帳號'}
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={isTeacherTab ? '請輸入教師帳號（預設 teacher）' : '請輸入老師發給你的帳號（如 s01）'}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">密碼</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="請輸入密碼"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
          </div>

          {error && (
            <div className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className={`w-full py-3 rounded-xl text-white font-bold shadow-sm transition flex items-center justify-center gap-2 disabled:opacity-60 ${
              isTeacherTab
                ? 'bg-indigo-500 hover:bg-indigo-600'
                : 'bg-sky-500 hover:bg-sky-600'
            }`}
          >
            {isTeacherTab ? <GraduationCap className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
            {submitting
              ? '連線中…'
              : isTeacherTab
                ? '進入教師管理後台'
                : '登入並載入進度'}
          </button>
        </form>

        {repository.mode === 'local_mock' && (
          <p className="mt-5 text-xs text-center text-slate-400">
            本機示範帳號：學生 <code className="bg-slate-100 px-1.5 py-0.5 rounded">s01 / 1234</code>｜教師後台{' '}
            <code className="bg-slate-100 px-1.5 py-0.5 rounded">teacher / 1234</code>
          </p>
        )}
      </div>
    </div>
  );
}
