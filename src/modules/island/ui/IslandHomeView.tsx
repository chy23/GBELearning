import { useState } from 'react';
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

  const placementMap = new Map(placements.map((p) => [`${p.gridX},${p.gridY}`, p]));
  const selectedPlacement = placements.find((p) => p.instanceId === selectedInstanceId) ?? null;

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

      {/* 互動 8×5 個人小島舞台 */}
      <div
        className={`relative rounded-[28px] border-3 border-blue-200 p-4 sm:p-6 overflow-hidden shadow-lg bg-gradient-to-b ${activeTheme.skyClass}`}
        style={
          themeBgUrl
            ? { backgroundImage: `url(${themeBgUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
            : undefined
        }
      >
        {/* 主角與寵物坐騎家園迎賓列 */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="inline-flex items-center gap-2 bg-white/85 backdrop-blur px-3.5 py-1.5 rounded-2xl border border-white shadow-xs">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span className="text-xs font-extrabold text-slate-800">
              {activeTheme.name}・已擺放 {placements.length} 件家具
            </span>
          </div>

          <div className="flex items-end gap-1.5 bg-white/75 backdrop-blur px-3 py-1 rounded-2xl border border-white">
            <AvatarPreview avatar={progress.avatar} equipment={progress.equipment} className="w-11 h-12" />
            {activePet && (
              <PetPreview
                speciesId={activePet.speciesId}
                outfitId={activePet.outfitId}
                accessoryId={activePet.accessoryId}
                className="w-9 h-9"
              />
            )}
            {equippedMount && <MountPreview mountId={equippedMount.mountId} className="w-10 h-9" />}
          </div>
        </div>

        {/* 8 × 5 網格草地 */}
        <div className={`rounded-3xl p-2.5 sm:p-3 border-b-4 bg-gradient-to-b ${activeTheme.groundClass} shadow-inner overflow-x-auto`}>
          <div
            className="grid gap-1.5 min-w-[480px]"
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
                        ? 'bg-amber-100/95 border-amber-500 ring-2 ring-amber-300 scale-105'
                        : placed
                          ? 'bg-white/75 border-white/80 hover:bg-white/95'
                          : selectedFurnitureId
                            ? 'bg-white/25 border-dashed border-white/70 hover:bg-white/50'
                            : 'bg-black/5 border-white/25 hover:bg-white/20'
                    }`}
                    title={placed ? ISLAND_FURNITURE_BY_ID[placed.itemId]?.name : `格子 (${x + 1}, ${y + 1})`}
                  >
                    {placed && (
                      <IslandFurnitureSprite
                        itemId={placed.itemId}
                        rotation={placed.rotation}
                        className="w-10 h-10 sm:w-12 sm:h-12"
                      />
                    )}
                  </button>
                );
              }),
            )}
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
