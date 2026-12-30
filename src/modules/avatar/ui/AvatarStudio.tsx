import { useState } from 'react';
import type { AvatarConfig, PlayerProgress } from '@core/types';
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
import { soundVfx } from '@modules/sound-vfx';
import {
  DEFAULT_OUTFIT_PRIMARY,
  DEFAULT_OUTFIT_SECONDARY,
  hasIllustratedColorOverride,
} from '../logic/heroColorFilter';
import { AvatarPreview } from './AvatarPreview';
import { isNovicePlayer } from '@modules/economy-shop';
import { ContinuousColorPicker } from './ContinuousColorPicker';
import { ArrowLeft, Check, Dices, Palette, RotateCcw, Save, Shield } from 'lucide-react';

interface AvatarStudioProps {
  progress: PlayerProgress;
  equipmentEnabled?: boolean;
  onBack: () => void;
  onOpenEquipment: () => void;
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * 純粹的「主角捏臉與造型工作室」：
 * 專注於膚色、髮型、髮色、五官與服裝配色／花紋（支援 256+ 連續色盤）；
 * 穿戴武器／防具／衣服款式／飾品與切換職業已獨立至「裝備背包」。
 */
export function AvatarStudio({ progress, equipmentEnabled = true, onBack, onOpenEquipment }: AvatarStudioProps) {
  const [avatar, setAvatar] = useState<AvatarConfig>(progress.avatar);
  const [tab, setTab] = useState<'face' | 'style'>('face');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  function handleRandomizeFace() {
    soundVfx.playClick();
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
    setSavedNotice(false);
  }

  async function handleSave() {
    setSaving(true);
    try {
      await appStore.updateProgress(
        (prev) => ({
          ...prev,
          avatar,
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
              <Palette className="w-5 h-5 text-amber-500" /> 主角捏臉造型室
            </h2>
            <p className="text-xs text-slate-500">
              免費自由設計臉型、髮型與 256+ 連續光譜配色；要穿戴武器防具請前往「裝備背包」！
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
            <Dices className="w-4 h-4" /> 隨機造型
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="clay-btn min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 border-emerald-700 disabled:opacity-60 text-white text-xs font-extrabold"
          >
            {savedNotice ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            {saving ? '儲存中…' : savedNotice ? '已儲存至雲端！' : '儲存捏臉造型'}
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* 左側即時預覽 */}
        <div className="lg:col-span-5 space-y-3">
          <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1.5 rounded-2xl">
            <button
              type="button"
              onClick={() => {
                soundVfx.playClick();
                setAvatar((prev) => ({ ...prev, renderMode: 'illustrated' }));
                setSavedNotice(false);
              }}
              className={`py-2 px-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                avatar.renderMode !== 'custom_svg'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ✨ 精繪奇幻立繪
            </button>
            <button
              type="button"
              onClick={() => {
                soundVfx.playClick();
                setAvatar((prev) => ({ ...prev, renderMode: 'custom_svg' }));
                setSavedNotice(false);
              }}
              className={`py-2 px-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                avatar.renderMode === 'custom_svg'
                  ? 'bg-white text-amber-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              🎨 256色自訂捏臉
            </button>
          </div>

          <div className="clay-card bg-gradient-to-b from-sky-100 via-indigo-50 to-amber-50 p-6 flex flex-col items-center justify-center relative overflow-hidden min-h-60 sm:min-h-80">
            <div className="absolute inset-x-10 bottom-10 h-10 rounded-full bg-indigo-200/50 blur-md" />
            <AvatarPreview
              avatar={avatar}
              equipment={progress.equipment}
              heroClass={progress.heroClass}
              isNovice={isNovicePlayer(progress)}
              className="w-48 h-52 sm:w-60 sm:h-64 relative z-10"
            />
            <p className="relative z-10 mt-2 text-[11px] font-bold text-slate-500 text-center">
              {avatar.renderMode !== 'custom_svg'
                ? '精繪立繪支援「服裝主色即時染色」與「披風魔法光環」，並隨職業與神裝自動進化！'
                : '調整右側臉型、髮型與 256 色調色盤可自由客製專屬角色'}
            </p>
          </div>
        </div>

        {/* 右側捏臉與配色面板 */}
        <div className="lg:col-span-7 clay-card p-6 space-y-5">
          <div className="grid grid-cols-2 gap-2 p-1.5 bg-slate-100 rounded-2xl">
            <button
              type="button"
              onClick={() => setTab('face')}
              className={`min-h-[42px] text-xs sm:text-sm font-extrabold rounded-xl transition cursor-pointer ${
                tab === 'face' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-500'
              }`}
            >
              臉型・髮型・五官
            </button>
            <button
              type="button"
              onClick={() => setTab('style')}
              className={`min-h-[42px] text-xs sm:text-sm font-extrabold rounded-xl transition cursor-pointer ${
                tab === 'style' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-500'
              }`}
            >
              服裝配色＆印花花紋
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
                  setAvatar((prev) => ({ ...prev, renderMode: 'custom_svg', skinColor: hex }));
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
                        setAvatar((prev) => ({ ...prev, renderMode: 'custom_svg', hairStyle: h.id }));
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
                  setAvatar((prev) => ({ ...prev, renderMode: 'custom_svg', hairColor: hex }));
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
                        setAvatar((prev) => ({ ...prev, renderMode: 'custom_svg', eyeStyle: e.id }));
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
                  setAvatar((prev) => ({ ...prev, renderMode: 'custom_svg', eyeColor: hex }));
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
                        setAvatar((prev) => ({ ...prev, renderMode: 'custom_svg', mouthStyle: m.id }));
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
              {avatar.renderMode !== 'custom_svg' && (
                <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-indigo-50 border border-indigo-200 text-[11px] font-bold text-indigo-800">
                  <span>
                    ✨ 精繪立繪即時染色：下方「服裝主色」會變更盔甲／服裝色系，「披風／領巾配色」會加上專屬魔法光環！
                  </span>
                  {hasIllustratedColorOverride(avatar) && (
                    <button
                      type="button"
                      onClick={() => {
                        soundVfx.playClick();
                        setAvatar((prev) => ({
                          ...prev,
                          outfitPrimaryColor: DEFAULT_OUTFIT_PRIMARY,
                          outfitSecondaryColor: DEFAULT_OUTFIT_SECONDARY,
                        }));
                        setSavedNotice(false);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-indigo-300 text-indigo-700 hover:bg-indigo-100 cursor-pointer shrink-0"
                    >
                      <RotateCcw className="w-3 h-3" /> 恢復立繪原色
                    </button>
                  )}
                </div>
              )}

              <ContinuousColorPicker
                label="服裝主色（免費自由改色）"
                value={avatar.outfitPrimaryColor}
                presets={OUTFIT_COLORS}
                onChange={(hex) => {
                  setAvatar((prev) => ({ ...prev, outfitPrimaryColor: hex }));
                  setSavedNotice(false);
                }}
              />

              <ContinuousColorPicker
                label="披風／領巾配色（精繪模式為魔法光環）"
                value={avatar.outfitSecondaryColor}
                presets={OUTFIT_COLORS}
                onChange={(hex) => {
                  setAvatar((prev) => ({ ...prev, outfitSecondaryColor: hex }));
                  setSavedNotice(false);
                }}
              />

              <div>
                <div className="text-xs font-bold text-slate-600 mb-2">
                  服裝印花圖案 <span className="text-[11px] font-normal text-slate-400">（點選將自動切換至 256 色自訂捏臉）</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {OUTFIT_PATTERNS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setAvatar((prev) => ({ ...prev, renderMode: 'custom_svg', outfitPattern: p.id }));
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
        </div>
      </div>
    </div>
  );
}
