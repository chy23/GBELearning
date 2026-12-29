import { useState } from 'react';
import type { AvatarConfig, EquipmentSlots, HeroClass, PlayerProgress } from '@core/types';
import { appStore } from '@core/store';
import { getGearBySlot, getRarityLabel, HERO_CLASSES } from '@data/catalogs/equipmentCatalog';
import { computeCombatStats, getOwnedInventorySet, switchHeroClass } from '@modules/economy-shop';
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
import { AvatarPreview } from './AvatarPreview';
import { ArrowLeft, Dices, Save, Sparkles, Check, Lock, Swords, Shield, Clover, ShoppingBag } from 'lucide-react';

interface AvatarStudioProps {
  progress: PlayerProgress;
  onBack: () => void;
  onOpenShop: () => void;
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function AvatarStudio({ progress, onBack, onOpenShop }: AvatarStudioProps) {
  const [heroClass, setHeroClass] = useState<HeroClass>(progress.heroClass ?? 'swordsman');
  const [avatar, setAvatar] = useState<AvatarConfig>(progress.avatar);
  const [equipment, setEquipment] = useState<EquipmentSlots>(progress.equipment);
  const [tab, setTab] = useState<'face' | 'outfit' | 'gear'>('face');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const ownedSet = getOwnedInventorySet(progress);
  const previewProgress: PlayerProgress = { ...progress, heroClass, avatar, equipment };
  const liveStats = computeCombatStats(previewProgress);

  const weaponList = getGearBySlot('weapon').filter((w) => w.classReq === 'all' || w.classReq === heroClass);
  const armorList = getGearBySlot('armor');
  const outfitList = getGearBySlot('outfit');
  const accessoryList = getGearBySlot('accessory');

  function handleSelectClass(nextClass: HeroClass) {
    const switched = switchHeroClass(previewProgress, nextClass);
    setHeroClass(switched.heroClass);
    setEquipment(switched.equipment);
    setSavedNotice(false);
  }

  function handleRandomizeFace() {
    setAvatar((prev) => ({
      ...prev,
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
          heroClass,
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
              <Sparkles className="w-5 h-5 text-amber-500" /> 主角捏臉與裝備工作室
            </h2>
            <p className="text-xs text-slate-500">
              捏臉與配色完全免費；替換已擁有的武器、防具、衣服與飾品可即時提升戰鬥力！
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={onOpenShop}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold"
          >
            <ShoppingBag className="w-4 h-4" /> 前往裝備商店
          </button>
          <button
            type="button"
            onClick={handleRandomizeFace}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold"
          >
            <Dices className="w-4 h-4" /> 隨機臉型配色
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-60 text-white text-xs font-extrabold shadow-xs"
          >
            {savedNotice ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            {saving ? '儲存中…' : savedNotice ? '已儲存至雲端！' : '儲存外觀與裝備'}
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* 左側即時預覽舞台＋即時戰鬥力數值 */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-gradient-to-b from-sky-100 via-indigo-50 to-amber-50 rounded-3xl border border-slate-200 p-5 sm:p-6 flex flex-col items-center justify-center relative overflow-hidden min-h-56 sm:min-h-72">
            <div className="absolute inset-x-10 bottom-10 h-10 rounded-full bg-indigo-200/50 blur-md" />
            <AvatarPreview avatar={avatar} equipment={equipment} className="w-44 h-48 sm:w-56 sm:h-60 relative z-10" />
            <div className="mt-2 px-3 py-1 rounded-full bg-slate-900/85 text-amber-300 text-xs font-extrabold relative z-10">
              ⚡ 總戰鬥力 CP：{liveStats.combatPower}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-3 gap-2 text-center shadow-xs">
            <div className="rounded-xl bg-rose-50 p-2.5">
              <div className="text-[11px] font-bold text-rose-700 flex items-center justify-center gap-1">
                <Swords className="w-3 h-3" /> 攻擊力
              </div>
              <div className="text-lg font-extrabold text-rose-800">{liveStats.attack}</div>
            </div>
            <div className="rounded-xl bg-sky-50 p-2.5">
              <div className="text-[11px] font-bold text-sky-700 flex items-center justify-center gap-1">
                <Shield className="w-3 h-3" /> 防禦力
              </div>
              <div className="text-lg font-extrabold text-sky-800">{liveStats.defense}</div>
            </div>
            <div className="rounded-xl bg-emerald-50 p-2.5">
              <div className="text-[11px] font-bold text-emerald-700 flex items-center justify-center gap-1">
                <Clover className="w-3 h-3" /> 幸運值
              </div>
              <div className="text-lg font-extrabold text-emerald-800">{liveStats.luck}</div>
              <div className="text-[10px] text-emerald-600">掉寶 {liveStats.dropChancePct}%</div>
            </div>
          </div>
        </div>

        {/* 右側客製化面板 */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-5">
          {/* 四大職業切換列 */}
          <div>
            <div className="text-xs font-extrabold text-slate-600 mb-2">選擇冒險職業（不同職業有專屬武器與屬性加成）</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(['swordsman', 'mage', 'archer', 'rogue'] as const).map((cls) => {
                const info = HERO_CLASSES[cls];
                const active = heroClass === cls;
                return (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => handleSelectClass(cls)}
                    className={`p-2.5 rounded-xl border text-left transition ${
                      active
                        ? 'bg-indigo-50 border-indigo-500 text-indigo-900 ring-2 ring-indigo-100'
                        : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="text-xs font-extrabold">{info.name}</div>
                    <div className="text-[10px] text-slate-500 mt-0.5 leading-snug">{info.tagline}</div>
                  </button>
                );
              })}
            </div>
          </div>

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
              衣服＆配色花紋
            </button>
            <button
              type="button"
              onClick={() => setTab('gear')}
              className={`py-2 text-xs font-extrabold rounded-lg transition ${
                tab === 'gear' ? 'bg-white text-sky-700 shadow-xs' : 'text-slate-500'
              }`}
            >
              武器・防具・飾品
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
                <div className="text-xs font-bold text-slate-600 mb-2">衣服款式（提升攻防與幸運）</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {outfitList.map((o) => {
                    const owned = ownedSet.has(o.id);
                    const selected = avatar.outfitId === o.id;
                    return (
                      <button
                        key={o.id}
                        type="button"
                        disabled={!owned}
                        onClick={() => {
                          setAvatar((prev) => ({ ...prev, outfitId: o.id }));
                          setSavedNotice(false);
                        }}
                        className={`p-3 rounded-xl text-left border transition ${
                          selected
                            ? 'bg-sky-50 border-sky-400 text-sky-900'
                            : owned
                              ? 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                              : 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-extrabold">
                          <span>{o.name}</span>
                          {!owned && <Lock className="w-3.5 h-3.5" />}
                        </div>
                        <div className="text-[11px] mt-1 opacity-80">
                          [{getRarityLabel(o.rarity)}] 攻+{o.atk} 防+{o.def} 幸+{o.luck}
                          {!owned ? (o.coinPrice ? `（${o.coinPrice}金幣）` : o.badgePrice ? `（${o.badgePrice}徽章）` : '（魔界/高層掉落）') : ''}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-xs font-bold text-slate-600 mb-2">服裝主色（免費自由改色）</div>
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
            <div className="space-y-4">
              {(
                [
                  { title: '武器（大幅提升攻擊力）', items: weaponList, slotKey: 'weaponId' as const },
                  { title: '防具（大幅提升防禦力與血量）', items: armorList, slotKey: 'armorId' as const },
                  { title: '飾品（大幅提升幸運值與掉寶率）', items: accessoryList, slotKey: 'accessoryId' as const },
                ] as const
              ).map((group) => (
                <div key={group.slotKey}>
                  <div className="text-xs font-bold text-slate-600 mb-2">{group.title}</div>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {group.items.map((item) => {
                      const owned = ownedSet.has(item.id);
                      const selected = equipment[group.slotKey] === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          disabled={!owned}
                          onClick={() => {
                            setEquipment((prev) => ({ ...prev, [group.slotKey]: item.id }));
                            setSavedNotice(false);
                          }}
                          className={`p-2.5 rounded-xl text-left border transition ${
                            selected
                              ? 'bg-amber-50 border-amber-400 text-amber-950'
                              : owned
                                ? 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                                : 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs font-extrabold">
                            <span>{item.name}</span>
                            {!owned && <Lock className="w-3.5 h-3.5" />}
                          </div>
                          <div className="text-[11px] mt-0.5 opacity-80">
                            [{getRarityLabel(item.rarity)}] 攻+{item.atk} 防+{item.def} 幸+{item.luck}
                            {item.hp > 0 ? ` 血+${item.hp}` : ''}
                            {!owned
                              ? item.coinPrice
                                ? `｜${item.coinPrice}金幣`
                                : item.badgePrice
                                  ? `｜${item.badgePrice}徽章`
                                  : '｜魔界/高層掉落'
                              : ''}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
