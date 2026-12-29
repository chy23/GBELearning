import { useState } from 'react';
import type { HeroClass, PlayerProgress } from '@core/types';
import { appStore } from '@core/store';
import { eventBus } from '@core/event-bus';
import {
  getClassLabel,
  getGearBySlot,
  getRarityLabel,
  getSlotLabel,
  getTotalBadges,
  HERO_CLASSES,
} from '@data/catalogs/equipmentCatalog';
import type { GearItem, GearSlot, ItemRarity } from '@data/catalogs/equipmentCatalog';
import {
  computeCombatStats,
  equipGearItem,
  exchangeGearWithBadges,
  getOwnedInventorySet,
  purchaseGearItem,
} from '../logic/statsCalculator';
import {
  ArrowLeft,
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
} from 'lucide-react';

interface ShopViewProps {
  progress: PlayerProgress;
  onBack: () => void;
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

const SLOTS: GearSlot[] = ['weapon', 'armor', 'outfit', 'accessory'];

export function ShopView({ progress, onBack }: ShopViewProps) {
  const [activeSlot, setActiveSlot] = useState<GearSlot>('weapon');
  const [weaponClassFilter, setWeaponClassFilter] = useState<HeroClass | 'all'>(
    () => progress.heroClass ?? 'swordsman',
  );
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const stats = computeCombatStats(progress);
  const ownedSet = getOwnedInventorySet(progress);
  const totalBadges = getTotalBadges(progress.badges);
  const currentClass = progress.heroClass ?? 'swordsman';

  const items = getGearBySlot(activeSlot).filter((item) => {
    if (activeSlot !== 'weapon' || weaponClassFilter === 'all') return true;
    return item.classReq === weaponClassFilter;
  });

  function isEquipped(item: GearItem): boolean {
    if (item.slot === 'outfit') return progress.avatar.outfitId === item.id;
    if (item.slot === 'weapon') return progress.equipment.weaponId === item.id;
    if (item.slot === 'armor') return progress.equipment.armorId === item.id;
    return progress.equipment.accessoryId === item.id;
  }

  async function handleBuyCoins(item: GearItem) {
    setBusyId(item.id);
    setNotice('');
    try {
      const res = purchaseGearItem(progress, item.id);
      if (!res.ok || !res.nextProgress) {
        setNotice(`⚠️ ${res.error ?? '購買失敗'}`);
        return;
      }
      await appStore.updateProgress(() => res.nextProgress!, `shop_buy_${item.id}`);
      eventBus.emit('shop:item_purchased', { itemId: item.id, cost: item.coinPrice ?? 0 });
      setNotice(`🎉 成功以金幣購買【${item.name}】！`);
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
      setNotice(`🏅 成功以 ${item.badgePrice} 枚徽章兌換【${item.name}】！`);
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
      setNotice(`✨ 已換上【${item.name}】，戰鬥力即時更新！`);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-sm font-semibold text-slate-700"
          >
            <ArrowLeft className="w-4 h-4" /> 返回大廳
          </button>
          <div>
            <h2 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-amber-500" /> 七階裝備商店與徽章殿堂
            </h2>
            <p className="text-xs text-slate-500">
              一般～稀有可金幣或徽章取得；史詩／傳說限徽章換取或高層掉落；神話／永恆僅限高層或魔界掉落！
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
        </div>
      </div>

      {/* 即時戰鬥力儀表板 */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 bg-gradient-to-r from-slate-800 to-indigo-900 text-white rounded-3xl p-4 shadow-md">
        <div className="bg-white/10 rounded-2xl p-3 text-center">
          <div className="text-[11px] text-amber-300 font-bold flex items-center justify-center gap-1">
            <Sparkles className="w-3.5 h-3.5" /> {HERO_CLASSES[currentClass].name}・CP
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
      <div className="grid grid-cols-4 gap-2 bg-slate-100 p-1.5 rounded-2xl">
        {SLOTS.map((slot) => (
          <button
            key={slot}
            type="button"
            onClick={() => setActiveSlot(slot)}
            className={`py-2.5 rounded-xl text-sm font-extrabold transition ${
              activeSlot === slot
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-800'
            }`}
          >
            {getSlotLabel(slot)}
          </button>
        ))}
      </div>

      {/* 武器職業篩選列 */}
      {activeSlot === 'weapon' && (
        <div className="flex flex-wrap gap-2">
          {(['swordsman', 'mage', 'archer', 'rogue', 'all'] as const).map((cls) => (
            <button
              key={cls}
              type="button"
              onClick={() => setWeaponClassFilter(cls)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition ${
                weaponClassFilter === cls
                  ? 'bg-slate-800 text-white border-slate-800'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {cls === 'all' ? '全部職業武器' : `${HERO_CLASSES[cls].name}專屬`}
              {cls === currentClass ? '（目前職業）' : ''}
            </button>
          ))}
        </div>
      )}

      {/* 商品卡片清單 */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((item) => {
          const owned = ownedSet.has(item.id);
          const equipped = isEquipped(item);
          const classMatches = item.classReq === 'all' || item.classReq === currentClass;
          const canBuyCoins = item.coinPrice !== null && progress.coins >= item.coinPrice;
          const canExchangeBadges = item.badgePrice !== null && totalBadges >= item.badgePrice;
          const isDropOnly = item.coinPrice === null && item.badgePrice === null;

          return (
            <div
              key={item.id}
              className={`bg-white rounded-3xl border-2 p-5 flex flex-col justify-between gap-4 shadow-xs transition ${
                equipped
                  ? 'border-indigo-400 ring-2 ring-indigo-100'
                  : item.rarity === 'eternal'
                    ? 'border-amber-400 bg-gradient-to-b from-amber-50/40 to-white'
                    : item.rarity === 'mythic'
                      ? 'border-rose-300 bg-gradient-to-b from-rose-50/30 to-white'
                      : 'border-slate-200'
              }`}
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span
                    className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${RARITY_BADGE[item.rarity]}`}
                  >
                    {getRarityLabel(item.rarity)}・{getClassLabel(item.classReq)}
                  </span>
                  {equipped && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full">
                      <Check className="w-3 h-3" /> 裝備中
                    </span>
                  )}
                </div>

                <h3 className="text-base font-extrabold text-slate-800">{item.name}</h3>
                <p className="text-xs text-slate-500 leading-relaxed">{item.description}</p>

                <div className="flex flex-wrap gap-1.5 pt-1 text-[11px] font-extrabold">
                  {item.atk > 0 && <span className="px-2 py-0.5 rounded-lg bg-rose-50 text-rose-700">攻 +{item.atk}</span>}
                  {item.def > 0 && <span className="px-2 py-0.5 rounded-lg bg-sky-50 text-sky-700">防 +{item.def}</span>}
                  {item.luck > 0 && <span className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700">幸 +{item.luck}</span>}
                  {item.hp > 0 && <span className="px-2 py-0.5 rounded-lg bg-amber-50 text-amber-800">血 +{item.hp}</span>}
                </div>
              </div>

              <div className="space-y-2">
                {equipped ? (
                  <div className="w-full py-2.5 rounded-xl bg-slate-100 text-slate-500 text-xs font-extrabold text-center">
                    目前已穿戴此裝備
                  </div>
                ) : owned ? (
                  <button
                    type="button"
                    disabled={busyId === item.id || !classMatches}
                    onClick={() => void handleEquip(item)}
                    className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-extrabold transition"
                  >
                    {classMatches ? '立即替換裝備' : `需切換職業為【${getClassLabel(item.classReq)}】`}
                  </button>
                ) : isDropOnly ? (
                  <div className="w-full py-2.5 px-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-extrabold text-center inline-flex items-center justify-center gap-1">
                    <Flame className="w-3.5 h-3.5 shrink-0" />
                    僅限高層打怪微機率／魔界中機率掉落
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-1.5">
                    {item.coinPrice !== null && (
                      <button
                        type="button"
                        disabled={busyId === item.id || !canBuyCoins}
                        onClick={() => void handleBuyCoins(item)}
                        className={`w-full py-2 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition ${
                          canBuyCoins
                            ? 'bg-amber-400 hover:bg-amber-500 text-slate-900'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        <Coins className="w-3.5 h-3.5" />
                        {canBuyCoins ? `${item.coinPrice} 金幣購買` : `金幣不足（需 ${item.coinPrice}）`}
                      </button>
                    )}
                    {item.badgePrice !== null && (
                      <button
                        type="button"
                        disabled={busyId === item.id || !canExchangeBadges}
                        onClick={() => void handleExchangeBadges(item)}
                        className={`w-full py-2 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition ${
                          canExchangeBadges
                            ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        <Award className="w-3.5 h-3.5" />
                        {canExchangeBadges
                          ? `${item.badgePrice} 枚徽章換取`
                          : `徽章不足（需 ${item.badgePrice} 枚）`}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
