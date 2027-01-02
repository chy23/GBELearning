import { useCallback, useEffect, useRef, useState } from 'react';
import { migrateProgress } from '@core/types';
import type { BattleMode, PlayerProgress, UserProfile } from '@core/types';
import { repository } from '@core/repository';
import type { ClassTruthTreeStatus, WorldBossState } from '@core/repository';
import { useAppStore } from '@core/store/useAppStore';
import { appStore, TEACHER_PREVIEW_STORAGE_KEY } from '@core/store';
import { getExpRequiredForLevel } from '@core/levelCurve';
import { AuthGate, IdentityConfirmModal, SessionSafetyGuard } from '@modules/auth-account';
import { AvatarPreview, AvatarStudio, EquipmentView } from '@modules/avatar';
import {
  canChooseClassAdvancement,
  getAvailableSkillPoints,
  SkillClassView,
} from '@modules/skills';
import { BattleView, getChallengeStageInfo, MAX_SUBJECT_FLOOR } from '@modules/battle';
import type { RaidBattleContext } from '@modules/battle/ui/BattleView';
import { SquadHubView } from '@modules/coop-squad';
import type { Squad, TradeOffer } from '@modules/coop-squad';
import { CharacterProfileView } from '@modules/character-profile';
import { HonorBoardView } from '@modules/honor-board';
import { getWorldBossScheduleStatus, WorldBossView } from '@modules/world-boss';
import { eventBus } from '@core/event-bus';
import {
  BackpackView,
  computeCombatStats,
  DEMON_REALM_REQUIRED_CLEAR_FLOOR,
  isDemonRealmUnlocked,
  isNovicePlayer,
  ShopView,
} from '@modules/economy-shop';
import { HERO_CLASSES } from '@data/catalogs/equipmentCatalog';
import { getActivePet, PetPreview, PetStudioView } from '@modules/pet';
import { getEquippedMount, MountPreview, MountStableView } from '@modules/mount';
import { getGrowthState, getPetEvolutionStage } from '@modules/growth-synergy';
import { IslandHomeView } from '@modules/island';
import { getDailyPatrolQuests, LearningAnalyticsView } from '@modules/learning-analytics';
import {
  computeTruthTreeProgress,
  CONTINENT_LORE_CARDS,
  getCurrentStoryChapter,
  getNpcLine,
  getScholarTitle,
  getStoryChapters,
  LeafyNpcBubble,
  LoreArchiveModal,
} from '@modules/narrative';
import type { LeafyDialogueLine } from '@modules/narrative';
import { CHANGELOG_ENTRIES, ChangelogModal, CURRENT_APP_VERSION } from '@modules/changelog';
import { WrongBookView } from '@modules/question-bank';
import {
  parseQuestionScope,
  QUESTION_SCOPE_KEY,
  saveLocalQuestionScope,
} from '@modules/question-bank-manager';
import {
  getStoryPackById,
  getProgressiveUnlockState,
  getStoryWorldRuntime,
  loadLocalStoryConfig,
  parseStoryConfig,
  saveLocalStoryConfig,
  STORY_CONFIG_KEY,
} from '@modules/story-theme';
import type { StoryConfigState } from '@modules/story-theme';
import { soundVfx } from '@modules/sound-vfx';
import {
  isModuleEnabled,
  isSubFeatureEnabled,
  loadLocalModuleToggles,
  parseModuleToggles,
  saveLocalModuleToggles,
} from '@modules/index';
import type { ModuleId, ModuleToggleMap } from '@modules/index';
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
  Users,
  Trophy,
  IdCard,
} from 'lucide-react';

type ActiveScreen =
  | { view: 'lobby' }
  | { view: 'profile' }
  | { view: 'battle'; subject: BattleMode; isReviewMode: boolean; raidContext?: RaidBattleContext | null; returnTo?: 'lobby' | 'squad' | 'world_boss' }
  | { view: 'wrong_book' }
  | { view: 'avatar_studio' }
  | { view: 'equipment' }
  | { view: 'skills' }
  | { view: 'shop' }
  | { view: 'backpack' }
  | { view: 'pets' }
  | { view: 'mounts' }
  | { view: 'island' }
  | { view: 'analytics' }
  | { view: 'squad' }
  | { view: 'honor_board' }
  | { view: 'world_boss' };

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
  const [lastBattleScreen, setLastBattleScreen] = useState<Extract<ActiveScreen, { view: 'battle' }> | null>(null);
  const [muted, setMuted] = useState(() => soundVfx.isMuted());

  useEffect(() => {
    if (screen.view === 'battle') {
      setLastBattleScreen(screen);
    }
  }, [screen]);

  // 世界王打完結算或領獎後，大廳的週末世界王血條卡片自動即時同步最新血量
  useEffect(() => {
    return eventBus.on('world_boss:updated', ({ boss: nextBoss }) => {
      setLobbyWorldBoss(nextBoss);
    });
  }, []);
  const [bgmOn, setBgmOn] = useState(() => soundVfx.isBgmEnabled());
  const [showLoreArchive, setShowLoreArchive] = useState(false);
  const [showChangelog, setShowChangelog] = useState(false);
  const [lobbyLeafy, setLobbyLeafy] = useState<LeafyDialogueLine>(() => getNpcLine('first_meet'));
  const [classTree, setClassTree] = useState<ClassTruthTreeStatus | null>(null);
  const [moduleToggles, setModuleToggles] = useState<ModuleToggleMap>(() => loadLocalModuleToggles());
  const [storyConfig, setStoryConfig] = useState<StoryConfigState>(() => loadLocalStoryConfig());
  const [refreshing, setRefreshing] = useState(false);
  const [refreshToast, setRefreshToast] = useState('');
  const [worldBossForceOpen, setWorldBossForceOpen] = useState(false);
  const [progressiveUnlockTruthTree, setProgressiveUnlockTruthTree] = useState(false);
  const [lobbyWorldBoss, setLobbyWorldBoss] = useState<WorldBossState | null>(null);
  const [lobbyWorldBossOpen, setLobbyWorldBossOpen] = useState(false);
  const [lobbySquad, setLobbySquad] = useState<Squad | null>(null);
  const [lobbyOpenTrades, setLobbyOpenTrades] = useState(0);
  const lastLobbySyncRef = useRef<{ token: string; at: number }>({ token: '', at: 0 });

  const handleForceLogout = useCallback(() => {
    setScreen({ view: 'lobby' });
    appStore.logout();
  }, []);

  // 偵測到伺服器端工作階段被老師強制登出或過期時，立即提示並返回登入頁
  useEffect(() => {
    return eventBus.on('auth:session_expired', ({ message }) => {
      if (appStore.getState().isTeacherPreview || !appStore.getState().user) return;
      window.alert(message || '登入憑證已失效，請重新登入！');
      setScreen({ view: 'lobby' });
      appStore.logout();
    });
  }, []);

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
      if (settings[STORY_CONFIG_KEY]) {
        const parsedStory = parseStoryConfig(settings[STORY_CONFIG_KEY]);
        setStoryConfig(parsedStory);
        saveLocalStoryConfig(parsedStory);
      }
      if (settings[QUESTION_SCOPE_KEY]) {
        saveLocalQuestionScope(parseQuestionScope(settings[QUESTION_SCOPE_KEY]));
      }
      setRefreshToast(ok ? '✅ 已重新整理最新進度與班級資料！' : '⚠️ 重新整理失敗，請稍後再試');
      window.setTimeout(() => setRefreshToast(''), 3000);
    } finally {
      setRefreshing(false);
    }
  }, [token, refreshing]);

  useEffect(() => {
    if (!token || screen.view !== 'lobby') return;
    const now = Date.now();
    if (lastLobbySyncRef.current.token === token && now - lastLobbySyncRef.current.at < 10_000) {
      return;
    }
    lastLobbySyncRef.current = { token, at: now };
    let active = true;
    void Promise.all([
      repository.fetchClassTruthTree(token),
      repository.getAppSettings(token),
      repository.fetchMySquad(token).catch(() => null),
      repository.fetchWorldBoss(token).catch(() => null),
    ]).then(([status, settings, squadRes, wbRes]) => {
      if (!active) return;
      if (status) setClassTree(status);
      if (squadRes?.ok) {
        setLobbySquad(squadRes.squad ?? null);
        const openCount = (squadRes.tradeOffers ?? []).filter((t: TradeOffer) => t.status === 'open').length;
        setLobbyOpenTrades(openCount);
      }
      if (wbRes?.ok) {
        setLobbyWorldBoss(wbRes.boss ?? null);
        setLobbyWorldBossOpen(Boolean(wbRes.isOpen || wbRes.forceOpen));
      }
      if (settings.module_toggles_json) {
        const parsed = parseModuleToggles(settings.module_toggles_json);
        setModuleToggles(parsed);
        saveLocalModuleToggles(parsed);
      }
      if (settings[STORY_CONFIG_KEY]) {
        const parsedStory = parseStoryConfig(settings[STORY_CONFIG_KEY]);
        setStoryConfig(parsedStory);
        saveLocalStoryConfig(parsedStory);
      }
      if (settings[QUESTION_SCOPE_KEY]) {
        saveLocalQuestionScope(parseQuestionScope(settings[QUESTION_SCOPE_KEY]));
      }
      setWorldBossForceOpen(settings.world_boss_force_open === '1');
      setProgressiveUnlockTruthTree(settings.progressive_unlock_truth_tree === '1');
    });
    return () => {
      active = false;
    };
  }, [token, screen.view]);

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
      soundVfx.startBgm(screen.raidContext ? 'raid' : screen.subject === 'demon' ? 'demon' : 'battle');
    } else if (screen.view === 'squad' || screen.view === 'world_boss') {
      soundVfx.startBgm('raid');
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
    const viewModuleMap: Partial<Record<ActiveScreen['view'], ModuleId>> = {
      battle: 'battle',
      wrong_book: 'question-bank',
      avatar_studio: 'avatar',
      equipment: 'equipment',
      skills: 'skills',
      shop: 'shop',
      backpack: 'backpack',
      pets: 'pet',
      mounts: 'mount',
      island: 'island',
      analytics: 'learning-analytics',
      squad: 'coop-squad',
      honor_board: 'honor-board',
      world_boss: 'coop-squad',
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

  // 當教師切換故事模組時，即時切換大廳引路人 NPC 開場台詞（必須在 early return 之前呼叫 Hook）
  useEffect(() => {
    setLobbyLeafy(getNpcLine('first_meet', storyConfig.activeStoryId));
  }, [storyConfig.activeStoryId]);

  if (!user || !token || !progress) {
    return <AuthGate portal="student" />;
  }

  const wrongCount = Object.keys(progress.wrongBook).length;
  const progUnlock = getProgressiveUnlockState(
    progress,
    storyConfig.activeStoryId,
    progressiveUnlockTruthTree,
  );
  const canUseMod = (id: ModuleId) => isModuleEnabled(moduleToggles, id) && !progUnlock.lockedModules.has(id);
  const modBattle = isModuleEnabled(moduleToggles, 'battle');
  const modQuestions = isModuleEnabled(moduleToggles, 'question-bank');
  const modAvatar = canUseMod('avatar');
  const modProfile = canUseMod('character-profile');
  const modEquipment = canUseMod('equipment');
  const modSkills = canUseMod('skills');
  const modPet = canUseMod('pet');
  const modMount = canUseMod('mount');
  const modShop = canUseMod('shop');
  const modBackpack = canUseMod('backpack');
  const modIsland = canUseMod('island');
  const modAnalytics = canUseMod('learning-analytics');
  const modCoopSquad = canUseMod('coop-squad');
  const modHonorBoard = canUseMod('honor-board');
  const modWorldBoss = modCoopSquad && isSubFeatureEnabled(moduleToggles, 'coop-squad.world_boss');
  const modDemonRealm = isSubFeatureEnabled(moduleToggles, 'battle.demon_realm');
  const modBgm = isSubFeatureEnabled(moduleToggles, 'sound-vfx.bgm');
  const modSfx = isSubFeatureEnabled(moduleToggles, 'sound-vfx.sfx');
  const modSessionSafety = isModuleEnabled(moduleToggles, 'session-safety');
  const worldBossSched = getWorldBossScheduleStatus(Date.now(), worldBossForceOpen);
  const combatStats = computeCombatStats(progress);
  const demonUnlocked = isDemonRealmUnlocked(progress);

  const activeWorld = getStoryWorldRuntime(storyConfig.activeStoryId);
  const novice = isNovicePlayer(progress);
  const currentClassInfo = HERO_CLASSES[progress.heroClass ?? 'swordsman'];
  const activeClassLabel = novice
    ? { name: '見習新手', tagline: 'Lv.10 解鎖四大職業轉職' }
    : (activeWorld.classLabels[progress.heroClass ?? 'swordsman'] ?? currentClassInfo);
  const activePet = getActivePet(progress);
  const equippedMount = getEquippedMount(progress);
  const scholarTitle = getScholarTitle(progress.level, storyConfig.activeStoryId);
  const truthTree = computeTruthTreeProgress(progress);
  const storyChapters = getStoryChapters(storyConfig.activeStoryId);
  const currentChapterObj = storyChapters[getCurrentStoryChapter(progress) - 1] ?? storyChapters[0];
  const unlockedLoreCount = CONTINENT_LORE_CARDS.filter((c) => c.isUnlocked(progress)).length;
  const claimablePatrolCount = getDailyPatrolQuests(progress).filter((q) => q.completed && !q.claimed).length;
  const availableSkillPts = getAvailableSkillPoints(progress);
  const canAdvanceClass = canChooseClassAdvancement(progress);

  return (
    <div className={`min-h-screen student-bg ${screen.view !== 'battle' ? 'pb-24 lg:pb-0' : ''}`}>
      {import.meta.env.VITE_APP_CHANNEL === 'beta' && (
        <div className="bg-gradient-to-r from-amber-500 to-orange-500 text-white text-center px-3 py-1 text-[11px] font-extrabold tracking-wide print:hidden">
          🧪 BETA 測試版（搶先體驗新故事與新功能・正式上課請使用正式版網址）
        </div>
      )}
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
        <div className="max-w-6xl mx-auto px-3 sm:px-4 py-2.5 sm:py-3 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 text-left min-w-0">
            <button
              type="button"
              onClick={() => setScreen({ view: 'lobby' })}
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 border-b-4 border-blue-800 text-white flex items-center justify-center shadow-sm hover:scale-105 transition cursor-pointer shrink-0"
              aria-label="回到冒險大廳"
            >
              <Sparkles className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => setScreen({ view: 'lobby' })}
                  className="font-display text-base sm:text-lg font-extrabold text-slate-900 tracking-tight hover:text-blue-700 transition cursor-pointer whitespace-nowrap"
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
                  className="font-mono text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-blue-100 hover:bg-blue-200 text-blue-700 border border-blue-200 transition cursor-pointer whitespace-nowrap shrink-0"
                >
                  {CURRENT_APP_VERSION}
                </button>
                <span
                  className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-extrabold px-2 sm:px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200 max-w-full whitespace-nowrap"
                  title={`目前故事模組：${getStoryPackById(storyConfig.activeStoryId).name}（${storyConfig.continueProgress ? '延續紀錄' : '獨立新紀錄'}）`}
                >
                  📖 {getStoryPackById(storyConfig.activeStoryId).name}
                  <span className="hidden sm:inline text-[10px] font-bold text-indigo-600">
                    ・{storyConfig.continueProgress ? '延續紀錄' : '獨立新紀錄'}
                  </span>
                </span>
              </div>
              <p className="text-xs font-semibold text-slate-500 truncate">
                {user.displayName}
                {user.seatNo ? `（${user.seatNo} 號）` : ''}・{scholarTitle.title} Lv.{progress.level}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <div
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-amber-100 border-2 border-amber-300 text-amber-900 text-xs sm:text-sm font-display font-extrabold shadow-xs whitespace-nowrap shrink-0"
              title={`${activeWorld.terms.currencyName}（${activeWorld.terms.currencyUnit}）`}
            >
              <Coins className="w-4 h-4 text-amber-600 shrink-0" />
              {progress.coins}
              {activeWorld.id === 'job_life_island' ? ` ${activeWorld.terms.currencyUnit}` : ''}
            </div>

            {soundEnabled && (
              <>
                {modBgm && (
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
                  className={`w-9 h-9 flex items-center justify-center rounded-xl border transition cursor-pointer shrink-0 ${
                    bgmOn && !muted
                      ? 'border-blue-300 bg-blue-50 text-blue-700'
                      : 'border-slate-200 hover:bg-slate-100 text-slate-500'
                  }`}
                  title={bgmOn ? '關閉背景音樂' : '開啟遊戲背景音樂'}
                  aria-label={bgmOn ? '關閉背景音樂' : '開啟遊戲背景音樂'}
                >
                  <Music className="w-4 h-4" />
                </button>
                )}

                {modSfx && (
                <button
                  type="button"
                  onClick={() => setMuted(soundVfx.toggleMute())}
                  className="w-9 h-9 flex items-center justify-center rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer shrink-0"
                  title={muted ? '開啟音效' : '教室一鍵靜音'}
                  aria-label={muted ? '開啟音效' : '教室一鍵靜音'}
                >
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
                )}
              </>
            )}

            <div
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-slate-100 text-slate-700 text-xs font-medium whitespace-nowrap shrink-0"
              title={syncMessage || '雲端同步狀態'}
            >
              {syncStatus === 'syncing' && <RefreshCw className="w-3.5 h-3.5 animate-spin text-sky-600 shrink-0" />}
              {syncStatus === 'synced' && <Cloud className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
              {(syncStatus === 'offline_queued' || syncStatus === 'error') && (
                <CloudOff className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              )}
              <span className="hidden xl:inline">{syncMessage || '已就緒'}</span>
            </div>

            <button
              type="button"
              disabled={refreshing}
              onClick={() => void handleManualRefresh()}
              title="不登出重新從雲端抓取最新資料"
              className="h-9 inline-flex items-center gap-1 px-2.5 sm:px-3 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-extrabold transition cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">{refreshing ? '同步中…' : '重新整理'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setScreen({ view: 'lobby' });
                appStore.logout();
              }}
              className="h-9 inline-flex items-center gap-1 px-2.5 sm:px-3 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" /> <span className="hidden sm:inline">登出</span>
            </button>
          </div>
        </div>

        {/* 桌機／橫向平板專屬：統一高度、單行不換字之整齊功能導覽列 */}
        <div className="hidden lg:block border-t border-blue-100/80 bg-white/75">
          <div className="max-w-6xl mx-auto px-4 py-2 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                soundVfx.playClick();
                setScreen({ view: 'lobby' });
              }}
              className={`clay-btn h-9 px-3 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 rounded-xl text-xs font-extrabold ${
                screen.view === 'lobby'
                  ? 'bg-sky-600 border-sky-800 text-white ring-2 ring-sky-300'
                  : 'bg-sky-500 border-sky-700 text-white'
              }`}
            >
              <Home className="w-3.5 h-3.5 shrink-0" /> {screen.view === 'lobby' ? '冒險大廳' : '回到大廳'}
            </button>
            {modBattle && (
              <button
                type="button"
                onClick={() => {
                  soundVfx.playClick();
                  if (screen.view === 'battle') return;
                  if (lastBattleScreen) {
                    setScreen(lastBattleScreen);
                  } else {
                    setScreen({ view: 'lobby' });
                    window.setTimeout(() => {
                      document.getElementById('lobby-battle-stages')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }, 80);
                  }
                }}
                className={`clay-btn h-9 px-3 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 rounded-xl text-xs font-extrabold ${
                  screen.view === 'battle'
                    ? 'bg-rose-600 border-rose-800 text-white ring-2 ring-rose-300'
                    : 'bg-gradient-to-r from-rose-500 to-orange-500 border-rose-700 text-white'
                }`}
              >
                <Swords className="w-3.5 h-3.5 shrink-0" />{' '}
                {screen.view === 'battle' ? '戰鬥中' : lastBattleScreen ? '回到戰鬥' : '前往戰鬥'}
              </button>
            )}
            {modProfile && (
              <button
                type="button"
                onClick={() => {
                  soundVfx.playClick();
                  setScreen({ view: 'profile' });
                }}
                className="clay-btn h-9 px-3 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-slate-700 border-slate-900 text-white text-xs font-extrabold"
              >
                <IdCard className="w-3.5 h-3.5 shrink-0" /> 角色檔案
              </button>
            )}
            {modShop && (
              <button
                type="button"
                onClick={() => {
                  soundVfx.playClick();
                  setScreen({ view: 'shop' });
                }}
                className="clay-btn h-9 px-3 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 border-blue-800 text-white text-xs font-extrabold"
              >
                <ShoppingBag className="w-3.5 h-3.5 shrink-0" /> 商店
              </button>
            )}
            {modBackpack && (
              <button
                type="button"
                onClick={() => {
                  soundVfx.playClick();
                  setScreen({ view: 'backpack' });
                }}
                className="clay-btn h-9 px-3 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-violet-600 border-violet-800 text-white text-xs font-extrabold"
              >
                <Backpack className="w-3.5 h-3.5 shrink-0" /> 背包
              </button>
            )}
            {modAvatar && (
              <button
                type="button"
                onClick={() => {
                  soundVfx.playClick();
                  setScreen({ view: 'avatar_studio' });
                }}
                className="clay-btn h-9 px-3 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-amber-400 border-amber-600 text-slate-900 text-xs font-extrabold"
              >
                <Palette className="w-3.5 h-3.5 shrink-0" /> 換裝
              </button>
            )}
            {modEquipment && (
              <button
                type="button"
                onClick={() => {
                  soundVfx.playClick();
                  setScreen({ view: 'equipment' });
                }}
                className="clay-btn h-9 px-3 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-sky-500 border-sky-700 text-white text-xs font-extrabold"
              >
                <Shield className="w-3.5 h-3.5 shrink-0" /> 裝備
              </button>
            )}
            {modSkills && (
              <button
                type="button"
                onClick={() => {
                  soundVfx.playClick();
                  setScreen({ view: 'skills' });
                }}
                className="clay-btn h-9 px-3 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 border-indigo-800 text-white text-xs font-extrabold"
              >
                <Zap className="w-3.5 h-3.5 shrink-0" /> 技能
                {(canAdvanceClass || availableSkillPts > 0) && (
                  <span className="px-1.5 py-0.2 rounded-full bg-amber-300 text-slate-900 text-[10px] font-black">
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
                className="clay-btn h-9 px-3 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-pink-500 border-pink-700 text-white text-xs font-extrabold"
              >
                <PawPrint className="w-3.5 h-3.5 shrink-0" /> 寵物
              </button>
            )}
            {modMount && (
              <button
                type="button"
                onClick={() => {
                  soundVfx.playClick();
                  setScreen({ view: 'mounts' });
                }}
                className="clay-btn h-9 px-3 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 border-emerald-700 text-white text-xs font-extrabold"
              >
                <Compass className="w-3.5 h-3.5 shrink-0" /> 坐騎
              </button>
            )}
            {modIsland && (
              <button
                type="button"
                onClick={() => {
                  soundVfx.playClick();
                  setScreen({ view: 'island' });
                }}
                className="clay-btn h-9 px-3 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-teal-500 border-teal-700 text-white text-xs font-extrabold"
              >
                <Palmtree className="w-3.5 h-3.5 shrink-0" /> 小島
              </button>
            )}
            {modCoopSquad && (
              <button
                type="button"
                onClick={() => {
                  soundVfx.playClick();
                  setScreen({ view: 'squad' });
                }}
                className="clay-btn h-9 px-3 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-rose-500 border-rose-700 text-white text-xs font-extrabold"
              >
                <Users className="w-3.5 h-3.5 shrink-0" /> 小隊
              </button>
            )}
            {modHonorBoard && (
              <button
                type="button"
                onClick={() => {
                  soundVfx.playClick();
                  setScreen({ view: 'honor_board' });
                }}
                className="clay-btn h-9 px-3 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-amber-500 border-amber-700 text-white text-xs font-extrabold"
              >
                <Trophy className="w-3.5 h-3.5 shrink-0" /> 榮譽榜
              </button>
            )}
            {modWorldBoss && (
              <button
                type="button"
                onClick={() => {
                  soundVfx.playClick();
                  setScreen({ view: 'world_boss' });
                }}
                className={`clay-btn h-9 px-3 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 rounded-xl text-white text-xs font-extrabold ${
                  worldBossSched.isOpen
                    ? 'bg-orange-500 border-orange-700 animate-pulse'
                    : 'bg-slate-600 border-slate-800'
                }`}
              >
                <Flame className="w-3.5 h-3.5 shrink-0" /> 世界王
              </button>
            )}
            {modAnalytics && (
              <button
                type="button"
                onClick={() => {
                  soundVfx.playClick();
                  setScreen({ view: 'analytics' });
                }}
                className="clay-btn h-9 px-3 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-indigo-500 border-indigo-700 text-white text-xs font-extrabold"
              >
                <BarChart3 className="w-3.5 h-3.5 shrink-0" /> {activeWorld.terms.dailyQuestName}
                {claimablePatrolCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-amber-300 text-slate-900 text-[10px] font-extrabold">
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
                className="clay-btn h-9 px-3 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-rose-500 border-rose-700 text-white text-xs font-extrabold"
              >
                <BookMarked className="w-3.5 h-3.5 shrink-0" /> {activeWorld.terms.wrongBookName} ({wrongCount})
              </button>
            )}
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

      {/* 獨立模組：護眼休息與 15 分鐘待機安全登出保護 */}
      <SessionSafetyGuard
        user={user}
        enabled={modSessionSafety && !isTeacherPreview}
        onForceLogout={handleForceLogout}
      />

      {screen.view === 'battle' && (
        <BattleView
          subject={screen.subject}
          isReviewMode={screen.isReviewMode}
          user={user}
          token={token}
          progress={progress}
          skillsEnabled={modSkills}
          petEnabled={modPet}
          mountEnabled={modMount}
          raidContext={screen.raidContext ?? null}
          onExit={() =>
            setScreen(
              screen.returnTo === 'world_boss'
                ? { view: 'world_boss' }
                : screen.returnTo === 'squad' || screen.raidContext
                  ? { view: 'squad' }
                  : { view: 'lobby' },
            )
          }
        />
      )}

      {screen.view === 'profile' && (
        <CharacterProfileView
          user={user}
          progress={progress}
          squadName={lobbySquad?.name ?? null}
          onBack={() => setScreen({ view: 'lobby' })}
        />
      )}

      {screen.view === 'squad' && (
        <SquadHubView
          user={user}
          token={token}
          progress={progress}
          battleEnabled={modBattle}
          onStartRaidBattle={(subject, raidContext) =>
            setScreen({ view: 'battle', subject, isReviewMode: false, raidContext, returnTo: 'squad' })
          }
          onBack={() => setScreen({ view: 'lobby' })}
        />
      )}

      {screen.view === 'honor_board' && (
        <HonorBoardView user={user} token={token} onBack={() => setScreen({ view: 'lobby' })} />
      )}

      {screen.view === 'world_boss' && (
        <WorldBossView
          user={user}
          token={token}
          battleEnabled={modBattle}
          onStartWorldBossBattle={(subject, raidContext) =>
            setScreen({ view: 'battle', subject, isReviewMode: false, raidContext, returnTo: 'world_boss' })
          }
          onBack={() => setScreen({ view: 'lobby' })}
        />
      )}

      {screen.view === 'wrong_book' && (
        <WrongBookView
          wrongBook={progress.wrongBook}
          token={token}
          battleEnabled={modBattle}
          onStartReviewBattle={(subject) => setScreen({ view: 'battle', subject, isReviewMode: true })}
          onBack={() => setScreen({ view: 'lobby' })}
        />
      )}

      {screen.view === 'avatar_studio' && (
        <AvatarStudio
          progress={progress}
          equipmentEnabled={modEquipment}
          onBack={() => setScreen({ view: 'lobby' })}
          onOpenEquipment={() => setScreen({ view: 'equipment' })}
        />
      )}

      {screen.view === 'equipment' && (
        <EquipmentView
          progress={progress}
          avatarEnabled={modAvatar}
          shopEnabled={modShop}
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
          onOpenBackpack={modBackpack ? () => setScreen({ view: 'backpack' }) : undefined}
        />
      )}

      {screen.view === 'backpack' && (
        <BackpackView
          progress={progress}
          shopEnabled={modShop}
          coopSquadEnabled={modCoopSquad}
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
        <IslandHomeView
          progress={progress}
          petEnabled={modPet}
          mountEnabled={modMount}
          onBack={() => setScreen({ view: 'lobby' })}
        />
      )}

      {screen.view === 'analytics' && (
        <LearningAnalyticsView progress={progress} onBack={() => setScreen({ view: 'lobby' })} />
      )}

      {screen.view === 'lobby' && (
        <main className="max-w-6xl mx-auto px-3 sm:px-4 py-5 sm:py-8 space-y-6 sm:space-y-8">
          <section className={`rounded-[26px] p-4 sm:p-6 text-white bg-gradient-to-r ${activeWorld.bannerGradient} border-2 border-white/30 border-b-4 border-b-black/30 shadow-xl flex flex-col lg:flex-row items-center justify-between gap-5 sm:gap-6`}>
            <div className="flex flex-col sm:flex-row items-center gap-4 w-full lg:w-auto min-w-0">
              <div className="flex items-end justify-center gap-2 shrink-0">
                <div className="w-24 h-28 sm:w-28 sm:h-32 rounded-2xl bg-white/18 backdrop-blur border-2 border-white/35 flex items-center justify-center p-1 shadow-inner">
                  <AvatarPreview
                    avatar={progress.avatar}
                    equipment={progress.equipment}
                    transmog={getGrowthState(progress).transmog}
                    heroClass={progress.heroClass}
                    isNovice={novice}
                    className="w-20 h-24 sm:w-24 sm:h-28"
                  />
                </div>
                {modPet && activePet && (
                  <button
                    type="button"
                    onClick={() => setScreen({ view: 'pets' })}
                    title={`出戰寵物：${activePet.nickname} Lv.${activePet.level}`}
                    className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-white/18 hover:bg-white/28 border border-white/35 flex items-center justify-center p-1 transition cursor-pointer"
                  >
                    <PetPreview
                      speciesId={activePet.speciesId}
                      outfitId={activePet.outfitId}
                      accessoryId={activePet.accessoryId}
                      evolutionStage={getPetEvolutionStage(activePet.level).stage}
                      className="w-12 h-12 sm:w-14 sm:h-14"
                    />
                  </button>
                )}
                {modMount && equippedMount && (
                  <button
                    type="button"
                    onClick={() => setScreen({ view: 'mounts' })}
                    title="目前騎乘坐騎（點擊切換）"
                    className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-white/18 hover:bg-white/28 border border-white/35 flex items-center justify-center p-1 transition cursor-pointer"
                  >
                    <MountPreview mountId={equippedMount.mountId} className="w-12 h-10 sm:w-14 sm:h-12" />
                  </button>
                )}
              </div>
              <div className="space-y-2.5 flex-1 w-full min-w-0 text-center sm:text-left">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 sm:gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-display font-extrabold bg-emerald-400/25 border border-emerald-300/50 text-emerald-100 px-3 py-0.5 rounded-full whitespace-nowrap">
                    {scholarTitle.title}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-display font-extrabold bg-white/20 border border-white/30 px-3 py-0.5 rounded-full whitespace-nowrap">
                    Lv.{progress.level} {activeClassLabel.name}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-display font-extrabold bg-amber-400 text-slate-900 px-3 py-0.5 rounded-full shadow-xs whitespace-nowrap">
                    <Sparkles className="w-3.5 h-3.5" /> 戰力 CP {combatStats.combatPower}
                  </span>
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight break-words">
                  {activeWorld.id === 'job_life_island'
                    ? `💼 職人・${user.displayName} 的夢想打工總部`
                    : activeWorld.id === 'rhythm_planet'
                      ? `🎤 練習生・${user.displayName} 的星系練習室`
                      : activeWorld.id === 'knowledge_monopoly'
                        ? `🎲 大亨・${user.displayName} 的富豪地產總部`
                        : activeWorld.id === 'cyber_debugger'
                          ? `💻 除錯員・${user.displayName} 的方舟終端機`
                          : activeWorld.id === 'galactic_chef'
                            ? `🍳 小當家・${user.displayName} 的星際廚房`
                            : activeWorld.id === 'mystery_detective'
                              ? `🔍 偵探・${user.displayName} 的迷霧事務所`
                              : `守望者・${user.displayName} 的冒險營地`}
                </h2>
                <div className="w-full sm:max-w-xs mx-auto sm:mx-0">
                  <div className="flex justify-between gap-2 text-[11px] font-bold text-blue-100 mb-1">
                    <span className="truncate">{activeWorld.terms.expLabel}（{scholarTitle.nextHint}）</span>
                    <span className="shrink-0">
                      {progress.exp} / {getExpRequiredForLevel(progress.level)}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-900/30 overflow-hidden border border-white/20">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-300 to-pink-400 transition-all duration-300"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round((progress.exp / getExpRequiredForLevel(progress.level)) * 100),
                        )}%`,
                      }}
                    />
                  </div>
                </div>
                <div className="flex flex-wrap justify-center sm:justify-start gap-1.5 sm:gap-2 text-xs font-bold">
                  <span className="inline-flex items-center gap-1 bg-white/15 border border-white/20 px-2.5 py-1 rounded-xl whitespace-nowrap">
                    <Swords className="w-3.5 h-3.5 text-rose-200" /> 攻擊 {combatStats.attack}
                  </span>
                  <span className="inline-flex items-center gap-1 bg-white/15 border border-white/20 px-2.5 py-1 rounded-xl whitespace-nowrap">
                    <Shield className="w-3.5 h-3.5 text-sky-200" /> 防禦 {combatStats.defense}
                  </span>
                  <span className="inline-flex items-center gap-1 bg-white/15 border border-white/20 px-2.5 py-1 rounded-xl whitespace-nowrap">
                    <Clover className="w-3.5 h-3.5 text-emerald-200" /> 幸運 {combatStats.luck}（掉寶 {combatStats.dropChancePct}%）
                  </span>
                </div>
              </div>
            </div>

            {(modProfile || modAvatar || modEquipment || modShop) && (
              <div className="grid grid-cols-2 lg:flex lg:flex-col gap-2 shrink-0 w-full lg:w-auto">
                {modProfile && (
                  <button
                    type="button"
                    onClick={() => setScreen({ view: 'profile' })}
                    className="clay-btn px-3 sm:px-5 py-2 rounded-2xl bg-white/95 border-indigo-300 text-indigo-900 font-extrabold text-xs sm:text-sm shadow-md inline-flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap"
                  >
                    <IdCard className="w-4 h-4 shrink-0" /> 角色基本資料
                  </button>
                )}
                {modAvatar && (
                  <button
                    type="button"
                    onClick={() => setScreen({ view: 'avatar_studio' })}
                    className="clay-btn px-3 sm:px-5 py-2 rounded-2xl bg-amber-400 border-amber-600 text-slate-900 font-extrabold text-xs sm:text-sm shadow-md inline-flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap"
                  >
                    <Palette className="w-4 h-4 shrink-0" /> 精緻主角換裝
                  </button>
                )}
                {modEquipment && (
                  <button
                    type="button"
                    onClick={() => setScreen({ view: 'equipment' })}
                    className="clay-btn px-3 sm:px-5 py-2 rounded-2xl bg-sky-400 border-sky-600 text-slate-900 font-extrabold text-xs sm:text-sm shadow-md inline-flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap"
                  >
                    <Shield className="w-4 h-4 shrink-0" /> 穿戴裝備＆配置
                  </button>
                )}
                {modShop && (
                  <button
                    type="button"
                    onClick={() => setScreen({ view: 'shop' })}
                    className="clay-btn px-3 sm:px-5 py-2 rounded-2xl bg-pink-500 border-pink-700 text-white font-extrabold text-xs sm:text-sm shadow-md inline-flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap"
                  >
                    <ShoppingBag className="w-4 h-4 shrink-0" /> 購買強化裝備
                  </button>
                )}
              </div>
            )}
          </section>

          {/* 🔥 大廳重點卡片：全班世界魔王戰（開放時自動出現，點擊進入世界王討伐頁） */}
          {modWorldBoss && (worldBossSched.isOpen || lobbyWorldBossOpen) && (
            <section>
              <div
                role="button"
                tabIndex={0}
                onClick={() => {
                  soundVfx.playClick();
                  setScreen({ view: 'world_boss' });
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    soundVfx.playClick();
                    setScreen({ view: 'world_boss' });
                  }
                }}
                className="w-full text-left rounded-[26px] p-5 sm:p-6 bg-gradient-to-r from-orange-600 via-red-600 to-amber-600 text-white border-2 border-amber-300/60 border-b-4 border-b-red-900/60 shadow-xl hover:brightness-105 active:scale-[0.995] transition cursor-pointer"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full bg-amber-300 text-slate-950 text-xs font-extrabold animate-pulse">
                        <Flame className="w-3.5 h-3.5" /> 限時開放中・全班世界魔王戰
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-black/25 border border-white/25 text-xs font-bold">
                        {worldBossForceOpen ? '教師特開活動場' : '每週六、日 08:00～18:00'}
                      </span>
                      {lobbyWorldBoss && (
                        <span className="px-2.5 py-0.5 rounded-full bg-white/15 border border-white/25 text-xs font-extrabold">
                          👥 已有 {Object.keys(lobbyWorldBoss.contributions ?? {}).length} 位同學參戰
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-display text-lg sm:text-xl font-extrabold">
                        🔥 世界魔王：{lobbyWorldBoss?.bossName ?? '週末限定・混沌星域巨獸'}
                        {lobbyWorldBoss && lobbyWorldBoss.currentHp <= 0 ? '（🎉 全班已討伐成功・快去領獎！）' : ''}
                      </h3>
                      {lobbyWorldBoss && (
                        <span className="font-mono text-xs sm:text-sm font-extrabold text-amber-100">
                          HP {lobbyWorldBoss.currentHp.toLocaleString()} / {lobbyWorldBoss.maxHp.toLocaleString()}
                        </span>
                      )}
                    </div>

                    {lobbyWorldBoss && (
                      <div className="h-3 rounded-full bg-black/35 overflow-hidden border border-white/25">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-yellow-300 via-amber-400 to-rose-400 transition-all duration-500"
                          style={{
                            width: `${Math.max(
                              0,
                              Math.min(
                                100,
                                Math.round((lobbyWorldBoss.currentHp / Math.max(1, lobbyWorldBoss.maxHp)) * 100),
                              ),
                            )}%`,
                          }}
                        />
                      </div>
                    )}
                    <p className="text-xs text-amber-100 font-semibold">
                      全班同學共享世界魔王血條！只要參戰答題就能與全班合力擊破魔王、領取週末限定豐厚星光獎勵！
                    </p>
                  </div>

                  <div className="shrink-0 flex items-center">
                    <span className="clay-btn px-5 py-2.5 rounded-2xl bg-amber-300 border-amber-500 text-slate-950 font-extrabold text-xs sm:text-sm shadow-md inline-flex items-center gap-1.5">
                      <Flame className="w-4 h-4" /> 進入世界王戰場 ▸
                    </span>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 🛡️ 大廳重點卡片：守望者小隊接力討伐戰況（點擊進入小隊儀表板） */}
          {modCoopSquad && (
            <section>
              <div
                role="button"
                tabIndex={0}
                onClick={() => {
                  soundVfx.playClick();
                  setScreen({ view: 'squad' });
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    soundVfx.playClick();
                    setScreen({ view: 'squad' });
                  }
                }}
                className="w-full text-left rounded-[26px] p-5 sm:p-6 bg-gradient-to-r from-rose-600 via-indigo-700 to-violet-800 text-white border-2 border-white/25 border-b-4 border-b-black/35 shadow-lg hover:brightness-105 active:scale-[0.995] transition cursor-pointer"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full bg-amber-400 text-slate-900 text-xs font-extrabold">
                        <Users className="w-3.5 h-3.5" /> 守望者小隊・接力討伐
                      </span>
                      {lobbySquad ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-white/15 border border-white/25 text-xs font-extrabold">
                          {lobbySquad.name}（{lobbySquad.memberIds.length} 人小隊・第 {lobbySquad.raidTier} 輪）
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full bg-white/15 border border-white/25 text-xs font-bold">
                          尚未分組・點擊查看小隊系統
                        </span>
                      )}
                      {lobbyOpenTrades > 0 && (
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-400 text-slate-900 text-[11px] font-extrabold animate-pulse">
                          📦 物資交換架有 {lobbyOpenTrades} 件待交換！
                        </span>
                      )}
                    </div>

                    {lobbySquad ? (
                      <>
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h3 className="font-display text-lg sm:text-xl font-extrabold">
                            ⚔️ 組隊魔王：{lobbySquad.boss.name}
                            {lobbySquad.boss.defeatedAt
                              ? '（🎉 已討伐成功・快去領獎！）'
                              : lobbySquad.boss.isWeakened
                                ? '（🔥 護盾已全破・傷害加倍！）'
                                : ''}
                          </h3>
                          <span className="font-mono text-xs sm:text-sm font-extrabold text-amber-200">
                            HP {lobbySquad.boss.currentHp} / {lobbySquad.boss.maxHp}
                          </span>
                        </div>
                        <div className="h-3 rounded-full bg-black/35 overflow-hidden border border-white/20">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-rose-400 via-amber-400 to-emerald-400 transition-all duration-500"
                            style={{
                              width: `${Math.max(
                                0,
                                Math.min(
                                  100,
                                  Math.round((lobbySquad.boss.currentHp / Math.max(1, lobbySquad.boss.maxHp)) * 100),
                                ),
                              )}%`,
                            }}
                          />
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-indigo-100">
                          <span>
                            🛡️ 語文盾 {lobbySquad.boss.shields.mandarin.current}/{lobbySquad.boss.shields.mandarin.max}
                          </span>
                          <span>
                            🛡️ 數學盾 {lobbySquad.boss.shields.math.current}/{lobbySquad.boss.shields.math.max}
                          </span>
                          <span>
                            🛡️ 社會盾 {lobbySquad.boss.shields.social.current}/{lobbySquad.boss.shields.social.max}
                          </span>
                          {lobbySquad.relayLogs[0] && (
                            <span className="px-2 py-0.5 rounded-lg bg-white/15 text-amber-100">
                              📢 最新接力：{lobbySquad.relayLogs[0].displayName} 造成 {lobbySquad.relayLogs[0].damageDealt} 傷害「{lobbySquad.relayLogs[0].cheerTag}」
                            </span>
                          )}
                        </div>
                      </>
                    ) : (
                      <p className="text-xs sm:text-sm text-indigo-100 font-semibold">
                        3–5 人組成「守望者小隊」輪班接力討伐高血量組隊魔王、合力破除三科護盾，還能透過物資交換架互助交換戰術道具！
                      </p>
                    )}
                  </div>

                  <div className="shrink-0 flex items-center">
                    <span className="clay-btn px-5 py-2.5 rounded-2xl bg-amber-400 border-amber-600 text-slate-900 font-extrabold text-xs sm:text-sm shadow-md inline-flex items-center gap-1.5">
                      <Swords className="w-4 h-4" /> 進入小隊儀表板 ▸
                    </span>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 遺忘之霧與真理之樹：引路人葉芽 + 守望者小隊進度 & 大陸傳說檔案 */}
          {progUnlock.active && progUnlock.nextMilestone && (
            <section className="rounded-2xl bg-gradient-to-r from-emerald-50 via-teal-50 to-sky-50 border-2 border-emerald-200 px-4 py-3 flex flex-wrap items-center justify-between gap-2 shadow-xs">
              <div className="text-xs sm:text-sm font-extrabold text-emerald-900">
                🌱 真理之樹新手引導：目前已完成 <strong>{progUnlock.clearedBattles}</strong> 關，再通過{' '}
                <strong className="text-emerald-700">{progUnlock.nextMilestone.remaining} 關</strong>{' '}
                即可解鎖【{progUnlock.nextMilestone.label}】！
              </div>
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-white/90 border border-emerald-200 text-emerald-800">
                先從下方選擇科目開始挑戰 →
              </span>
            </section>
          )}

          <section className="grid lg:grid-cols-3 gap-4 items-stretch">
            <div className="lg:col-span-2 flex items-center">
              <LeafyNpcBubble
                line={lobbyLeafy}
                storyId={storyConfig.activeStoryId}
                onNextLine={() => {
                  soundVfx.playClick();
                  const events = ['first_meet', 'replay_patrol', 'combo_3'] as const;
                  const picked = events[Math.floor(Math.random() * events.length)];
                  setLobbyLeafy(getNpcLine(picked, storyConfig.activeStoryId));
                }}
              />
            </div>

            <div className="clay-card p-4 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-extrabold">
                  <span className="text-emerald-700">
                    {classTree
                      ? `${activeWorld.terms.classGoalTitle}（${classTree.activeGuardians} 人）`
                      : activeWorld.terms.classGoalTitle}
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
                    ? `全班合力達成 ${classTree.totalFloorsCleared}/${classTree.targetClassFloors} ${activeWorld.terms.classGoalUnit}（你貢獻了 ${truthTree.clearedTotal}）`
                    : `目前章節：${currentChapterObj.name}（${truthTree.clearedTotal}/${truthTree.targetTotal}）`}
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
                    {activeWorld.terms.dailyQuestName}{claimablePatrolCount > 0 ? ` (${claimablePatrolCount})` : ''}
                  </button>
                )}
              </div>
            </div>
          </section>

          {modBattle ? (
            <section id="lobby-battle-stages">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h2 className="font-display text-lg font-extrabold text-slate-800">
                  {getStoryPackById(storyConfig.activeStoryId).worldName}・三大領域（點選出發挑戰）
                </h2>
                <span className="text-xs text-slate-500">涵蓋是非題・選擇題・簡答題｜答錯自動收錄「{activeWorld.terms.wrongBookName}」</span>
              </div>
            <div className="grid md:grid-cols-3 gap-5">
              {SUBJECT_CARDS.map((card) => {
                const Icon = card.icon;
                const rawFloor = progress.floors?.[card.id] ?? 1;
                const battleFloor = Math.min(MAX_SUBJECT_FLOOR, rawFloor);
                const stage = getChallengeStageInfo(Math.max(0, rawFloor - 1));
                const storyCardText = activeWorld.subjectCards[card.id];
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
                      <h3 className="font-display text-xl font-extrabold">{storyCardText.title}</h3>
                      <p className="text-xs text-white/90 mt-1 leading-relaxed">{storyCardText.desc}</p>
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
            {modDemonRealm && (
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
                      <Flame className="w-5 h-5 text-amber-400" /> 終極挑戰：{activeWorld.terms.hiddenRealmTitle}
                    </h3>
                    <p className="text-xs text-purple-200">{activeWorld.terms.hiddenRealmDesc}</p>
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
            )}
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
          <div className="max-w-xl mx-auto flex items-center justify-start sm:justify-around gap-0.5 px-1.5 pt-1.5 overflow-x-auto">
            {[
              { id: 'lobby' as const, label: '大廳', icon: Home, badge: 0, enabled: true },
              { id: 'squad' as const, label: '小隊', icon: Users, badge: 0, enabled: modCoopSquad },
              { id: 'honor_board' as const, label: '榮譽', icon: Trophy, badge: 0, enabled: modHonorBoard },
              { id: 'world_boss' as const, label: '世界王', icon: Flame, badge: 0, enabled: modWorldBoss },
              { id: 'skills' as const, label: '技能', icon: Zap, badge: canAdvanceClass ? 1 : availableSkillPts, enabled: modSkills },
              { id: 'equipment' as const, label: '裝備', icon: Shield, badge: 0, enabled: modEquipment },
              { id: 'shop' as const, label: '商店', icon: ShoppingBag, badge: 0, enabled: modShop },
              { id: 'backpack' as const, label: '背包', icon: Backpack, badge: 0, enabled: modBackpack },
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
                    className={`relative shrink-0 min-w-[50px] flex-1 min-h-[48px] px-1 flex flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-extrabold whitespace-nowrap transition cursor-pointer ${
                      active
                        ? 'bg-blue-50 text-blue-700'
                        : 'text-slate-500 hover:bg-slate-50'
                    }`}
                  >
                  <Icon className={`w-4 h-4 ${active ? 'text-blue-600' : 'text-slate-500'}`} />
                  <span>{item.label}</span>
                  {item.badge > 0 && (
                    <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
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
