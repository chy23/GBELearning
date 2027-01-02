import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import type { StudentCreateInput } from '@core/repository';
import { buildQuickLoginUrl } from '@modules/auth-account';
import { getConfiguredGasUrl } from '@core/repository';
import { getBuiltInGasUrl } from '@core/channelStorage';
import { Printer, X } from 'lucide-react';

interface StudentSlipsModalProps {
  students: StudentCreateInput[];
  siteUrl: string;
  onClose: () => void;
}

interface SlipWithQr extends StudentCreateInput {
  loginUrl: string;
  qrDataUrl: string;
}

/**
 * 匯出／列印個人小通知單（A4 裁切卡片排版，每張含 QR Code 與直接登入連結）。
 */
export function StudentSlipsModal({ students, siteUrl, onClose }: StudentSlipsModalProps) {
  const [slips, setSlips] = useState<SlipWithQr[]>([]);

  const cleanSiteUrl = siteUrl.split('?')[0].split('#')[0];

  useEffect(() => {
    let active = true;
    async function generate() {
      const results: SlipWithQr[] = [];
      const activeGas = getConfiguredGasUrl();
      const builtInGas = getBuiltInGasUrl();
      for (const s of students) {
        if (!s.username.trim() || !s.password.trim()) continue;
        const loginUrl = buildQuickLoginUrl(cleanSiteUrl, s.username, s.password, activeGas, builtInGas);
        // 遵守 ISO QR 規範：保留 4 格完整白邊（margin: 4）、高解析度 320px、低密度 L 容錯，手機與平板秒掃成功
        const qrDataUrl = await QRCode.toDataURL(loginUrl, {
          width: 320,
          margin: 4,
          errorCorrectionLevel: 'L',
          color: { dark: '#000000', light: '#FFFFFF' },
        });
        results.push({ ...s, loginUrl, qrDataUrl });
      }
      if (active) setSlips(results);
    }
    void generate();
    return () => {
      active = false;
    };
  }, [students, cleanSiteUrl]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 overflow-y-auto p-4 print:static print:bg-white print:p-0">
      <div className="max-w-5xl mx-auto bg-white rounded-3xl shadow-2xl p-6 space-y-5 print:shadow-none print:rounded-none print:p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 print:hidden">
          <div>
            <h3 className="text-lg font-extrabold text-slate-800">個人登入小通知單預覽（共 {slips.length} 張）</h3>
            <p className="text-xs text-slate-500">
              學生掃描 QR Code 或點擊連結即可直接登入自己的帳號，並會跳出「確認本人身分」提醒。
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-sm font-bold shadow-xs"
            >
              <Printer className="w-4 h-4" /> 列印／另存 PDF 裁切發放
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600"
              aria-label="關閉"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="print:hidden rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900 leading-relaxed">
          <div className="font-extrabold mb-0.5">🔒 帳號與個資安全提醒</div>
          <div>
            個人小通知單的快速登入 QR Code 為了讓學生一掃即登，網址內含帳號與密碼參數；請提醒學生妥善保管紙本、切勿拍照轉傳或外流（每張通知單上皆已印有警語）。建議每學期開學或有遺失疑慮時，於教師後台點選「全部隨機產生 6 位小寫英數密碼」→「智慧同步至試算表」一鍵重換全班密碼。
          </div>
        </div>

        {slips.length === 0 ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center space-y-2">
            <div className="text-sm font-extrabold text-amber-900">目前沒有可匯出的通知單（學生密碼欄位為空）</div>
            <p className="text-xs text-amber-800 leading-relaxed max-w-xl mx-auto">
              為保護帳號安全，Google 試算表僅儲存加密密碼，因此在新的電腦上不會自動顯示明文密碼。
              若需印製含 QR Code 的登入小通知單，請先關閉此視窗，點擊「全部隨機產生 6 位小寫英數密碼」（或手動輸入新密碼）→ 點擊「同步更新密碼至試算表」，再重新開啟匯出。
            </p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4 print:grid-cols-2 print:gap-3">
          {slips.map((slip) => (
            <div
              key={slip.username}
              className="border-2 border-dashed border-slate-300 rounded-2xl p-4 flex items-center justify-between gap-3 break-inside-avoid bg-white"
            >
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="text-[11px] font-bold text-sky-700 bg-sky-50 inline-block px-2 py-0.5 rounded-full">
                  GBELearning 遊戲式學習冒險島
                </div>
                <div className="text-base font-extrabold text-slate-800">
                  {slip.seatNo ? `${slip.seatNo} 號 ` : ''}
                  {slip.displayName}
                </div>
                <div className="text-xs text-slate-600 space-y-0.5 font-mono">
                  <div>
                    帳號：<strong className="text-slate-900">{slip.username}</strong>
                  </div>
                  <div>
                    密碼：<strong className="text-slate-900">{slip.password}</strong>
                  </div>
                  <div className="pt-0.5 text-[11px] text-slate-700 break-all">
                    遊戲網址：<strong className="text-sky-700">{cleanSiteUrl}</strong>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 leading-snug pt-1">
                  掃描右側 QR Code 可直接登入！也可至網站輸入上方帳密登入。
                </p>
                <p className="text-[10px] font-bold text-amber-700 leading-snug">
                  ⚠️ 本通知單含個人專屬登入碼，請妥善保管、切勿借他人拍照或轉傳。
                </p>
              </div>

              <div className="shrink-0 text-center">
                <div className="inline-block bg-white border border-slate-300 p-1">
                  <img
                    src={slip.qrDataUrl}
                    alt={`${slip.displayName} 登入 QR Code`}
                    className="w-36 h-36 block"
                    style={{ imageRendering: 'pixelated' }}
                  />
                </div>
                <div className="text-[10px] text-slate-500 font-bold mt-1">掃碼直接登入</div>
              </div>
            </div>
          ))}
        </div>
        )}
      </div>
    </div>
  );
}
