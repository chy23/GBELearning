import { useEffect, useRef, useState } from 'react';
import { clearClassLocalCaches, CUSTOM_GAS_URL_KEY, getConfiguredGasUrl, repository } from '@core/repository';
import { appStore } from '@core/store';
import { parseQuickLoginFromSearch } from '../logic/quickLoginLink';
import {
  clearLogoutNotice,
  formatCountdown,
  getEyeCareLockRemainingMs,
  getLogoutNotice,
  startOrResumeEyeCareSession,
} from '../logic/sessionGuard';
import {
  getStoryPackById,
  loadLocalStoryConfig,
  parseStoryConfig,
  saveLocalStoryConfig,
  STORY_CONFIG_KEY,
} from '@modules/story-theme';
import type { StoryConfigState } from '@modules/story-theme';
import { LogIn, GraduationCap, Sparkles, Cloud, HardDrive, Loader2, Settings, EyeOff, Clock, BookOpen } from 'lucide-react';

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
  const [idleNotice, setIdleNotice] = useState(false);
  const [eyeCareLockUntil, setEyeCareLockUntil] = useState<number>(0);
  const [eyeCareNow, setEyeCareNow] = useState<number>(() => Date.now());
  const [eyeCareRestDoneMsg, setEyeCareRestDoneMsg] = useState('');
  const [storyConfig, setStoryConfig] = useState<StoryConfigState>(() => loadLocalStoryConfig());
  const attemptedQuickLogin = useRef(false);

  // 學生端登入頁同步讀取目前啟用的故事模組，讓學生在登入前就能看到本期冒險情境
  useEffect(() => {
    if (isTeacherPortal) return;
    let active = true;
    void (async () => {
      try {
        const settings = await repository.getAppSettings('');
        if (!active) return;
        if (settings[STORY_CONFIG_KEY]) {
          const parsed = parseStoryConfig(settings[STORY_CONFIG_KEY]);
          setStoryConfig(parsed);
          saveLocalStoryConfig(parsed);
        }
      } catch {
        // 離線或未連線時沿用本機快取
      }
    })();
    return () => {
      active = false;
    };
  }, [isTeacherPortal]);

  // 啟動時檢查是否有「待機 15 分鐘登出」或「60 分鐘護眼強制休息 10 分鐘」通知
  useEffect(() => {
    if (isTeacherPortal) return;
    const notice = getLogoutNotice();
    if (!notice) return;
    if (notice.reason === 'idle') {
      setIdleNotice(true);
      clearLogoutNotice();
    } else if (notice.reason === 'eye_care') {
      const lockUntil = notice.lockUntil ?? 0;
      if (lockUntil > Date.now()) {
        setEyeCareLockUntil(lockUntil);
        if (notice.username) setUsername(notice.username);
      } else {
        clearLogoutNotice();
      }
    }
  }, [isTeacherPortal]);

  // 護眼休息 10 分鐘即時每秒倒數
  useEffect(() => {
    if (eyeCareLockUntil <= 0) return;
    const timer = window.setInterval(() => {
      const now = Date.now();
      setEyeCareNow(now);
      if (now >= eyeCareLockUntil) {
        setEyeCareLockUntil(0);
        clearLogoutNotice();
        setEyeCareRestDoneMsg('✅ 10 分鐘護眼休息已完成！現在可以重新登入繼續冒險囉！');
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [eyeCareLockUntil]);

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
        const lockRemain = getEyeCareLockRemainingMs(creds.username);
        if (lockRemain > 0) {
          setUsername(creds.username);
          setEyeCareLockUntil(Date.now() + lockRemain);
          setEyeCareNow(Date.now());
          return;
        }
        const result = await repository.login(creds);
        if (result.ok && result.user && result.token && result.progress) {
          const guard = startOrResumeEyeCareSession(result.user.username);
          if (guard.blocked) {
            setUsername(result.user.username);
            setEyeCareLockUntil(guard.lockUntil);
            setEyeCareNow(Date.now());
            return;
          }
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
    setEyeCareRestDoneMsg('');

    // 學生端登入前先檢查是否正處於每小時 10 分鐘護眼強制休息期間
    if (!isTeacherPortal) {
      const remainMs = getEyeCareLockRemainingMs(username);
      if (remainMs > 0) {
        const now = Date.now();
        setEyeCareNow(now);
        setEyeCareLockUntil(now + remainMs);
        return;
      }
    }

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

      if (!isTeacherPortal && result.user.role === 'student') {
        const guard = startOrResumeEyeCareSession(result.user.username);
        if (guard.blocked) {
          const now = Date.now();
          setEyeCareNow(now);
          setEyeCareLockUntil(guard.lockUntil);
          return;
        }
      }

      clearLogoutNotice();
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

  const isBeta = import.meta.env.VITE_APP_CHANNEL === 'beta';
  const classLabel =
    typeof window !== 'undefined'
      ? (window.__GBE_CLASS_CONFIG__?.name || window.__GBE_CLASS_CONFIG__?.slug || '').trim()
      : '';

  return (
    <div
      className={`min-h-screen flex flex-col ${
        isTeacherPortal ? 'bg-[#F0FDFA]' : 'student-bg'
      }`}
    >
      {isBeta && (
        <div className="bg-gradient-to-r from-amber-500 to-orange-500 text-white text-center px-3 py-1.5 text-xs font-extrabold tracking-wide shadow-xs">
          🧪 BETA 測試版（{isTeacherPortal ? '教師後台入口' : '學生冒險入口'}・資料與正式版完全隔離）
        </div>
      )}
      <div className="flex-1 flex items-center justify-center p-4">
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
                <div className="flex items-center gap-1.5">
                  <h1 className="font-display text-xl font-extrabold text-slate-900 tracking-tight">GBELearning</h1>
                  {classLabel && (
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-indigo-600 text-white tracking-wider">
                      🏫 {classLabel}
                    </span>
                  )}
                  {isBeta && (
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-orange-500 text-white tracking-wider">
                      BETA
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500">
                  {isTeacherPortal
                    ? isBeta
                      ? 'Beta 測試版・教師專屬管理後台'
                      : '教師專屬管理後台'
                    : isBeta
                      ? 'Beta 測試版・遊戲式學習冒險島'
                      : '遊戲式學習冒險島'}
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

        {!isTeacherPortal && (() => {
          const activePack = getStoryPackById(storyConfig.activeStoryId);
          return (
            <div className="mb-5 rounded-2xl bg-gradient-to-r from-indigo-50 via-sky-50 to-violet-50 border border-indigo-200/90 px-3.5 py-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-indigo-600 flex items-center gap-1">
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  <span>本期故事模組</span>
                </div>
                <div className="text-sm font-extrabold text-indigo-950 truncate">
                  {activePack.name}
                </div>
                <div className="text-[11px] text-slate-500 truncate">
                  {activePack.subtitle}・引路人：{activePack.npcGuideName}
                </div>
              </div>
              <span className="shrink-0 text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-white border border-indigo-200 text-indigo-700 shadow-2xs">
                {storyConfig.continueProgress ? '延續紀錄' : '獨立新紀錄'}
              </span>
            </div>
          );
        })()}

        {!isTeacherPortal && eyeCareLockUntil > eyeCareNow && (
          <div className="mb-5 rounded-2xl bg-emerald-50 border-2 border-emerald-300 p-4 text-center space-y-2 shadow-xs">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-600 text-white text-xs font-extrabold">
              <EyeOff className="w-3.5 h-3.5" /> 每小時 10 分鐘護眼時間
            </div>
            <p className="text-sm font-extrabold text-emerald-950">
              現在為每小時 10 分鐘的護眼時間，請讓眼睛好好休息！
            </p>
            <p className="text-xs text-emerald-800 leading-relaxed">
              你已連續遊玩滿 60 分鐘，請起來走動、看看遠方綠色植物、喝口水，倒數結束後即可重新登入。
            </p>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border-2 border-emerald-300 font-mono text-2xl font-black text-emerald-700 tracking-wider">
              <Clock className="w-5 h-5 text-emerald-600" />
              {formatCountdown(eyeCareLockUntil - eyeCareNow)}
            </div>
          </div>
        )}

        {!isTeacherPortal && eyeCareRestDoneMsg && (
          <div className="mb-4 text-sm font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5">
            {eyeCareRestDoneMsg}
          </div>
        )}

        {!isTeacherPortal && idleNotice && (
          <div className="mb-4 text-sm font-bold text-amber-900 bg-amber-50 border border-amber-300 rounded-xl px-3.5 py-2.5">
            ⏱️ 因待機超過 15 分鐘，系統已自動安全登出，請重新登入繼續冒險！
          </div>
        )}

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
                      clearClassLocalCaches();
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
                      clearClassLocalCaches();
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
    </div>
  );
}
