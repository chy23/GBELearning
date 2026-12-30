import { useCallback, useEffect, useRef, useState } from 'react';
import { migrateProgress } from '@core/types';
import type { BattleMode, PlayerProgress, UserProfile } from '@core/types';
import { repository } from '@core/repository';
import type { ClassTruthTreeStatus } from '@core/repository';
import { useAppStore } from '@core/store/useAppStore';
import { appStore, TEACHER_PREVIEW_STORAGE_KEY } from '@core/store';
import {
  AuthGate,
  IdentityConfirmModal,
  IDLE_TIMEOUT_MS,
  IDLE_WARNING_MS,
  setLogoutNotice,
  startOrResumeEyeCareSession,
  tickEyeCareSession,
} from '@modules/auth-account';
import { AvatarPreview, AvatarStudio, EquipmentView } from '@modules/avatar';
import {
  canChooseClassAdvancement,
  getAvailableSkillPoints,
  SkillClassView,
} from '@modules/skills';
import { BattleView, getChallengeStageInfo, MAX_SUBJECT_FLOOR } from '@modules/battle';
import {
  BackpackView,
  computeCombatStats,
  DEMON_REALM_REQUIRED_CLEAR_FLOOR,
  isDemonRealmUnlocked,
  ShopView,
} from '@modules/economy-shop';
import { HERO_CLASSES } from '@data/catalogs/equipmentCatalog';
import { getActivePet, PetPreview, PetStudioView } from '@modules/pet';
import { getEquippedMount, MountPreview, MountStableView } from '@modules/mount';
import { IslandHomeView } from '@modules/island';
import { getDailyPatrolQuests, LearningAnalyticsView } from '@modules/learning-analytics';
import {
  computeTruthTreeProgress,
  CONTINENT_LORE_CARDS,
  getCurrentStoryChapter,
  getNpcLine,
  getScholarTitle,
  LeafyNpcBubble,
  LoreArchiveModal,
  STORY_CHAPTERS,
} from '@modules/narrative';
import type { LeafyDialogueLine } from '@modules/narrative';
import { CHANGELOG_ENTRIES, ChangelogModal, CURRENT_APP_VERSION } from '@modules/changelog';
import { WrongBookView } from '@modules/question-bank';
import { soundVfx } from '@modules/sound-vfx';
import {
  isModuleEnabled,
  loadLocalModuleToggles,
  parseModuleToggles,
  saveLocalModuleToggles,
} from '@modules/index';
import type { ModuleToggleMap } from '@modules/index';
import {
  BookOpen,
  Calculator,
  Globe2,
  Cloud,
  CloudOff,
  RefreshCw,
  LogOut,
  Coins,
  Sparkles,
  Swords,
  BookMarked,
  Volume2,
  VolumeX,
  Palette,
  Eye,
  ShoppingBag,
  Backpack,
  Shield,
  Clover,
  Flame,
  Lock,
  PawPrint,
  Compass,
  Music,
  Home,
  History,
  Palmtree,
  BarChart3,
  Zap,
} from 'lucide-react';

type ActiveScreen =
  | { view: 'lobby' }
  | { view: 'battle'; subject: BattleMode; isReviewMode: boolean }
  | { view: 'wrong_book' }
  | { view: 'avatar_studio' }
  | { view: 'equipment' }
  | { view: 'skills' }
  | { view: 'shop' }
  | { view: 'backpack' }
  | { view: 'pets' }
  | { view: 'mounts' }
  | { view: 'island' }
  | { view: 'analytics' };

const SUBJECT_CARDS = [
  {
    id: 'mandarin' as const,
    title: '文字迷宮・文墨秘境',
    desc: '國語 6上第 1～12 課：淨化無點史萊姆與鬼畫符妖精，找回課文字句光芒',
    color: 'from-rose-500 to-orange-400',
    icon: BookOpen,
  },
  {
    id: 'math' as const,
    title: '計算峽谷・幾何要塞',
    desc: '數學 6上第 1～9 單元：擊退漏算哥布林與度量衡幻影，奪回算式結晶',
    color: 'from-sky-500 to-indigo-500',
    icon: Calculator,
  },
  {
    id: 'social' as const,
    title: '時空群島・歷史港灣',
    desc: '社會 6上第 1～4 單元：驅散古道迷霧，校準臺灣歷史與世界的時空羅盤',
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
  const [bgmOn, setBgmOn] = useState(() => soundVfx.isBgmEnabled());
  const [showLoreArchive, setShowLoreArchive] = useState(false);
  const [showChangelog, setShowChangelog] = useState(false);
  const [lobbyLeafy, setLobbyLeafy] = useState<LeafyDialogueLine>(() => getNpcLine('first_meet'));
  const [classTree, setClassTree] = useState<ClassTruthTreeStatus | null>(null);
  const [moduleToggles, setModuleToggles] = useState<ModuleToggleMap>(() => loadLocalModuleToggles());
  const [refreshing, setRefreshing] = useState(false);
  const [refreshToast, setRefreshToast] = useState('');
  const [idleWarnSeconds, setIdleWarnSeconds] = useState<number | null>(null);
  const [showEyeCare30Modal, setShowEyeCare30Modal] = useState(false);
  const lastActivityRef = useRef<number>(Date.now());

  const handleManualRefresh = useCallback(async () => {
    if (!token || refreshing) return;
    soundVfx.playClick();
    setRefreshing(true);
    setRefreshToast('');
    try {
      const [ok, status, settings] = await Promise.all([
        appStore.refreshProgress(),
        repository.fetchClassTruthTree(token),
        repository.getAppSettings(token),
      ]);
      if (status) setClassTree(status);
      if (settings.module_toggles_json) {
        const parsed = parseModuleToggles(settings.module_toggles_json);
        setModuleToggles(parsed);
        saveLocalModuleToggles(parsed);
      }
      setRefreshToast(ok ? '✅ 已重新整理最新進度與班級資料！' : '⚠️ 重新整理失敗，請稍後再試');
      window.setTimeout(() => setRefreshToast(''), 3000);
    } finally {
      setRefreshing(false);
    }
  }, [token, refreshing]);

  // 待機 15 分鐘自動登出機制（教師模擬檢視模式除外）
  useEffect(() => {
    if (!user || isTeacherPreview) {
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

    const events: Array<keyof WindowEventMap> = ['pointerdown', 'keydown', 'touchstart', 'scroll', 'mousemove'];
    events.forEach((ev) => window.addEventListener(ev, markActive, { passive: true }));

    const timer = window.setInterval(() => {
      const idleMs = Date.now() - lastActivityRef.current;
      if (idleMs >= IDLE_TIMEOUT_MS) {
        soundVfx.stopBgm();
        setLogoutNotice({ reason: 'idle', username: user.username, at: Date.now() });
        setIdleWarnSeconds(null);
        setScreen({ view: 'lobby' });
        appStore.logout();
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
  }, [user, isTeacherPreview]);

  // 護眼機制：連續使用 30 分鐘提醒休息；連續遊玩 60 分鐘強制登出休息 10 分鐘
  useEffect(() => {
    if (!user || isTeacherPreview || user.role !== 'student') {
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
      setScreen({ view: 'lobby' });
      appStore.logout();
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
        setScreen({ view: 'lobby' });
        appStore.logout();
      }
    }, 5000);

    return () => window.clearInterval(eyeTimer);
  }, [user, isTeacherPreview]);

  useEffect(() => {
    if (!token) return;
    let active = true;
    void Promise.all([repository.fetchClassTruthTree(token), repository.getAppSettings(token)]).then(
      ([status, settings]) => {
        if (!active) return;
        if (status) setClassTree(status);
        if (settings.module_toggles_json) {
          const parsed = parseModuleToggles(settings.module_toggles_json);
          setModuleToggles(parsed);
          saveLocalModuleToggles(parsed);
        }
      },
    );
    return () => {
      active = false;
    };
  }, [token, progress?.updatedAt]);

  // 教師關閉音效模組時自動靜音並停止背景音樂
  const soundEnabled = isModuleEnabled(moduleToggles, 'sound-vfx');
  useEffect(() => {
    if (!user) return;
    if (!soundEnabled) {
      soundVfx.stopBgm();
      if (!soundVfx.isMuted()) {
        soundVfx.toggleMute();
        setMuted(true);
      }
      return;
    }
    if (screen.view === 'battle') {
      soundVfx.startBgm(screen.subject === 'demon' ? 'demon' : 'battle');
    } else if (screen.view === 'island') {
      soundVfx.startBgm('island');
    } else if (screen.view === 'shop' || screen.view === 'backpack' || screen.view === 'pets' || screen.view === 'mounts') {
      soundVfx.startBgm('shop');
    } else {
      soundVfx.startBgm('lobby');
    }
  }, [screen, user, soundEnabled]);

  // 若目前頁面所屬模組被教師關閉，自動返回冒險大廳
  useEffect(() => {
    const viewModuleMap: Partial<Record<ActiveScreen['view'], keyof ModuleToggleMap>> = {
      battle: 'battle',
      wrong_book: 'question-bank',
      avatar_studio: 'avatar',
      equipment: 'avatar',
      skills: 'skills',
      shop: 'economy-shop',
      backpack: 'economy-shop',
      pets: 'pet',
      mounts: 'mount',
      island: 'island',
      analytics: 'learning-analytics',
    };
    const modId = viewModuleMap[screen.view];
    if (modId && !isModuleEnabled(moduleToggles, modId)) {
      setScreen({ view: 'lobby' });
    }
  }, [screen.view, moduleToggles]);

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
  const modBattle = isModuleEnabled(moduleToggles, 'battle');
  const modQuestions = isModuleEnabled(moduleToggles, 'question-bank');
  const modAvatar = isModuleEnabled(moduleToggles, 'avatar');
  const modSkills = isModuleEnabled(moduleToggles, 'skills');
  const modPet = isModuleEnabled(moduleToggles, 'pet');
  const modMount = isModuleEnabled(moduleToggles, 'mount');
  const modShop = isModuleEnabled(moduleToggles, 'economy-shop');
  const modIsland = isModuleEnabled(moduleToggles, 'island');
  const modAnalytics = isModuleEnabled(moduleToggles, 'learning-analytics');
  const combatStats = computeCombatStats(progress);
  const demonUnlocked = isDemonRealmUnlocked(progress);
  const currentClassInfo = HERO_CLASSES[progress.heroClass ?? 'swordsman'];
  const activePet = getActivePet(progress);
  const equippedMount = getEquippedMount(progress);
  const scholarTitle = getScholarTitle(progress.level);
  const truthTree = computeTruthTreeProgress(progress);
  const currentChapterObj = STORY_CHAPTERS[getCurrentStoryChapter(progress) - 1] ?? STORY_CHAPTERS[0];
  const unlockedLoreCount = CONTINENT_LORE_CARDS.filter((c) => c.isUnlocked(progress)).length;
  const claimablePatrolCount = getDailyPatrolQuests(progress).filter((q) => q.completed && !q.claimed).length;
  const availableSkillPts = getAvailableSkillPoints(progress);
  const canAdvanceClass = canChooseClassAdvancement(progress);

  return (
    <div className={`min-h-screen student-bg ${screen.view !== 'battle' ? 'pb-24 lg:pb-0' : ''}`}>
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

      <header className="sticky top-0 z-10 bg-white/92 backdrop-blur-md border-b-2 border-blue-100 shadow-xs print:hidden">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-left">
            <button
              type="button"
              onClick={() => setScreen({ view: 'lobby' })}
              className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 border-b-4 border-blue-800 text-white flex items-center justify-center shadow-sm hover:scale-105 transition cursor-pointer shrink-0"
              aria-label="回到冒險大廳"
            >
              <Sparkles className="w-5 h-5" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setScreen({ view: 'lobby' })}
                  className="font-display text-lg font-extrabold text-slate-900 tracking-tight hover:text-blue-700 transition cursor-pointer"
                >
                  GBELearning 冒險島
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundVfx.playClick();
                    setShowChangelog(true);
                  }}
                  title="點擊查看各版本更新項目"
                  className="font-mono text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-blue-100 hover:bg-blue-200 text-blue-700 border border-blue-200 transition cursor-pointer"
                >
                  {CURRENT_APP_VERSION}
                </button>
              </div>
              <p className="text-xs font-semibold text-slate-500">
                {user.displayName}
                {user.seatNo ? `（${user.seatNo} 號）` : ''}・{scholarTitle.title} Lv.{progress.level}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <div
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-100 border-2 border-amber-300 text-amber-900 text-xs sm:text-sm font-display font-extrabold shadow-xs"
              title="星光碎片（可用於購買裝備、寵物與坐騎）"
            >
              <Coins className="w-4 h-4 text-amber-600" />
              {progress.coins}
            </div>

            {/* 桌機／橫向平板導覽列（手機與直向平板改由底部拇指導覽列操作） */}
            <div className="hidden lg:flex items-center gap-2">
              {modShop && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      soundVfx.playClick();
                      setScreen({ view: 'shop' });
                    }}
                    className="clay-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 border-blue-800 text-white text-xs font-extrabold"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" /> 商店
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundVfx.playClick();
                      setScreen({ view: 'backpack' });
                    }}
                    className="clay-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-600 border-violet-800 text-white text-xs font-extrabold"
                  >
                    <Backpack className="w-3.5 h-3.5" /> 背包
                  </button>
                </>
              )}

              {modAvatar && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      soundVfx.playClick();
                      setScreen({ view: 'avatar_studio' });
                    }}
                    className="clay-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 border-amber-600 text-slate-900 text-xs font-extrabold"
                  >
                    <Palette className="w-3.5 h-3.5" /> 捏臉
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundVfx.playClick();
                      setScreen({ view: 'equipment' });
                    }}
                    className="clay-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-500 border-sky-700 text-white text-xs font-extrabold"
                  >
                    <Shield className="w-3.5 h-3.5" /> 裝備
                  </button>
                </>
              )}

              {modSkills && (
                <button
                  type="button"
                  onClick={() => {
                    soundVfx.playClick();
                    setScreen({ view: 'skills' });
                  }}
                  className="clay-btn relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 border-indigo-800 text-white text-xs font-extrabold"
                >
                  <Zap className="w-3.5 h-3.5" /> 技能
                  {(canAdvanceClass || availableSkillPts > 0) && (
                    <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-amber-300 text-slate-900 text-[10px] font-black">
                      {canAdvanceClass ? '轉職' : `+${availableSkillPts}`}
                    </span>
                  )}
                </button>
              )}

              {modPet && (
                <button
                  type="button"
                  onClick={() => {
                    soundVfx.playClick();
                    setScreen({ view: 'pets' });
                  }}
                  className="clay-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-pink-500 border-pink-700 text-white text-xs font-extrabold"
                >
                  <PawPrint className="w-3.5 h-3.5" /> 寵物
                </button>
              )}

              {modMount && (
                <button
                  type="button"
                  onClick={() => {
                    soundVfx.playClick();
                    setScreen({ view: 'mounts' });
                  }}
                  className="clay-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500 border-emerald-700 text-white text-xs font-extrabold"
                >
                  <Compass className="w-3.5 h-3.5" /> 坐騎
                </button>
              )}

              {modIsland && (
                <button
                  type="button"
                  onClick={() => {
                    soundVfx.playClick();
                    setScreen({ view: 'island' });
                  }}
                  className="clay-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-500 border-teal-700 text-white text-xs font-extrabold"
                >
                  <Palmtree className="w-3.5 h-3.5" /> 小島
                </button>
              )}

              {modAnalytics && (
                <button
                  type="button"
                  onClick={() => {
                    soundVfx.playClick();
                    setScreen({ view: 'analytics' });
                  }}
                  className="clay-btn relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-500 border-indigo-700 text-white text-xs font-extrabold"
                >
                  <BarChart3 className="w-3.5 h-3.5" /> 巡邏任務
                  {claimablePatrolCount > 0 && (
                    <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-amber-300 text-slate-900 text-[10px] font-extrabold">
                      {claimablePatrolCount}
                    </span>
                  )}
                </button>
              )}

              {modQuestions && (
                <button
                  type="button"
                  onClick={() => {
                    soundVfx.playClick();
                    setScreen({ view: 'wrong_book' });
                  }}
                  className="clay-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500 border-rose-700 text-white text-xs font-extrabold"
                >
                  <BookMarked className="w-3.5 h-3.5" /> 弱點解析 ({wrongCount})
                </button>
              )}
            </div>

            {soundEnabled && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const track =
                      screen.view === 'battle'
                        ? screen.subject === 'demon'
                          ? 'demon'
                          : 'battle'
                        : screen.view === 'island'
                          ? 'island'
                          : screen.view === 'shop' ||
                              screen.view === 'backpack' ||
                              screen.view === 'pets' ||
                              screen.view === 'mounts'
                            ? 'shop'
                            : 'lobby';
                    const next = soundVfx.toggleBgm(track);
                    setBgmOn(next);
                  }}
                  className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl border transition cursor-pointer ${
                    bgmOn && !muted
                      ? 'border-blue-300 bg-blue-50 text-blue-700'
                      : 'border-slate-200 hover:bg-slate-100 text-slate-500'
                  }`}
                  title={bgmOn ? '關閉背景音樂' : '開啟遊戲背景音樂'}
                  aria-label={bgmOn ? '關閉背景音樂' : '開啟遊戲背景音樂'}
                >
                  <Music className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setMuted(soundVfx.toggleMute())}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
                  title={muted ? '開啟音效' : '教室一鍵靜音'}
                  aria-label={muted ? '開啟音效' : '教室一鍵靜音'}
                >
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
              </>
            )}

            <div
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 text-slate-700 text-xs font-medium"
              title={syncMessage || '雲端同步狀態'}
            >
              {syncStatus === 'syncing' && <RefreshCw className="w-3.5 h-3.5 animate-spin text-sky-600" />}
              {syncStatus === 'synced' && <Cloud className="w-3.5 h-3.5 text-emerald-600" />}
              {(syncStatus === 'offline_queued' || syncStatus === 'error') && (
                <CloudOff className="w-3.5 h-3.5 text-amber-600" />
              )}
              <span className="hidden xl:inline">{syncMessage || '已就緒'}</span>
            </div>

            <button
              type="button"
              disabled={refreshing}
              onClick={() => void handleManualRefresh()}
              title="不登出重新從雲端抓取最新資料"
              className="min-h-[40px] inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-extrabold transition cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">{refreshing ? '同步中…' : '重新整理'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setScreen({ view: 'lobby' });
                appStore.logout();
              }}
              className="min-h-[40px] inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 text-xs font-semibold transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" /> <span className="hidden sm:inline">登出</span>
            </button>
          </div>
        </div>
      </header>

      {/* 手動重新整理提示條 */}
      {refreshToast && (
        <div className="max-w-6xl mx-auto px-4 pt-3 print:hidden">
          <div className="rounded-2xl bg-sky-50 border-2 border-sky-200 px-4 py-2 text-xs sm:text-sm font-extrabold text-sky-800 shadow-xs">
            {refreshToast}
          </div>
        </div>
      )}

      {/* 待機即將自動登出預警（滿 14 分鐘時顯示） */}
      {idleWarnSeconds !== null && (
        <div className="max-w-6xl mx-auto px-4 pt-3 print:hidden">
          <div className="rounded-2xl bg-amber-50 border-2 border-amber-300 px-4 py-2.5 text-xs sm:text-sm font-extrabold text-amber-900 flex flex-wrap items-center justify-between gap-2 shadow-xs">
            <span>⏱️ 你已經待機超過 14 分鐘囉！將於 {idleWarnSeconds} 秒後自動安全登出，點擊畫面即可繼續冒險。</span>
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

      {/* 連續遊玩 30 分鐘護眼提醒彈窗 */}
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
              葉芽提醒你：已經專心挑戰 30 分鐘囉！記得先<strong>眺望遠方 20 秒</strong>、眨眨眼睛、伸展一下肩膀並喝口水喔！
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
          onOpenEquipment={() => setScreen({ view: 'equipment' })}
        />
      )}

      {screen.view === 'equipment' && (
        <EquipmentView
          progress={progress}
          onBack={() => setScreen({ view: 'lobby' })}
          onOpenShop={() => setScreen({ view: 'shop' })}
          onOpenAvatar={() => setScreen({ view: 'avatar_studio' })}
        />
      )}

      {screen.view === 'skills' && (
        <SkillClassView progress={progress} onBack={() => setScreen({ view: 'lobby' })} />
      )}

      {screen.view === 'shop' && (
        <ShopView
          progress={progress}
          onBack={() => setScreen({ view: 'lobby' })}
          onOpenBackpack={() => setScreen({ view: 'backpack' })}
        />
      )}

      {screen.view === 'backpack' && (
        <BackpackView
          progress={progress}
          onBack={() => setScreen({ view: 'lobby' })}
          onOpenShop={() => setScreen({ view: 'shop' })}
        />
      )}

      {screen.view === 'pets' && (
        <PetStudioView progress={progress} onBack={() => setScreen({ view: 'lobby' })} />
      )}

      {screen.view === 'mounts' && (
        <MountStableView progress={progress} onBack={() => setScreen({ view: 'lobby' })} />
      )}

      {screen.view === 'island' && (
        <IslandHomeView progress={progress} onBack={() => setScreen({ view: 'lobby' })} />
      )}

      {screen.view === 'analytics' && (
        <LearningAnalyticsView progress={progress} onBack={() => setScreen({ view: 'lobby' })} />
      )}

      {screen.view === 'lobby' && (
        <main className="max-w-6xl mx-auto px-4 py-8 space-y-8">
          <section className="rounded-[26px] p-6 text-white bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 border-2 border-blue-400/50 border-b-4 border-b-indigo-900/60 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-4 w-full sm:w-auto">
              <div className="flex items-end gap-2 shrink-0">
                <div className="w-28 h-32 rounded-2xl bg-white/18 backdrop-blur border-2 border-white/35 flex items-center justify-center p-1 shadow-inner">
                  <AvatarPreview avatar={progress.avatar} equipment={progress.equipment} className="w-24 h-28" />
                </div>
                {modPet && activePet && (
                  <button
                    type="button"
                    onClick={() => setScreen({ view: 'pets' })}
                    title={`出戰寵物：${activePet.nickname} Lv.${activePet.level}`}
                    className="w-16 h-16 rounded-2xl bg-white/18 hover:bg-white/28 border border-white/35 flex items-center justify-center p-1 transition cursor-pointer"
                  >
                    <PetPreview
                      speciesId={activePet.speciesId}
                      outfitId={activePet.outfitId}
                      accessoryId={activePet.accessoryId}
                      className="w-14 h-14"
                    />
                  </button>
                )}
                {modMount && equippedMount && (
                  <button
                    type="button"
                    onClick={() => setScreen({ view: 'mounts' })}
                    title="目前騎乘坐騎（點擊切換）"
                    className="w-16 h-16 rounded-2xl bg-white/18 hover:bg-white/28 border border-white/35 flex items-center justify-center p-1 transition cursor-pointer"
                  >
                    <MountPreview mountId={equippedMount.mountId} className="w-14 h-12" />
                  </button>
                )}
              </div>
              <div className="space-y-2.5 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-display font-extrabold bg-emerald-400/25 border border-emerald-300/50 text-emerald-100 px-3 py-0.5 rounded-full">
                    {scholarTitle.title}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-display font-extrabold bg-white/20 border border-white/30 px-3 py-0.5 rounded-full">
                    Lv.{progress.level} {currentClassInfo.name}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-display font-extrabold bg-amber-400 text-slate-900 px-3 py-0.5 rounded-full shadow-xs">
                    <Sparkles className="w-3.5 h-3.5" /> 戰力 CP {combatStats.combatPower}
                  </span>
                </div>
                <h2 className="font-display text-2xl font-extrabold tracking-tight">
                  守望者・{user.displayName} 的冒險營地
                </h2>
                <div className="max-w-xs">
                  <div className="flex justify-between text-[11px] font-bold text-blue-100 mb-1">
                    <span>智慧共鳴（{scholarTitle.nextHint}）</span>
                    <span>
                      {progress.exp} / {progress.level * 100}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-900/30 overflow-hidden border border-white/20">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-300 to-pink-400 transition-all duration-300"
                      style={{ width: `${Math.min(100, Math.round((progress.exp / (progress.level * 100)) * 100))}%` }}
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 text-xs font-bold">
                  <span className="inline-flex items-center gap-1 bg-white/15 border border-white/20 px-2.5 py-1 rounded-xl">
                    <Swords className="w-3.5 h-3.5 text-rose-200" /> 攻擊 {combatStats.attack}
                  </span>
                  <span className="inline-flex items-center gap-1 bg-white/15 border border-white/20 px-2.5 py-1 rounded-xl">
                    <Shield className="w-3.5 h-3.5 text-sky-200" /> 防禦 {combatStats.defense}
                  </span>
                  <span className="inline-flex items-center gap-1 bg-white/15 border border-white/20 px-2.5 py-1 rounded-xl">
                    <Clover className="w-3.5 h-3.5 text-emerald-200" /> 幸運 {combatStats.luck}（掉寶 {combatStats.dropChancePct}%）
                  </span>
                </div>
              </div>
            </div>

            {(modAvatar || modShop) && (
              <div className="flex flex-wrap sm:flex-col gap-2 shrink-0 w-full sm:w-auto">
                {modAvatar && (
                  <>
                    <button
                      type="button"
                      onClick={() => setScreen({ view: 'avatar_studio' })}
                      className="clay-btn flex-1 sm:flex-none px-5 py-2 rounded-2xl bg-amber-400 border-amber-600 text-slate-900 font-extrabold text-xs sm:text-sm shadow-md inline-flex items-center justify-center gap-2"
                    >
                      <Palette className="w-4 h-4" /> 主角捏臉造型
                    </button>
                    <button
                      type="button"
                      onClick={() => setScreen({ view: 'equipment' })}
                      className="clay-btn flex-1 sm:flex-none px-5 py-2 rounded-2xl bg-sky-400 border-sky-600 text-slate-900 font-extrabold text-xs sm:text-sm shadow-md inline-flex items-center justify-center gap-2"
                    >
                      <Shield className="w-4 h-4" /> 穿戴裝備＆轉職
                    </button>
                  </>
                )}
                {modShop && (
                  <button
                    type="button"
                    onClick={() => setScreen({ view: 'shop' })}
                    className="clay-btn flex-1 sm:flex-none px-5 py-2 rounded-2xl bg-pink-500 border-pink-700 text-white font-extrabold text-xs sm:text-sm shadow-md inline-flex items-center justify-center gap-2"
                  >
                    <ShoppingBag className="w-4 h-4" /> 購買強化裝備
                  </button>
                )}
              </div>
            )}
          </section>

          {/* 遺忘之霧與真理之樹：引路人葉芽 + 守望者小隊進度 & 大陸傳說檔案 */}
          <section className="grid lg:grid-cols-3 gap-4 items-stretch">
            <div className="lg:col-span-2 flex items-center">
              <LeafyNpcBubble
                line={lobbyLeafy}
                onNextLine={() => {
                  soundVfx.playClick();
                  const events = ['first_meet', 'replay_patrol', 'combo_3'] as const;
                  const picked = events[Math.floor(Math.random() * events.length)];
                  setLobbyLeafy(getNpcLine(picked));
                }}
              />
            </div>

            <div className="clay-card p-4 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-extrabold">
                  <span className="text-emerald-700">
                    {classTree
                      ? `全班真理之樹（${classTree.activeGuardians} 位守望者）`
                      : '真理之樹・淨化光能'}
                  </span>
                  <span className="font-display text-blue-700">
                    {classTree ? classTree.percent : truthTree.percent}%
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-teal-400 to-blue-500 transition-all duration-500"
                    style={{ width: `${classTree ? classTree.percent : truthTree.percent}%` }}
                  />
                </div>
                <p className="text-[11px] font-bold text-slate-600">
                  {classTree
                    ? `全班合力淨化 ${classTree.totalFloorsCleared}/${classTree.targetClassFloors} 關（你貢獻了 ${truthTree.clearedTotal} 關）`
                    : `目前章節：${currentChapterObj.name}（${truthTree.clearedTotal}/${truthTree.targetTotal} 關）`}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    soundVfx.playClick();
                    setShowLoreArchive(true);
                  }}
                  className="clay-btn py-2 rounded-xl bg-emerald-500 border-emerald-700 text-white text-[11px] font-extrabold"
                >
                  傳說檔案 ({unlockedLoreCount}/{CONTINENT_LORE_CARDS.length})
                </button>
                {modAnalytics && (
                  <button
                    type="button"
                    onClick={() => {
                      soundVfx.playClick();
                      setScreen({ view: 'analytics' });
                    }}
                    className="clay-btn py-2 rounded-xl bg-indigo-500 border-indigo-700 text-white text-[11px] font-extrabold"
                  >
                    巡邏任務{claimablePatrolCount > 0 ? ` (${claimablePatrolCount})` : ''}
                  </button>
                )}
              </div>
            </div>
          </section>

          {modBattle ? (
            <section>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h2 className="font-display text-lg font-extrabold text-slate-800">
                  啟蒙大陸・三大知識領域（點選展開守護者巡邏）
                </h2>
                <span className="text-xs text-slate-500">涵蓋是非題・選擇題・簡答題｜觸發迷霧反噬自動收錄「弱點解析」</span>
              </div>
            <div className="grid md:grid-cols-3 gap-5">
              {SUBJECT_CARDS.map((card) => {
                const Icon = card.icon;
                const rawFloor = progress.floors?.[card.id] ?? 1;
                const battleFloor = Math.min(MAX_SUBJECT_FLOOR, rawFloor);
                const stage = getChallengeStageInfo(Math.max(0, rawFloor - 1));
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => setScreen({ view: 'battle', subject: card.id, isReviewMode: false })}
                    className={`clay-btn text-left rounded-[24px] p-6 text-white bg-gradient-to-br ${card.color} border-black/20 shadow-lg hover:shadow-xl hover:-translate-y-1 flex flex-col justify-between min-h-52`}
                  >
                    <div className="flex items-start justify-between w-full">
                      <div className="w-12 h-12 rounded-2xl bg-white/22 backdrop-blur border border-white/30 flex items-center justify-center shadow-inner">
                        <Icon className="w-6 h-6" />
                      </div>
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        <span className="font-display text-xs font-extrabold bg-amber-300 text-slate-900 px-3 py-1 rounded-full shadow-xs">
                          {stage.isMaxCleared ? `重刷第 ${MAX_SUBJECT_FLOOR} 層` : `第 ${battleFloor} 層`}
                        </span>
                        <span className="text-xs font-bold bg-black/15 border border-white/20 px-2.5 py-1 rounded-full">
                          徽章 {progress.badges[card.id]}
                        </span>
                      </div>
                    </div>
                    <div className="mt-4">
                      <h3 className="font-display text-xl font-extrabold">{card.title}</h3>
                      <p className="text-xs text-white/90 mt-1 leading-relaxed">{card.desc}</p>
                    </div>
                    <div className="mt-4 w-full space-y-2.5">
                      <div>
                        <div className="flex justify-between text-[11px] font-bold text-white/90 mb-1">
                          <span>{stage.isMaxCleared ? '進階挑戰完勝（頂層重刷）' : `${stage.stageName}進度`}</span>
                          <span>
                            {stage.displayCleared} / {stage.stageTarget} 關
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-black/20 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-amber-300 transition-all duration-300"
                            style={{ width: `${stage.pct}%` }}
                          />
                        </div>
                      </div>
                      <div className="inline-flex items-center gap-1.5 text-xs font-extrabold bg-white text-slate-900 px-3.5 py-1.5 rounded-xl w-fit shadow-xs">
                        <Swords className="w-3.5 h-3.5 text-blue-600" /> 立即進入回合戰鬥
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
            {/* 魔界終極隱藏副本（國語、數學、社會全過 15 關解鎖） */}
            <div className="mt-5">
              {demonUnlocked ? (
                <button
                  type="button"
                  onClick={() => setScreen({ view: 'battle', subject: 'demon', isReviewMode: false })}
                  className="clay-btn demon-gate-active w-full text-left rounded-[24px] p-6 text-white bg-gradient-to-r from-slate-900 via-purple-900 to-rose-900 border-2 border-amber-400 border-b-4 border-b-amber-600 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 font-display text-xs font-extrabold bg-amber-400 text-slate-900 px-3 py-0.5 rounded-full">
                        <Flame className="w-3.5 h-3.5" /> 魔界・第 {progress.floors?.demon ?? 1} 層
                      </span>
                      <span className="text-xs font-bold bg-pink-500/40 border border-pink-400/60 px-2.5 py-0.5 rounded-full">
                        全七階＆全職業裝備皆有機會掉落
                      </span>
                    </div>
                    <h3 className="font-display text-xl font-extrabold flex items-center gap-2">
                      <Flame className="w-5 h-5 text-amber-400" /> 終極挑戰：魔界・混沌深淵魔王
                    </h3>
                    <p className="text-xs text-purple-200">
                      隨機混合國語、數學、社會三科題目！打倒魔王並答滿 8 題，即有機會掉落全七階（一般～永恆）與四大職業所有裝備！
                    </p>
                  </div>
                  <span className="shrink-0 px-5 py-3 rounded-2xl bg-amber-400 text-slate-900 font-extrabold text-sm inline-flex items-center gap-1.5 shadow-md">
                    <Swords className="w-4 h-4" /> 踏入魔界挑戰
                  </span>
                </button>
              ) : (
                <div className="w-full rounded-[24px] p-5 bg-slate-900/95 text-slate-300 border-2 border-slate-700 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-300">
                      <Lock className="w-3.5 h-3.5" /> 隱藏終極副本：魔界（尚未解鎖）
                    </div>
                    <p className="text-xs text-slate-400">
                      國語、數學、社會三個領域全部通過第 {DEMON_REALM_REQUIRED_CLEAR_FLOOR} 關後開啟！魔界為三科隨機混戰，並以中機率掉落【神話／永恆】裝備。
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs font-bold shrink-0">
                    <span className="px-3 py-1 rounded-xl bg-slate-800 border border-slate-700">
                      國語 {Math.min(15, (progress.floors?.mandarin ?? 1) - 1)}/15
                    </span>
                    <span className="px-3 py-1 rounded-xl bg-slate-800 border border-slate-700">
                      數學 {Math.min(15, (progress.floors?.math ?? 1) - 1)}/15
                    </span>
                    <span className="px-3 py-1 rounded-xl bg-slate-800 border border-slate-700">
                      社會 {Math.min(15, (progress.floors?.social ?? 1) - 1)}/15
                    </span>
                  </div>
                </div>
              )}
            </div>
            </section>
          ) : (
            <section className="clay-card p-6 text-center text-sm font-bold text-slate-600">
              老師目前已暫時關閉「回合制答題戰鬥」模組，請先進行其他已開放的冒險活動！
            </section>
          )}

          <section>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <History className="w-5 h-5 text-blue-600" />
                <h2 className="font-display text-lg font-extrabold text-slate-800">
                  最新更新公告（{CURRENT_APP_VERSION}）
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundVfx.playClick();
                  setShowChangelog(true);
                }}
                className="text-xs font-extrabold text-blue-600 hover:text-blue-800 cursor-pointer"
              >
                查看全部版本紀錄 ▸
              </button>
            </div>
            <div className="clay-card p-4">
              <ul className="space-y-2">
                {CHANGELOG_ENTRIES[0].items.map((item, idx) => (
                  <li key={idx} className="flex items-center gap-2 text-sm font-bold text-slate-800">
                    <span className="shrink-0 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                      {item.category}
                    </span>
                    <span>{item.title}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </main>
      )}
      {/* 手機與直向平板專屬底部拇指導覽列（戰鬥時自動隱藏以釋放答題空間） */}
      {screen.view !== 'battle' && (
        <nav
          aria-label="行動裝置主導覽"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t-2 border-blue-100 shadow-[0_-6px_20px_rgba(15,23,42,0.08)] safe-bottom-nav print:hidden"
        >
          <div className="max-w-xl mx-auto flex items-center justify-around gap-0.5 px-1 pt-1.5">
            {[
              { id: 'lobby' as const, label: '大廳', icon: Home, badge: 0, enabled: true },
              { id: 'skills' as const, label: '技能', icon: Zap, badge: canAdvanceClass ? 1 : availableSkillPts, enabled: modSkills },
              { id: 'equipment' as const, label: '裝備', icon: Shield, badge: 0, enabled: modAvatar },
              { id: 'shop' as const, label: '商店', icon: ShoppingBag, badge: 0, enabled: modShop },
              { id: 'backpack' as const, label: '背包', icon: Backpack, badge: 0, enabled: modShop },
              { id: 'pets' as const, label: '寵物', icon: PawPrint, badge: 0, enabled: modPet },
              { id: 'mounts' as const, label: '坐騎', icon: Compass, badge: 0, enabled: modMount },
              { id: 'island' as const, label: '小島', icon: Palmtree, badge: 0, enabled: modIsland },
            ]
              .filter((item) => item.enabled)
              .map((item) => {
                const Icon = item.icon;
                const active = screen.view === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      soundVfx.playClick();
                      setScreen({ view: item.id });
                    }}
                    className={`relative flex-1 min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-extrabold transition cursor-pointer ${
                      active
                        ? 'bg-blue-50 text-blue-700'
                        : 'text-slate-500 hover:bg-slate-50'
                    }`}
                  >
                  <Icon className={`w-4 h-4 ${active ? 'text-blue-600' : 'text-slate-500'}`} />
                  <span>{item.label}</span>
                  {item.badge > 0 && (
                    <span className="absolute top-1 right-2 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {showLoreArchive && (
        <LoreArchiveModal progress={progress} onClose={() => setShowLoreArchive(false)} />
      )}
      {showChangelog && (
        <ChangelogModal audience="student" onClose={() => setShowChangelog(false)} />
      )}
    </div>
  );
}
