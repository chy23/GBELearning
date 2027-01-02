import { useEffect, useRef, useState } from 'react';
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
  canEquipGearForClass,
  computeCombatStats,
  equipBestGearSet,
  equipGearItem,
  getOwnedInventorySet,
  isNovicePlayer,
  switchHeroClass,
} from '@modules/economy-shop';
import { soundVfx } from '@modules/sound-vfx';
import {
  enhanceGearItem,
  evaluateActiveSynergies,
  getEnhanceCost,
  getGearEnhanceLevel,
  getGrowthState,
  MAX_ENHANCE_LEVEL,
  setTransmogSkin,
} from '@modules/growth-synergy';
import { getAssetUrl, getGearIconUrl } from '@data/assets/assetManifest';
import { getStoryClassLabel, localizeGearItem } from '@modules/story-theme';
import { isSubFeatureEnabledGlobal } from '@modules/index';
import { AvatarPreview } from './AvatarPreview';
import {
  ArrowLeft,
  Check,
  Clover,
  Heart,
  Lock,
  Palette,
  Rotate3d,
  Shield,
  ShoppingBag,
  Sparkles,
  Swords,
  Wind,
  Footprints,
} from 'lucide-react';

interface EquipmentViewProps {
  progress: PlayerProgress;
  avatarEnabled?: boolean;
  shopEnabled?: boolean;
  onBack: () => void;
  onOpenShop: () => void;
  onOpenAvatar: () => void;
}

const SLOTS: GearSlot[] = ['weapon', 'armor', 'outfit', 'accessory'];

export function EquipmentView({
  progress,
  avatarEnabled = true,
  shopEnabled = true,
  onBack,
  onOpenShop,
  onOpenAvatar,
}: EquipmentViewProps) {
  const [activeSlot, setActiveSlot] = useState<GearSlot>('weapon');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [previewPose, setPreviewPose] = useState<'walk' | 'run' | 'spin360'>('walk');
  const [attackSeq, setAttackSeq] = useState(0);
  const [isAttacking, setIsAttacking] = useState(false);
  const attackTimerRef = useRef<number | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (attackTimerRef.current) window.clearTimeout(attackTimerRef.current);
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    };
  }, []);

  function showToast(msg: string) {
    setNotice(msg);
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    if (msg) {
      noticeTimerRef.current = window.setTimeout(() => setNotice(''), 2800);
    }
  }

  function triggerShowcaseAttack() {
    if (heroClass === 'mage') soundVfx.playLoot();
    else soundVfx.playCrit();
    setAttackSeq((n) => n + 1);
    setIsAttacking(true);
    if (attackTimerRef.current) window.clearTimeout(attackTimerRef.current);
    attackTimerRef.current = window.setTimeout(() => {
      setIsAttacking(false);
    }, 720);
  }

  const heroClass = progress.heroClass ?? 'swordsman';
  const novice = isNovicePlayer(progress);
  const ownedSet = getOwnedInventorySet(progress);
  const stats = computeCombatStats(progress);
  const growth = getGrowthState(progress);
  const activeSynergies = evaluateActiveSynergies(progress);
  const ownedOutfits = getGearBySlot('outfit').filter((g) => ownedSet.has(g.id));
  const ownedWeapons = getGearBySlot('weapon').filter((g) => ownedSet.has(g.id));

  const items = getGearBySlot(activeSlot).filter((item) =>
    canEquipGearForClass(item, heroClass, !novice),
  );

  function isEquipped(item: GearItem): boolean {
    if (item.slot === 'outfit') return progress.avatar.outfitId === item.id;
    if (item.slot === 'weapon') return progress.equipment.weaponId === item.id;
    if (item.slot === 'armor') return progress.equipment.armorId === item.id;
    return progress.equipment.accessoryId === item.id;
  }

  async function handleSwitchClass(nextClass: HeroClass) {
    if (novice) {
      soundVfx.playWrong();
      showToast(`🌱 你目前還是「見習新手」（Lv.${progress.level} / 10）！需達 Lv.10 並至「技能」頁正式轉職選擇職業後，才可穿戴各職業裝扮與武器。`);
      return;
    }
    if (nextClass === heroClass) return;
    if (progress.classLocked) {
      soundVfx.playWrong();
      showToast('🔒 你已完成 Lv.10 正式轉職，轉職後無法再變換職業！');
      return;
    }
    setBusy(true);
    setNotice('');
    try {
      soundVfx.playEquip();
      await appStore.updateProgress(
        (prev) => switchHeroClass(prev, nextClass),
        `class_switch_${nextClass}`,
      );
      showToast(`已切換冒險職業為【${getStoryClassLabel(nextClass)}】，並自動換上對應${getSlotLabel('weapon')}！`);
    } finally {
      setBusy(false);
    }
  }

  async function handleEquipBest() {
    setBusy(true);
    try {
      const { changedCount, nextProgress } = equipBestGearSet(progress);
      if (changedCount === 0) {
        soundVfx.playClick();
        showToast('✨ 你目前穿戴的已經是全身最高戰力裝備囉！');
        return;
      }
      soundVfx.playLoot();
      await appStore.updateProgress(() => nextProgress, 'equip_best_set');
      showToast(`⚡ 一鍵換裝完成！已自動更換 ${changedCount} 件最強裝備（外觀幻化完整保留）！`);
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
        showToast(res.error ?? '穿戴失敗');
        return;
      }
      soundVfx.playEquip();
      await appStore.updateProgress(() => res.nextProgress!, `equip_${item.id}`);
      showToast(`已穿戴【${item.name}】，戰鬥力即時同步至雲端！`);
    } finally {
      setBusy(false);
    }
  }

  async function handleEnhance(item: GearItem) {
    setBusy(true);
    setNotice('');
    try {
      const res = enhanceGearItem(progress, item.id);
      if (!res.ok || !res.nextProgress) {
        soundVfx.playWrong();
        showToast(res.error ?? '強化失敗');
        return;
      }
      soundVfx.playLoot();
      await appStore.updateProgress(() => res.nextProgress!, `enhance_${item.id}_lv${res.nextLevel}`);
      showToast(`🔨 強化成功！【${item.name}】已升至 +${res.nextLevel}（100% 不爆裝，屬性永久提升）！`);
    } finally {
      setBusy(false);
    }
  }

  async function handleTransmog(slot: 'weapon' | 'outfit', skinId: string | null) {
    soundVfx.playEquip();
    await appStore.updateProgress(
      (prev) => setTransmogSkin(prev, slot, skinId),
      `transmog_${slot}_${skinId ?? 'default'}`,
    );
    showToast(skinId ? '🎭 外觀幻化已套用！維持最強數值並顯示你最愛的外觀！' : '🎭 已恢復顯示原裝備外觀！');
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
          {isSubFeatureEnabledGlobal('equipment.best_gear') && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleEquipBest()}
            className="clay-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 border-emerald-700 text-white text-xs font-extrabold cursor-pointer"
          >
            <Sparkles className="w-4 h-4" /> 一鍵穿戴最強裝備
          </button>
          )}
          {avatarEnabled && (
            <button
              type="button"
              onClick={() => {
                soundVfx.playClick();
                onOpenAvatar();
              }}
              className="clay-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 border-amber-600 text-slate-900 text-xs font-extrabold"
            >
              <Palette className="w-4 h-4" /> 前往精緻換裝
            </button>
          )}
          {shopEnabled && (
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
          )}
        </div>
      </div>

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-50 w-[min(92vw,36rem)]"
        >
          <div className="rounded-2xl bg-emerald-600/95 backdrop-blur-xs border-2 border-emerald-300 px-4 py-2.5 text-sm font-extrabold text-white shadow-xl text-center">
            {notice}
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        {/* 左側：主角穿戴預覽＋互動動作展示台（行走／跑步／360° 旋轉／職業出招）＋即時戰鬥力 */}
        <div className="lg:col-span-4 space-y-4">
          <div className="clay-card bg-gradient-to-b from-blue-50 via-indigo-50/70 to-amber-50/60 p-5 flex flex-col items-center justify-center relative overflow-hidden">
            {/* 跑步疾風速度線 */}
            {previewPose === 'run' && !isAttacking && (
              <div className="pointer-events-none absolute inset-0 overflow-hidden">
                <span className="hero-speed-line absolute top-14 right-4 w-16 h-0.5 rounded-full bg-sky-400/70" />
                <span
                  className="hero-speed-line absolute top-24 right-8 w-20 h-1 rounded-full bg-indigo-400/60"
                  style={{ animationDelay: '0.18s' }}
                />
                <span
                  className="hero-speed-line absolute top-36 right-6 w-14 h-0.5 rounded-full bg-amber-400/70"
                  style={{ animationDelay: '0.32s' }}
                />
              </div>
            )}

            {/* 360° 旋轉光環底座指示 */}
            {previewPose === 'spin360' && !isAttacking && (
              <div className="pointer-events-none absolute bottom-20 w-44 h-10 rounded-full border-2 border-dashed border-indigo-400/70 bg-indigo-200/20 animate-pulse" />
            )}

            {/* 職業專屬出招光效 */}
            {isAttacking && (
              <div
                key={attackSeq}
                className="hero-slash-arc pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
              >
                {heroClass === 'mage' ? (
                  <div className="w-40 h-40 rounded-full border-4 border-indigo-400/90 bg-radial from-sky-300/45 via-purple-400/25 to-transparent shadow-[0_0_28px_rgba(99,102,241,0.75)]" />
                ) : heroClass === 'archer' ? (
                  <div className="flex flex-col gap-2 translate-x-10">
                    <span className="w-24 h-1.5 rounded-full bg-gradient-to-r from-emerald-300 to-teal-500 shadow-[0_0_12px_#34d399]" />
                    <span className="w-28 h-2 rounded-full bg-gradient-to-r from-amber-300 to-emerald-500 shadow-[0_0_14px_#fbbf24]" />
                    <span className="w-24 h-1.5 rounded-full bg-gradient-to-r from-emerald-300 to-teal-500 shadow-[0_0_12px_#34d399]" />
                  </div>
                ) : heroClass === 'rogue' ? (
                  <div className="relative w-40 h-40">
                    <span className="absolute inset-x-0 top-1/2 h-2 -rotate-30 rounded-full bg-gradient-to-r from-transparent via-fuchsia-500 to-purple-300 shadow-[0_0_16px_#d946ef]" />
                    <span className="absolute inset-x-0 top-1/2 h-2 rotate-25 rounded-full bg-gradient-to-r from-transparent via-violet-500 to-amber-200 shadow-[0_0_16px_#8b5cf6]" />
                  </div>
                ) : (
                  <div className="w-36 h-36 rounded-full border-r-[10px] border-t-[6px] border-amber-400 shadow-[0_0_24px_rgba(251,191,36,0.85)] translate-x-8" />
                )}
              </div>
            )}

            {/* 主角立體舞台 */}
            <div className="hero-stage-3d relative z-10 flex flex-col items-center justify-center py-2">
              <div
                key={isAttacking ? `atk-${attackSeq}` : previewPose}
                className={
                  isAttacking
                    ? 'hero-anim-attack'
                    : previewPose === 'spin360'
                      ? 'hero-anim-spin360'
                      : previewPose === 'run'
                        ? 'hero-anim-run'
                        : 'hero-anim-walk'
                }
              >
                <AvatarPreview
                  avatar={progress.avatar}
                  equipment={progress.equipment}
                  transmog={growth.transmog}
                  heroClass={heroClass}
                  isNovice={novice}
                  className="w-44 h-48 sm:w-52 sm:h-56"
                />
              </div>
              <div
                className={`w-28 h-3.5 rounded-full bg-slate-900/25 blur-[2.5px] -mt-2 ${
                  previewPose === 'run' ? 'anim-shadow-fly' : 'anim-shadow-step'
                }`}
              />
            </div>

            <div className="mt-2 px-3.5 py-1 rounded-full bg-slate-900 text-amber-300 font-display text-xs font-extrabold inline-flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" /> 戰鬥力 CP {stats.combatPower}
            </div>

            {activeSynergies.length > 0 && (
              <div className="mt-2 flex flex-wrap justify-center gap-1.5 relative z-10">
                {activeSynergies.map((syn) => (
                  <span
                    key={syn.id}
                    title={syn.bonusDesc}
                    className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-[10px] font-extrabold shadow-xs"
                  >
                    {syn.emoji} {syn.name}：{syn.bonusDesc}
                  </span>
                ))}
              </div>
            )}

            {/* 專屬動作控制列：行走／跑步／360° 旋轉／施展出招 */}
            <div className="mt-3.5 w-full grid grid-cols-2 gap-1.5 relative z-10">
              <button
                type="button"
                onClick={() => {
                  soundVfx.playClick();
                  setPreviewPose('walk');
                }}
                className={`inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl text-[11px] font-extrabold border transition cursor-pointer ${
                  previewPose === 'walk' && !isAttacking
                    ? 'bg-blue-600 text-white border-blue-700 shadow-xs'
                    : 'bg-white/90 text-slate-700 border-slate-200 hover:bg-blue-50'
                }`}
              >
                <Footprints className="w-3.5 h-3.5" /> 行走
              </button>
              <button
                type="button"
                onClick={() => {
                  soundVfx.playClick();
                  setPreviewPose('run');
                }}
                className={`inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl text-[11px] font-extrabold border transition cursor-pointer ${
                  previewPose === 'run' && !isAttacking
                    ? 'bg-sky-600 text-white border-sky-700 shadow-xs'
                    : 'bg-white/90 text-slate-700 border-slate-200 hover:bg-sky-50'
                }`}
              >
                <Wind className="w-3.5 h-3.5" /> 跑步
              </button>
              <button
                type="button"
                onClick={() => {
                  soundVfx.playClick();
                  setPreviewPose((p) => (p === 'spin360' ? 'walk' : 'spin360'));
                }}
                className={`inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl text-[11px] font-extrabold border transition cursor-pointer ${
                  previewPose === 'spin360' && !isAttacking
                    ? 'bg-indigo-600 text-white border-indigo-700 shadow-xs'
                    : 'bg-white/90 text-slate-700 border-slate-200 hover:bg-indigo-50'
                }`}
              >
                <Rotate3d className="w-3.5 h-3.5" /> 360° 旋轉
              </button>
              <button
                type="button"
                onClick={triggerShowcaseAttack}
                className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl text-[11px] font-extrabold border border-amber-500 bg-amber-400 hover:bg-amber-300 text-slate-900 shadow-xs transition cursor-pointer"
              >
                <Swords className="w-3.5 h-3.5" /> 施展出招
              </button>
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

          {/* 外觀幻化（數值與外觀分離） */}
          {isSubFeatureEnabledGlobal('equipment.transmog') && (
          <div className="clay-card p-4 space-y-2.5">
            <div className="text-xs font-extrabold text-slate-800 flex items-center justify-between">
              <span>🎭 外觀幻化（外觀與數值分離）</span>
              <span className="text-[10px] font-bold text-indigo-600">保留最強戰力</span>
            </div>
            <div className="space-y-2">
              <label className="block">
                <span className="text-[11px] font-bold text-slate-500">顯示衣服外觀</span>
                <select
                  value={growth.transmog.outfitSkinId ?? ''}
                  onChange={(e) => void handleTransmog('outfit', e.target.value || null)}
                  className="mt-0.5 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700"
                >
                  <option value="">跟隨實際穿戴衣服</option>
                  {ownedOutfits.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-[11px] font-bold text-slate-500">顯示武器外觀</span>
                <select
                  value={growth.transmog.weaponSkinId ?? ''}
                  onChange={(e) => void handleTransmog('weapon', e.target.value || null)}
                  className="mt-0.5 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700"
                >
                  <option value="">跟隨實際穿戴武器</option>
                  {ownedWeapons.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
          )}
        </div>

        {/* 右側：職業切換＋四部位裝備穿戴 */}
        <div className="lg:col-span-8 clay-card p-5 space-y-5">
          <div>
            {novice && (
              <div className="mb-3 rounded-2xl bg-emerald-50 border-2 border-emerald-300 px-4 py-3 text-xs font-extrabold text-emerald-900">
                🌱 目前身分：【見習新手】（Lv.{progress.level} / 10）— 10 等以前僅能穿戴「見習新手與全職業通用裝扮」；升至 Lv.10 後請前往「技能」頁選好正式職業，即可穿戴該職業專屬武器與裝扮！
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="text-xs font-extrabold text-slate-600">
                {novice
                  ? '四大冒險職業（達到 Lv.10 並於「技能」頁完成轉職後解鎖）'
                  : '目前冒險職業（已於 Lv.10 正式轉職，職業永久鎖定）'}
              </div>
              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200">
                <Lock className="w-3 h-3" /> {novice ? '見習新手（Lv.10 解鎖轉職）' : '已轉職鎖定'}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(['swordsman', 'mage', 'archer', 'rogue'] as const).map((cls) => {
                const info = HERO_CLASSES[cls];
                const active = !novice && heroClass === cls;
                const lockedOut = novice || (Boolean(progress.classLocked) && !active);
                return (
                  <button
                    key={cls}
                    type="button"
                    disabled={busy || lockedOut}
                    onClick={() => void handleSwitchClass(cls)}
                    className={`p-2.5 rounded-xl border-2 text-left transition ${
                      active
                        ? 'bg-blue-50 border-blue-500 text-blue-900 ring-2 ring-blue-100 cursor-default'
                        : lockedOut
                          ? 'bg-slate-100/80 border-slate-200 text-slate-400 opacity-60 cursor-not-allowed'
                          : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer'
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
                        <div className="text-xs font-extrabold">{getStoryClassLabel(cls)}</div>
                        <div className="text-[10px] text-slate-500 mt-0.5 leading-snug">{info.tagline}</div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-slate-100 p-1.5 rounded-2xl">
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
              const enhLv = getGearEnhanceLevel(progress, item.id);
              const enhCost = getEnhanceCost(enhLv);
              const canEnhance = owned && enhLv < MAX_ENHANCE_LEVEL && progress.coins >= enhCost;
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
                        const localized = localizeGearItem(item);
                        const iconUrl = getGearIconUrl(item);
                        return (
                          <>
                            {iconUrl ? (
                              <img
                                src={iconUrl}
                                alt={localized.name}
                                className="w-11 h-11 rounded-xl bg-white/85 border border-slate-200/80 p-1 object-contain shrink-0"
                              />
                            ) : null}
                            <div className="min-w-0">
                              <h4 className="font-display font-extrabold text-slate-900 text-sm flex items-center gap-1.5 flex-wrap">
                                <span>{localized.name}</span>
                                {enhLv > 0 && (
                                  <span className="px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-900 text-[10px] font-extrabold">
                                    +{enhLv}
                                  </span>
                                )}
                              </h4>
                              <div className="flex flex-wrap gap-1.5 text-[11px] font-extrabold pt-0.5">
                                {item.atk > 0 && <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700">攻+{item.atk}</span>}
                                {item.def > 0 && <span className="px-1.5 py-0.5 rounded bg-sky-50 text-sky-700">防+{item.def}</span>}
                                {item.luck > 0 && <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700">幸+{item.luck}</span>}
                                {item.hp > 0 && <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800">血+{item.hp}</span>}
                              </div>
                            </div>
                          </>
                        );
                      })()}
                    </div>
                  </div>

                  <div className="space-y-1.5">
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

                    {owned && isSubFeatureEnabledGlobal('equipment.enhance') && (
                      enhLv >= MAX_ENHANCE_LEVEL ? (
                        <div className="w-full py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-extrabold text-center">
                          ✨ 強化已滿級（+{MAX_ENHANCE_LEVEL}・屬性 ×2.0）
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={busy || !canEnhance}
                          onClick={() => void handleEnhance(item)}
                          className={`w-full py-1.5 rounded-xl text-[11px] font-extrabold border transition cursor-pointer ${
                            canEnhance
                              ? 'bg-amber-100 hover:bg-amber-200 border-amber-300 text-amber-950'
                              : 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          🔨 強化至 +{enhLv + 1}（{enhCost} 碎片・100% 不爆裝）
                        </button>
                      )
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
