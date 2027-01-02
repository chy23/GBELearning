import { useMemo, useState } from 'react';
import type { PlayerProgress } from '@core/types';
import { appStore } from '@core/store';
import { EQUIPMENT_BY_ID, getClassLabel } from '@data/catalogs/equipmentCatalog';
import type { ItemRarity } from '@data/catalogs/equipmentCatalog';
import { getAssetUrl, getGearIconUrl } from '@data/assets/assetManifest';
import { canEquipGearForClass, equipGearItem, isNovicePlayer } from '../logic/statsCalculator';
import {
  bulkSellItems,
  getInUseCount,
  getInventoryCounts,
  getMaxSellableCount,
  resolveBackpackItem,
  usePetFoodFromBackpack,
} from '../logic/backpackEngine';
import type { BackpackCategory, ResolvedBackpackItem } from '../logic/backpackEngine';
import { soundVfx } from '@modules/sound-vfx';
import { isSubFeatureEnabledGlobal } from '@modules/index';
import {
  AlertTriangle,
  ArrowLeft,
  Backpack,
  Coins,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Check,
  Sparkles,
  PawPrint,
} from 'lucide-react';

interface BackpackViewProps {
  progress: PlayerProgress;
  shopEnabled?: boolean;
  coopSquadEnabled?: boolean;
  onBack: () => void;
  onOpenShop: () => void;
}

const RARITY_BADGE: Record<ItemRarity, string> = {
  common: 'bg-slate-100 text-slate-700 border-slate-300',
  uncommon: 'bg-emerald-50 text-emerald-700 border-emerald-300',
  rare: 'bg-sky-50 text-sky-700 border-sky-300',
  epic: 'bg-purple-50 text-purple-700 border-purple-300',
  legendary: 'bg-amber-50 text-amber-800 border-amber-400',
  mythic: 'bg-rose-50 text-rose-700 border-rose-400',
  eternal: 'bg-slate-900 text-amber-300 border-amber-400',
};

const HIGH_RARITY_PROTECTED = new Set<ItemRarity>(['epic', 'legendary', 'mythic', 'eternal']);

type FilterTab = 'all' | 'equipment' | 'tactical' | 'pet' | 'island';

interface BackpackRow {
  meta: ResolvedBackpackItem;
  ownedCount: number;
  inUseCount: number;
  maxSellable: number;
}

export function BackpackView({
  progress,
  shopEnabled = true,
  coopSquadEnabled = true,
  onBack,
  onOpenShop,
}: BackpackViewProps) {
  const [filter, setFilter] = useState<FilterTab>('all');
  const [sellCart, setSellCart] = useState<Record<string, number>>({});
  const [showHighRaritySellConfirm, setShowHighRaritySellConfirm] = useState(false);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const currentClass = progress.heroClass ?? 'swordsman';
  const novice = isNovicePlayer(progress);

  const rows = useMemo<BackpackRow[]>(() => {
    const counts = getInventoryCounts(progress);
    const list: BackpackRow[] = [];
    for (const [id, ownedCount] of counts.entries()) {
      const meta = resolveBackpackItem(id);
      if (!meta) continue;
      list.push({
        meta,
        ownedCount,
        inUseCount: getInUseCount(progress, id),
        maxSellable: getMaxSellableCount(progress, id),
      });
    }
    const order: Record<BackpackCategory, number> = {
      equipment: 0,
      tactical: 1,
      pet_food: 2,
      pet_cosmetic: 3,
      island_furniture: 4,
      island_theme: 5,
    };
    return list.sort((a, b) => {
      if (order[a.meta.category] !== order[b.meta.category]) {
        return order[a.meta.category] - order[b.meta.category];
      }
      return a.meta.name.localeCompare(b.meta.name, 'zh-Hant');
    });
  }, [progress]);

  const filteredRows = rows.filter((r) => {
    if (filter === 'all') return true;
    if (filter === 'equipment') return r.meta.category === 'equipment';
    if (filter === 'tactical') return r.meta.category === 'tactical';
    if (filter === 'pet') return r.meta.category === 'pet_food' || r.meta.category === 'pet_cosmetic';
    return r.meta.category === 'island_furniture' || r.meta.category === 'island_theme';
  });

  const totalUniqueCount = rows.length;
  const totalItemStackCount = rows.reduce((sum, r) => sum + r.ownedCount, 0);

  // 計算批量賣出總計
  const sellSummary = useMemo(() => {
    let totalItems = 0;
    let totalEarned = 0;
    for (const row of rows) {
      const qty = Math.min(sellCart[row.meta.id] ?? 0, row.maxSellable);
      if (qty > 0) {
        totalItems += qty;
        totalEarned += qty * row.meta.sellPrice;
      }
    }
    return { totalItems, totalEarned };
  }, [rows, sellCart]);

  function adjustSellQty(itemId: string, delta: number, maxSellable: number) {
    setSellCart((prev) => {
      const current = prev[itemId] ?? 0;
      const next = Math.max(0, Math.min(maxSellable, current + delta));
      if (next === 0) {
        const copy = { ...prev };
        delete copy[itemId];
        return copy;
      }
      return { ...prev, [itemId]: next };
    });
  }

  function setSellQtyMax(itemId: string, maxSellable: number) {
    if (maxSellable <= 0) return;
    setSellCart((prev) => ({ ...prev, [itemId]: maxSellable }));
  }

  // 篩出待賣出清單中的「史詩級以上（史詩／傳說／神話／永恆）」裝備，供賣出前防呆提醒
  const protectedEpicPlusInCart = useMemo(() => {
    return rows
      .filter((row) => {
        const qty = Math.min(sellCart[row.meta.id] ?? 0, row.maxSellable);
        if (qty <= 0) return false;
        const gear = row.meta.category === 'equipment' ? EQUIPMENT_BY_ID[row.meta.id] : undefined;
        return Boolean(gear && HIGH_RARITY_PROTECTED.has(gear.rarity));
      })
      .map((row) => ({
        id: row.meta.id,
        name: row.meta.name,
        rarityLabel: row.meta.rarityLabel ?? '史詩',
        qty: Math.min(sellCart[row.meta.id] ?? 0, row.maxSellable),
      }));
  }, [rows, sellCart]);

  function handleRequestBulkSell() {
    if (sellSummary.totalItems === 0) return;
    if (protectedEpicPlusInCart.length > 0) {
      soundVfx.playClick();
      setShowHighRaritySellConfirm(true);
      return;
    }
    void executeBulkSell();
  }

  function handleReturnProtectedToBackpack() {
    soundVfx.playClick();
    setShowHighRaritySellConfirm(false);
    setSellCart((prev) => {
      const next = { ...prev };
      for (const item of protectedEpicPlusInCart) {
        delete next[item.id];
      }
      return next;
    });
    setNotice('🎒 已將史詩級以上裝備放回背包，未進行賣出！');
  }

  async function executeBulkSell() {
    const entries = Object.entries(sellCart)
      .filter(([, qty]) => qty > 0)
      .map(([itemId, quantity]) => ({ itemId, quantity }));
    if (entries.length === 0) return;

    setShowHighRaritySellConfirm(false);
    setBusy(true);
    setNotice('');
    try {
      const res = bulkSellItems(progress, entries);
      if (!res.ok || !res.nextProgress) {
        setNotice(`⚠️ ${res.error ?? '批量賣出失敗'}`);
        return;
      }
      await appStore.updateProgress(() => res.nextProgress!, 'backpack_bulk_sell');
      soundVfx.playCoin();
      setSellCart({});
      setNotice(`💰 已成功批量賣出 ${res.totalItems} 件物品，獲得 +${res.totalEarned} 星光碎片！`);
    } finally {
      setBusy(false);
    }
  }

  async function handleEquip(itemId: string) {
    setBusy(true);
    setNotice('');
    try {
      const res = equipGearItem(progress, itemId);
      if (!res.ok || !res.nextProgress) {
        setNotice(`⚠️ ${res.error ?? '裝備失敗'}`);
        return;
      }
      await appStore.updateProgress(() => res.nextProgress!, `backpack_equip_${itemId}`);
      soundVfx.playEquip();
      const item = EQUIPMENT_BY_ID[itemId];
      setNotice(`✨ 已換上【${item?.name ?? itemId}】！`);
    } finally {
      setBusy(false);
    }
  }

  async function handleUseFood(foodId: string) {
    setBusy(true);
    setNotice('');
    try {
      const res = usePetFoodFromBackpack(progress, foodId, 1);
      if (!res.ok || !res.nextProgress) {
        setNotice(`⚠️ ${res.error ?? '餵食失敗'}`);
        return;
      }
      await appStore.updateProgress(() => res.nextProgress!, `backpack_feed_${foodId}`);
      soundVfx.playLoot();
      setNotice(
        res.leveledUp
          ? '🎉 餵食成功！出戰寵物開心升級了！'
          : '🐾 餵食成功！出戰寵物親密度上升！',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-5 pb-32">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-sm font-semibold text-slate-700 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> 返回大廳
          </button>
          <div>
            <h2 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
              <Backpack className="w-5 h-5 text-indigo-600" /> 冒險背包（裝備＆道具倉庫）
            </h2>
            <p className="text-xs text-slate-500">
              共收納 {totalUniqueCount} 種・{totalItemStackCount} 件物品｜可用 ＋ / － 選擇數量批量賣出換取星光碎片
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-sm font-extrabold">
            <Coins className="w-4 h-4 text-amber-500" /> {progress.coins}
          </div>
          {shopEnabled && (
            <button
              type="button"
              onClick={onOpenShop}
              className="clay-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-blue-600 border-blue-800 text-white text-xs sm:text-sm font-extrabold"
            >
              <ShoppingBag className="w-4 h-4" /> 前往商店（批量買入）
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm font-bold text-emerald-800">
          {notice}
        </div>
      )}

      {/* 分類篩選頁籤 */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 bg-slate-100 p-1.5 rounded-2xl">
        {[
          { id: 'all' as const, label: `全部物品 (${rows.length})` },
          {
            id: 'equipment' as const,
            label: `裝備武器 (${rows.filter((r) => r.meta.category === 'equipment').length})`,
          },
          {
            id: 'tactical' as const,
            label: `戰術道具 (${rows.filter((r) => r.meta.category === 'tactical').length})`,
          },
          {
            id: 'pet' as const,
            label: `寵物點心＆裝扮 (${rows.filter((r) => r.meta.category === 'pet_food' || r.meta.category === 'pet_cosmetic').length})`,
          },
          {
            id: 'island' as const,
            label: `小島家具＆主題 (${rows.filter((r) => r.meta.category === 'island_furniture' || r.meta.category === 'island_theme').length})`,
          },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setFilter(t.id)}
            className={`min-h-[42px] py-2 px-2 rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer ${
              filter === t.id ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* 跨職業裝備賣出與未來組隊交換說明 */}
      <div className="rounded-2xl bg-indigo-50/85 border border-indigo-200 px-4 py-2.5 text-xs font-bold text-indigo-900">
        💡 關卡掉落物涵蓋四大職業裝備！<strong>精良級裝備不限職業皆可穿戴</strong>；其餘跨職業裝備目前可直接批量賣出換取星光碎片，未來開放 3～5 人組隊後亦可與隊友進行「同等級裝備交換」！
      </div>

      {filteredRows.length === 0 ? (
        <div className="clay-card p-10 text-center space-y-2">
          <div className="text-base font-extrabold text-slate-700">此分類目前沒有收納物品</div>
          <p className="text-xs text-slate-500">可以到商店批量採購裝備、寵物點心與小島家具，或透過打怪收集裝備！</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredRows.map(({ meta, ownedCount, inUseCount, maxSellable }) => {
            const sellQty = Math.min(sellCart[meta.id] ?? 0, maxSellable);
            const gear = meta.category === 'equipment' ? EQUIPMENT_BY_ID[meta.id] : undefined;
            const classMatches = !gear || canEquipGearForClass(gear, currentClass, !novice);
            const isUncommonCrossClass =
              Boolean(!novice && gear && gear.rarity === 'uncommon' && gear.classReq !== 'all' && gear.classReq !== currentClass);
            const isLockedCrossClass = Boolean(gear && !classMatches);
            const isHeroEquipped =
              gear &&
              ((gear.slot === 'outfit' && progress.avatar.outfitId === gear.id) ||
                (gear.slot === 'weapon' && progress.equipment.weaponId === gear.id) ||
                (gear.slot === 'armor' && progress.equipment.armorId === gear.id) ||
                (gear.slot === 'accessory' && progress.equipment.accessoryId === gear.id));

            return (
              <div
                key={meta.id}
                className={`rounded-[22px] p-4 flex flex-col justify-between gap-3 transition bg-white border-2 ${
                  sellQty > 0
                    ? 'border-amber-400 ring-2 ring-amber-200'
                    : meta.rarity
                      ? `rarity-card-${meta.rarity}`
                      : 'border-slate-200 shadow-xs'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span
                      className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${
                        meta.rarity
                          ? RARITY_BADGE[meta.rarity]
                          : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                      }`}
                    >
                      {meta.rarityLabel ? `${meta.rarityLabel}・` : ''}
                      {meta.categoryLabel}
                    </span>

                    <div className="flex items-center gap-1">
                      <span className="text-xs font-display font-extrabold px-2.5 py-0.5 rounded-full bg-slate-900 text-white">
                        × {ownedCount}
                      </span>
                      {inUseCount > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                          <Check className="w-3 h-3" /> {isHeroEquipped ? '裝備中' : '使用中'}
                        </span>
                      )}
                      {isUncommonCrossClass && (
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                          ✨ 精良不限職業
                        </span>
                      )}
                      {isLockedCrossClass && (
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-violet-100 text-violet-800 border border-violet-300">
                          🔄 跨職業（可賣／未來可換）
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    {(() => {
                      const iconUrl = gear
                        ? getGearIconUrl(gear)
                        : meta.category === 'tactical'
                          ? getAssetUrl('tactical', meta.id)
                          : meta.category === 'pet_food' || meta.category === 'pet_cosmetic'
                            ? getAssetUrl('pet-cosmetics', meta.id)
                            : meta.category === 'island_furniture' || meta.category === 'island_theme'
                              ? getAssetUrl('island', meta.id)
                              : null;
                      return iconUrl ? (
                        <img
                          src={iconUrl}
                          alt={meta.name}
                          className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200/80 p-1 object-contain shrink-0"
                        />
                      ) : null;
                    })()}
                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-extrabold text-slate-800">{meta.name}</h3>
                      <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{meta.description}</p>
                    </div>
                  </div>

                  {meta.statsSummary.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 text-[11px] font-extrabold">
                      {meta.statsSummary.map((s) => (
                        <span key={s} className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700">
                          {s}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-100">
                  {/* 快速穿戴 / 使用寵物點心 */}
                  {gear && !isHeroEquipped && (
                    <button
                      type="button"
                      disabled={busy || !classMatches}
                      onClick={() => void handleEquip(gear.id)}
                      className="clay-btn w-full py-2 rounded-xl bg-blue-600 border-blue-800 disabled:bg-slate-200 disabled:border-slate-300 disabled:text-slate-500 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {classMatches
                        ? isUncommonCrossClass
                          ? '立即穿戴（精良不限職業）'
                          : '立即穿戴裝備'
                        : novice
                          ? `🔒 限 Lv.10 選好【${getClassLabel(gear.classReq)}】後穿戴`
                          : `限【${getClassLabel(gear.classReq)}】（可賣出／小隊同階交換）`}
                    </button>
                  )}

                  {meta.category === 'pet_food' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleUseFood(meta.id)}
                      className="clay-btn w-full py-2 rounded-xl bg-pink-500 border-pink-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1"
                    >
                      <PawPrint className="w-3.5 h-3.5" /> 餵食出戰寵物 (消耗 1)
                    </button>
                  )}

                  {/* 賣出數量加減控制器 */}
                  {isSubFeatureEnabledGlobal('backpack.sell') && maxSellable > 0 ? (
                    <div className="flex items-center justify-between gap-2 bg-amber-50/80 border border-amber-200 rounded-xl px-2.5 py-1.5">
                      <div className="text-[11px] font-bold text-amber-900">
                        賣出價 <span className="font-display font-extrabold">{meta.sellPrice}</span>
                        <span className="text-amber-700 ml-1">(可賣 {maxSellable})</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={sellQty <= 0}
                          onClick={() => adjustSellQty(meta.id, -1, maxSellable)}
                          aria-label="減少賣出數量"
                          className="w-7 h-7 rounded-lg bg-white border border-amber-300 hover:bg-amber-100 disabled:opacity-40 flex items-center justify-center text-slate-800 cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="min-w-[26px] text-center text-xs font-display font-extrabold text-slate-900">
                          {sellQty}
                        </span>
                        <button
                          type="button"
                          disabled={sellQty >= maxSellable}
                          onClick={() => adjustSellQty(meta.id, 1, maxSellable)}
                          aria-label="增加賣出數量"
                          className="w-7 h-7 rounded-lg bg-amber-400 border border-amber-500 hover:bg-amber-500 disabled:opacity-40 flex items-center justify-center text-slate-900 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                        {maxSellable > 1 && (
                          <button
                            type="button"
                            onClick={() => setSellQtyMax(meta.id, maxSellable)}
                            className="px-1.5 py-1 rounded-md bg-white border border-amber-300 hover:bg-amber-100 text-[10px] font-extrabold text-amber-800 cursor-pointer"
                          >
                            全選
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="text-[11px] font-semibold text-slate-400 text-center py-1">
                      {meta.category === 'tactical'
                        ? coopSquadEnabled
                          ? '戰鬥輔助道具（可於「守望者小隊」物資架交換／贈送）'
                          : '戰鬥輔助道具（可於答題戰鬥中施放）'
                        : meta.isStarter
                          ? '新手專屬物品（不可賣出）'
                          : inUseCount > 0
                            ? '目前裝備／擺放中（卸下後才可賣出）'
                            : '永久收藏品（不可賣出）'}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 固定底部批量賣出結算列 */}
      {sellSummary.totalItems > 0 && (
        <div className="fixed bottom-16 lg:bottom-4 inset-x-0 z-40 px-4">
          <div className="max-w-3xl mx-auto rounded-2xl bg-slate-900 text-white border-2 border-amber-400 shadow-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-900 flex items-center justify-center font-extrabold">
                <Coins className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-extrabold">
                  已選擇賣出 <span className="text-amber-300">{sellSummary.totalItems}</span> 件物品
                </div>
                <div className="text-xs text-slate-300">
                  預計獲得 <strong className="text-emerald-300">+{sellSummary.totalEarned}</strong> 星光碎片
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSellCart({})}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> 清空
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleRequestBulkSell}
                className="clay-btn px-5 py-2 rounded-xl bg-amber-400 border-amber-600 text-slate-900 text-xs sm:text-sm font-extrabold"
              >
                {busy ? '處理中…' : `確認批量賣出 (+${sellSummary.totalEarned})`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 賣出史詩級以上裝備二次確認彈窗（提醒未來開放組隊可交換） */}
      {showHighRaritySellConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="clay-card max-w-md w-full p-6 space-y-4 text-center">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <h3 className="font-display text-xl font-extrabold text-slate-900">
              珍稀裝備賣出提醒
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed font-semibold">
              未來可能開放組隊系統，開放後裝備可以交換，你確定要賣出嗎？
            </p>
            <div className="rounded-2xl bg-purple-50 border border-purple-200 p-3 text-left space-y-1.5 max-h-40 overflow-y-auto">
              <div className="text-[11px] font-extrabold text-purple-800">即將賣出的史詩級以上裝備：</div>
              {protectedEpicPlusInCart.map((item) => (
                <div key={item.id} className="flex items-center justify-between text-xs font-bold text-slate-800">
                  <span>
                    【{item.rarityLabel}】{item.name}
                  </span>
                  <span className="text-purple-700">× {item.qty}</span>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                disabled={busy}
                onClick={handleReturnProtectedToBackpack}
                className="clay-btn py-2.5 rounded-xl bg-blue-600 border-blue-800 text-white text-sm font-extrabold cursor-pointer"
              >
                放回背包
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void executeBulkSell()}
                className="clay-btn py-2.5 rounded-xl bg-rose-500 border-rose-700 text-white text-sm font-extrabold cursor-pointer"
              >
                確定賣出
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
