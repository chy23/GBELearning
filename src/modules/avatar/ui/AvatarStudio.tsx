import { useState } from 'react';
import type { AvatarConfig, EquipmentSlots, PlayerProgress } from '@core/types';
import { appStore } from '@core/store';
import {
  EYE_COLORS,
  EYE_STYLES,
  HAIR_COLORS,
  HAIR_STYLES,
  MOUTH_STYLES,
  OUTFIT_COLORS,
  OUTFIT_PATTERNS,
  SKIN_COLORS,
} from '../logic/avatarCatalog';
import { getGearBySlot, getRarityLabel, getSlotLabel } from '@data/catalogs/equipmentCatalog';
import type { GearItem, GearSlot } from '@data/catalogs/equipmentCatalog';
import {
  canEquipGearForClass,
  equipGearItem,
  getOwnedInventorySet,
  isNovicePlayer,
} from '@modules/economy-shop';
import { getGearIconUrl } from '@data/assets/assetManifest';
import { soundVfx } from '@modules/sound-vfx';
import { DEFAULT_OUTFIT_SECONDARY, hasIllustratedColorOverride } from '../logic/heroColorFilter';
import { AvatarPreview } from './AvatarPreview';
import { ContinuousColorPicker } from './ContinuousColorPicker';
import { ArrowLeft, Check, Dices, Palette, RotateCcw, Save, Shield, Sparkles } from 'lucide-react';

interface AvatarStudioProps {
  progress: PlayerProgress;
  equipmentEnabled?: boolean;
  onBack: () => void;
  onOpenEquipment: () => void;
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

const EQUIP_SLOTS: GearSlot[] = ['weapon', 'armor', 'outfit', 'accessory'];

/**
 * 主角捏臉換裝室：
 * 1. 「🎨 自由捏臉換裝」（高精細動漫紙娃娃）：完整支援膚色、髮型、髮色、五官、服裝配色／花紋，
 *    並可直接穿戴已擁有的武器、防具護甲、衣服款式與飾品即時顯示在身上！
 * 2. 「✨ 精繪故事立繪」（原畫模式）：保留 Nano Banana 原畫膚色（絕不染綠），可自訂外圍魔法光環。
 */
export function AvatarStudio({ progress, equipmentEnabled = true, onBack, onOpenEquipment }: AvatarStudioProps) {
  const [avatar, setAvatar] = useState<AvatarConfig>(progress.avatar);
  const [equipment, setEquipment] = useState<EquipmentSlots>(progress.equipment);
  const [tab, setTab] = useState<'face' | 'style' | 'gear'>('face');
  const [gearSlot, setGearSlot] = useState<GearSlot>('weapon');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [gearToast, setGearToast] = useState('');

  const isCustomPaperdoll = avatar.renderMode === 'custom_svg';
  const novice = isNovicePlayer(progress);
  const heroClass = progress.heroClass ?? 'swordsman';
  const ownedSet = getOwnedInventorySet(progress);

  const ownedSlotItems = getGearBySlot(gearSlot).filter(
    (item) => ownedSet.has(item.id) && canEquipGearForClass(item, heroClass, !novice),
  );

  function handleRandomizeFace() {
    soundVfx.playClick();
    if (isCustomPaperdoll) {
      setAvatar((prev) => ({
        ...prev,
        renderMode: 'custom_svg',
        skinColor: pickRandom(SKIN_COLORS).value,
        hairStyle: pickRandom(HAIR_STYLES).id,
        hairColor: pickRandom(HAIR_COLORS).value,
        eyeStyle: pickRandom(EYE_STYLES).id,
        eyeColor: pickRandom(EYE_COLORS).value,
        mouthStyle: pickRandom(MOUTH_STYLES).id,
        outfitPrimaryColor: pickRandom(OUTFIT_COLORS).value,
        outfitSecondaryColor: pickRandom(OUTFIT_COLORS).value,
        outfitPattern: pickRandom(OUTFIT_PATTERNS).id,
      }));
    } else {
      setAvatar((prev) => ({
        ...prev,
        renderMode: 'illustrated',
        outfitSecondaryColor: pickRandom(OUTFIT_COLORS).value,
      }));
    }
    setSavedNotice(false);
  }

  async function handleEquipInStudio(item: GearItem) {
    const res = equipGearItem(
      { ...progress, avatar, equipment },
      item.id,
    );
    if (!res.ok || !res.nextProgress) {
      soundVfx.playWrong();
      setGearToast(res.error ?? '無法穿戴此裝備');
      return;
    }
    soundVfx.playEquip();
    setAvatar(res.nextProgress.avatar);
    setEquipment(res.nextProgress.equipment);
    setGearToast(`✅ 已換上【${item.name}】！`);
    setSavedNotice(false);
    await appStore.updateProgress(
      (prev) => ({
        ...prev,
        avatar: { ...prev.avatar, ...res.nextProgress!.avatar },
        equipment: res.nextProgress!.equipment,
      }),
      `studio_equip_${item.id}`,
    );
  }

  async function handleSave() {
    setSaving(true);
    try {
      await appStore.updateProgress(
        (prev) => ({
          ...prev,
          avatar,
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
              <Palette className="w-5 h-5 text-amber-500" /> 主角捏臉換裝室
            </h2>
            <p className="text-xs text-slate-500">
              自由切換「🎨 動漫紙娃娃捏臉換裝（可換臉、髮型、服裝與即時穿裝備）」或「✨ 精繪故事原畫」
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
              <Shield className="w-4 h-4" /> 前往裝備背包
            </button>
          )}
          <button
            type="button"
            onClick={handleRandomizeFace}
            className="clay-btn min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 border-amber-600 text-slate-900 text-xs font-extrabold"
          >
            <Dices className="w-4 h-4" /> {isCustomPaperdoll ? '隨機捏臉' : '隨機光環'}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="clay-btn min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 border-emerald-700 disabled:opacity-60 text-white text-xs font-extrabold"
          >
            {savedNotice ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            {saving ? '儲存中…' : savedNotice ? '已儲存至雲端！' : '儲存造型'}
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* 左側模式切換與即時預覽 */}
        <div className="lg:col-span-5 space-y-3">
          <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1.5 rounded-2xl">
            <button
              type="button"
              onClick={() => {
                soundVfx.playClick();
                setAvatar((prev) => ({ ...prev, renderMode: 'custom_svg' }));
                setSavedNotice(false);
              }}
              className={`py-2 px-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                isCustomPaperdoll
                  ? 'bg-white text-amber-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              🎨 自由捏臉換裝
            </button>
            <button
              type="button"
              onClick={() => {
                soundVfx.playClick();
                setAvatar((prev) => ({ ...prev, renderMode: 'illustrated' }));
                setSavedNotice(false);
              }}
              className={`py-2 px-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                !isCustomPaperdoll
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ✨ 精繪故事立繪
            </button>
          </div>

          <div className="clay-card bg-gradient-to-b from-sky-100 via-indigo-50 to-amber-50 p-6 flex flex-col items-center justify-center relative overflow-hidden min-h-64 sm:min-h-80">
            <div className="absolute inset-x-10 bottom-10 h-10 rounded-full bg-indigo-200/50 blur-md" />
            <AvatarPreview
              avatar={avatar}
              equipment={equipment}
              heroClass={progress.heroClass}
              isNovice={novice}
              className="w-48 h-52 sm:w-60 sm:h-64 relative z-10"
            />
            <p className="relative z-10 mt-3 text-[11px] font-bold text-slate-600 text-center">
              {isCustomPaperdoll
                ? '🎨 自由捏臉換裝模式：膚色、髮型、五官、服裝與武器／防具／飾品皆即時穿在身上！'
                : '✨ 精繪故事立繪模式：保留原畫最自然膚色，支援專屬魔法光環（隨職業與故事自動變換）'}
            </p>
          </div>
        </div>

        {/* 右側設定面板 */}
        <div className="lg:col-span-7 clay-card p-5 sm:p-6 space-y-5">
          {!isCustomPaperdoll ? (
            /* 精繪原畫模式面板（不再提供會把臉染綠的 hue-rotate） */
            <div className="space-y-5">
              <div className="rounded-2xl bg-indigo-50 border border-indigo-200 p-4 space-y-2.5">
                <div className="text-sm font-extrabold text-indigo-900 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-indigo-600" /> 目前為「✨ 精繪故事立繪」原畫模式
                </div>
                <p className="text-xs text-indigo-800/90 leading-relaxed">
                  精繪立繪為整張高畫質原畫，為保護角色膚色自然不變綠，此模式提供<strong>外圍魔法光環</strong>客製。
                  如果想自由<strong>換臉、換髮型、換服裝配色，並把武器／防具／飾品即時穿在身上</strong>，請點下方按鈕切換至自由捏臉換裝！
                </p>
                <button
                  type="button"
                  onClick={() => {
                    soundVfx.playClick();
                    setAvatar((prev) => ({ ...prev, renderMode: 'custom_svg' }));
                    setSavedNotice(false);
                  }}
                  className="clay-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 border-amber-600 text-slate-900 text-xs font-extrabold"
                >
                  <Palette className="w-4 h-4" /> 切換至「🎨 自由捏臉換裝」（換臉／換裝／穿裝備）
                </button>
              </div>

              <ContinuousColorPicker
                label="專屬魔法光環配色（角色外圍發光特效・不影響原畫膚色）"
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
          ) : (
            /* 自由捏臉換裝模式：完整 3 大分頁（臉型五官 / 服裝配色花紋 / 裝備即時穿戴） */
            <>
              <div className="grid grid-cols-3 gap-1.5 p-1.5 bg-slate-100 rounded-2xl">
                <button
                  type="button"
                  onClick={() => setTab('face')}
                  className={`min-h-[40px] text-xs font-extrabold rounded-xl transition cursor-pointer ${
                    tab === 'face' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  😊 臉型・髮型
                </button>
                <button
                  type="button"
                  onClick={() => setTab('style')}
                  className={`min-h-[40px] text-xs font-extrabold rounded-xl transition cursor-pointer ${
                    tab === 'style' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  👕 服裝配色
                </button>
                <button
                  type="button"
                  onClick={() => setTab('gear')}
                  className={`min-h-[40px] text-xs font-extrabold rounded-xl transition cursor-pointer ${
                    tab === 'gear' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  ⚔️ 穿戴裝備
                </button>
              </div>

              {tab === 'face' && (
                <div className="space-y-4">
                  <ContinuousColorPicker
                    label="膚色"
                    value={avatar.skinColor}
                    presets={SKIN_COLORS}
                    spectrumMode="skin"
                    onChange={(hex) => {
                      setAvatar((prev) => ({ ...prev, skinColor: hex }));
                      setSavedNotice(false);
                    }}
                  />

                  <div>
                    <div className="text-xs font-bold text-slate-600 mb-2">髮型</div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {HAIR_STYLES.map((h) => (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => {
                            soundVfx.playClick();
                            setAvatar((prev) => ({ ...prev, hairStyle: h.id }));
                            setSavedNotice(false);
                          }}
                          className={`px-3 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                            avatar.hairStyle === h.id
                              ? 'bg-sky-50 border-sky-400 text-sky-800'
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {h.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <ContinuousColorPicker
                    label="髮色"
                    value={avatar.hairColor}
                    presets={HAIR_COLORS}
                    onChange={(hex) => {
                      setAvatar((prev) => ({ ...prev, hairColor: hex }));
                      setSavedNotice(false);
                    }}
                  />

                  <div>
                    <div className="text-xs font-bold text-slate-600 mb-2">眼型</div>
                    <div className="flex flex-wrap gap-1.5">
                      {EYE_STYLES.map((e) => (
                        <button
                          key={e.id}
                          type="button"
                          onClick={() => {
                            soundVfx.playClick();
                            setAvatar((prev) => ({ ...prev, eyeStyle: e.id }));
                            setSavedNotice(false);
                          }}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                            avatar.eyeStyle === e.id
                              ? 'bg-sky-50 border-sky-400 text-sky-800'
                              : 'border-slate-200 text-slate-600'
                          }`}
                        >
                          {e.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <ContinuousColorPicker
                    label="瞳孔顏色"
                    value={avatar.eyeColor}
                    presets={EYE_COLORS}
                    onChange={(hex) => {
                      setAvatar((prev) => ({ ...prev, eyeColor: hex }));
                      setSavedNotice(false);
                    }}
                  />

                  <div>
                    <div className="text-xs font-bold text-slate-600 mb-2">嘴型表情</div>
                    <div className="flex flex-wrap gap-2">
                      {MOUTH_STYLES.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            soundVfx.playClick();
                            setAvatar((prev) => ({ ...prev, mouthStyle: m.id }));
                            setSavedNotice(false);
                          }}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                            avatar.mouthStyle === m.id
                              ? 'bg-sky-50 border-sky-400 text-sky-800'
                              : 'border-slate-200 text-slate-600'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {tab === 'style' && (
                <div className="space-y-4">
                  <ContinuousColorPicker
                    label="服裝主色（256+ 連續色盤）"
                    value={avatar.outfitPrimaryColor}
                    presets={OUTFIT_COLORS}
                    onChange={(hex) => {
                      setAvatar((prev) => ({ ...prev, outfitPrimaryColor: hex }));
                      setSavedNotice(false);
                    }}
                  />

                  <ContinuousColorPicker
                    label="披風／領巾／靴子配色"
                    value={avatar.outfitSecondaryColor}
                    presets={OUTFIT_COLORS}
                    onChange={(hex) => {
                      setAvatar((prev) => ({ ...prev, outfitSecondaryColor: hex }));
                      setSavedNotice(false);
                    }}
                  />

                  <div>
                    <div className="text-xs font-bold text-slate-600 mb-2">服裝印花圖案</div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {OUTFIT_PATTERNS.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            soundVfx.playClick();
                            setAvatar((prev) => ({ ...prev, outfitPattern: p.id }));
                            setSavedNotice(false);
                          }}
                          className={`px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                            avatar.outfitPattern === p.id
                              ? 'bg-sky-50 border-sky-400 text-sky-800'
                              : 'bg-white border-slate-200 text-slate-600'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {tab === 'gear' && (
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
                    <div className="rounded-2xl bg-slate-50 border border-slate-200 p-5 text-center space-y-2">
                      <p className="text-xs font-bold text-slate-600">
                        這個部位目前沒有其他已擁有的裝備！
                      </p>
                      <button
                        type="button"
                        onClick={onOpenEquipment}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-extrabold cursor-pointer"
                      >
                        <Shield className="w-3.5 h-3.5" /> 前往裝備背包／商店取得更多裝備
                      </button>
                    </div>
                  ) : (
                    <div className="grid sm:grid-cols-2 gap-2.5 max-h-80 overflow-y-auto pr-1">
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
                            className={`flex items-center gap-3 p-2.5 rounded-2xl border text-left transition cursor-pointer ${
                              equipped
                                ? 'bg-indigo-50 border-indigo-400 shadow-xs'
                                : 'bg-white border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            <div className="w-11 h-11 rounded-xl bg-slate-100 flex items-center justify-center shrink-0 overflow-hidden">
                              {iconUrl ? (
                                <img src={iconUrl} alt={item.name} className="w-9 h-9 object-contain" />
                              ) : (
                                <Shield className="w-5 h-5 text-slate-400" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-extrabold text-slate-900 truncate">
                                  {item.name}
                                </span>
                                {equipped && (
                                  <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-indigo-600 text-white shrink-0">
                                    穿戴中
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] font-semibold text-slate-500">
                                {getRarityLabel(item.rarity)}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
