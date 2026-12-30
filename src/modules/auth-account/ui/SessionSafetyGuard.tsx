import { useEffect, useRef, useState } from 'react';
import type { UserProfile } from '@core/types';
import { soundVfx } from '@modules/sound-vfx';
import {
  IDLE_TIMEOUT_MS,
  IDLE_WARNING_MS,
  setLogoutNotice,
  startOrResumeEyeCareSession,
  tickEyeCareSession,
} from '../logic/sessionGuard';

interface SessionSafetyGuardProps {
  user: UserProfile;
  /** 由教師後台「護眼休息與待機保護」模組開關控制；教師模擬預覽時亦自動停用 */
  enabled: boolean;
  onForceLogout: () => void;
}

/**
 * 獨立的「護眼休息與待機保護」模組元件：
 * - 待機 14 分鐘預警、15 分鐘自動安全登出
 * - 連續使用 30 分鐘護眼提醒彈窗
 * - 連續遊玩 60 分鐘強制登出並鎖定休息 10 分鐘（登入頁顯示倒數計時）
 */
export function SessionSafetyGuard({ user, enabled, onForceLogout }: SessionSafetyGuardProps) {
  const [idleWarnSeconds, setIdleWarnSeconds] = useState<number | null>(null);
  const [showEyeCare30Modal, setShowEyeCare30Modal] = useState(false);
  const lastActivityRef = useRef<number>(Date.now());

  // 1. 待機 15 分鐘自動登出
  useEffect(() => {
    if (!enabled) {
      setIdleWarnSeconds(null);
      return;
    }
    lastActivityRef.current = Date.now();
    let lastTouchWrite = 0;
    const markActive = () => {
      const now = Date.now();
      if (now - lastTouchWrite < 1500) return;
      lastTouchWrite = now;
      lastActivityRef.current = now;
      setIdleWarnSeconds(null);
    };

    const events: Array<keyof WindowEventMap> = [
      'pointerdown',
      'keydown',
      'touchstart',
      'scroll',
      'mousemove',
    ];
    events.forEach((ev) => window.addEventListener(ev, markActive, { passive: true }));

    const timer = window.setInterval(() => {
      const idleMs = Date.now() - lastActivityRef.current;
      if (idleMs >= IDLE_TIMEOUT_MS) {
        soundVfx.stopBgm();
        setLogoutNotice({ reason: 'idle', username: user.username, at: Date.now() });
        setIdleWarnSeconds(null);
        onForceLogout();
      } else if (idleMs >= IDLE_WARNING_MS) {
        setIdleWarnSeconds(Math.max(1, Math.ceil((IDLE_TIMEOUT_MS - idleMs) / 1000)));
      } else {
        setIdleWarnSeconds(null);
      }
    }, 1000);

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, markActive));
      window.clearInterval(timer);
    };
  }, [enabled, user.username, onForceLogout]);

  // 2. 護眼機制（30 分鐘提醒 + 60 分鐘強制登出休息 10 分鐘）
  useEffect(() => {
    if (!enabled || user.role !== 'student') {
      setShowEyeCare30Modal(false);
      return;
    }

    const initCheck = startOrResumeEyeCareSession(user.username);
    if (initCheck.blocked) {
      soundVfx.stopBgm();
      setLogoutNotice({
        reason: 'eye_care',
        username: user.username,
        lockUntil: initCheck.lockUntil,
        at: Date.now(),
      });
      onForceLogout();
      return;
    }

    const eyeTimer = window.setInterval(() => {
      const tick = tickEyeCareSession(user.username);
      if (tick.action === 'remind_30') {
        soundVfx.playPetHappy();
        setShowEyeCare30Modal(true);
      } else if (tick.action === 'force_rest_60') {
        soundVfx.stopBgm();
        setShowEyeCare30Modal(false);
        setLogoutNotice({
          reason: 'eye_care',
          username: user.username,
          lockUntil: tick.lockUntil ?? Date.now() + 10 * 60 * 1000,
          at: Date.now(),
        });
        onForceLogout();
      }
    }, 5000);

    return () => window.clearInterval(eyeTimer);
  }, [enabled, user.role, user.username, onForceLogout]);

  if (!enabled) return null;

  return (
    <>
      {idleWarnSeconds !== null && (
        <div className="max-w-6xl mx-auto px-4 pt-3 print:hidden">
          <div className="rounded-2xl bg-amber-50 border-2 border-amber-300 px-4 py-2.5 text-xs sm:text-sm font-extrabold text-amber-900 flex flex-wrap items-center justify-between gap-2 shadow-xs">
            <span>
              ⏱️ 你已經待機超過 14 分鐘囉！將於 {idleWarnSeconds} 秒後自動安全登出，點擊畫面即可繼續冒險。
            </span>
            <button
              type="button"
              onClick={() => {
                lastActivityRef.current = Date.now();
                setIdleWarnSeconds(null);
              }}
              className="px-3 py-1 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-900 text-xs font-extrabold cursor-pointer"
            >
              我還在！繼續冒險
            </button>
          </div>
        </div>
      )}

      {showEyeCare30Modal && (
        <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="clay-card max-w-md w-full p-6 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center text-3xl">
              👀
            </div>
            <h3 className="font-display text-xl font-extrabold text-slate-900">
              護眼休息小提醒（已連續冒險 30 分鐘）
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              葉芽提醒你：已經專心挑戰 30 分鐘囉！記得先<strong>眺望遠方 20 秒</strong>
              、眨眨眼睛、伸展一下肩膀並喝口水喔！
              <br />
              <span className="text-xs text-emerald-700 font-bold">
                （小提示：連續遊玩滿 60 分鐘時，系統會自動登出並安排 10 分鐘護眼休息時間。）
              </span>
            </p>
            <button
              type="button"
              onClick={() => {
                soundVfx.playClick();
                setShowEyeCare30Modal(false);
              }}
              className="clay-btn w-full py-3 rounded-xl bg-emerald-500 border-emerald-700 text-white text-sm font-extrabold cursor-pointer"
            >
              我知道了，稍微休息後繼續冒險！
            </button>
          </div>
        </div>
      )}
    </>
  );
}
