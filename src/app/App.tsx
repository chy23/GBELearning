import { useEffect, useState } from 'react';
import { migrateProgress } from '@core/types';
import type { BattleMode, PlayerProgress, UserProfile } from '@core/types';
import { useAppStore } from '@core/store/useAppStore';
import { appStore, TEACHER_PREVIEW_STORAGE_KEY } from '@core/store';
import { AuthGate, IdentityConfirmModal } from '@modules/auth-account';
import { AvatarPreview, AvatarStudio } from '@modules/avatar';
import { BattleView } from '@modules/battle';
import {
  computeCombatStats,
  DEMON_REALM_REQUIRED_CLEAR_FLOOR,
  isDemonRealmUnlocked,
  ShopView,
} from '@modules/economy-shop';
import { HERO_CLASSES } from '@data/catalogs/equipmentCatalog';
import { WrongBookView } from '@modules/question-bank';
import { soundVfx } from '@modules/sound-vfx';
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
  Swords,
  BookMarked,
  Volume2,
  VolumeX,
  Palette,
  Eye,
  ShoppingBag,
  Shield,
  Clover,
  Flame,
  Lock,
} from 'lucide-react';

type ActiveScreen =
  | { view: 'lobby' }
  | { view: 'battle'; subject: BattleMode; isReviewMode: boolean }
  | { view: 'wrong_book' }
  | { view: 'avatar_studio' }
  | { view: 'shop' };

const SUBJECT_CARDS = [
  {
    id: 'mandarin' as const,
    title: '國語挑戰・文墨秘境',
    desc: '6上第 1～12 課：字音字形、成語、改錯字與課文文意',
    color: 'from-rose-500 to-orange-400',
    icon: BookOpen,
  },
  {
    id: 'math' as const,
    title: '數學挑戰・幾何要塞',
    desc: '6上第 1～9 單元：因倍數、分數小數除法、比與速率、圓面積',
    color: 'from-sky-500 to-indigo-500',
    icon: Calculator,
  },
  {
    id: 'social' as const,
    title: '社會挑戰・時空群島',
    desc: '6上第 1～4 單元：日治時期、民主社會、戰後經濟與臺灣進行式',
    color: 'from-emerald-500 to-teal-500',
    icon: Globe2,
  },
];

/**
 * 純學生端遊戲網站（index.html）。
 * 不包含任何教師後台介面或入口，確保學生端無法進入教師後台。
 */
export function App() {
  const { user, token, progress, needsIdentityConfirm, isTeacherPreview, syncStatus, syncMessage } = useAppStore();
  const [screen, setScreen] = useState<ActiveScreen>({ view: 'lobby' });
  const [muted, setMuted] = useState(() => soundVfx.isMuted());

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('preview') !== '1') return;
    const raw = localStorage.getItem(TEACHER_PREVIEW_STORAGE_KEY);
    localStorage.removeItem(TEACHER_PREVIEW_STORAGE_KEY);
    window.history.replaceState({}, document.title, window.location.origin + window.location.pathname);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as {
        user?: UserProfile;
        progress?: Partial<PlayerProgress> & { userId?: string };
        createdAt?: number;
      };
      if (parsed.user && parsed.progress) {
        const normalized = migrateProgress({ ...parsed.progress, userId: parsed.user.userId });
        appStore.setPreviewSession(parsed.user, normalized);
      }
    } catch {
      // ignore invalid preview payload
    }
  }, []);

  if (!user || !token || !progress) {
    return <AuthGate portal="student" />;
  }

  const wrongCount = Object.keys(progress.wrongBook).length;
  const studentModules = MODULE_REGISTRY.filter((m) => !m.teacherOnly);
  const combatStats = computeCombatStats(progress);
  const demonUnlocked = isDemonRealmUnlocked(progress);
  const currentClassInfo = HERO_CLASSES[progress.heroClass ?? 'swordsman'];

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50 via-white to-amber-50/40">
      {isTeacherPreview && (
        <div className="sticky top-0 z-50 bg-indigo-700 text-white px-4 py-2.5 shadow-md print:hidden">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-bold">
            <span className="inline-flex items-center gap-2">
              <Eye className="w-4 h-4 shrink-0" />
              教師模擬學生畫面中：目前正在檢視【{user.seatNo ? `${user.seatNo} 號 ` : ''}
              {user.displayName}】當下的遊玩畫面（模擬操作不會覆寫學生真實試算表存檔）
            </span>
            <button
              type="button"
              onClick={() => {
                appStore.logout();
                window.close();
              }}
              className="px-3 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-white text-xs font-extrabold transition shrink-0"
            >
              結束模擬
            </button>
          </div>
        </div>
      )}

      {needsIdentityConfirm && (
        <IdentityConfirmModal
          user={user}
          onConfirm={() => appStore.confirmIdentity()}
          onSwitchAccount={() => {
            setScreen({ view: 'lobby' });
            appStore.logout();
          }}
        />
      )}

      <header className="sticky top-0 z-10 bg-white/90 backdrop-blur border-b border-slate-200/80 print:hidden">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setScreen({ view: 'lobby' })}
            className="flex items-center gap-3 text-left"
          >
            <div className="w-10 h-10 rounded-2xl bg-amber-400 text-white flex items-center justify-center shadow-sm">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-extrabold text-slate-800">GBELearning 冒險島</h1>
              </div>
              <p className="text-xs text-slate-500">
                {user.displayName}
                {user.seatNo ? `（${user.seatNo} 號）` : ''}・Lv.{progress.level}（EXP {progress.exp}/{progress.level * 100}）
              </p>
            </div>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-sm font-bold">
              <Coins className="w-4 h-4 text-amber-500" />
              {progress.coins}
            </div>

            <button
              type="button"
              onClick={() => setScreen({ view: 'shop' })}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-xs font-bold transition"
            >
              <ShoppingBag className="w-3.5 h-3.5" /> 裝備商店
            </button>

            <button
              type="button"
              onClick={() => setScreen({ view: 'avatar_studio' })}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-xs font-bold transition"
            >
              <Palette className="w-3.5 h-3.5" /> 捏臉換裝
            </button>

            <button
              type="button"
              onClick={() => setScreen({ view: 'wrong_book' })}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold transition"
            >
              <BookMarked className="w-3.5 h-3.5" /> 錯題本 ({wrongCount})
            </button>

            <button
              type="button"
              onClick={() => setMuted(soundVfx.toggleMute())}
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600"
              title={muted ? '開啟音效' : '教室一鍵靜音'}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <div
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 text-slate-700 text-xs font-medium"
              title={syncMessage || '雲端同步狀態'}
            >
              {syncStatus === 'syncing' && <RefreshCw className="w-3.5 h-3.5 animate-spin text-sky-600" />}
              {syncStatus === 'synced' && <Cloud className="w-3.5 h-3.5 text-emerald-600" />}
              {(syncStatus === 'offline_queued' || syncStatus === 'error') && (
                <CloudOff className="w-3.5 h-3.5 text-amber-600" />
              )}
              <span className="hidden sm:inline">{syncMessage || '已就緒'}</span>
            </div>

            <button
              type="button"
              onClick={() => {
                setScreen({ view: 'lobby' });
                appStore.logout();
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 text-xs font-semibold transition"
            >
              <LogOut className="w-3.5 h-3.5" /> 登出
            </button>
          </div>
        </div>
      </header>

      {screen.view === 'battle' && (
        <BattleView
          subject={screen.subject}
          isReviewMode={screen.isReviewMode}
          user={user}
          token={token}
          progress={progress}
          onExit={() => setScreen({ view: 'lobby' })}
        />
      )}

      {screen.view === 'wrong_book' && (
        <WrongBookView
          wrongBook={progress.wrongBook}
          onStartReviewBattle={(subject) => setScreen({ view: 'battle', subject, isReviewMode: true })}
          onBack={() => setScreen({ view: 'lobby' })}
        />
      )}

      {screen.view === 'avatar_studio' && (
        <AvatarStudio
          progress={progress}
          onBack={() => setScreen({ view: 'lobby' })}
          onOpenShop={() => setScreen({ view: 'shop' })}
        />
      )}

      {screen.view === 'shop' && (
        <ShopView progress={progress} onBack={() => setScreen({ view: 'lobby' })} />
      )}

      {screen.view === 'lobby' && (
        <main className="max-w-6xl mx-auto px-4 py-8 space-y-8">
          <section className="bg-gradient-to-r from-indigo-600 via-sky-600 to-cyan-500 rounded-3xl p-6 text-white shadow-lg flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <div className="w-28 h-32 rounded-2xl bg-white/15 backdrop-blur border border-white/25 flex items-center justify-center p-1 shrink-0">
                <AvatarPreview avatar={progress.avatar} equipment={progress.equipment} className="w-24 h-28" />
              </div>
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-block text-xs font-bold bg-white/20 px-2.5 py-0.5 rounded-full">
                    Lv.{progress.level} {currentClassInfo.name}
                  </span>
                  <span className="inline-block text-xs font-extrabold bg-amber-300 text-slate-900 px-2.5 py-0.5 rounded-full">
                    ⚡ 戰鬥力 CP {combatStats.combatPower}
                  </span>
                </div>
                <h2 className="text-2xl font-extrabold">{user.displayName} 的冒險基地</h2>
                <div className="flex flex-wrap gap-2 text-xs font-bold">
                  <span className="inline-flex items-center gap-1 bg-white/15 px-2.5 py-1 rounded-lg">
                    <Swords className="w-3.5 h-3.5 text-rose-200" /> 攻擊 {combatStats.attack}
                  </span>
                  <span className="inline-flex items-center gap-1 bg-white/15 px-2.5 py-1 rounded-lg">
                    <Shield className="w-3.5 h-3.5 text-sky-200" /> 防禦 {combatStats.defense}
                  </span>
                  <span className="inline-flex items-center gap-1 bg-white/15 px-2.5 py-1 rounded-lg">
                    <Clover className="w-3.5 h-3.5 text-emerald-200" /> 幸運 {combatStats.luck}（掉寶 {combatStats.dropChancePct}%）
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap sm:flex-col gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setScreen({ view: 'avatar_studio' })}
                className="px-5 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-900 font-extrabold text-sm shadow-md inline-flex items-center justify-center gap-2 transition"
              >
                <Palette className="w-4 h-4" /> 主角捏臉與換裝
              </button>
              <button
                type="button"
                onClick={() => setScreen({ view: 'shop' })}
                className="px-5 py-2.5 rounded-2xl bg-white/20 hover:bg-white/30 text-white font-extrabold text-sm backdrop-blur border border-white/25 inline-flex items-center justify-center gap-2 transition"
              >
                <ShoppingBag className="w-4 h-4" /> 購買強化裝備
              </button>
            </div>
          </section>

          <section>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h2 className="text-lg font-extrabold text-slate-800">三大領域回合制挑戰（點選開始戰鬥）</h2>
              <span className="text-xs text-slate-500">涵蓋是非題・選擇題・簡答題｜答錯強制解析並自動收錄錯題本</span>
            </div>
            <div className="grid md:grid-cols-3 gap-4">
              {SUBJECT_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => setScreen({ view: 'battle', subject: card.id, isReviewMode: false })}
                    className={`text-left rounded-3xl p-6 text-white bg-gradient-to-br ${card.color} shadow-md hover:shadow-xl hover:-translate-y-0.5 transition flex flex-col justify-between min-h-48`}
                  >
                    <div className="flex items-start justify-between w-full">
                      <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center">
                        <Icon className="w-6 h-6" />
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-extrabold bg-amber-300 text-slate-900 px-2.5 py-1 rounded-full">
                          第 {progress.floors?.[card.id] ?? 1} 層
                        </span>
                        <span className="text-xs font-bold bg-white/20 px-2.5 py-1 rounded-full">
                          徽章：{progress.badges[card.id]}
                        </span>
                      </div>
                    </div>
                    <div className="mt-4">
                      <h3 className="text-lg font-extrabold">{card.title}</h3>
                      <p className="text-xs text-white/90 mt-1 leading-relaxed">{card.desc}</p>
                    </div>
                    <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-extrabold bg-white/25 px-3 py-1.5 rounded-xl w-fit">
                      <Swords className="w-3.5 h-3.5" /> 立即進入回合戰鬥
                    </div>
                  </button>
                );
              })}
            </div>
            {/* 魔界終極隱藏副本（國語、數學、社會全過 15 關解鎖） */}
            <div className="mt-4">
              {demonUnlocked ? (
                <button
                  type="button"
                  onClick={() => setScreen({ view: 'battle', subject: 'demon', isReviewMode: false })}
                  className="w-full text-left rounded-3xl p-6 text-white bg-gradient-to-r from-slate-900 via-purple-900 to-rose-900 border-2 border-amber-400/80 shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-xs font-extrabold bg-amber-400 text-slate-900 px-2.5 py-0.5 rounded-full">
                        <Flame className="w-3.5 h-3.5" /> 魔界・第 {progress.floors?.demon ?? 1} 層
                      </span>
                      <span className="text-xs font-bold bg-rose-500/40 border border-rose-400/50 px-2.5 py-0.5 rounded-full">
                        中機率掉落神話／永恆裝備！
                      </span>
                    </div>
                    <h3 className="text-xl font-extrabold">🔥 終極挑戰：魔界・混沌深淵魔王</h3>
                    <p className="text-xs text-purple-200">
                      隨機混合國語、數學、社會三科題目！打倒魔王並答滿 8 題即可獲得魔界專屬神話／永恆掉寶機會！
                    </p>
                  </div>
                  <span className="shrink-0 px-5 py-3 rounded-2xl bg-amber-400 text-slate-900 font-extrabold text-sm inline-flex items-center gap-1.5 shadow-md">
                    <Swords className="w-4 h-4" /> 踏入魔界挑戰
                  </span>
                </button>
              ) : (
                <div className="w-full rounded-3xl p-5 bg-slate-900/90 text-slate-300 border border-slate-700 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-300">
                      <Lock className="w-3.5 h-3.5" /> 隱藏終極副本：魔界（尚未解鎖）
                    </div>
                    <p className="text-xs text-slate-400">
                      國語、數學、社會三個領域全部通過第 {DEMON_REALM_REQUIRED_CLEAR_FLOOR} 關後開啟！魔界為三科隨機混戰，並以中機率掉落【神話／永恆】裝備。
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs font-bold shrink-0">
                    <span className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700">
                      國語 {Math.min(15, (progress.floors?.mandarin ?? 1) - 1)}/15
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700">
                      數學 {Math.min(15, (progress.floors?.math ?? 1) - 1)}/15
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700">
                      社會 {Math.min(15, (progress.floors?.social ?? 1) - 1)}/15
                    </span>
                  </div>
                </div>
              )}
            </div>
          </section>

          <section>
            <div className="flex items-center gap-2 mb-4">
              <ShieldCheck className="w-5 h-5 text-sky-600" />
              <h2 className="text-lg font-extrabold text-slate-800">冒險功能模組</h2>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {studentModules.map((mod) => (
                <div
                  key={mod.id}
                  className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-bold text-slate-800 text-sm">{mod.name}</span>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                        mod.phase <= 1
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {mod.phase <= 1 ? '已上線' : `即將推出`}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">{mod.description}</p>
                </div>
              ))}
            </div>
          </section>
        </main>
      )}
    </div>
  );
}
