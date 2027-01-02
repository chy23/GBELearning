import { useEffect, useMemo, useState } from 'react';
import type { PlayerProgress } from '@core/types';
import { appStore } from '@core/store';
import { getAssetUrl } from '@data/assets/assetManifest';
import {
  ISLAND_FURNITURE,
  ISLAND_FURNITURE_BY_ID,
  ISLAND_GRID_COLS,
  ISLAND_GRID_ROWS,
  ISLAND_THEME_BY_ID,
  ISLAND_THEMES,
} from '@data/catalogs/islandCatalog';
import { AvatarPreview } from '@modules/avatar';
import { isNovicePlayer } from '@modules/economy-shop';
import { getActivePet, PetPreview } from '@modules/pet';
import { getEquippedMount, MountPreview } from '@modules/mount';
import { isFlyingPet } from '@data/catalogs/petCatalog';
import { isFlyingMount } from '@data/catalogs/mountCatalog';
import { soundVfx } from '@modules/sound-vfx';
import { isSubFeatureEnabledGlobal } from '@modules/index';
import {
  buyIslandFurniture,
  buyIslandTheme,
  getIslandBonus,
  placeFurnitureOnGrid,
  removeFurniturePlacement,
  rotateFurniturePlacement,
} from '../logic/islandEngine';
import { IslandFurnitureSprite } from './IslandFurnitureSprite';
import {
  ArrowLeft,
  Check,
  Coins,
  Eye,
  Hammer,
  Heart,
  Moon,
  Palmtree,
  RotateCw,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Trash2,
} from 'lucide-react';

interface IslandHomeViewProps {
  progress: PlayerProgress;
  petEnabled?: boolean;
  mountEnabled?: boolean;
  onBack: () => void;
}

type DayPhase = 'morning' | 'day' | 'sunset' | 'night';

function detectInitialDayPhase(): DayPhase {
  const h = new Date().getHours();
  if (h >= 5 && h < 10) return 'morning';
  if (h >= 10 && h < 17) return 'day';
  if (h >= 17 && h < 20) return 'sunset';
  return 'night';
}

const DAY_PHASE_CONFIG: Record<
  DayPhase,
  { label: string; overlayClass: string; badgeClass: string }
> = {
  morning: {
    label: '清晨',
    overlayClass: 'bg-gradient-to-b from-amber-200/20 via-rose-100/10 to-emerald-900/10',
    badgeClass: 'bg-amber-50/90 text-amber-800 border-amber-200',
  },
  day: {
    label: '午後',
    overlayClass: 'bg-gradient-to-b from-sky-200/10 via-transparent to-emerald-950/15',
    badgeClass: 'bg-sky-50/90 text-sky-800 border-sky-200',
  },
  sunset: {
    label: '黃昏',
    overlayClass: 'bg-gradient-to-b from-orange-400/28 via-rose-400/20 to-indigo-950/35',
    badgeClass: 'bg-orange-50/90 text-orange-800 border-orange-200',
  },
  night: {
    label: '星夜',
    overlayClass: 'bg-gradient-to-b from-indigo-950/55 via-slate-900/42 to-slate-950/55',
    badgeClass: 'bg-indigo-950/85 text-indigo-100 border-indigo-400/40',
  },
};

/** 建築與家具真實比例分級（px 寬高，拉開大型建築與生活小物的空間層次） */
const FURNITURE_SIZE_MAP: Record<string, { size: number; shadowW: number; liftY: number }> = {
  isl_lighthouse: { size: 112, shadowW: 78, liftY: -26 },
  isl_telescope: { size: 106, shadowW: 76, liftY: -22 },
  isl_house_wood: { size: 108, shadowW: 82, liftY: -22 },
  isl_tree_sakura: { size: 108, shadowW: 72, liftY: -24 },
  isl_fountain: { size: 96, shadowW: 74, liftY: -16 },
  isl_lantern: { size: 84, shadowW: 52, liftY: -18 },
  isl_desk_study: { size: 80, shadowW: 62, liftY: -10 },
  isl_chest_gold: { size: 74, shadowW: 58, liftY: -8 },
  isl_campfire: { size: 74, shadowW: 56, liftY: -8 },
  isl_bench: { size: 76, shadowW: 62, liftY: -8 },
  isl_pet_bed: { size: 72, shadowW: 60, liftY: -6 },
  isl_flowerbed: { size: 74, shadowW: 64, liftY: -6 },
};

/** 點擊已擺放家具的趣味互動回饋 */
const FURNITURE_INTERACTIONS: Record<string, { text: string; sound: 'coin' | 'loot' | 'pet' | 'click' }> = {
  isl_fountain: { text: '💦 許下心願！智慧泉水閃耀幸運微光～', sound: 'loot' },
  isl_telescope: { text: '🔭 觀測到啟蒙星座閃爍，靈感滿滿！', sound: 'loot' },
  isl_lighthouse: { text: '✨ 燈塔亮起！遠方遺忘之霧被驅散了！', sound: 'loot' },
  isl_chest_gold: { text: '💰 閃閃發亮！滿滿的星光碎片好運氣！', sound: 'coin' },
  isl_pet_bed: { text: '💤 軟綿綿小窩～寵物開心地跑過來打滾！', sound: 'pet' },
  isl_tree_sakura: { text: '🌸 微風輕拂，櫻花花瓣紛紛飄落～', sound: 'click' },
  isl_campfire: { text: '🔥 營火劈啪作響，葉芽正在烤棉花糖！', sound: 'click' },
  isl_house_wood: { text: '🏠 守望者秘密基地整備完成，精神百倍！', sound: 'click' },
  isl_desk_study: { text: '📖 羽毛筆沙沙作響，複習效率提升！', sound: 'click' },
  isl_lantern: { text: '🏮 暖黃燈籠亮起，充滿文墨書香～', sound: 'click' },
  isl_bench: { text: '🍃 坐在長椅上吹微風，好愜意呀！', sound: 'click' },
  isl_flowerbed: { text: '🦋 彩虹花香吸引了幸運蝴蝶來拜訪！', sound: 'pet' },
};

const HERO_CHATTER = [
  '今天也要一起守護真理之樹！',
  '小島越來越有家的感覺了 ✨',
  '多虧大家努力解題，迷霧散開好多！',
  '休息一下，等等再去挑戰下一層！',
];

const PET_CHATTER = [
  '好喜歡這座小島呀～',
  '主人今天答題超厲害的！',
  '微風吹起來好舒服 ♪',
  '我們等等去冒險吧！',
];

/** 固定種子的環境漂浮微粒（花瓣／光塵／螢火蟲） */
const AMBIENT_PARTICLES = Array.from({ length: 14 }, (_, i) => ({
  id: i,
  left: `${(i * 7.3 + 4) % 94}%`,
  top: `${(i * 11.7 + 8) % 72}%`,
  size: 5 + (i % 4) * 2.5,
  dur: `${7 + (i % 5) * 2.2}s`,
  delay: `${(i * 0.7) % 5}s`,
}));

interface FloatingFeedback {
  id: number;
  xPct: number;
  yPct: number;
  text: string;
}

export function IslandHomeView({
  progress,
  petEnabled = true,
  mountEnabled = true,
  onBack,
}: IslandHomeViewProps) {
  const [editMode, setEditMode] = useState(false);
  const [dayPhase, setDayPhase] = useState<DayPhase>(() => detectInitialDayPhase());
  const [selectedFurnitureId, setSelectedFurnitureId] = useState<string | null>(null);
  const [selectedInstanceId, setSelectedInstanceId] = useState<string | null>(null);
  const [bouncingInstanceId, setBouncingInstanceId] = useState<string | null>(null);
  const [floatingFeedback, setFloatingFeedback] = useState<FloatingFeedback | null>(null);
  const [heroBubble, setHeroBubble] = useState<string | null>(null);
  const [petBubble, setPetBubble] = useState<string | null>(null);
  const [tab, setTab] = useState<'furniture' | 'themes'>('furniture');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const allowDecorate = isSubFeatureEnabledGlobal('island.decorate');
  const allowInteract = isSubFeatureEnabledGlobal('island.interact');

  const ownedSet = new Set(progress.inventoryIds ?? []);
  const placements = progress.island?.placements ?? [];
  const activeTheme = ISLAND_THEME_BY_ID[progress.island?.themeId ?? 'sunny_meadow'] ?? ISLAND_THEMES[0];
  const themeBgUrl = getAssetUrl('island', activeTheme.assetId);
  const islandBonus = getIslandBonus(progress);
  const activePet = petEnabled ? getActivePet(progress) : null;
  const equippedMount = mountEnabled ? getEquippedMount(progress) : null;
  const mountFlies = isFlyingMount(equippedMount?.mountId);
  const petFlies = isFlyingPet(activePet?.speciesId);

  const placementMap = useMemo(
    () => new Map(placements.map((p) => [`${p.gridX},${p.gridY}`, p])),
    [placements],
  );
  const selectedPlacement = placements.find((p) => p.instanceId === selectedInstanceId) ?? null;

  // 人物（有坐騎時直接騎乘於坐騎上）與出戰寵物於小島自主漫步／飛翔
  interface WalkerPos {
    x: number;
    y: number;
    facingLeft: boolean;
  }
  const [heroPos, setHeroPos] = useState<WalkerPos>({ x: 2, y: 3, facingLeft: false });
  const [petPos, setPetPos] = useState<WalkerPos>({ x: 5, y: 2, facingLeft: true });

  useEffect(() => {
    const occupiedKeys = new Set(placements.map((p) => `${p.gridX},${p.gridY}`));
    const pickSpot = (prev: WalkerPos, canFlyOverFurniture: boolean): WalkerPos => {
      const candidates: Array<{ x: number; y: number }> = [];
      for (let y = 0; y < ISLAND_GRID_ROWS; y++) {
        for (let x = 0; x < ISLAND_GRID_COLS; x++) {
          if (canFlyOverFurniture || !occupiedKeys.has(`${x},${y}`)) {
            candidates.push({ x, y });
          }
        }
      }
      if (candidates.length === 0) return prev;
      const nearby = candidates.filter(
        (c) => Math.abs(c.x - prev.x) + Math.abs(c.y - prev.y) <= 3 && (c.x !== prev.x || c.y !== prev.y),
      );
      const pool = nearby.length > 0 ? nearby : candidates;
      const next = pool[Math.floor(Math.random() * pool.length)];
      return {
        x: next.x,
        y: next.y,
        facingLeft: next.x < prev.x ? true : next.x > prev.x ? false : prev.facingLeft,
      };
    };

    const heroTimer = window.setInterval(() => setHeroPos((p) => pickSpot(p, mountFlies)), 3200);
    const petTimer = window.setInterval(() => setPetPos((p) => pickSpot(p, petFlies)), 2500);

    return () => {
      window.clearInterval(heroTimer);
      window.clearInterval(petTimer);
    };
  }, [placements, mountFlies, petFlies]);

  // 角色與寵物偶爾冒出可愛對話泡泡
  useEffect(() => {
    const chatterTimer = window.setInterval(() => {
      if (editMode) return;
      if (activePet && Math.random() < 0.5) {
        const line = PET_CHATTER[Math.floor(Math.random() * PET_CHATTER.length)];
        setPetBubble(line);
        window.setTimeout(() => setPetBubble((cur) => (cur === line ? null : cur)), 3200);
      } else {
        const line = HERO_CHATTER[Math.floor(Math.random() * HERO_CHATTER.length)];
        setHeroBubble(line);
        window.setTimeout(() => setHeroBubble((cur) => (cur === line ? null : cur)), 3200);
      }
    }, 8500);
    return () => window.clearInterval(chatterTimer);
  }, [activePet, editMode]);

  function triggerFurnitureInteract(instanceId: string, itemId: string, gridX: number, gridY: number) {
    if (!allowInteract) return;
    const info = FURNITURE_INTERACTIONS[itemId] ?? {
      text: `✨ 【${ISLAND_FURNITURE_BY_ID[itemId]?.name ?? '家具'}】散發出溫暖的舒適氣息！`,
      sound: 'click' as const,
    };
    if (info.sound === 'coin') soundVfx.playCoin();
    else if (info.sound === 'loot') soundVfx.playLoot();
    else if (info.sound === 'pet') soundVfx.playPetHappy();
    else soundVfx.playClick();

    setBouncingInstanceId(instanceId);
    window.setTimeout(() => setBouncingInstanceId((cur) => (cur === instanceId ? null : cur)), 480);

    const fb: FloatingFeedback = {
      id: Date.now(),
      xPct: ((gridX + 0.5) / ISLAND_GRID_COLS) * 100,
      yPct: ((gridY + 0.35) / ISLAND_GRID_ROWS) * 100,
      text: info.text,
    };
    setFloatingFeedback(fb);
    window.setTimeout(() => setFloatingFeedback((cur) => (cur?.id === fb.id ? null : cur)), 2150);

    // 點擊寵物窩時，召喚寵物開心地跑過去！
    if (itemId === 'isl_pet_bed' && activePet) {
      setPetPos((prev) => ({
        x: gridX,
        y: gridY,
        facingLeft: gridX < prev.x,
      }));
      setPetBubble('軟綿綿的小窩最棒了！💤');
      window.setTimeout(() => setPetBubble(null), 3000);
    }
  }

  async function handleBuyFurniture(itemId: string) {
    setBusy(true);
    setNotice('');
    try {
      const res = buyIslandFurniture(progress, itemId);
      if (!res.ok || !res.nextProgress) {
        soundVfx.playWrong();
        setNotice(res.error ?? '購買失敗');
        return;
      }
      soundVfx.playCoin();
      await appStore.updateProgress(() => res.nextProgress!, `island_buy_${itemId}`);
      setEditMode(true);
      setSelectedFurnitureId(itemId);
      setNotice(`已購得【${ISLAND_FURNITURE_BY_ID[itemId]?.name}】！已自動開啟「佈置模式」，點擊島上任一空格即可擺放！`);
    } finally {
      setBusy(false);
    }
  }

  async function handleSelectTheme(themeId: string) {
    setBusy(true);
    setNotice('');
    try {
      const res = buyIslandTheme(progress, themeId);
      if (!res.ok || !res.nextProgress) {
        soundVfx.playWrong();
        setNotice(res.error ?? '切換失敗');
        return;
      }
      soundVfx.playLoot();
      await appStore.updateProgress(() => res.nextProgress!, `island_theme_${themeId}`);
      setNotice(`小島主題已切換為【${ISLAND_THEME_BY_ID[themeId]?.name}】！`);
    } finally {
      setBusy(false);
    }
  }

  async function handleGridClick(x: number, y: number) {
    const existing = placementMap.get(`${x},${y}`);
    if (existing) {
      if (!editMode) {
        triggerFurnitureInteract(existing.instanceId, existing.itemId, x, y);
        return;
      }
      soundVfx.playClick();
      setSelectedInstanceId(existing.instanceId);
      setSelectedFurnitureId(null);
      return;
    }

    if (!editMode) return;

    if (!selectedFurnitureId) {
      setSelectedInstanceId(null);
      setNotice('請先在下方選擇一件已擁有的家具，再點擊島上發光空格擺放！');
      return;
    }

    const res = placeFurnitureOnGrid(progress, selectedFurnitureId, x, y);
    if (!res.ok || !res.nextProgress) {
      soundVfx.playWrong();
      setNotice(res.error ?? '無法擺放');
      return;
    }
    soundVfx.playEquip();
    await appStore.updateProgress(() => res.nextProgress!, `island_place_${selectedFurnitureId}`);
    setNotice(`成功擺放【${ISLAND_FURNITURE_BY_ID[selectedFurnitureId]?.name}】，小島舒適度提升！`);
  }

  async function handleRotate() {
    if (!selectedPlacement) return;
    soundVfx.playClick();
    await appStore.updateProgress(
      (prev) => rotateFurniturePlacement(prev, selectedPlacement.instanceId),
      'island_rotate',
    );
  }

  async function handleRemove() {
    if (!selectedPlacement) return;
    soundVfx.playClick();
    await appStore.updateProgress(
      (prev) => removeFurniturePlacement(prev, selectedPlacement.instanceId),
      'island_remove',
    );
    setSelectedInstanceId(null);
    setNotice('已將家具收回倉庫，可隨時重新擺放！');
  }

  const phaseStyle = DAY_PHASE_CONFIG[dayPhase];

  // 透視景深縮放：上方遠景略小 (0.86)、下方近景略大 (1.14)
  const depthScale = (rowY: number) => 0.86 + (rowY / Math.max(1, ISLAND_GRID_ROWS - 1)) * 0.28;

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              soundVfx.playClick();
              onBack();
            }}
            className="clay-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border-2 border-blue-200 border-b-blue-300 text-sm font-bold text-slate-700"
          >
            <ArrowLeft className="w-4 h-4" /> 返回大廳
          </button>
          <div>
            <h2 className="font-display text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <Palmtree className="w-5 h-5 text-emerald-600" /> 我的個人小島家園
            </h2>
            <p className="text-xs text-slate-500">
              自由擺放家具與奇觀提升舒適度，每 20 點舒適度額外增加主角 +1 幸運值與 +6 最大血量！
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border-2 border-emerald-200 text-emerald-800 text-xs font-extrabold">
            <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
            舒適度 {islandBonus.comfortScore}（幸+{islandBonus.luckBonus} / 血+{islandBonus.hpBonus}）
          </span>
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-100 border-2 border-amber-300 text-amber-900 text-sm font-display font-extrabold">
            <Coins className="w-4 h-4 text-amber-600" /> {progress.coins}
          </span>
        </div>
      </div>

      {notice && (
        <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-200 px-4 py-2.5 text-sm font-bold text-emerald-800">
          {notice}
        </div>
      )}

      {/* 無縫實景 2.5D 個人小島舞台（預設零格線鑑賞模式；Y軸真實景深遮擋；光影微粒與點擊互動） */}
      <div
        className={`relative rounded-[28px] border-3 border-blue-200 overflow-hidden shadow-xl bg-gradient-to-b ${activeTheme.skyClass}`}
        style={
          themeBgUrl
            ? { backgroundImage: `url(${themeBgUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
            : undefined
        }
      >
        {/* 時間光影氛圍疊層 */}
        <div className={`pointer-events-none absolute inset-0 transition-colors duration-700 ${phaseStyle.overlayClass}`} />

        {/* 環境動態微粒（草地花瓣／海灘星光／雲端星塵／星夜螢火蟲） */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden z-[5]">
          {AMBIENT_PARTICLES.map((pt) => {
            const isNight = dayPhase === 'night';
            const particleClass = isNight
              ? 'island-firefly rounded-full bg-amber-200 shadow-[0_0_8px_#fde68a]'
              : activeTheme.id === 'sunny_meadow'
                ? 'island-particle rounded-full bg-pink-200/85 shadow-[0_0_6px_rgba(255,255,255,0.8)]'
                : activeTheme.id === 'starlight_beach'
                  ? 'island-firefly rounded-full bg-cyan-100/90 shadow-[0_0_6px_#bae6fd]'
                  : 'island-particle rounded-full bg-amber-100/90 shadow-[0_0_8px_#fef3c7]';
            return (
              <span
                key={pt.id}
                className={`absolute ${particleClass}`}
                style={
                  {
                    left: pt.left,
                    top: isNight ? pt.top : '-6%',
                    width: `${pt.size}px`,
                    height: `${isNight ? pt.size : pt.size * 0.65}px`,
                    '--dur': pt.dur,
                    '--delay': pt.delay,
                  } as React.CSSProperties
                }
              />
            );
          })}
        </div>

        {/* 頂部浮動工具列：模式切換 + 時間光影切換 */}
        <div className="relative z-30 flex flex-wrap items-center justify-between gap-2 p-3.5 sm:p-4">
          <div className="inline-flex items-center gap-2 bg-white/88 backdrop-blur-md px-3.5 py-1.5 rounded-2xl border border-white/90 shadow-sm">
            <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
            <span className="text-xs font-extrabold text-slate-800">
              {activeTheme.name}・{placements.length} 件家具
              <span className="hidden sm:inline text-slate-500 font-bold">
                {editMode ? '（點擊空格擺放／點擊家具調整）' : '（點擊建築或夥伴可互動！）'}
              </span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* 時間光影切換 */}
            <div className="inline-flex items-center bg-white/85 backdrop-blur-md p-1 rounded-xl border border-white/90 shadow-sm gap-0.5">
              {(
                [
                  { id: 'morning', icon: Sunrise, title: '清晨' },
                  { id: 'day', icon: Sun, title: '午後' },
                  { id: 'sunset', icon: Sunset, title: '黃昏' },
                  { id: 'night', icon: Moon, title: '星夜' },
                ] as const
              ).map(({ id, icon: Icon, title }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    soundVfx.playClick();
                    setDayPhase(id);
                  }}
                  title={`切換為${title}光影`}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
                    dayPhase === id
                      ? 'bg-slate-800 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">{title}</span>
                </button>
              ))}
            </div>

            {/* 鑑賞 / 佈置 雙模式切換 */}
            {allowDecorate && (
            <button
              type="button"
              onClick={() => {
                soundVfx.playClick();
                setEditMode((prev) => {
                  const next = !prev;
                  if (!next) {
                    setSelectedFurnitureId(null);
                    setSelectedInstanceId(null);
                  }
                  return next;
                });
              }}
              className={`clay-btn inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                editMode
                  ? 'bg-emerald-500 border-emerald-700 text-white'
                  : 'bg-white/92 border-blue-200 border-b-blue-300 text-slate-800'
              }`}
            >
              {editMode ? (
                <>
                  <Check className="w-3.5 h-3.5" /> 完成佈置
                </>
              ) : (
                <>
                  <Hammer className="w-3.5 h-3.5 text-blue-600" /> 佈置家園
                </>
              )}
            </button>
            )}
          </div>
        </div>

        {/* 庭院實景互動舞台（無縫融合背景草地，無塑膠綠板；Y 軸真實景深排序） */}
        <div className="relative z-10 px-3 sm:px-6 pb-7 pt-6 sm:pt-10 overflow-x-auto">
          <div className="relative mx-auto min-w-[560px] max-w-[820px] aspect-[16/9]">
            {/* 柔和地面景深光影融合層（讓家具與角色腳底自然融入背景草皮） */}
            <div
              className="pointer-events-none absolute inset-x-[4%] bottom-[2%] top-[16%] rounded-[48px] transition-opacity duration-300"
              style={{
                background:
                  activeTheme.id === 'starlight_beach'
                    ? 'radial-gradient(ellipse at 50% 62%, rgba(254, 243, 199, 0.32) 0%, rgba(253, 230, 138, 0.14) 58%, transparent 82%)'
                    : activeTheme.id === 'cloud_sanctuary'
                      ? 'radial-gradient(ellipse at 50% 62%, rgba(224, 231, 255, 0.30) 0%, rgba(199, 210, 254, 0.12) 58%, transparent 82%)'
                      : 'radial-gradient(ellipse at 50% 62%, rgba(16, 185, 129, 0.22) 0%, rgba(5, 150, 105, 0.10) 58%, transparent 82%)',
              }}
            />

            {/* 編輯模式專用：柔和半透明格點落點層（鑑賞模式下完全隱藏！） */}
            {editMode && (
              <div
                className="absolute inset-x-[5%] top-[18%] bottom-[4%] grid gap-1.5 z-10"
                style={{ gridTemplateColumns: `repeat(${ISLAND_GRID_COLS}, minmax(0, 1fr))` }}
              >
                {Array.from({ length: ISLAND_GRID_ROWS }).map((_, y) =>
                  Array.from({ length: ISLAND_GRID_COLS }).map((__, x) => {
                    const placed = placementMap.get(`${x},${y}`);
                    const isSelected = placed && placed.instanceId === selectedInstanceId;
                    return (
                      <button
                        key={`grid-${x}-${y}`}
                        type="button"
                        onClick={() => void handleGridClick(x, y)}
                        className={`rounded-2xl border-2 transition cursor-pointer ${
                          isSelected
                            ? 'bg-amber-200/55 border-amber-400 ring-2 ring-amber-300'
                            : placed
                              ? 'bg-white/15 border-white/50 hover:bg-white/30'
                              : selectedFurnitureId
                                ? 'bg-emerald-200/25 border-dashed border-white/80 hover:bg-emerald-200/45'
                                : 'bg-white/10 border-dashed border-white/40 hover:bg-white/25'
                        }`}
                        title={placed ? ISLAND_FURNITURE_BY_ID[placed.itemId]?.name : `放置於 (${x + 1}, ${y + 1})`}
                      />
                    );
                  }),
                )}
              </div>
            )}

            {/* 統一 Y 軸景深實景層：家具 ＋ 主角/坐騎 ＋ 寵物 依所在列數真實前後遮擋 */}
            <div className="absolute inset-x-[5%] top-[18%] bottom-[4%] pointer-events-none">
              {/* 1. 已擺放家具（真實比例分級 ＋ 遠小近大透視 ＋ 柔和草地陰影 ＋ 可點擊互動） */}
              {placements.map((placed) => {
                const spec = FURNITURE_SIZE_MAP[placed.itemId] ?? { size: 78, shadowW: 58, liftY: -10 };
                const pScale = depthScale(placed.gridY);
                const isSelected = editMode && placed.instanceId === selectedInstanceId;
                const isBouncing = bouncingInstanceId === placed.instanceId;
                const leftPct = ((placed.gridX + 0.5) / ISLAND_GRID_COLS) * 100;
                const topPct = ((placed.gridY + 0.62) / ISLAND_GRID_ROWS) * 100;

                return (
                  <button
                    key={placed.instanceId}
                    type="button"
                    onClick={() => void handleGridClick(placed.gridX, placed.gridY)}
                    style={{
                      left: `${leftPct}%`,
                      top: `${topPct}%`,
                      zIndex: 20 + placed.gridY * 10 + (isSelected ? 4 : 0),
                      transform: `translate(-50%, -62%) scale(${pScale.toFixed(3)})`,
                    }}
                    className={`pointer-events-auto absolute flex flex-col items-center cursor-pointer group focus:outline-none ${
                      isSelected ? 'drop-shadow-[0_0_12px_rgba(251,191,36,0.95)]' : ''
                    }`}
                    title={
                      editMode
                        ? `調整【${ISLAND_FURNITURE_BY_ID[placed.itemId]?.name}】`
                        : `點擊互動：${ISLAND_FURNITURE_BY_ID[placed.itemId]?.name}`
                    }
                  >
                    <div
                      className={`relative flex items-center justify-center transition-transform duration-200 group-hover:scale-105 ${
                        isBouncing ? 'island-furniture-bounce' : ''
                      }`}
                      style={{
                        width: `${spec.size}px`,
                        height: `${spec.size}px`,
                        marginBottom: `${spec.liftY * 0.25}px`,
                      }}
                    >
                      <IslandFurnitureSprite
                        itemId={placed.itemId}
                        rotation={placed.rotation}
                        className="w-full h-full drop-shadow-[0_8px_6px_rgba(15,23,42,0.28)]"
                      />
                    </div>
                    {/* 草地接觸陰影 */}
                    <div
                      className="rounded-full bg-slate-950/32 blur-[3px] -mt-3.5"
                      style={{ width: `${spec.shadowW}px`, height: '12px' }}
                    />
                  </button>
                );
              })}

              {/* 2. 主角（騎乘坐騎或徒步；依所在列數與家具真實前後遮擋） */}
              <div
                onClick={() => {
                  if (editMode) return;
                  soundVfx.playClick();
                  const line = HERO_CHATTER[Math.floor(Math.random() * HERO_CHATTER.length)];
                  setHeroBubble(line);
                  window.setTimeout(() => setHeroBubble((cur) => (cur === line ? null : cur)), 3000);
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-[2600ms] ease-in-out ${
                  editMode ? 'pointer-events-none opacity-85' : 'pointer-events-auto cursor-pointer'
                }`}
                style={{
                  left: `${((heroPos.x + 0.5) / ISLAND_GRID_COLS) * 100}%`,
                  top: `${((heroPos.y + 0.52) / ISLAND_GRID_ROWS) * 100}%`,
                  zIndex: mountFlies ? 92 + heroPos.y * 2 : 20 + heroPos.y * 10 + 3,
                }}
              >
                <div
                  className="relative flex flex-col items-center"
                  style={{ transform: `scale(${depthScale(heroPos.y).toFixed(3)})` }}
                >
                  {heroBubble && !editMode && (
                    <div className="mb-1 whitespace-nowrap rounded-2xl bg-white/95 backdrop-blur px-2.5 py-1 text-[11px] font-extrabold text-slate-800 shadow-md border border-blue-100">
                      {heroBubble}
                    </div>
                  )}
                  <div
                    className={mountFlies ? 'island-flyer-soar' : 'island-walker-bob'}
                    style={{ transform: heroPos.facingLeft ? 'scaleX(-1)' : undefined }}
                  >
                    {equippedMount ? (
                      <div className="relative flex items-center justify-center">
                        <MountPreview mountId={equippedMount.mountId} className="w-20 h-18 sm:w-22 sm:h-20" />
                        <div className="absolute -top-3.5 sm:-top-4 left-[44%] -translate-x-1/2 rotate-3">
                          <AvatarPreview
                            avatar={progress.avatar}
                            equipment={progress.equipment}
                            heroClass={progress.heroClass}
                            isNovice={isNovicePlayer(progress)}
                            className="w-12 h-13 sm:w-14 sm:h-15"
                          />
                        </div>
                      </div>
                    ) : (
                      <AvatarPreview
                        avatar={progress.avatar}
                        equipment={progress.equipment}
                        heroClass={progress.heroClass}
                        isNovice={isNovicePlayer(progress)}
                        className="w-16 h-18 sm:w-18 sm:h-20"
                      />
                    )}
                  </div>
                  <div
                    className={`rounded-full bg-slate-950/35 blur-[2.5px] ${
                      mountFlies ? 'w-10 h-2.5 mt-5 opacity-45' : 'w-14 h-3 -mt-2'
                    }`}
                  />
                </div>
              </div>

              {/* 3. 出戰寵物（飛天寵物高空翱翔，陸地寵物草地漫步與前後遮擋） */}
              {activePet && (
                <div
                  onClick={() => {
                    if (editMode) return;
                    soundVfx.playPetHappy();
                    const line = PET_CHATTER[Math.floor(Math.random() * PET_CHATTER.length)];
                    setPetBubble(line);
                    window.setTimeout(() => setPetBubble((cur) => (cur === line ? null : cur)), 3000);
                  }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-[2100ms] ease-in-out ${
                    editMode ? 'pointer-events-none opacity-85' : 'pointer-events-auto cursor-pointer'
                  }`}
                  style={{
                    left: `${((petPos.x + 0.5) / ISLAND_GRID_COLS) * 100}%`,
                    top: `${((petPos.y + 0.56) / ISLAND_GRID_ROWS) * 100}%`,
                    zIndex: petFlies ? 96 + petPos.y * 2 : 20 + petPos.y * 10 + 4,
                  }}
                >
                  <div
                    className="relative flex flex-col items-center"
                    style={{ transform: `scale(${depthScale(petPos.y).toFixed(3)})` }}
                  >
                    {petBubble && !editMode && (
                      <div className="mb-1 whitespace-nowrap rounded-2xl bg-amber-50/95 backdrop-blur px-2.5 py-1 text-[11px] font-extrabold text-amber-900 shadow-md border border-amber-200">
                        {petBubble}
                      </div>
                    )}
                    <div
                      className={petFlies ? 'island-flyer-soar' : 'island-walker-bob'}
                      style={{ transform: petPos.facingLeft ? 'scaleX(-1)' : undefined }}
                    >
                      <PetPreview
                        speciesId={activePet.speciesId}
                        outfitId={activePet.outfitId}
                        accessoryId={activePet.accessoryId}
                        className="w-14 h-14 sm:w-16 sm:h-16"
                      />
                    </div>
                    <div
                      className={`rounded-full bg-slate-950/30 blur-[2px] ${
                        petFlies ? 'w-7 h-2 mt-5 opacity-40' : 'w-9 h-2.5 -mt-1.5'
                      }`}
                    />
                  </div>
                </div>
              )}

              {/* 4. 點擊家具飄浮互動泡泡 */}
              {floatingFeedback && (
                <div
                  key={floatingFeedback.id}
                  style={{ left: `${floatingFeedback.xPct}%`, top: `${floatingFeedback.yPct}%` }}
                  className="island-pop-float pointer-events-none absolute z-[120] whitespace-nowrap rounded-2xl bg-slate-900/90 text-amber-100 border border-amber-300/60 px-3.5 py-1.5 text-xs font-extrabold shadow-lg"
                >
                  {floatingFeedback.text}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 底部狀態提示或已選取家具操作條 */}
        <div className="relative z-30 px-4 pb-4">
          {editMode && selectedPlacement ? (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-white/94 backdrop-blur rounded-2xl px-4 py-2.5 border border-amber-200 shadow-sm">
              <span className="text-xs font-extrabold text-slate-800">
                已選取：【{ISLAND_FURNITURE_BY_ID[selectedPlacement.itemId]?.name}】（舒適度 +
                {ISLAND_FURNITURE_BY_ID[selectedPlacement.itemId]?.comfort ?? 0}）
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleRotate()}
                  className="clay-btn inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-600 border-blue-800 text-white text-xs font-extrabold"
                >
                  <RotateCw className="w-3.5 h-3.5" /> 轉向
                </button>
                <button
                  type="button"
                  onClick={() => void handleRemove()}
                  className="clay-btn inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-500 border-rose-700 text-white text-xs font-extrabold"
                >
                  <Trash2 className="w-3.5 h-3.5" /> 收回倉庫
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold">
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border backdrop-blur-md ${phaseStyle.badgeClass}`}>
                <Eye className="w-3.5 h-3.5" />
                {editMode
                  ? '佈置模式：點選下方已擁有家具，再點擊島上發光空格擺放'
                  : '鑑賞實景模式：點擊小島上的建築、主角或寵物可觸發趣味互動！'}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 家具倉庫＆商店 / 主題切換 */}
      <div className="grid grid-cols-2 gap-2 bg-white/80 border-2 border-blue-100 p-1.5 rounded-2xl">
        <button
          type="button"
          onClick={() => {
            soundVfx.playClick();
            setTab('furniture');
          }}
          className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer ${
            tab === 'furniture' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-blue-50'
          }`}
        >
          家具與家園擺飾 ({ISLAND_FURNITURE.length})
        </button>
        <button
          type="button"
          onClick={() => {
            soundVfx.playClick();
            setTab('themes');
          }}
          className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer ${
            tab === 'themes' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-blue-50'
          }`}
        >
          小島主題風景 ({ISLAND_THEMES.length})
        </button>
      </div>

      {tab === 'furniture' && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {ISLAND_FURNITURE.map((item) => {
            const owned = ownedSet.has(item.id);
            const active = selectedFurnitureId === item.id && editMode;
            const canBuy = progress.coins >= item.coinPrice;
            return (
              <div
                key={item.id}
                className={`rounded-[22px] p-4 flex flex-col justify-between gap-3 rarity-card-${item.rarity} ${
                  active ? 'ring-3 ring-blue-500/50' : ''
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-extrabold">
                    <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">
                      {item.category}
                    </span>
                    <span className="text-emerald-700">舒適度 +{item.comfort}</span>
                  </div>
                  <div className="flex justify-center py-1">
                    <IslandFurnitureSprite itemId={item.id} className="w-16 h-16" />
                  </div>
                  <h4 className="font-display font-extrabold text-slate-900 text-sm">{item.name}</h4>
                  <p className="text-[11px] text-slate-500 leading-relaxed">{item.description}</p>
                </div>

                {owned ? (
                  <button
                    type="button"
                    onClick={() => {
                      soundVfx.playClick();
                      setSelectedInstanceId(null);
                      if (active) {
                        setSelectedFurnitureId(null);
                      } else {
                        setEditMode(true);
                        setSelectedFurnitureId(item.id);
                      }
                    }}
                    className={`clay-btn w-full py-2 rounded-xl text-xs font-extrabold ${
                      active
                        ? 'bg-emerald-500 border-emerald-700 text-white'
                        : 'bg-blue-600 border-blue-800 text-white'
                    }`}
                  >
                    {active ? '已選取（請點上方發光格）' : '選擇並擺放到小島'}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busy || !canBuy}
                    onClick={() => void handleBuyFurniture(item.id)}
                    className={`clay-btn w-full py-2 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1 ${
                      canBuy
                        ? 'bg-amber-400 border-amber-600 text-slate-900'
                        : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <Coins className="w-3.5 h-3.5" />
                    {item.coinPrice} 星光碎片購買
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {tab === 'themes' && (
        <div className="grid sm:grid-cols-3 gap-4">
          {ISLAND_THEMES.map((theme) => {
            const isCurrent = activeTheme.id === theme.id;
            const unlocked = theme.coinPrice === 0 || ownedSet.has(theme.assetId);
            return (
              <div
                key={theme.id}
                className={`rounded-[22px] p-5 flex flex-col justify-between gap-4 rarity-card-${theme.rarity}`}
              >
                <div className="space-y-2">
                  <div
                    className={`h-24 rounded-2xl bg-gradient-to-b ${theme.skyClass} border border-slate-200 flex items-end p-2 bg-cover bg-center`}
                    style={
                      getAssetUrl('island', theme.assetId)
                        ? { backgroundImage: `url(${getAssetUrl('island', theme.assetId)})` }
                        : undefined
                    }
                  />
                  <h4 className="font-display font-extrabold text-slate-900">{theme.name}</h4>
                  <p className="text-xs text-slate-500">{theme.description}</p>
                </div>
                <button
                  type="button"
                  disabled={busy || isCurrent || (!unlocked && progress.coins < theme.coinPrice)}
                  onClick={() => void handleSelectTheme(theme.id)}
                  className={`clay-btn w-full py-2.5 rounded-xl text-xs font-extrabold ${
                    isCurrent
                      ? 'bg-slate-200 border-slate-300 text-slate-500'
                      : unlocked
                        ? 'bg-blue-600 border-blue-800 text-white'
                        : progress.coins >= theme.coinPrice
                          ? 'bg-amber-400 border-amber-600 text-slate-900'
                          : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {isCurrent ? '目前使用中' : unlocked ? '切換此主題' : `${theme.coinPrice} 星光碎片解鎖`}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
