import { useEffect, useState } from 'react';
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
import { getActivePet, PetPreview } from '@modules/pet';
import { getEquippedMount, MountPreview } from '@modules/mount';
import { isFlyingPet } from '@data/catalogs/petCatalog';
import { isFlyingMount } from '@data/catalogs/mountCatalog';
import { soundVfx } from '@modules/sound-vfx';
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
  Coins,
  Heart,
  Palmtree,
  RotateCw,
  Sparkles,
  Trash2,
} from 'lucide-react';

interface IslandHomeViewProps {
  progress: PlayerProgress;
  onBack: () => void;
}

export function IslandHomeView({ progress, onBack }: IslandHomeViewProps) {
  const [selectedFurnitureId, setSelectedFurnitureId] = useState<string | null>(null);
  const [selectedInstanceId, setSelectedInstanceId] = useState<string | null>(null);
  const [tab, setTab] = useState<'furniture' | 'themes'>('furniture');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const ownedSet = new Set(progress.inventoryIds ?? []);
  const placements = progress.island?.placements ?? [];
  const activeTheme = ISLAND_THEME_BY_ID[progress.island?.themeId ?? 'sunny_meadow'] ?? ISLAND_THEMES[0];
  const themeBgUrl = getAssetUrl('island', activeTheme.assetId);
  const islandBonus = getIslandBonus(progress);
  const activePet = getActivePet(progress);
  const equippedMount = getEquippedMount(progress);
  const mountFlies = isFlyingMount(equippedMount?.mountId);
  const petFlies = isFlyingPet(activePet?.speciesId);

  const placementMap = new Map(placements.map((p) => [`${p.gridX},${p.gridY}`, p]));
  const selectedPlacement = placements.find((p) => p.instanceId === selectedInstanceId) ?? null;

  // 人物（有坐騎時直接騎乘於坐騎上）與出戰寵物於小島自主漫步／飛翔（飛天系可自由飛越家具上空）
  interface WalkerPos {
    x: number;
    y: number;
    facingLeft: boolean;
  }
  const [heroPos, setHeroPos] = useState<WalkerPos>({ x: 3, y: 2, facingLeft: false });
  const [petPos, setPetPos] = useState<WalkerPos>({ x: 4, y: 2, facingLeft: false });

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

    const heroTimer = window.setInterval(() => setHeroPos((p) => pickSpot(p, mountFlies)), 2800);
    const petTimer = window.setInterval(() => setPetPos((p) => pickSpot(p, petFlies)), 2200);

    return () => {
      window.clearInterval(heroTimer);
      window.clearInterval(petTimer);
    };
  }, [placements, mountFlies, petFlies]);

  const slabThemeClass =
    activeTheme.id === 'starlight_beach'
      ? 'island-slab-beach'
      : activeTheme.id === 'cloud_sanctuary'
        ? 'island-slab-sky'
        : '';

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
      setSelectedFurnitureId(itemId);
      setNotice(`已購得【${ISLAND_FURNITURE_BY_ID[itemId]?.name}】！現在點擊小島任一空格即可擺放！`);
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
      soundVfx.playClick();
      setSelectedInstanceId(existing.instanceId);
      setSelectedFurnitureId(null);
      return;
    }

    if (!selectedFurnitureId) {
      setSelectedInstanceId(null);
      setNotice('請先在下方選擇一件已擁有的家具，再點擊小島空格擺放！');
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

      {/* 2.5D 立體浮空個人小島舞台（人物、寵物、坐騎自由漫步） */}
      <div
        className={`relative rounded-[28px] border-3 border-blue-200 p-4 sm:p-6 pb-10 sm:pb-12 overflow-hidden shadow-lg bg-gradient-to-b ${activeTheme.skyClass}`}
        style={
          themeBgUrl
            ? { backgroundImage: `url(${themeBgUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
            : undefined
        }
      >
        {/* 裝飾漂浮雲朵 */}
        <div className="pointer-events-none absolute top-4 left-8 w-24 h-8 rounded-full bg-white/60 blur-[1px]" />
        <div className="pointer-events-none absolute top-8 right-12 w-32 h-9 rounded-full bg-white/55 blur-[1px]" />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 mb-2">
          <div className="inline-flex items-center gap-2 bg-white/88 backdrop-blur px-3.5 py-1.5 rounded-2xl border border-white shadow-xs">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span className="text-xs font-extrabold text-slate-800">
              {activeTheme.name}・已擺放 {placements.length} 件家具（主角、寵物與坐騎正在島上漫步）
            </span>
          </div>
        </div>

        {/* 2.5D 立體傾斜浮空島板塊 */}
        <div className="island-stage-3d overflow-x-auto pb-8 pt-2">
          <div
            className={`island-slab-3d ${slabThemeClass} relative mx-auto rounded-3xl p-3 sm:p-4 border-4 bg-gradient-to-b ${activeTheme.groundClass} min-w-[520px] max-w-[780px]`}
          >
            {/* 8 × 5 網格草地（立體瓷磚感） */}
            <div
              className="grid gap-1.5 relative"
              style={{ gridTemplateColumns: `repeat(${ISLAND_GRID_COLS}, minmax(0, 1fr))` }}
            >
              {Array.from({ length: ISLAND_GRID_ROWS }).map((_, y) =>
                Array.from({ length: ISLAND_GRID_COLS }).map((__, x) => {
                  const placed = placementMap.get(`${x},${y}`);
                  const isSelected = placed && placed.instanceId === selectedInstanceId;
                  return (
                    <button
                      key={`${x}-${y}`}
                      type="button"
                      onClick={() => void handleGridClick(x, y)}
                      className={`aspect-square rounded-xl border-2 flex items-center justify-center transition cursor-pointer ${
                        isSelected
                          ? 'bg-amber-100/95 border-amber-500 ring-2 ring-amber-300 scale-105 z-20'
                          : placed
                            ? 'bg-white/45 border-white/60 hover:bg-white/75'
                            : selectedFurnitureId
                              ? 'bg-white/25 border-dashed border-white/75 hover:bg-white/50'
                              : (x + y) % 2 === 0
                                ? 'bg-white/10 border-white/20 hover:bg-white/25'
                                : 'bg-black/5 border-white/15 hover:bg-white/20'
                      }`}
                      title={placed ? ISLAND_FURNITURE_BY_ID[placed.itemId]?.name : `格子 (${x + 1}, ${y + 1})`}
                    >
                      {placed && (
                        <div className="island-standee pointer-events-none">
                          <IslandFurnitureSprite
                            itemId={placed.itemId}
                            rotation={placed.rotation}
                            className="w-11 h-11 sm:w-13 sm:h-13"
                          />
                        </div>
                      )}
                    </button>
                  );
                }),
              )}
            </div>

            {/* 自由漫步的 2.5D 立體角色層（pointer-events-none 避免擋住點格擺放家具） */}
            <div className="pointer-events-none absolute inset-3 sm:inset-4">
              {/* 主角（有坐騎時直接騎在坐騎上！飛天坐騎則翱翔在島嶼上空） */}
              <div
                className="absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-[2200ms] ease-in-out"
                style={{
                  left: `${((heroPos.x + 0.5) / ISLAND_GRID_COLS) * 100}%`,
                  top: `${((heroPos.y + 0.5) / ISLAND_GRID_ROWS) * 100}%`,
                  zIndex: (mountFlies ? 40 : 20) + heroPos.y * 2,
                }}
              >
                <div className="island-standee flex flex-col items-center">
                  <div
                    className={mountFlies ? 'island-flyer-soar' : 'island-walker-bob'}
                    style={{ transform: heroPos.facingLeft ? 'scaleX(-1)' : undefined }}
                  >
                    {equippedMount ? (
                      <div className="relative flex items-center justify-center">
                        <MountPreview mountId={equippedMount.mountId} className="w-16 h-14 sm:w-18 sm:h-16" />
                        <div className="absolute -top-2.5 sm:-top-3 left-[44%] -translate-x-1/2 rotate-3">
                          <AvatarPreview
                            avatar={progress.avatar}
                            equipment={progress.equipment}
                            heroClass={progress.heroClass}
                            className="w-10 h-11 sm:w-11 sm:h-12"
                          />
                        </div>
                      </div>
                    ) : (
                      <AvatarPreview
                        avatar={progress.avatar}
                        equipment={progress.equipment}
                        heroClass={progress.heroClass}
                        className="w-14 h-16 sm:w-16 sm:h-18"
                      />
                    )}
                  </div>
                  <div
                    className={`rounded-full bg-slate-900/30 blur-[1px] ${
                      mountFlies ? 'w-8 h-2 mt-4 opacity-50' : 'w-11 h-2.5 -mt-1.5'
                    }`}
                  />
                </div>
              </div>

              {/* 出戰寵物（飛天寵物高空盤旋，陸地寵物草地漫步） */}
              {activePet && (
                <div
                  className="absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-[1800ms] ease-in-out"
                  style={{
                    left: `${((petPos.x + 0.5) / ISLAND_GRID_COLS) * 100}%`,
                    top: `${((petPos.y + 0.5) / ISLAND_GRID_ROWS) * 100}%`,
                    zIndex: (petFlies ? 45 : 21) + petPos.y * 2,
                  }}
                >
                  <div className="island-standee flex flex-col items-center">
                    <div
                      className={petFlies ? 'island-flyer-soar' : 'island-walker-bob'}
                      style={{ transform: petPos.facingLeft ? 'scaleX(-1)' : undefined }}
                    >
                      <PetPreview
                        speciesId={activePet.speciesId}
                        outfitId={activePet.outfitId}
                        accessoryId={activePet.accessoryId}
                        className="w-11 h-11 sm:w-12 sm:h-12"
                      />
                    </div>
                    <div
                      className={`rounded-full bg-slate-900/25 blur-[1px] ${
                        petFlies ? 'w-6 h-1.5 mt-4 opacity-45' : 'w-7 h-2 -mt-1'
                      }`}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 選取已擺放家具的操作條 */}
        {selectedPlacement && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 bg-white/92 backdrop-blur rounded-2xl px-4 py-2.5 border border-amber-200 shadow-sm">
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
        )}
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
            const active = selectedFurnitureId === item.id;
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
                      setSelectedFurnitureId(active ? null : item.id);
                    }}
                    className={`clay-btn w-full py-2 rounded-xl text-xs font-extrabold ${
                      active
                        ? 'bg-emerald-500 border-emerald-700 text-white'
                        : 'bg-blue-600 border-blue-800 text-white'
                    }`}
                  >
                    {active ? '已選取（請點上方空格）' : '選擇並擺放到小島'}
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
                  <div className={`h-24 rounded-2xl bg-gradient-to-b ${theme.skyClass} border border-slate-200 flex items-end p-2`}>
                    <div className={`w-full h-8 rounded-xl bg-gradient-to-r ${theme.groundClass}`} />
                  </div>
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
