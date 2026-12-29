import { useState } from 'react';
import type { AvatarConfig, EquipmentSlots } from '@core/types';
import { appStore } from '@core/store';
import {
  ACCESSORY_OPTIONS,
  EYE_COLORS,
  EYE_STYLES,
  HAIR_COLORS,
  HAIR_STYLES,
  MOUTH_STYLES,
  OUTFIT_COLORS,
  OUTFIT_PATTERNS,
  OUTFIT_STYLES,
  SKIN_COLORS,
  WEAPON_OPTIONS,
} from '../logic/avatarCatalog';
import { AvatarPreview } from './AvatarPreview';
import { ArrowLeft, Dices, Save, Sparkles, Check } from 'lucide-react';

interface AvatarStudioProps {
  initialAvatar: AvatarConfig;
  initialEquipment: EquipmentSlots;
  onBack: () => void;
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function AvatarStudio({ initialAvatar, initialEquipment, onBack }: AvatarStudioProps) {
  const [avatar, setAvatar] = useState<AvatarConfig>(initialAvatar);
  const [equipment, setEquipment] = useState<EquipmentSlots>(initialEquipment);
  const [tab, setTab] = useState<'face' | 'outfit' | 'gear'>('face');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  function handleRandomize() {
    setAvatar({
      skinColor: pickRandom(SKIN_COLORS).value,
      hairStyle: pickRandom(HAIR_STYLES).id,
      hairColor: pickRandom(HAIR_COLORS).value,
      eyeStyle: pickRandom(EYE_STYLES).id,
      eyeColor: pickRandom(EYE_COLORS).value,
      mouthStyle: pickRandom(MOUTH_STYLES).id,
      outfitId: pickRandom(OUTFIT_STYLES).id,
      outfitPrimaryColor: pickRandom(OUTFIT_COLORS).value,
      outfitSecondaryColor: pickRandom(OUTFIT_COLORS).value,
      outfitPattern: pickRandom(OUTFIT_PATTERNS).id,
    });
    setEquipment((prev) => ({
      ...prev,
      weaponId: pickRandom(WEAPON_OPTIONS).id,
      accessoryId: pickRandom(ACCESSORY_OPTIONS).id === 'none' ? null : pickRandom(ACCESSORY_OPTIONS).id,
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
          equipment,
        }),
        'avatar_customized',
      );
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
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-sm font-semibold text-slate-700"
          >
            <ArrowLeft className="w-4 h-4" /> 返回大廳
          </button>
          <div>
            <h2 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500" /> 主角捏臉與服裝工作室
            </h2>
            <p className="text-xs text-slate-500">
              自由捏臉、設計服裝配色與花紋，儲存後會直接帶著這個造型上場戰鬥並自動存檔至試算表！
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRandomize}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold"
          >
            <Dices className="w-4 h-4" /> 隨機造型
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-60 text-white text-xs font-extrabold shadow-xs"
          >
            {savedNotice ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            {saving ? '儲存中…' : savedNotice ? '已儲存至雲端！' : '儲存外觀'}
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* 左側即時預覽舞台 */}
        <div className="lg:col-span-5 bg-gradient-to-b from-sky-100 via-indigo-50 to-amber-50 rounded-3xl border border-slate-200 p-6 flex flex-col items-center justify-center relative overflow-hidden min-h-80">
          <div className="absolute inset-x-10 bottom-10 h-10 rounded-full bg-indigo-200/50 blur-md" />
          <AvatarPreview avatar={avatar} equipment={equipment} className="w-60 h-64 relative z-10" />
          <p className="text-xs font-bold text-slate-500 mt-2 relative z-10">
            即時預覽・此造型會直接出現在回合戰鬥中
          </p>
        </div>

        {/* 右側客製化面板 */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-5">
          <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setTab('face')}
              className={`py-2 text-xs font-extrabold rounded-lg transition ${
                tab === 'face' ? 'bg-white text-sky-700 shadow-xs' : 'text-slate-500'
              }`}
            >
              捏臉＆髮型
            </button>
            <button
              type="button"
              onClick={() => setTab('outfit')}
              className={`py-2 text-xs font-extrabold rounded-lg transition ${
                tab === 'outfit' ? 'bg-white text-sky-700 shadow-xs' : 'text-slate-500'
              }`}
            >
              服裝配色＆花紋
            </button>
            <button
              type="button"
              onClick={() => setTab('gear')}
              className={`py-2 text-xs font-extrabold rounded-lg transition ${
                tab === 'gear' ? 'bg-white text-sky-700 shadow-xs' : 'text-slate-500'
              }`}
            >
              武器＆飾品
            </button>
          </div>

          {tab === 'face' && (
            <div className="space-y-4">
              <div>
                <div className="text-xs font-bold text-slate-600 mb-2">膚色</div>
                <div className="flex flex-wrap gap-2">
                  {SKIN_COLORS.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setAvatar((prev) => ({ ...prev, skinColor: s.value }));
                        setSavedNotice(false);
                      }}
                      className={`w-9 h-9 rounded-full border-2 transition ${
                        avatar.skinColor === s.value ? 'border-sky-500 scale-110 ring-2 ring-sky-200' : 'border-slate-300'
                      }`}
                      style={{ backgroundColor: s.value }}
                      title={s.label}
                    />
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-bold text-slate-600 mb-2">髮型</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {HAIR_STYLES.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => {
                        setAvatar((prev) => ({ ...prev, hairStyle: h.id }));
                        setSavedNotice(false);
                      }}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border transition ${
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

              <div>
                <div className="text-xs font-bold text-slate-600 mb-2">髮色</div>
                <div className="flex flex-wrap gap-2">
                  {HAIR_COLORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setAvatar((prev) => ({ ...prev, hairColor: c.value }));
                        setSavedNotice(false);
                      }}
                      className={`w-8 h-8 rounded-full border-2 transition ${
                        avatar.hairColor === c.value ? 'border-sky-500 scale-110 ring-2 ring-sky-200' : 'border-slate-300'
                      }`}
                      style={{ backgroundColor: c.value }}
                      title={c.label}
                    />
                  ))}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <div className="text-xs font-bold text-slate-600 mb-2">眼型</div>
                  <div className="flex flex-wrap gap-1.5">
                    {EYE_STYLES.map((e) => (
                      <button
                        key={e.id}
                        type="button"
                        onClick={() => {
                          setAvatar((prev) => ({ ...prev, eyeStyle: e.id }));
                          setSavedNotice(false);
                        }}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border ${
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

                <div>
                  <div className="text-xs font-bold text-slate-600 mb-2">瞳孔顏色</div>
                  <div className="flex flex-wrap gap-2">
                    {EYE_COLORS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setAvatar((prev) => ({ ...prev, eyeColor: c.value }));
                          setSavedNotice(false);
                        }}
                        className={`w-7 h-7 rounded-full border-2 ${
                          avatar.eyeColor === c.value ? 'border-sky-500 scale-110 ring-2 ring-sky-200' : 'border-slate-300'
                        }`}
                        style={{ backgroundColor: c.value }}
                        title={c.label}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <div className="text-xs font-bold text-slate-600 mb-2">嘴型表情</div>
                <div className="flex flex-wrap gap-2">
                  {MOUTH_STYLES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setAvatar((prev) => ({ ...prev, mouthStyle: m.id }));
                        setSavedNotice(false);
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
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

          {tab === 'outfit' && (
            <div className="space-y-4">
              <div>
                <div className="text-xs font-bold text-slate-600 mb-2">服裝款式</div>
                <div className="grid grid-cols-2 gap-2">
                  {OUTFIT_STYLES.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => {
                        setAvatar((prev) => ({ ...prev, outfitId: o.id }));
                        setSavedNotice(false);
                      }}
                      className={`px-3 py-2.5 rounded-xl text-xs font-bold border ${
                        avatar.outfitId === o.id
                          ? 'bg-sky-50 border-sky-400 text-sky-800'
                          : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-bold text-slate-600 mb-2">服裝主色</div>
                <div className="flex flex-wrap gap-2">
                  {OUTFIT_COLORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setAvatar((prev) => ({ ...prev, outfitPrimaryColor: c.value }));
                        setSavedNotice(false);
                      }}
                      className={`w-8 h-8 rounded-full border-2 ${
                        avatar.outfitPrimaryColor === c.value
                          ? 'border-sky-500 scale-110 ring-2 ring-sky-200'
                          : 'border-slate-300'
                      }`}
                      style={{ backgroundColor: c.value }}
                      title={c.label}
                    />
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-bold text-slate-600 mb-2">披風／領巾配色</div>
                <div className="flex flex-wrap gap-2">
                  {OUTFIT_COLORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setAvatar((prev) => ({ ...prev, outfitSecondaryColor: c.value }));
                        setSavedNotice(false);
                      }}
                      className={`w-8 h-8 rounded-full border-2 ${
                        avatar.outfitSecondaryColor === c.value
                          ? 'border-sky-500 scale-110 ring-2 ring-sky-200'
                          : 'border-slate-300'
                      }`}
                      style={{ backgroundColor: c.value }}
                      title={c.label}
                    />
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-bold text-slate-600 mb-2">服裝印花圖案</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {OUTFIT_PATTERNS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setAvatar((prev) => ({ ...prev, outfitPattern: p.id }));
                        setSavedNotice(false);
                      }}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border ${
                        avatar.outfitPattern === p.id
                          ? 'bg-sky-50 border-sky-400 text-sky-800'
                          : 'border-slate-200 text-slate-600'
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
            <div className="space-y-5">
              <div>
                <div className="text-xs font-bold text-slate-600 mb-2">手持武器</div>
                <div className="grid grid-cols-2 gap-2.5">
                  {WEAPON_OPTIONS.map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => {
                        setEquipment((prev) => ({ ...prev, weaponId: w.id }));
                        setSavedNotice(false);
                      }}
                      className={`px-3.5 py-2.5 rounded-xl text-xs font-bold border ${
                        (equipment.weaponId ?? 'star_wand') === w.id
                          ? 'bg-amber-50 border-amber-400 text-amber-900'
                          : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      {w.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-bold text-slate-600 mb-2">頭飾／臉部飾品</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {ACCESSORY_OPTIONS.map((a) => {
                    const current = equipment.accessoryId ?? 'none';
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => {
                          setEquipment((prev) => ({
                            ...prev,
                            accessoryId: a.id === 'none' ? null : a.id,
                          }));
                          setSavedNotice(false);
                        }}
                        className={`px-3.5 py-2.5 rounded-xl text-xs font-bold border ${
                          current === a.id
                            ? 'bg-sky-50 border-sky-400 text-sky-800'
                            : 'border-slate-200 text-slate-600'
                        }`}
                      >
                        {a.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
