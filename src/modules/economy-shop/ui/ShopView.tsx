import { useState } from 'react';
import type { PlayerProgress } from '@core/types';
import { appStore } from '@core/store';
import { eventBus } from '@core/event-bus';
import {
  getGearBySlot,
  getRarityLabel,
  getSlotLabel,
} from '@data/catalogs/equipmentCatalog';
import type { GearItem, GearSlot, ItemRarity } from '@data/catalogs/equipmentCatalog';
import {
  computeCombatStats,
  equipGearItem,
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
} from 'lucide-react';

interface ShopViewProps {
  progress: PlayerProgress;
  onBack: () => void;
}

const RARITY_BADGE: Record<ItemRarity, string> = {
  starter: 'bg-slate-100 text-slate-600 border-slate-200',
  common: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  rare: 'bg-sky-50 text-sky-700 border-sky-200',
  epic: 'bg-purple-50 text-purple-700 border-purple-200',
  legendary: 'bg-amber-50 text-amber-800 border-amber-300',
};

const SLOTS: GearSlot[] = ['weapon', 'armor', 'outfit', 'accessory'];

export function ShopView({ progress, onBack }: ShopViewProps) {
  const [activeSlot, setActiveSlot] = useState<GearSlot>('weapon');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const stats = computeCombatStats(progress);
  const ownedSet = getOwnedInventorySet(progress);
  const items = getGearBySlot(activeSlot);

  function isEquipped(item: GearItem): boolean {
    if (item.slot === 'outfit') return progress.avatar.outfitId === item.id;
    if (item.slot === 'weapon') return progress.equipment.weaponId === item.id;
    if (item.slot === 'armor') return progress.equipment.armorId === item.id;
    return progress.equipment.accessoryId === item.id;
  }

  async function handleBuy(item: GearItem) {
    setBusyId(item.id);
    setNotice('');
    try {
      const res = purchaseGearItem(progress, item.id);
      if (!res.ok || !res.nextProgress) {
        setNotice(`⚠️ ${res.error ?? '購買失敗'}`);
        return;
      }
      await appStore.updateProgress(() => res.nextProgress!, `shop_buy_${item.id}`);
      eventBus.emit('shop:item_purchased', { itemId: item.id, cost: item.price });
      setNotice(`🎉 成功購買【${item.name}】！可以馬上點擊「裝備」提升戰鬥力！`);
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
      setNotice(`✨ 已換上【${item.name}】，戰鬥力已即時提升並同步存檔！`);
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
              <ShoppingBag className="w-5 h-5 text-amber-500" /> 冒險裝備商店
            </h2>
            <p className="text-xs text-slate-500">
              用答題賺來的金幣升級武器、防具、衣服與飾品，大幅強化攻擊力、防禦力與幸運掉寶率！
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 font-extrabold">
          <Coins className="w-5 h-5 text-amber-500" />
          持有金幣：{progress.coins}
        </div>
      </div>

      {/* 即時戰鬥力儀表板 */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 bg-gradient-to-r from-slate-800 to-indigo-900 text-white rounded-3xl p-4 shadow-md">
        <div className="bg-white/10 rounded-2xl p-3 text-center">
          <div className="text-[11px] text-amber-300 font-bold flex items-center justify-center gap-1">
            <Sparkles className="w-3.5 h-3.5" /> 總戰鬥力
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
            <Heart className="w-3.5 h-3.5" /> 掉寶率 / HP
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

      {/* 商品卡片清單 */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((item) => {
          const owned = ownedSet.has(item.id);
          const equipped = isEquipped(item);
          const canAfford = progress.coins >= item.price;

          return (
            <div
              key={item.id}
              className={`bg-white rounded-3xl border-2 p-5 flex flex-col justify-between gap-4 shadow-xs transition ${
                equipped ? 'border-indigo-400 ring-2 ring-indigo-100' : 'border-slate-200'
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${RARITY_BADGE[item.rarity]}`}
                  >
                    {getRarityLabel(item.rarity)}・{getSlotLabel(item.slot)}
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
                  {item.atk > 0 && (
                    <span className="px-2 py-0.5 rounded-lg bg-rose-50 text-rose-700">攻擊 +{item.atk}</span>
                  )}
                  {item.def > 0 && (
                    <span className="px-2 py-0.5 rounded-lg bg-sky-50 text-sky-700">防禦 +{item.def}</span>
                  )}
                  {item.luck > 0 && (
                    <span className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700">幸運 +{item.luck}</span>
                  )}
                  {item.hp > 0 && (
                    <span className="px-2 py-0.5 rounded-lg bg-amber-50 text-amber-800">血量 +{item.hp}</span>
                  )}
                </div>
              </div>

              <div>
                {equipped ? (
                  <div className="w-full py-2.5 rounded-xl bg-slate-100 text-slate-500 text-xs font-extrabold text-center">
                    目前已穿戴此裝備
                  </div>
                ) : owned ? (
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={() => void handleEquip(item)}
                    className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-extrabold transition"
                  >
                    立即替換裝備
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busyId === item.id || !canAfford}
                    onClick={() => void handleBuy(item)}
                    className={`w-full py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition ${
                      canAfford
                        ? 'bg-amber-400 hover:bg-amber-500 text-slate-900'
                        : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <Coins className="w-3.5 h-3.5" />
                    {canAfford ? `${item.price} 金幣購買` : `金幣不足（需 ${item.price}）`}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
