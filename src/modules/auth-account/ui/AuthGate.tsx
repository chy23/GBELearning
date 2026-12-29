import { useEffect, useRef, useState } from 'react';
import { CUSTOM_GAS_URL_KEY, getConfiguredGasUrl, repository } from '@core/repository';
import { appStore } from '@core/store';
import { parseQuickLoginFromSearch } from '../logic/quickLoginLink';
import { LogIn, GraduationCap, Sparkles, Cloud, HardDrive, Loader2, Settings } from 'lucide-react';

interface AuthGateProps {
  portal: 'student' | 'teacher';
}

export function AuthGate({ portal }: AuthGateProps) {
  const isTeacherPortal = portal === 'teacher';
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [autoLoggingIn, setAutoLoggingIn] = useState(false);
  const [showGasConfig, setShowGasConfig] = useState(false);
  const [gasUrlDraft, setGasUrlDraft] = useState(() => getConfiguredGasUrl());
  const attemptedQuickLogin = useRef(false);

  // 僅在學生端偵測個人小通知單快速登入連結 (?ql=...)
  useEffect(() => {
    if (isTeacherPortal || attemptedQuickLogin.current) return;
    const creds = parseQuickLoginFromSearch(window.location.search);
    if (!creds) return;
    attemptedQuickLogin.current = true;

    const cleanUrl = window.location.origin + window.location.pathname;

    // 若個人小通知單帶有老師的 GAS 網址且目前尚未設定，先寫入並重新載入連線至老師試算表
    if (creds.gasUrl && getConfiguredGasUrl() !== creds.gasUrl) {
      localStorage.setItem(CUSTOM_GAS_URL_KEY, creds.gasUrl);
      window.location.reload();
      return;
    }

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
  }, [isTeacherPortal]);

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

      if (isTeacherPortal && result.user.role !== 'teacher') {
        setError('此入口僅限教師帳號登入，學生請使用學生遊戲網站登入');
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

  return (
    <div
      className={`min-h-screen flex items-center justify-center p-4 ${
        isTeacherPortal ? 'bg-[#F0FDFA]' : 'student-bg'
      }`}
    >
      <div
        className={`w-full max-w-md p-8 ${
          isTeacherPortal
            ? 'bg-white rounded-2xl border border-teal-200 shadow-xs'
            : 'clay-card'
        }`}
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-11 h-11 rounded-2xl text-white flex items-center justify-center ${
                isTeacherPortal
                  ? 'bg-teal-600'
                  : 'bg-gradient-to-br from-blue-600 to-indigo-600 border-b-4 border-blue-800 shadow-sm'
              }`}
            >
              {isTeacherPortal ? <GraduationCap className="w-6 h-6" /> : <Sparkles className="w-6 h-6" />}
            </div>
            <div>
              <h1 className="font-display text-xl font-extrabold text-slate-900 tracking-tight">GBELearning</h1>
              <p className="text-xs text-slate-500">
                {isTeacherPortal ? '教師專屬管理後台' : '遊戲式學習冒險島'}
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

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              {isTeacherPortal ? '教師帳號' : '學生帳號'}
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={isTeacherPortal ? '請輸入教師帳號' : '請輸入學生帳號'}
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
            className={`w-full py-3 rounded-xl text-white font-extrabold transition flex items-center justify-center gap-2 disabled:opacity-60 ${
              isTeacherPortal
                ? 'bg-teal-600 hover:bg-teal-700 cursor-pointer'
                : 'clay-btn bg-blue-600 border-blue-800 shadow-md'
            }`}
          >
            {isTeacherPortal ? <GraduationCap className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
            {submitting
              ? '連線中…'
              : isTeacherPortal
                ? '進入教師管理後台'
                : '登入並載入進度'}
          </button>
        </form>

        {isTeacherPortal && (
          <div className="mt-5 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowGasConfig((v) => !v)}
              className="w-full text-xs font-semibold text-slate-500 hover:text-indigo-600 inline-flex items-center justify-center gap-1.5"
            >
              <Settings className="w-3.5 h-3.5" />
              {showGasConfig ? '收合 GAS 連線設定' : '更換或重設 Google 試算表（GAS）網址'}
            </button>

            {showGasConfig && (
              <div className="mt-3 space-y-2 bg-slate-50 rounded-2xl p-3 border border-slate-200">
                <input
                  type="url"
                  value={gasUrlDraft}
                  onChange={(e) => setGasUrlDraft(e.target.value)}
                  placeholder="https://script.google.com/macros/s/.../exec"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono"
                />
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const cleaned = gasUrlDraft.trim();
                      if (cleaned) localStorage.setItem(CUSTOM_GAS_URL_KEY, cleaned);
                      else localStorage.removeItem(CUSTOM_GAS_URL_KEY);
                      window.location.reload();
                    }}
                    className="py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                  >
                    套用新 GAS 網址
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      localStorage.removeItem(CUSTOM_GAS_URL_KEY);
                      window.location.reload();
                    }}
                    className="py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold"
                  >
                    切回本機測試模式
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
