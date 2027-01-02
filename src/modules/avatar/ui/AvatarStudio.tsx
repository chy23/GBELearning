import { useMemo, useState } from 'react';
import type { AvatarConfig, EquipmentSlots, PlayerProgress } from '@core/types';
import { appStore } from '@core/store';
import { OUTFIT_COLORS } from '../logic/avatarCatalog';
import {
  EQUIPMENT_BY_ID,
  getGearBySlot,
  getRarityLabel,
  getSlotLabel,
} from '@data/catalogs/equipmentCatalog';
import type { GearItem, GearSlot } from '@data/catalogs/equipmentCatalog';
import {
  canEquipGearForClass,
  computeCombatStats,
  equipGearItem,
  getOwnedInventorySet,
  isNovicePlayer,
} from '@modules/economy-shop';
import { getAssetUrl, getAvailableHeroSkinIds, getGearIconUrl } from '@data/assets/assetManifest';
import { getStoryWorldRuntime, localizeGearItem } from '@modules/story-theme';
import { soundVfx } from '@modules/sound-vfx';
import { isSubFeatureEnabledGlobal } from '@modules/index';
import { DEFAULT_OUTFIT_SECONDARY, hasIllustratedColorOverride } from '../logic/heroColorFilter';
import { AvatarPreview } from './AvatarPreview';
import { ContinuousColorPicker } from './ContinuousColorPicker';
import {
  ArrowLeft,
  Check,
  Clover,
  Palette,
  RotateCcw,
  Save,
  Shield,
  Sparkles,
  Swords,
  UserRound,
} from 'lucide-react';

interface AvatarStudioProps {
  progress: PlayerProgress;
  equipmentEnabled?: boolean;
  onBack: () => void;
  onOpenEquipment: () => void;
}

interface HeroSkinOption {
  id: string;
  label: string;
  subtitle: string;
  spriteId: string;
}

const STORY_SKIN_LABELS: Record<string, Record<string, { label: string; subtitle: string }>> = {
  job_life_island: {
    hero_novice_base: { label: '菜鳥實習生', subtitle: '打工新鮮人' },
    hero_swordsman_base: { label: '門市店長', subtitle: '熱血服務達人' },
    hero_mage_base: { label: '精算會計師', subtitle: '邏輯財務高手' },
    hero_archer_base: { label: '極速外送員', subtitle: '使命必達快手' },
    hero_rogue_base: { label: '王牌業務員', subtitle: '機智談判專家' },
  },
  rhythm_planet: {
    hero_novice_base: { label: '星際練習生', subtitle: '閃耀新人偶像' },
    hero_swordsman_base: { label: '搖滾吉他手', subtitle: '舞台節奏先鋒' },
    hero_mage_base: { label: '電音主唱', subtitle: '星光音浪歌姬' },
    hero_archer_base: { label: '街舞領舞者', subtitle: '極速節拍舞王' },
    hero_rogue_base: { label: '炫音 DJ 師', subtitle: '霓虹混音大師' },
  },
};

const HERO_SKIN_OPTIONS: HeroSkinOption[] = [
  { id: 'hero_novice_base', label: '見習旅人', subtitle: '清爽初心者', spriteId: 'hero_novice_base' },
  { id: 'hero_swordsman_base', label: '聖光劍士', subtitle: '熱血冒險者', spriteId: 'hero_swordsman_base' },
  { id: 'hero_swordsman_epic', label: '榮耀聖騎士', subtitle: '史詩覺醒款', spriteId: 'hero_swordsman_epic' },
  { id: 'hero_mage_base', label: '星辰法師', subtitle: '智慧魔法師', spriteId: 'hero_mage_base' },
  { id: 'hero_mage_epic', label: '秘法大賢者', subtitle: '史詩覺醒款', spriteId: 'hero_mage_epic' },
  { id: 'hero_archer_base', label: '精靈遊俠', subtitle: '敏捷神射手', spriteId: 'hero_archer_base' },
  { id: 'hero_archer_epic', label: '蒼穹神射手', subtitle: '史詩覺醒款', spriteId: 'hero_archer_epic' },
  { id: 'hero_rogue_base', label: '疾風俠客', subtitle: '俐落影武者', spriteId: 'hero_rogue_base' },
  { id: 'hero_rogue_epic', label: '暗影幻刃師', subtitle: '史詩覺醒款', spriteId: 'hero_rogue_epic' },
];

const AURA_PRESETS: Array<{ label: string; emoji: string; hex: string }> = [
  { label: '無光環原畫', emoji: '✨', hex: DEFAULT_OUTFIT_SECONDARY },
  { label: '烈焰赤金', emoji: '🔥', hex: '#F97316' },
  { label: '星夜紫光', emoji: '🔮', hex: '#A855F7' },
  { label: '極光翠影', emoji: '🌿', hex: '#10B981' },
  { label: '冰晶蒼藍', emoji: '❄️', hex: '#38BDF8' },
  { label: '櫻花粉輝', emoji: '🌸', hex: '#F472B6' },
];

const EQUIP_SLOTS: GearSlot[] = ['outfit', 'weapon', 'armor', 'accessory'];

const RARITY_RING_CLASS: Record<string, string> = {
  common: 'border-slate-300 bg-white/95',
  uncommon: 'border-emerald-400 bg-emerald-50/95',
  rare: 'border-sky-400 bg-sky-50/95',
  epic: 'border-purple-400 bg-purple-50/95 shadow-purple-200/70',
  legendary: 'border-amber-400 bg-amber-50/95 shadow-amber-200/80',
  mythic: 'border-rose-400 bg-rose-50/95 shadow-rose-200/80',
  eternal: 'border-cyan-400 bg-cyan-50/95 shadow-cyan-200/90',
};

/**
 * ✨ 精緻主角換裝室（100% 高畫質 Nano Banana 精繪風格）：
 * - 固定高畫質精繪主角（可自由挑選 9 款精繪角色外型，或自動隨職業與故事主題進化），絕不染綠臉。
 * - 提供即時替換「服裝、武器、防具、飾品」，並在角色展示台四角即時浮現高畫質精繪裝備 PNG 與戰力變化！
 */
export function AvatarStudio({ progress, equipmentEnabled = true, onBack, onOpenEquipment }: AvatarStudioProps) {
  const [avatar, setAvatar] = useState<AvatarConfig>(() => ({
    ...progress.avatar,
    renderMode: 'illustrated',
  }));
  const [equipment, setEquipment] = useState<EquipmentSlots>(progress.equipment);
  const allowGearSwap = isSubFeatureEnabledGlobal('avatar.gear_swap');
  const allowSkins = isSubFeatureEnabledGlobal('avatar.skins');
  const allowAura = isSubFeatureEnabledGlobal('avatar.aura');
  const initialTab: 'gear' | 'skin' | 'aura' = allowGearSwap
    ? 'gear'
    : allowSkins
      ? 'skin'
      : 'aura';
  const [tab, setTab] = useState<'gear' | 'skin' | 'aura'>(initialTab);
  const [gearSlot, setGearSlot] = useState<GearSlot>('outfit');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [gearToast, setGearToast] = useState('');

  const novice = isNovicePlayer(progress);
  const heroClass = progress.heroClass ?? 'swordsman';
  const ownedSet = getOwnedInventorySet(progress);

  const previewProgress = useMemo<PlayerProgress>(
    () => ({
      ...progress,
      avatar,
      equipment,
    }),
    [progress, avatar, equipment],
  );
  const liveStats = useMemo(() => computeCombatStats(previewProgress), [previewProgress]);

  const ownedSlotItems = getGearBySlot(gearSlot).filter(
    (item) => ownedSet.has(item.id) && canEquipGearForClass(item, heroClass, !novice),
  );

  const equippedBySlot: Record<GearSlot, GearItem | null> = {
    weapon: equipment.weaponId ? EQUIPMENT_BY_ID[equipment.weaponId] ?? null : null,
    armor: equipment.armorId ? EQUIPMENT_BY_ID[equipment.armorId] ?? null : null,
    outfit: avatar.outfitId ? EQUIPMENT_BY_ID[avatar.outfitId] ?? null : null,
    accessory: equipment.accessoryId ? EQUIPMENT_BY_ID[equipment.accessoryId] ?? null : null,
  };

  async function handleEquipInStudio(item: GearItem) {
    const res = equipGearItem(previewProgress, item.id);
    if (!res.ok || !res.nextProgress) {
      soundVfx.playWrong();
      setGearToast(res.error ?? '無法穿戴此裝備');
      return;
    }
    soundVfx.playEquip();
    const nextAvatar: AvatarConfig = {
      ...res.nextProgress.avatar,
      renderMode: 'illustrated',
      heroSkinId: avatar.heroSkinId,
    };
    setAvatar(nextAvatar);
    setEquipment(res.nextProgress.equipment);
    setGearToast(`✅ 已換上【${localizeGearItem(item).name}】！`);
    setSavedNotice(false);
    await appStore.updateProgress(
      (prev) => ({
        ...prev,
        avatar: { ...prev.avatar, ...nextAvatar },
        equipment: res.nextProgress!.equipment,
      }),
      `studio_equip_${item.id}`,
    );
  }

  async function handleSave() {
    setSaving(true);
    try {
      const normalized: AvatarConfig = {
        ...avatar,
        renderMode: 'illustrated',
      };
      await appStore.updateProgress(
        (prev) => ({
          ...prev,
          avatar: normalized,
          equipment,
        }),
        'avatar_customized',
      );
      soundVfx.playPetHappy();
      setSavedNotice(true);
    } finally {
      setSaving(false);
    }
  }

  const activeSkinId = avatar.heroSkinId || 'auto';
  const activeWorld = getStoryWorldRuntime();
  const visibleSkinOptions = useMemo(() => {
    const allowedIds = new Set(getAvailableHeroSkinIds(activeWorld.id));
    const storyLabels = STORY_SKIN_LABELS[activeWorld.id] ?? {};
    return HERO_SKIN_OPTIONS.filter((s) => allowedIds.has(s.spriteId)).map((s) => ({
      ...s,
      label: storyLabels[s.spriteId]?.label ?? s.label,
      subtitle: storyLabels[s.spriteId]?.subtitle ?? s.subtitle,
    }));
  }, [activeWorld.id]);

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-4 py-5 sm:py-6 space-y-5">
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
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <Palette className="w-5 h-5 text-amber-500" /> 精緻主角換裝室
            </h2>
            <p className="text-xs text-slate-500">
              高畫質精繪角色搭配服裝、武器、防具、飾品即時換裝與專屬魔法光環！
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {equipmentEnabled && (
            <button
              type="button"
              onClick={() => {
                soundVfx.playClick();
                onOpenEquipment();
              }}
              className="clay-btn min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 border-blue-800 text-white text-xs font-extrabold"
            >
              <Shield className="w-4 h-4" /> 強化＆完整背包
            </button>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="clay-btn min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 border-emerald-700 disabled:opacity-60 text-white text-xs font-extrabold"
          >
            {savedNotice ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            {saving ? '儲存中…' : savedNotice ? '已儲存至雲端！' : '儲存外觀設定'}
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-5 sm:gap-6">
        {/* 左側：手遊級精繪主角＋四角精繪裝備展示台 */}
        <div className="lg:col-span-5 space-y-3">
          <div className="clay-card bg-gradient-to-b from-indigo-100 via-sky-50 to-amber-50 p-4 sm:p-5 flex flex-col items-center justify-between relative overflow-hidden">
            {/* 上方戰力膠囊 */}
            <div className="w-full flex items-center justify-between gap-2 mb-2 relative z-10">
              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-amber-400 text-slate-900 shadow-xs">
                <Sparkles className="w-3.5 h-3.5" /> 戰力 CP {liveStats.combatPower}
              </span>
              <span className="text-[11px] font-bold text-indigo-700 bg-white/80 px-2.5 py-1 rounded-full border border-indigo-200">
                {activeSkinId === 'auto'
                  ? '自動職業精繪'
                  : visibleSkinOptions.find((s) => s.id === activeSkinId)?.label ??
                    HERO_SKIN_OPTIONS.find((s) => s.id === activeSkinId)?.label ??
                    '精繪外型'}
              </span>
            </div>

            {/* 中央舞台：左 2 格裝備 ＋ 中央精繪角色 ＋ 右 2 格裝備 */}
            <div className="w-full grid grid-cols-12 items-center gap-2 my-2 relative z-10">
              {/* 左側裝備槽：服裝 ＋ 飾品 */}
              <div className="col-span-3 flex flex-col gap-2.5">
                {(['outfit', 'accessory'] as GearSlot[]).map((slot) => {
                  const item = equippedBySlot[slot];
                  const iconUrl = item ? getGearIconUrl(item) : null;
                  const ringClass = item ? RARITY_RING_CLASS[item.rarity] ?? RARITY_RING_CLASS.common : 'border-dashed border-slate-300 bg-white/60';
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => {
                        soundVfx.playClick();
                        setTab('gear');
                        setGearSlot(slot);
                      }}
                      title={`點擊更換${getSlotLabel(slot)}`}
                      className={`group rounded-2xl border-2 p-1.5 flex flex-col items-center gap-1 shadow-sm hover:scale-105 transition cursor-pointer ${ringClass}`}
                    >
                      <div className="w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center">
                        {iconUrl ? (
                          <img src={iconUrl} alt={item?.name ?? ''} className="w-10 h-10 sm:w-11 sm:h-11 object-contain drop-shadow-xs" />
                        ) : (
                          <Shield className="w-5 h-5 text-slate-300" />
                        )}
                      </div>
                      <span className="text-[10px] font-extrabold text-slate-700 leading-tight truncate w-full text-center">
                        {item ? item.name : getSlotLabel(slot)}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* 中央高畫質精繪主角 */}
              <div className="col-span-6 flex flex-col items-center justify-center relative py-2">
                <div className="absolute inset-x-4 bottom-2 h-8 rounded-full bg-indigo-300/45 blur-md" />
                <AvatarPreview
                  avatar={avatar}
                  equipment={equipment}
                  heroClass={progress.heroClass}
                  isNovice={novice}
                  className="w-40 h-44 sm:w-48 sm:h-52 relative z-10"
                />
              </div>

              {/* 右側裝備槽：武器 ＋ 防具 */}
              <div className="col-span-3 flex flex-col gap-2.5">
                {(['weapon', 'armor'] as GearSlot[]).map((slot) => {
                  const item = equippedBySlot[slot];
                  const iconUrl = item ? getGearIconUrl(item) : null;
                  const ringClass = item ? RARITY_RING_CLASS[item.rarity] ?? RARITY_RING_CLASS.common : 'border-dashed border-slate-300 bg-white/60';
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => {
                        soundVfx.playClick();
                        setTab('gear');
                        setGearSlot(slot);
                      }}
                      title={`點擊更換${getSlotLabel(slot)}`}
                      className={`group rounded-2xl border-2 p-1.5 flex flex-col items-center gap-1 shadow-sm hover:scale-105 transition cursor-pointer ${ringClass}`}
                    >
                      <div className="w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center">
                        {iconUrl ? (
                          <img src={iconUrl} alt={item?.name ?? ''} className="w-10 h-10 sm:w-11 sm:h-11 object-contain drop-shadow-xs" />
                        ) : (
                          <Swords className="w-5 h-5 text-slate-300" />
                        )}
                      </div>
                      <span className="text-[10px] font-extrabold text-slate-700 leading-tight truncate w-full text-center">
                        {item ? item.name : getSlotLabel(slot)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 下方即時屬性列 */}
            <div className="w-full grid grid-cols-3 gap-2 pt-3 mt-1 border-t border-indigo-200/70 relative z-10">
              <div className="rounded-xl bg-white/85 px-2 py-1.5 text-center border border-indigo-100">
                <div className="text-[10px] font-bold text-slate-500 flex items-center justify-center gap-1">
                  <Swords className="w-3 h-3 text-rose-500" /> 攻擊
                </div>
                <div className="text-sm font-extrabold text-slate-900">{liveStats.attack}</div>
              </div>
              <div className="rounded-xl bg-white/85 px-2 py-1.5 text-center border border-indigo-100">
                <div className="text-[10px] font-bold text-slate-500 flex items-center justify-center gap-1">
                  <Shield className="w-3 h-3 text-sky-500" /> 防禦
                </div>
                <div className="text-sm font-extrabold text-slate-900">{liveStats.defense}</div>
              </div>
              <div className="rounded-xl bg-white/85 px-2 py-1.5 text-center border border-indigo-100">
                <div className="text-[10px] font-bold text-slate-500 flex items-center justify-center gap-1">
                  <Clover className="w-3 h-3 text-emerald-500" /> 幸運
                </div>
                <div className="text-sm font-extrabold text-slate-900">{liveStats.luck}</div>
              </div>
            </div>
          </div>
        </div>

        {/* 右側 3 大精緻換裝分頁 */}
        <div className="lg:col-span-7 clay-card p-4 sm:p-6 space-y-5">
          <div className="grid grid-cols-3 gap-1.5 p-1.5 bg-slate-100 rounded-2xl">
            {allowGearSwap && (
            <button
              type="button"
              onClick={() => setTab('gear')}
              className={`min-h-[40px] text-xs font-extrabold rounded-xl transition cursor-pointer ${
                tab === 'gear' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-500'
              }`}
            >
              ⚔️ 換服裝＆裝備
            </button>
            )}
            {allowSkins && (
            <button
              type="button"
              onClick={() => setTab('skin')}
              className={`min-h-[40px] text-xs font-extrabold rounded-xl transition cursor-pointer ${
                tab === 'skin' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-500'
              }`}
            >
              🌟 精繪角色外型
            </button>
            )}
            {allowAura && (
            <button
              type="button"
              onClick={() => setTab('aura')}
              className={`min-h-[40px] text-xs font-extrabold rounded-xl transition cursor-pointer ${
                tab === 'aura' ? 'bg-white text-amber-700 shadow-xs' : 'text-slate-500'
              }`}
            >
              ✨ 魔法光環
            </button>
            )}
          </div>

          {tab === 'gear' && allowGearSwap && (
            <div className="space-y-4">
              <div className="grid grid-cols-4 gap-1.5">
                {EQUIP_SLOTS.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => {
                      soundVfx.playClick();
                      setGearSlot(slot);
                      setGearToast('');
                    }}
                    className={`py-2 px-2 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                      gearSlot === slot
                        ? 'bg-indigo-600 border-indigo-700 text-white'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {getSlotLabel(slot)}
                  </button>
                ))}
              </div>

              {gearToast && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-800">
                  {gearToast}
                </div>
              )}

              {ownedSlotItems.length === 0 ? (
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-6 text-center space-y-2.5">
                  <p className="text-xs font-bold text-slate-600">
                    這個部位目前還沒有其他已擁有的裝備！答題打怪或到商店購買就能解鎖更多神裝。
                  </p>
                  <button
                    type="button"
                    onClick={onOpenEquipment}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-extrabold cursor-pointer"
                  >
                    <Shield className="w-3.5 h-3.5" /> 前往裝備背包／商店
                  </button>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-2.5 max-h-96 overflow-y-auto pr-1">
                  {ownedSlotItems.map((item) => {
                    const equipped =
                      item.slot === 'outfit'
                        ? avatar.outfitId === item.id
                        : item.slot === 'weapon'
                          ? equipment.weaponId === item.id
                          : item.slot === 'armor'
                            ? equipment.armorId === item.id
                            : equipment.accessoryId === item.id;
                    const iconUrl = getGearIconUrl(item);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => void handleEquipInStudio(item)}
                        className={`flex items-center gap-3 p-2.5 rounded-2xl border-2 text-left transition cursor-pointer ${
                          equipped
                            ? 'bg-indigo-50 border-indigo-400 shadow-xs'
                            : 'bg-white border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center shrink-0 overflow-hidden">
                          {iconUrl ? (
                            <img src={iconUrl} alt={item.name} className="w-10 h-10 object-contain" />
                          ) : (
                            <Shield className="w-5 h-5 text-slate-400" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-extrabold text-slate-900 truncate">
                              {localizeGearItem(item).name}
                            </span>
                            {equipped && (
                              <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-indigo-600 text-white shrink-0">
                                穿戴中
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-semibold text-slate-500">
                            {getRarityLabel(item.rarity)}
                            {item.atk ? `・攻+${item.atk}` : ''}
                            {item.def ? `・防+${item.def}` : ''}
                            {item.luck ? `・幸+${item.luck}` : ''}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'skin' && allowSkins && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-600">
                  自由挑選喜歡的精緻立繪外型（不影響職業技能與裝備數值）
                </span>
                <button
                  type="button"
                  onClick={() => {
                    soundVfx.playClick();
                    setAvatar((prev) => ({ ...prev, heroSkinId: 'auto' }));
                    setSavedNotice(false);
                  }}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                    activeSkinId === 'auto'
                      ? 'bg-indigo-600 border-indigo-700 text-white'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <UserRound className="w-3.5 h-3.5" /> 自動隨職業進化
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-96 overflow-y-auto pr-1">
                {visibleSkinOptions.map((skin) => {
                  const previewUrl = getAssetUrl('hero-classes', skin.spriteId);
                  const selected = activeSkinId === skin.id;
                  return (
                    <button
                      key={skin.id}
                      type="button"
                      onClick={() => {
                        soundVfx.playClick();
                        setAvatar((prev) => ({ ...prev, heroSkinId: skin.id }));
                        setSavedNotice(false);
                      }}
                      className={`rounded-2xl border-2 p-2.5 flex flex-col items-center gap-1.5 transition cursor-pointer ${
                        selected
                          ? 'bg-indigo-50 border-indigo-500 shadow-sm'
                          : 'bg-white border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="w-20 h-20 flex items-center justify-center">
                        {previewUrl && (
                          <img
                            src={previewUrl}
                            alt={skin.label}
                            className="w-18 h-20 object-contain drop-shadow-xs"
                          />
                        )}
                      </div>
                      <div className="text-center">
                        <div className="text-xs font-extrabold text-slate-900">{skin.label}</div>
                        <div className="text-[10px] font-semibold text-slate-500">{skin.subtitle}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'aura' && allowAura && (
            <div className="space-y-4">
              <div className="text-xs font-bold text-slate-600">
                為精緻主角加上專屬外圍發光光環（100% 保留原畫自然膚色，不會把臉染色！）
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {AURA_PRESETS.map((preset) => {
                  const isActive =
                    (avatar.outfitSecondaryColor || DEFAULT_OUTFIT_SECONDARY).toUpperCase() ===
                    preset.hex.toUpperCase();
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        soundVfx.playClick();
                        setAvatar((prev) => ({ ...prev, outfitSecondaryColor: preset.hex }));
                        setSavedNotice(false);
                      }}
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                        isActive
                          ? 'bg-amber-50 border-amber-400 text-amber-900 shadow-xs'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                        style={{ backgroundColor: preset.hex }}
                      />
                      <span className="truncate">
                        {preset.emoji} {preset.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <ContinuousColorPicker
                label="自訂魔法光環色彩（256+ 連續色盤）"
                value={avatar.outfitSecondaryColor}
                presets={OUTFIT_COLORS}
                onChange={(hex) => {
                  setAvatar((prev) => ({ ...prev, outfitSecondaryColor: hex }));
                  setSavedNotice(false);
                }}
              />

              {hasIllustratedColorOverride(avatar) && (
                <button
                  type="button"
                  onClick={() => {
                    soundVfx.playClick();
                    setAvatar((prev) => ({
                      ...prev,
                      outfitSecondaryColor: DEFAULT_OUTFIT_SECONDARY,
                    }));
                    setSavedNotice(false);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> 恢復無光環原畫
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
