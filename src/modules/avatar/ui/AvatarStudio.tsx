import { useState } from 'react';
import type { AvatarConfig, PlayerProgress } from '@core/types';
import { appStore } from '@core/store';
import { OUTFIT_COLORS } from '../logic/avatarCatalog';
import { soundVfx } from '@modules/sound-vfx';
import {
  DEFAULT_OUTFIT_PRIMARY,
  DEFAULT_OUTFIT_SECONDARY,
  hasIllustratedColorOverride,
} from '../logic/heroColorFilter';
import { AvatarPreview } from './AvatarPreview';
import { isNovicePlayer } from '@modules/economy-shop';
import { ContinuousColorPicker } from './ContinuousColorPicker';
import { ArrowLeft, Check, Dices, Palette, RotateCcw, Save, Shield, Sparkles } from 'lucide-react';

interface AvatarStudioProps {
  progress: PlayerProgress;
  equipmentEnabled?: boolean;
  onBack: () => void;
  onOpenEquipment: () => void;
}

interface ColorThemePreset {
  id: string;
  label: string;
  emoji: string;
  primary: string;
  secondary: string;
}

const COLOR_THEME_PRESETS: ColorThemePreset[] = [
  { id: 'original', label: '原畫經典', emoji: '✨', primary: DEFAULT_OUTFIT_PRIMARY, secondary: DEFAULT_OUTFIT_SECONDARY },
  { id: 'crimson', label: '烈焰紅蓮', emoji: '🔥', primary: '#EF4444', secondary: '#FB923C' },
  { id: 'violet', label: '星夜紫羅蘭', emoji: '🔮', primary: '#8B5CF6', secondary: '#E879F9' },
  { id: 'emerald', label: '極光青翠', emoji: '🌿', primary: '#10B981', secondary: '#34D399' },
  { id: 'paladin', label: '純白聖光', emoji: '🕊️', primary: '#F1F5F9', secondary: '#FDE047' },
  { id: 'shadow', label: '暗影夜行', emoji: '🌙', primary: '#1E293B', secondary: '#6366F1' },
  { id: 'sakura', label: '櫻花粉夢', emoji: '🌸', primary: '#EC4899', secondary: '#F9A8D4' },
  { id: 'ocean', label: '深海蒼藍', emoji: '🌊', primary: '#0EA5E9', secondary: '#38BDF8' },
];

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * 統一高畫質精繪風格的「角色染色＆特效造型室」：
 * 專注於精繪立繪的 256+ 連續色盤服裝染色、一鍵風格套裝與魔法光環配色，
 * 絕不跳回舊版向量圖；穿戴武器／防具／衣服款式與飾品獨立於「裝備背包」。
 */
export function AvatarStudio({ progress, equipmentEnabled = true, onBack, onOpenEquipment }: AvatarStudioProps) {
  const [avatar, setAvatar] = useState<AvatarConfig>(() => ({
    ...progress.avatar,
    renderMode: 'illustrated',
  }));
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  function handleRandomizeStyle() {
    soundVfx.playClick();
    setAvatar((prev) => ({
      ...prev,
      renderMode: 'illustrated',
      outfitPrimaryColor: pickRandom(OUTFIT_COLORS).value,
      outfitSecondaryColor: pickRandom(OUTFIT_COLORS).value,
    }));
    setSavedNotice(false);
  }

  function handleApplyPreset(preset: ColorThemePreset) {
    soundVfx.playClick();
    setAvatar((prev) => ({
      ...prev,
      renderMode: 'illustrated',
      outfitPrimaryColor: preset.primary,
      outfitSecondaryColor: preset.secondary,
    }));
    setSavedNotice(false);
  }

  function handleResetOriginal() {
    soundVfx.playClick();
    setAvatar((prev) => ({
      ...prev,
      renderMode: 'illustrated',
      outfitPrimaryColor: DEFAULT_OUTFIT_PRIMARY,
      outfitSecondaryColor: DEFAULT_OUTFIT_SECONDARY,
    }));
    setSavedNotice(false);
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
              <Palette className="w-5 h-5 text-amber-500" /> 角色染色＆特效造型室
            </h2>
            <p className="text-xs text-slate-500">
              免費自由調整精繪立繪的戰袍色系與專屬魔法光環，並即時同步至大廳與戰鬥舞台！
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
            onClick={handleRandomizeStyle}
            className="clay-btn min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 border-amber-600 text-slate-900 text-xs font-extrabold"
          >
            <Dices className="w-4 h-4" /> 隨機配色
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="clay-btn min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 border-emerald-700 disabled:opacity-60 text-white text-xs font-extrabold"
          >
            {savedNotice ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            {saving ? '儲存中…' : savedNotice ? '已儲存至雲端！' : '儲存染色造型'}
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* 左側即時預覽 */}
        <div className="lg:col-span-5 space-y-3">
          <div className="clay-card bg-gradient-to-b from-sky-100 via-indigo-50 to-amber-50 p-6 flex flex-col items-center justify-center relative overflow-hidden min-h-64 sm:min-h-80">
            <div className="absolute inset-x-10 bottom-10 h-10 rounded-full bg-indigo-200/50 blur-md" />
            <AvatarPreview
              avatar={avatar}
              equipment={progress.equipment}
              heroClass={progress.heroClass}
              isNovice={isNovicePlayer(progress)}
              className="w-48 h-52 sm:w-60 sm:h-64 relative z-10"
            />
            <p className="relative z-10 mt-3 text-[11px] font-bold text-slate-600 text-center">
              ✨ 精繪立繪即時染色中・會隨職業與故事主題自動進化！
            </p>
            {hasIllustratedColorOverride(avatar) && (
              <button
                type="button"
                onClick={handleResetOriginal}
                className="relative z-10 mt-2 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/90 border border-indigo-200 text-xs font-bold text-indigo-700 hover:bg-indigo-50 transition cursor-pointer shadow-xs"
              >
                <RotateCcw className="w-3.5 h-3.5" /> 恢復立繪原色
              </button>
            )}
          </div>
        </div>

        {/* 右側染色與光環面板 */}
        <div className="lg:col-span-7 clay-card p-5 sm:p-6 space-y-5">
          {/* 一鍵熱門配色套裝 */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="text-xs font-extrabold text-slate-700 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-500" /> 一鍵熱門配色套裝
              </div>
              <span className="text-[11px] font-semibold text-slate-400">點選立即試穿</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {COLOR_THEME_PRESETS.map((preset) => {
                const isActive =
                  (avatar.outfitPrimaryColor || DEFAULT_OUTFIT_PRIMARY).toUpperCase() === preset.primary.toUpperCase() &&
                  (avatar.outfitSecondaryColor || DEFAULT_OUTFIT_SECONDARY).toUpperCase() === preset.secondary.toUpperCase();
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleApplyPreset(preset)}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      isActive
                        ? 'bg-indigo-50 border-indigo-400 text-indigo-800 shadow-xs'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                      style={{
                        background: `linear-gradient(135deg, ${preset.primary} 50%, ${preset.secondary} 50%)`,
                      }}
                    />
                    <span className="truncate">
                      {preset.emoji} {preset.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <hr className="border-slate-100" />

          {/* 256+ 連續色盤：服裝主色染色 */}
          <ContinuousColorPicker
            label="服裝／戰袍主色染色（256+ 連續光譜・含純白銀甲與暗影黑）"
            value={avatar.outfitPrimaryColor}
            presets={OUTFIT_COLORS}
            onChange={(hex) => {
              setAvatar((prev) => ({
                ...prev,
                renderMode: 'illustrated',
                outfitPrimaryColor: hex,
              }));
              setSavedNotice(false);
            }}
          />

          {/* 256+ 連續色盤：魔法光環配色 */}
          <ContinuousColorPicker
            label="專屬魔法光環配色（角色外圍發光特效）"
            value={avatar.outfitSecondaryColor}
            presets={OUTFIT_COLORS}
            onChange={(hex) => {
              setAvatar((prev) => ({
                ...prev,
                renderMode: 'illustrated',
                outfitSecondaryColor: hex,
              }));
              setSavedNotice(false);
            }}
          />
        </div>
      </div>
    </div>
  );
}
