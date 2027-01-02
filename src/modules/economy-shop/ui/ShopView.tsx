import { useMemo, useState } from 'react';
import type { HeroClass, PlayerProgress } from '@core/types';
import { appStore } from '@core/store';
import { eventBus } from '@core/event-bus';
import {
  getClassLabel,
  getGearBySlot,
  getRarityLabel,
  getSlotLabel,
  getTotalBadges,
} from '@data/catalogs/equipmentCatalog';
import type { GearItem, GearSlot, ItemRarity } from '@data/catalogs/equipmentCatalog';
import { PET_COSMETICS, PET_FOODS } from '@data/catalogs/petCatalog';
import { ISLAND_FURNITURE } from '@data/catalogs/islandCatalog';
import { getAssetUrl, getGearIconUrl } from '@data/assets/assetManifest';
import { getStoryClassLabel, localizeGearItem } from '@modules/story-theme';
import {
  computeCombatStats,
  equipGearItem,
  exchangeGearWithBadges,
  getOwnedInventorySet,
} from '../logic/statsCalculator';
import {
  bulkBuyItems,
  getInventoryCounts,
  resolveBackpackItem,
} from '../logic/backpackEngine';
import { soundVfx } from '@modules/sound-vfx';
import { isSubFeatureEnabledGlobal } from '@modules/index';
import {
  ArrowLeft,
  Backpack,
  Coins,
  ShoppingBag,
  Swords,
  Shield,
  Sparkles,
  Heart,
  Check,
  Clover,
  Award,
  Flame,
  Minus,
  Plus,
  Trash2,
} from 'lucide-react';

interface ShopViewProps {
  progress: PlayerProgress;
  onBack: () => void;
  onOpenBackpack?: () => void;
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

type ShopTab = GearSlot | 'pet_items' | 'island_items';

export function ShopView({ progress, onBack, onOpenBackpack }: ShopViewProps) {
  const shopTabs: Array<{ id: ShopTab; label: string }> = [
    { id: 'weapon', label: getSlotLabel('weapon') },
    { id: 'armor', label: getSlotLabel('armor') },
    { id: 'outfit', label: getSlotLabel('outfit') },
    { id: 'accessory', label: getSlotLabel('accessory') },
    { id: 'pet_items', label: '寵物點心＆裝扮' },
    { id: 'island_items', label: '小島家具' },
  ];
  const allowGearShop = isSubFeatureEnabledGlobal('shop.gear');
  const allowPetFoodShop = isSubFeatureEnabledGlobal('shop.pet_food');
  const allowFurnitureShop = isSubFeatureEnabledGlobal('shop.furniture');
  const visibleShopTabs = shopTabs.filter((t) => {
    if (t.id === 'pet_items') return allowPetFoodShop;
    if (t.id === 'island_items') return allowFurnitureShop;
    return allowGearShop;
  });
  const [activeTab, setActiveTab] = useState<ShopTab>(() => visibleShopTabs[0]?.id ?? 'weapon');
  const [weaponClassFilter, setWeaponClassFilter] = useState<HeroClass | 'all'>(
    () => progress.heroClass ?? 'swordsman',
  );
  const [buyCart, setBuyCart] = useState<Record<string, number>>({});
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const stats = computeCombatStats(progress);
  const ownedSet = getOwnedInventorySet(progress);
  const invCounts = useMemo(() => getInventoryCounts(progress), [progress]);
  const totalBadges = getTotalBadges(progress.badges);
  const currentClass = progress.heroClass ?? 'swordsman';

  const gearItems: GearItem[] =
    activeTab === 'weapon' || activeTab === 'armor' || activeTab === 'outfit' || activeTab === 'accessory'
      ? getGearBySlot(activeTab).filter((item) => {
          if (activeTab !== 'weapon' || weaponClassFilter === 'all') return true;
          return item.classReq === weaponClassFilter;
        })
      : [];

  const cartSummary = useMemo(() => {
    let totalItems = 0;
    let totalCost = 0;
    for (const [itemId, qty] of Object.entries(buyCart)) {
      if (qty <= 0) continue;
      const meta = resolveBackpackItem(itemId);
      if (!meta || meta.buyPrice === null) continue;
      totalItems += qty;
      totalCost += meta.buyPrice * qty;
    }
    return { totalItems, totalCost };
  }, [buyCart]);

  function adjustBuyQty(itemId: string, delta: number) {
    setBuyCart((prev) => {
      const current = prev[itemId] ?? 0;
      const next = Math.max(0, Math.min(99, current + delta));
      if (next === 0) {
        const copy = { ...prev };
        delete copy[itemId];
        return copy;
      }
      return { ...prev, [itemId]: next };
    });
  }

  function isEquipped(item: GearItem): boolean {
    if (item.slot === 'outfit') return progress.avatar.outfitId === item.id;
    if (item.slot === 'weapon') return progress.equipment.weaponId === item.id;
    if (item.slot === 'armor') return progress.equipment.armorId === item.id;
    return progress.equipment.accessoryId === item.id;
  }

  async function handleConfirmBulkBuy() {
    const entries = Object.entries(buyCart)
      .filter(([, qty]) => qty > 0)
      .map(([itemId, quantity]) => ({ itemId, quantity }));
    if (entries.length === 0) return;

    setBusyId('__bulk__');
    setNotice('');
    try {
      const res = bulkBuyItems(progress, entries);
      if (!res.ok || !res.nextProgress) {
        setNotice(`⚠️ ${res.error ?? '批量購買失敗'}`);
        return;
      }
      await appStore.updateProgress(() => res.nextProgress!, 'shop_bulk_buy');
      soundVfx.playCoin();
      eventBus.emit('shop:item_purchased', { itemId: entries[0].itemId, cost: res.totalCost ?? 0 });
      setBuyCart({});
      setNotice(`🎉 批量購買成功！共購入 ${res.totalItems} 件物品（花費 ${res.totalCost} 星光碎片），已全數放入背包！`);
    } finally {
      setBusyId(null);
    }
  }

  async function handleExchangeBadges(item: GearItem) {
    setBusyId(item.id);
    setNotice('');
    try {
      const res = exchangeGearWithBadges(progress, item.id);
      if (!res.ok || !res.nextProgress) {
        setNotice(`⚠️ ${res.error ?? '兌換失敗'}`);
        return;
      }
      await appStore.updateProgress(() => res.nextProgress!, `shop_badge_${item.id}`);
      soundVfx.playLoot();
      setNotice(`🏅 成功以 ${item.badgePrice} 枚徽章兌換【${item.name}】，已放入背包！`);
    } finally {
      setBusyId(null);
    }
  }

  async function handleEquip(item: GearItem) {
    setBusyId(item.id);
    setNotice('');
    try {
      const res = equipGearItem(progress, item.id);
      if (!res.ok || !res.nextProgress) {
        setNotice(`⚠️ ${res.error ?? '裝備失敗'}`);
        return;
      }
      await appStore.updateProgress(() => res.nextProgress!, `shop_equip_${item.id}`);
      soundVfx.playEquip();
      setNotice(`✨ 已換上【${item.name}】，戰鬥力即時更新！`);
    } finally {
      setBusyId(null);
    }
  }

  function renderStepper(itemId: string, unitPrice: number) {
    const qty = buyCart[itemId] ?? 0;
    return (
      <div className="flex items-center justify-between gap-2 bg-amber-50/90 border border-amber-200 rounded-xl px-2.5 py-1.5">
        <div className="text-[11px] font-bold text-amber-900 inline-flex items-center gap-1">
          <Coins className="w-3.5 h-3.5 text-amber-500" />
          <span className="font-display font-extrabold">{unitPrice}</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={qty <= 0}
            onClick={() => adjustBuyQty(itemId, -1)}
            aria-label="減少購買數量"
            className="w-7 h-7 rounded-lg bg-white border border-amber-300 hover:bg-amber-100 disabled:opacity-40 flex items-center justify-center text-slate-800 cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="min-w-[26px] text-center text-xs font-display font-extrabold text-slate-900">
            {qty}
          </span>
          <button
            type="button"
            onClick={() => adjustBuyQty(itemId, 1)}
            aria-label="增加購買數量"
            className="w-7 h-7 rounded-lg bg-amber-400 border border-amber-500 hover:bg-amber-500 flex items-center justify-center text-slate-900 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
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
              <ShoppingBag className="w-5 h-5 text-amber-500" /> 冒險綜合商店（支援批量買入）
            </h2>
            <p className="text-xs text-slate-500">
              用 ＋ / － 自由選擇購買數量一次結帳，所有購入的裝備、寵物點心與小島家具皆自動收入背包！
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-sm font-extrabold">
            <Coins className="w-4 h-4 text-amber-500" /> {progress.coins}
          </div>
          <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-800 text-sm font-extrabold">
            <Award className="w-4 h-4 text-indigo-500" /> 徽章：{totalBadges} 枚
          </div>
          {onOpenBackpack && (
            <button
              type="button"
              onClick={onOpenBackpack}
              className="clay-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-indigo-600 border-indigo-800 text-white text-xs sm:text-sm font-extrabold"
            >
              <Backpack className="w-4 h-4" /> 我的背包（批量賣出）
            </button>
          )}
        </div>
      </div>

      {/* 即時戰鬥力儀表板 */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 bg-gradient-to-r from-slate-800 to-indigo-900 text-white rounded-3xl p-4 shadow-md">
        <div className="bg-white/10 rounded-2xl p-3 text-center">
          <div className="text-[11px] text-amber-300 font-bold flex items-center justify-center gap-1">
            <Sparkles className="w-3.5 h-3.5" /> {getStoryClassLabel(currentClass)}・CP
          </div>
          <div className="text-xl font-extrabold mt-0.5">{stats.combatPower}</div>
        </div>
        <div className="bg-white/10 rounded-2xl p-3 text-center">
          <div className="text-[11px] text-rose-300 font-bold flex items-center justify-center gap-1">
            <Swords className="w-3.5 h-3.5" /> 攻擊力
          </div>
          <div className="text-xl font-extrabold mt-0.5">{stats.attack}</div>
        </div>
        <div className="bg-white/10 rounded-2xl p-3 text-center">
          <div className="text-[11px] text-sky-300 font-bold flex items-center justify-center gap-1">
            <Shield className="w-3.5 h-3.5" /> 防禦力
          </div>
          <div className="text-xl font-extrabold mt-0.5">{stats.defense}</div>
        </div>
        <div className="bg-white/10 rounded-2xl p-3 text-center">
          <div className="text-[11px] text-emerald-300 font-bold flex items-center justify-center gap-1">
            <Clover className="w-3.5 h-3.5" /> 幸運值
          </div>
          <div className="text-xl font-extrabold mt-0.5">{stats.luck}</div>
        </div>
        <div className="bg-white/10 rounded-2xl p-3 text-center col-span-2 sm:col-span-1">
          <div className="text-[11px] text-amber-200 font-bold flex items-center justify-center gap-1">
            <Heart className="w-3.5 h-3.5" /> 掉寶 / HP
          </div>
          <div className="text-sm font-extrabold mt-1">
            {stats.dropChancePct}% / {stats.maxHp}
          </div>
        </div>
      </div>

      {notice && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm font-bold text-emerald-800">
          {notice}
        </div>
      )}

      {/* 分類頁籤 */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 bg-slate-100 p-1.5 rounded-2xl">
        {visibleShopTabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`min-h-[42px] py-2 px-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
              activeTab === t.id
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* 武器職業篩選列 */}
      {activeTab === 'weapon' && (
        <div className="flex flex-wrap gap-2">
          {(['swordsman', 'mage', 'archer', 'rogue', 'all'] as const).map((cls) => (
            <button
              key={cls}
              type="button"
              onClick={() => setWeaponClassFilter(cls)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                weaponClassFilter === cls
                  ? 'bg-slate-800 text-white border-slate-800'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {cls === 'all' ? `全部職業${getSlotLabel('weapon')}` : `${getStoryClassLabel(cls)}專屬`}
              {cls === currentClass ? '（目前職業）' : ''}
            </button>
          ))}
        </div>
      )}

      {/* 裝備類商品卡片 */}
      {gearItems.length > 0 && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {gearItems.map((item) => {
            const ownedCount = invCounts.get(item.id) ?? 0;
            const owned = ownedSet.has(item.id);
            const equipped = isEquipped(item);
            const classMatches = item.classReq === 'all' || item.classReq === currentClass;
            const canExchangeBadges = item.badgePrice !== null && totalBadges >= item.badgePrice;
            const isDropOnly = item.coinPrice === null && item.badgePrice === null;
            const inCartQty = buyCart[item.id] ?? 0;

            return (
              <div
                key={item.id}
                className={`rounded-[22px] p-5 flex flex-col justify-between gap-4 transition hover:-translate-y-0.5 rarity-card-${item.rarity} ${
                  inCartQty > 0 ? 'ring-3 ring-amber-400' : equipped ? 'ring-3 ring-blue-500/40' : ''
                }`}
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span
                      className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${RARITY_BADGE[item.rarity]}`}
                    >
                      {getRarityLabel(item.rarity)}・{getClassLabel(item.classReq)}
                    </span>
                    <div className="flex items-center gap-1">
                      {ownedCount > 0 && (
                        <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-slate-900 text-white">
                          持有 ×{ownedCount}
                        </span>
                      )}
                      {equipped && (
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-extrabold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full">
                          <Check className="w-3 h-3" /> 裝備中
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    {(() => {
                      const localized = localizeGearItem(item);
                      const iconUrl = getGearIconUrl(item);
                      return (
                        <>
                          {iconUrl ? (
                            <img
                              src={iconUrl}
                              alt={localized.name}
                              className="w-12 h-12 rounded-xl bg-white/80 border border-slate-200/80 p-1 object-contain shrink-0 shadow-xs"
                            />
                          ) : null}
                          <div className="min-w-0 flex-1">
                            <h3 className="text-base font-extrabold text-slate-800">{localized.name}</h3>
                            <p className="text-xs text-slate-500 leading-relaxed">{localized.description}</p>
                          </div>
                        </>
                      );
                    })()}
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-1 text-[11px] font-extrabold">
                    {item.atk > 0 && <span className="px-2 py-0.5 rounded-lg bg-rose-50 text-rose-700">攻 +{item.atk}</span>}
                    {item.def > 0 && <span className="px-2 py-0.5 rounded-lg bg-sky-50 text-sky-700">防 +{item.def}</span>}
                    {item.luck > 0 && <span className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700">幸 +{item.luck}</span>}
                    {item.hp > 0 && <span className="px-2 py-0.5 rounded-lg bg-amber-50 text-amber-800">血 +{item.hp}</span>}
                  </div>
                </div>

                <div className="space-y-2">
                  {owned && !equipped && (
                    <button
                      type="button"
                      disabled={busyId === item.id || !classMatches}
                      onClick={() => void handleEquip(item)}
                      className="clay-btn w-full py-2 rounded-xl bg-blue-600 border-blue-800 disabled:bg-slate-200 disabled:border-slate-300 disabled:text-slate-400 text-white text-xs font-extrabold"
                    >
                      {classMatches ? '立即替換裝備' : `需切換職業為【${getClassLabel(item.classReq)}】`}
                    </button>
                  )}

                  {isDropOnly ? (
                    <div className="w-full py-2.5 px-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-extrabold text-center inline-flex items-center justify-center gap-1">
                      <Flame className="w-3.5 h-3.5 shrink-0" />
                      {item.rarity === 'eternal' ? '限高層極低率／魔界掉落' : '限高層打怪／魔界中機率掉落'}
                    </div>
                  ) : (
                    <>
                      {item.coinPrice !== null && renderStepper(item.id, item.coinPrice)}
                      {item.badgePrice !== null && !owned && (
                        <button
                          type="button"
                          disabled={busyId === item.id || !canExchangeBadges}
                          onClick={() => void handleExchangeBadges(item)}
                          className="clay-btn w-full py-2 rounded-xl bg-indigo-600 border-indigo-800 disabled:bg-slate-200 disabled:border-slate-300 disabled:text-slate-400 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1"
                        >
                          <Award className="w-3.5 h-3.5" /> 徽章兌換（{item.badgePrice} 枚）
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 寵物點心＆裝扮分頁 */}
      {activeTab === 'pet_items' && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {PET_FOODS.map((food) => {
            const ownedCount = invCounts.get(food.id) ?? 0;
            const inCartQty = buyCart[food.id] ?? 0;
            return (
              <div
                key={food.id}
                className={`clay-card p-4 flex flex-col justify-between gap-3 ${
                  inCartQty > 0 ? 'ring-3 ring-amber-400' : ''
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-pink-50 text-pink-700 border border-pink-200">
                      寵物點心（可囤貨）
                    </span>
                    {ownedCount > 0 && (
                      <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-slate-900 text-white">
                        背包 ×{ownedCount}
                      </span>
                    )}
                  </div>
                  <div className="flex items-start gap-3">
                    {(() => {
                      const iconUrl = getAssetUrl('pet-cosmetics', food.id);
                      return iconUrl ? (
                        <img
                          src={iconUrl}
                          alt={food.name}
                          className="w-12 h-12 rounded-xl bg-pink-50/70 border border-pink-200/70 p-1 object-contain shrink-0"
                        />
                      ) : null;
                    })()}
                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-extrabold text-slate-800">{food.name}</h3>
                      <p className="text-xs text-slate-500">{food.description}</p>
                    </div>
                  </div>
                  <div className="text-[11px] font-extrabold text-pink-700 bg-pink-50 px-2 py-0.5 rounded-lg w-fit">
                    親密度 +{food.affectionGain}
                  </div>
                </div>
                {renderStepper(food.id, food.coinPrice)}
              </div>
            );
          })}

          {PET_COSMETICS.map((cos) => {
            const ownedCount = invCounts.get(cos.id) ?? 0;
            const inCartQty = buyCart[cos.id] ?? 0;
            return (
              <div
                key={cos.id}
                className={`clay-card p-4 flex flex-col justify-between gap-3 ${
                  inCartQty > 0 ? 'ring-3 ring-amber-400' : ''
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                      {cos.slot === 'outfit' ? '寵物服裝' : '寵物配件'}
                    </span>
                    {ownedCount > 0 && (
                      <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-slate-900 text-white">
                        背包 ×{ownedCount}
                      </span>
                    )}
                  </div>
                  <div className="flex items-start gap-3">
                    {(() => {
                      const iconUrl = getAssetUrl('pet-cosmetics', cos.id);
                      return iconUrl ? (
                        <img
                          src={iconUrl}
                          alt={cos.name}
                          className="w-12 h-12 rounded-xl bg-purple-50/70 border border-purple-200/70 p-1 object-contain shrink-0"
                        />
                      ) : null;
                    })()}
                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-extrabold text-slate-800">{cos.name}</h3>
                      <p className="text-xs text-slate-500">{cos.description}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1 text-[11px] font-extrabold">
                    {cos.atk > 0 && <span className="px-2 py-0.5 rounded-lg bg-rose-50 text-rose-700">攻 +{cos.atk}</span>}
                    {cos.def > 0 && <span className="px-2 py-0.5 rounded-lg bg-sky-50 text-sky-700">防 +{cos.def}</span>}
                    {cos.luck > 0 && <span className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700">幸 +{cos.luck}</span>}
                    {cos.hp > 0 && <span className="px-2 py-0.5 rounded-lg bg-amber-50 text-amber-800">血 +{cos.hp}</span>}
                  </div>
                </div>
                {renderStepper(cos.id, cos.coinPrice)}
              </div>
            );
          })}
        </div>
      )}

      {/* 小島家具分頁 */}
      {activeTab === 'island_items' && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {ISLAND_FURNITURE.map((furn) => {
            const ownedCount = invCounts.get(furn.id) ?? 0;
            const inCartQty = buyCart[furn.id] ?? 0;
            return (
              <div
                key={furn.id}
                className={`clay-card p-4 flex flex-col justify-between gap-3 ${
                  inCartQty > 0 ? 'ring-3 ring-amber-400' : ''
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                      小島家具
                    </span>
                    {ownedCount > 0 && (
                      <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-slate-900 text-white">
                        背包 ×{ownedCount}
                      </span>
                    )}
                  </div>
                  <div className="flex items-start gap-3">
                    {(() => {
                      const iconUrl = getAssetUrl('island', furn.id);
                      return iconUrl ? (
                        <img
                          src={iconUrl}
                          alt={furn.name}
                          className="w-12 h-12 rounded-xl bg-teal-50/70 border border-teal-200/70 p-1 object-contain shrink-0"
                        />
                      ) : null;
                    })()}
                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-extrabold text-slate-800">{furn.name}</h3>
                      <p className="text-xs text-slate-500">{furn.description}</p>
                    </div>
                  </div>
                  <div className="text-[11px] font-extrabold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-lg w-fit">
                    舒適度 +{furn.comfort}
                  </div>
                </div>
                {renderStepper(furn.id, furn.coinPrice)}
              </div>
            );
          })}
        </div>
      )}

      {/* 固定底部批量購買購物車結算列 */}
      {cartSummary.totalItems > 0 && (
        <div className="fixed bottom-16 lg:bottom-4 inset-x-0 z-40 px-4">
          <div className="max-w-3xl mx-auto rounded-2xl bg-slate-900 text-white border-2 border-blue-400 shadow-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500 text-white flex items-center justify-center font-extrabold">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-extrabold">
                  購物車已選 <span className="text-amber-300">{cartSummary.totalItems}</span> 件商品
                </div>
                <div className="text-xs text-slate-300">
                  總計花費{' '}
                  <strong className={progress.coins >= cartSummary.totalCost ? 'text-amber-300' : 'text-rose-400'}>
                    {cartSummary.totalCost}
                  </strong>{' '}
                  星光碎片（目前餘額 {progress.coins}）
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setBuyCart({})}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> 清空
              </button>
              <button
                type="button"
                disabled={busyId === '__bulk__' || progress.coins < cartSummary.totalCost}
                onClick={() => void handleConfirmBulkBuy()}
                className="clay-btn px-5 py-2 rounded-xl bg-amber-400 border-amber-600 disabled:bg-slate-600 disabled:border-slate-700 disabled:text-slate-300 text-slate-900 text-xs sm:text-sm font-extrabold"
              >
                {busyId === '__bulk__'
                  ? '結帳中…'
                  : progress.coins < cartSummary.totalCost
                    ? '星光碎片不足'
                    : `確認批量買入 (-${cartSummary.totalCost})`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
