import type { UserProfile } from '@core/types';
import { UserCheck, RefreshCw } from 'lucide-react';

interface IdentityConfirmModalProps {
  user: UserProfile;
  onConfirm: () => void;
  onSwitchAccount: () => void;
}

/**
 * 透過個人小通知單連結直接登入後，彈出確認本人身分的通知視窗。
 */
export function IdentityConfirmModal({ user, onConfirm, onSwitchAccount }: IdentityConfirmModalProps) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-7 text-center space-y-5 border-2 border-sky-200">
        <div className="w-16 h-16 rounded-3xl bg-sky-100 text-sky-600 mx-auto flex items-center justify-center">
          <UserCheck className="w-9 h-9" />
        </div>

        <div className="space-y-2">
          <span className="inline-block text-xs font-bold px-3 py-1 rounded-full bg-amber-100 text-amber-800">
            個人通知單快速登入成功
          </span>
          <h2 className="text-xl font-extrabold text-slate-800">請確認是否為本人帳號</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            目前系統已登入{' '}
            <span className="font-extrabold text-sky-700 text-base">
              {user.seatNo ? `${user.seatNo} 號 ` : ''}
              {user.displayName}
            </span>{' '}
            的學習帳號（帳號：<code className="bg-slate-100 px-1.5 py-0.5 rounded font-mono">{user.username}</code>）。
          </p>
          <p className="text-xs text-slate-400">如果不是你的帳號，請點下方按鈕改用自己的帳號密碼登入。</p>
        </div>

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={onConfirm}
            className="w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold shadow-sm transition"
          >
            是的，我是 {user.displayName}，開始冒險！
          </button>
          <button
            type="button"
            onClick={onSwitchAccount}
            className="w-full py-3 rounded-2xl border border-slate-200 hover:bg-slate-50 text-slate-600 font-bold text-sm inline-flex items-center justify-center gap-1.5 transition"
          >
            <RefreshCw className="w-4 h-4" /> 不是我，改輸入個人帳號密碼
          </button>
        </div>
      </div>
    </div>
  );
}
