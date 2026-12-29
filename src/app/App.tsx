import { useAppStore } from '@core/store/useAppStore';
import { appStore } from '@core/store';
import { AuthGate } from '@modules/auth-account';
import { MODULE_REGISTRY } from '@modules/index';
import {
  BookOpen,
  Calculator,
  Globe2,
  Cloud,
  CloudOff,
  RefreshCw,
  LogOut,
  Coins,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

const SUBJECT_CARDS = [
  {
    id: 'mandarin',
    title: '國語挑戰・文墨秘境',
    desc: '字音字形、成語詞語、閱讀理解（支援直式注音）',
    color: 'from-rose-500 to-orange-400',
    icon: BookOpen,
  },
  {
    id: 'math',
    title: '數學挑戰・幾何要塞',
    desc: '四則運算、分數、周長面積與圖形素養題',
    color: 'from-sky-500 to-indigo-500',
    icon: Calculator,
  },
  {
    id: 'social',
    title: '社會挑戰・時空群島',
    desc: '臺灣地理、歷史故事與生活公民情境題',
    color: 'from-emerald-500 to-teal-500',
    icon: Globe2,
  },
] as const;

export function App() {
  const { user, progress, syncStatus, syncMessage } = useAppStore();

  if (!user || !progress) {
    return <AuthGate />;
  }

  const visibleModules = MODULE_REGISTRY.filter((m) => !m.teacherOnly || user.role === 'teacher');

  async function handleTestSave() {
    await appStore.updateProgress(
      (prev) => ({
        ...prev,
        coins: prev.coins + 10,
      }),
      'phase0_sync_test',
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50 via-white to-amber-50/40">
      <header className="sticky top-0 z-10 bg-white/90 backdrop-blur border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-400 text-white flex items-center justify-center shadow-sm">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-extrabold text-slate-800">GBELearning 冒險島</h1>
                <span className="text-xs px-2 py-0.5 rounded-full bg-sky-100 text-sky-700 font-semibold">
                  Phase 0 模組骨架
                </span>
              </div>
              <p className="text-xs text-slate-500">
                歡迎回來，{user.displayName}
                {user.seatNo ? `（${user.seatNo} 號）` : ''}・Lv.{progress.level}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-sm font-bold">
              <Coins className="w-4 h-4 text-amber-500" />
              {progress.coins}
            </div>

            <div
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 text-slate-700 text-xs font-medium"
              title={syncMessage || '雲端同步狀態'}
            >
              {syncStatus === 'syncing' && <RefreshCw className="w-3.5 h-3.5 animate-spin text-sky-600" />}
              {syncStatus === 'synced' && <Cloud className="w-3.5 h-3.5 text-emerald-600" />}
              {(syncStatus === 'offline_queued' || syncStatus === 'error') && (
                <CloudOff className="w-3.5 h-3.5 text-amber-600" />
              )}
              <span>{syncMessage || '已就緒'}</span>
            </div>

            <button
              type="button"
              onClick={handleTestSave}
              className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold transition"
            >
              測試自動存檔 (+10 金幣)
            </button>

            <button
              type="button"
              onClick={() => appStore.logout()}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 text-xs font-semibold transition"
            >
              <LogOut className="w-3.5 h-3.5" /> 登出
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-extrabold text-slate-800">三大領域挑戰副本</h2>
            <span className="text-xs text-slate-500">Phase 1 將串接 Phaser 3 回合制戰鬥</span>
          </div>
          <div className="grid md:grid-cols-3 gap-4">
            {SUBJECT_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.id}
                  className={`rounded-3xl p-6 text-white bg-gradient-to-br ${card.color} shadow-md flex flex-col justify-between min-h-40`}
                >
                  <div className="flex items-start justify-between">
                    <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center">
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="text-xs font-bold bg-white/20 px-2.5 py-1 rounded-full">
                      徽章：{progress.badges[card.id]}
                    </span>
                  </div>
                  <div className="mt-4">
                    <h3 className="text-lg font-extrabold">{card.title}</h3>
                    <p className="text-xs text-white/90 mt-1">{card.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section>
          <div className="flex items-center gap-2 mb-4">
            <ShieldCheck className="w-5 h-5 text-sky-600" />
            <h2 className="text-lg font-extrabold text-slate-800">
              嚴格模組化功能清單（共 {visibleModules.length} 個獨立模組）
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleModules.map((mod) => (
              <div
                key={mod.id}
                className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs hover:shadow-sm transition"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-bold text-slate-800 text-sm">{mod.name}</span>
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                      mod.phase === 0
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {mod.phase === 0 ? '已啟用' : `Phase ${mod.phase}`}
                  </span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">{mod.description}</p>
                <p className="text-[11px] text-slate-400 font-mono mt-2">src/modules/{mod.id}/</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
