import { useState } from 'react';
import type { HeroClass, PlayerProgress } from '@core/types';
import { appStore } from '@core/store';
import {
  getClassLabel,
  getGearBySlot,
  getRarityLabel,
  getSlotLabel,
  HERO_CLASSES,
} from '@data/catalogs/equipmentCatalog';
import type { GearItem, GearSlot } from '@data/catalogs/equipmentCatalog';
import {
  computeCombatStats,
  equipGearItem,
  getOwnedInventorySet,
  switchHeroClass,
} from '@modules/economy-shop';
import { soundVfx } from '@modules/sound-vfx';
import { getAssetUrl, getGearIconUrl } from '@data/assets/assetManifest';
import { AvatarPreview } from './AvatarPreview';
import {
  ArrowLeft,
  Check,
  Clover,
  Heart,
  Lock,
  Palette,
  Shield,
  ShoppingBag,
  Sparkles,
  Swords,
} from 'lucide-react';

interface EquipmentViewProps {
  progress: PlayerProgress;
  onBack: () => void;
  onOpenShop: () => void;
  onOpenAvatar: () => void;
}

const SLOTS: GearSlot[] = ['weapon', 'armor', 'outfit', 'accessory'];

export function EquipmentView({
  progress,
  onBack,
  onOpenShop,
  onOpenAvatar,
}: EquipmentViewProps) {
  const [activeSlot, setActiveSlot] = useState<GearSlot>('weapon');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const heroClass = progress.heroClass ?? 'swordsman';
  const ownedSet = getOwnedInventorySet(progress);
  const stats = computeCombatStats(progress);

  const items = getGearBySlot(activeSlot).filter((item) => {
    if (activeSlot !== 'weapon') return true;
    return item.classReq === 'all' || item.classReq === heroClass;
  });

  function isEquipped(item: GearItem): boolean {
    if (item.slot === 'outfit') return progress.avatar.outfitId === item.id;
    if (item.slot === 'weapon') return progress.equipment.weaponId === item.id;
    if (item.slot === 'armor') return progress.equipment.armorId === item.id;
    return progress.equipment.accessoryId === item.id;
  }

  async function handleSwitchClass(nextClass: HeroClass) {
    if (nextClass === heroClass) return;
    setBusy(true);
    setNotice('');
    try {
      soundVfx.playEquip();
      await appStore.updateProgress(
        (prev) => switchHeroClass(prev, nextClass),
        `class_switch_${nextClass}`,
      );
      setNotice(`已切換冒險職業為【${HERO_CLASSES[nextClass].name}】，並自動換上對應武器！`);
    } finally {
      setBusy(false);
    }
  }

  async function handleEquip(item: GearItem) {
    setBusy(true);
    setNotice('');
    try {
      const res = equipGearItem(progress, item.id);
      if (!res.ok || !res.nextProgress) {
        soundVfx.playWrong();
        setNotice(res.error ?? '穿戴失敗');
        return;
      }
      soundVfx.playEquip();
      await appStore.updateProgress(() => res.nextProgress!, `equip_${item.id}`);
      setNotice(`已穿戴【${item.name}】，戰鬥力即時同步至雲端！`);
    } finally {
      setBusy(false);
    }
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
              <Shield className="w-5 h-5 text-blue-600" /> 裝備背包＆職業配置
            </h2>
            <p className="text-xs text-slate-500">
              切換四大職業與穿戴已擁有的武器、防具、衣服與飾品，即時提升攻擊、防禦與掉寶幸運！
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundVfx.playClick();
              onOpenAvatar();
            }}
            className="clay-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 border-amber-600 text-slate-900 text-xs font-extrabold"
          >
            <Palette className="w-4 h-4" /> 前往捏臉造型
          </button>
          <button
            type="button"
            onClick={() => {
              soundVfx.playClick();
              onOpenShop();
            }}
            className="clay-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 border-blue-800 text-white text-xs font-extrabold"
          >
            <ShoppingBag className="w-4 h-4" /> 前往裝備商店
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-200 px-4 py-2.5 text-sm font-bold text-emerald-800">
          {notice}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        {/* 左側：主角穿戴預覽＋即時戰鬥力 */}
        <div className="lg:col-span-4 space-y-4">
          <div className="clay-card bg-gradient-to-b from-blue-50 via-indigo-50/70 to-amber-50/60 p-6 flex flex-col items-center justify-center relative overflow-hidden">
            <AvatarPreview
              avatar={progress.avatar}
              equipment={progress.equipment}
              className="w-44 h-48 sm:w-52 sm:h-56 relative z-10"
            />
            <div className="mt-2 px-3.5 py-1 rounded-full bg-slate-900 text-amber-300 font-display text-xs font-extrabold inline-flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" /> 戰鬥力 CP {stats.combatPower}
            </div>
          </div>

          <div className="clay-card p-4 grid grid-cols-2 gap-2.5 text-center">
            <div className="rounded-xl bg-rose-50 p-2.5">
              <div className="text-[11px] font-bold text-rose-700 flex items-center justify-center gap-1">
                <Swords className="w-3.5 h-3.5" /> 攻擊力
              </div>
              <div className="font-display text-lg font-extrabold text-rose-800">{stats.attack}</div>
            </div>
            <div className="rounded-xl bg-sky-50 p-2.5">
              <div className="text-[11px] font-bold text-sky-700 flex items-center justify-center gap-1">
                <Shield className="w-3.5 h-3.5" /> 防禦力
              </div>
              <div className="font-display text-lg font-extrabold text-sky-800">{stats.defense}</div>
            </div>
            <div className="rounded-xl bg-emerald-50 p-2.5">
              <div className="text-[11px] font-bold text-emerald-700 flex items-center justify-center gap-1">
                <Clover className="w-3.5 h-3.5" /> 幸運值
              </div>
              <div className="font-display text-lg font-extrabold text-emerald-800">{stats.luck}</div>
              <div className="text-[10px] text-emerald-600">掉寶 {stats.dropChancePct}%</div>
            </div>
            <div className="rounded-xl bg-amber-50 p-2.5">
              <div className="text-[11px] font-bold text-amber-800 flex items-center justify-center gap-1">
                <Heart className="w-3.5 h-3.5" /> 最大血量
              </div>
              <div className="font-display text-lg font-extrabold text-amber-900">{stats.maxHp}</div>
            </div>
          </div>
        </div>

        {/* 右側：職業切換＋四部位裝備穿戴 */}
        <div className="lg:col-span-8 clay-card p-5 space-y-5">
          <div>
            <div className="text-xs font-extrabold text-slate-600 mb-2">
              切換冒險職業（不同職業有專屬武器與屬性加成）
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(['swordsman', 'mage', 'archer', 'rogue'] as const).map((cls) => {
                const info = HERO_CLASSES[cls];
                const active = heroClass === cls;
                return (
                  <button
                    key={cls}
                    type="button"
                    disabled={busy}
                    onClick={() => void handleSwitchClass(cls)}
                    className={`p-2.5 rounded-xl border-2 text-left transition cursor-pointer ${
                      active
                        ? 'bg-blue-50 border-blue-500 text-blue-900 ring-2 ring-blue-100'
                        : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {(() => {
                        const embUrl = getAssetUrl('hero-classes', `class_${cls}`);
                        return embUrl ? (
                          <img src={embUrl} alt={info.name} className="w-9 h-9 object-contain shrink-0" />
                        ) : null;
                      })()}
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold">{info.name}</div>
                        <div className="text-[10px] text-slate-500 mt-0.5 leading-snug">{info.tagline}</div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1.5 bg-slate-100 p-1.5 rounded-2xl">
            {SLOTS.map((slot) => (
              <button
                key={slot}
                type="button"
                onClick={() => {
                  soundVfx.playClick();
                  setActiveSlot(slot);
                }}
                className={`min-h-[42px] rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer ${
                  activeSlot === slot
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {getSlotLabel(slot)}
              </button>
            ))}
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            {items.map((item) => {
              const owned = ownedSet.has(item.id);
              const equipped = isEquipped(item);
              return (
                <div
                  key={item.id}
                  className={`rounded-2xl p-4 flex flex-col justify-between gap-3 rarity-card-${item.rarity} ${
                    equipped ? 'ring-3 ring-blue-500/40' : !owned ? 'opacity-65' : ''
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1 text-[11px] font-extrabold">
                      <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700">
                        {getRarityLabel(item.rarity)}・{getClassLabel(item.classReq)}
                      </span>
                      {equipped ? (
                        <span className="inline-flex items-center gap-1 text-blue-700">
                          <Check className="w-3.5 h-3.5" /> 穿戴中
                        </span>
                      ) : !owned ? (
                        <span className="inline-flex items-center gap-1 text-slate-500">
                          <Lock className="w-3 h-3" /> 未擁有
                        </span>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-2.5 pt-0.5">
                      {(() => {
                        const iconUrl = getGearIconUrl(item);
                        return iconUrl ? (
                          <img
                            src={iconUrl}
                            alt={item.name}
                            className="w-11 h-11 rounded-xl bg-white/85 border border-slate-200/80 p-1 object-contain shrink-0"
                          />
                        ) : null;
                      })()}
                      <div className="min-w-0">
                        <h4 className="font-display font-extrabold text-slate-900 text-sm">{item.name}</h4>
                        <div className="flex flex-wrap gap-1.5 text-[11px] font-extrabold pt-0.5">
                          {item.atk > 0 && <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700">攻+{item.atk}</span>}
                          {item.def > 0 && <span className="px-1.5 py-0.5 rounded bg-sky-50 text-sky-700">防+{item.def}</span>}
                          {item.luck > 0 && <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700">幸+{item.luck}</span>}
                          {item.hp > 0 && <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800">血+{item.hp}</span>}
                        </div>
                      </div>
                    </div>
                  </div>

                  {equipped ? (
                    <div className="w-full py-2 rounded-xl bg-slate-100 text-slate-500 text-xs font-extrabold text-center">
                      目前已穿戴
                    </div>
                  ) : owned ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleEquip(item)}
                      className="clay-btn w-full py-2 rounded-xl bg-blue-600 border-blue-800 text-white text-xs font-extrabold"
                    >
                      立即穿戴
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onOpenShop}
                      className="w-full py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-600 text-xs font-bold cursor-pointer"
                    >
                      {item.coinPrice
                        ? `商店 ${item.coinPrice} 碎片購買 ▸`
                        : item.badgePrice
                          ? `商店 ${item.badgePrice} 徽章換取 ▸`
                          : '限高層／魔界掉落'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
