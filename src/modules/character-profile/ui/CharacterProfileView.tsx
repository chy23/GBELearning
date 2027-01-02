import { useState } from 'react';
import type { PlayerProgress, UserProfile } from '@core/types';
import { appStore } from '@core/store';
import { EQUIPMENT_BY_ID, getRarityLabel } from '@data/catalogs/equipmentCatalog';
import { getGearIconUrl } from '@data/assets/assetManifest';
import { AvatarPreview } from '@modules/avatar';
import { getActivePet, PetPreview } from '@modules/pet';
import { getEquippedMount, MountPreview } from '@modules/mount';
import {
  evaluateActiveSynergies,
  getGearEnhanceLevel,
  getGrowthState,
  getPetEvolutionStage,
} from '@modules/growth-synergy';
import { soundVfx } from '@modules/sound-vfx';
import { isSubFeatureEnabledGlobal } from '@modules/index';
import { getStorySlotLabel, getStoryWorldRuntime, localizeGearItem } from '@modules/story-theme';
import {
  computeCharacterProfileSummary,
  getProfileMottosForStory,
  setSelectedProfileMotto,
  setSelectedProfileTitle,
} from '../logic/profileEngine';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Clover,
  Heart,
  IdCard,
  Shield,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';

interface CharacterProfileViewProps {
  user: UserProfile;
  progress: PlayerProgress;
  squadName?: string | null;
  onBack: () => void;
}

export function CharacterProfileView({
  user,
  progress,
  squadName = null,
  onBack,
}: CharacterProfileViewProps) {
  const [toast, setToast] = useState('');
  const allowMotto = isSubFeatureEnabledGlobal('character-profile.motto');
  const allowCollection = isSubFeatureEnabledGlobal('character-profile.collection');
  const activeWorld = getStoryWorldRuntime();
  const summary = computeCharacterProfileSummary(progress, activeWorld.id);
  const storyMottos = getProfileMottosForStory(activeWorld.id);
  const growth = getGrowthState(progress);
  const activePet = getActivePet(progress);
  const equippedMount = getEquippedMount(progress);
  const synergies = evaluateActiveSynergies(progress);

  function flashToast(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(''), 2400);
  }

  async function handleSelectTitle(label: string) {
    soundVfx.playEquip();
    await appStore.updateProgress((prev) => setSelectedProfileTitle(prev, label), `profile_title_${label}`);
    flashToast(`🏷️ 已更換個人稱號為【${label}】！`);
  }

  async function handleSelectMotto(motto: string) {
    soundVfx.playClick();
    await appStore.updateProgress((prev) => setSelectedProfileMotto(prev, motto), 'profile_motto');
    flashToast('💬 已更新個人冒險座右銘！');
  }

  const equippedList = [
    { slotLabel: getStorySlotLabel('weapon'), id: progress.equipment?.weaponId },
    { slotLabel: getStorySlotLabel('armor'), id: progress.equipment?.armorId },
    { slotLabel: getStorySlotLabel('outfit'), id: progress.avatar?.outfitId },
    { slotLabel: getStorySlotLabel('accessory'), id: progress.equipment?.accessoryId },
  ];

  const floors = progress.floors ?? { mandarin: 1, math: 1, social: 1, demon: 1 };

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-5">
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-50 w-[min(92vw,32rem)]"
        >
          <div className="rounded-2xl bg-indigo-600/95 backdrop-blur-xs border-2 border-indigo-300 px-4 py-2.5 text-sm font-extrabold text-white shadow-xl text-center">
            {toast}
          </div>
        </div>
      )}

      {/* 頂部導覽 */}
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
              <IdCard className="w-5 h-5 text-indigo-600" /> 角色基本資料＆冒險履歷
            </h2>
            <p className="text-xs text-slate-500">
              查看個人基本資訊、完整戰鬥力來源拆解、已解鎖稱號、座右銘與全領域收藏進度！
            </p>
          </div>
        </div>
      </div>

      {/* 區塊一：冒險者名片主卡 */}
      <section className={`rounded-[26px] p-6 text-white bg-gradient-to-r ${activeWorld.bannerGradient} border-2 border-white/30 shadow-xl`}>
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center gap-5">
            <div className="flex items-end gap-2">
              <div className="w-32 h-36 rounded-2xl bg-white/18 backdrop-blur border-2 border-white/35 flex items-center justify-center p-1">
                <AvatarPreview
                  avatar={progress.avatar}
                  equipment={progress.equipment}
                  transmog={growth.transmog}
                  heroClass={progress.heroClass}
                  isNovice={summary.isNovice}
                  className="w-28 h-32"
                />
              </div>
              <div className="flex flex-col gap-2">
                {activePet && (
                  <div className="w-16 h-16 rounded-2xl bg-white/18 border border-white/35 flex items-center justify-center p-1">
                    <PetPreview
                      speciesId={activePet.speciesId}
                      outfitId={activePet.outfitId}
                      accessoryId={activePet.accessoryId}
                      evolutionStage={getPetEvolutionStage(activePet.level).stage}
                      className="w-14 h-14"
                    />
                  </div>
                )}
                {equippedMount && (
                  <div className="w-16 h-16 rounded-2xl bg-white/18 border border-white/35 flex items-center justify-center p-1">
                    <MountPreview mountId={equippedMount.mountId} className="w-14 h-12" />
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2 text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <span className="px-3 py-0.5 rounded-full bg-amber-400 text-slate-900 text-xs font-extrabold">
                  🏷️ {summary.activeTitle}
                </span>
                <span className="px-3 py-0.5 rounded-full bg-white/20 border border-white/30 text-xs font-extrabold">
                  Lv.{progress.level} {summary.classLabel}
                </span>
                {squadName && (
                  <span className="px-3 py-0.5 rounded-full bg-rose-500/80 text-white text-xs font-extrabold">
                    🛡️ {squadName}
                  </span>
                )}
              </div>
              <h3 className="font-display text-2xl font-extrabold">
                {user.displayName} {user.seatNo ? `（${user.seatNo} 號）` : ''}
              </h3>
              <p className="text-xs text-blue-100 font-semibold">
                登入帳號：{user.username}・{activeWorld.terms.currencyName}：{progress.coins}・領域徽章：{summary.totalBadges}・智慧果實：{summary.wisdomFruits} 顆
              </p>
              <div className="inline-block rounded-xl bg-black/25 border border-white/20 px-3 py-1.5 text-xs font-bold text-amber-100">
                💬 「{summary.activeMotto}」
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 shrink-0 w-full md:w-64">
            <div className="rounded-2xl bg-white/15 border border-white/25 p-3 text-center">
              <div className="text-[11px] font-bold text-amber-200">總戰鬥力 CP</div>
              <div className="font-display text-2xl font-extrabold">{summary.combatStats.combatPower}</div>
            </div>
            <div className="rounded-2xl bg-white/15 border border-white/25 p-3 text-center">
              <div className="text-[11px] font-bold text-emerald-200">掉寶幸運率</div>
              <div className="font-display text-2xl font-extrabold">{summary.combatStats.dropChancePct}%</div>
            </div>
            <div className="rounded-2xl bg-white/15 border border-white/25 p-2.5 text-center">
              <div className="text-[10px] font-bold text-blue-100">累計通關層數</div>
              <div className="font-display text-lg font-extrabold">{summary.totalClearedFloors} 層</div>
            </div>
            <div className="rounded-2xl bg-white/15 border border-white/25 p-2.5 text-center">
              <div className="text-[10px] font-bold text-pink-100">已學戰鬥技能</div>
              <div className="font-display text-lg font-extrabold">{summary.unlockedSkillCount} 招</div>
            </div>
          </div>
        </div>
      </section>

      {/* 區塊二：個人稱號與座右銘設定（安全預設選項，保護國小生不自由輸入） */}
      {allowMotto && (
      <div className="grid md:grid-cols-2 gap-4">
        <section className="clay-card p-5 space-y-3">
          <h3 className="font-display text-base font-extrabold text-slate-900 flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-600" /> 個人稱號切換（點選已解鎖稱號）
          </h3>
          <div className="flex flex-wrap gap-2">
            {summary.unlockedTitles.map((t) => {
              const active = summary.activeTitle === t.label;
              return (
                <button
                  key={t.id}
                  type="button"
                  disabled={!t.unlocked}
                  title={t.unlocked ? `點擊切換稱號：${t.label}` : `解鎖條件：${t.condition}`}
                  onClick={() => void handleSelectTitle(t.label)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border-2 transition ${
                    active
                      ? 'bg-indigo-600 border-indigo-700 text-white shadow-xs cursor-default'
                      : t.unlocked
                        ? 'bg-white border-indigo-200 text-indigo-800 hover:bg-indigo-50 cursor-pointer'
                        : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {t.emoji} {t.label} {!t.unlocked && `(${t.condition})`}
                </button>
              );
            })}
          </div>
        </section>

        <section className="clay-card p-5 space-y-3">
          <h3 className="font-display text-base font-extrabold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-pink-500" /> 選擇我的冒險座右銘
          </h3>
          <div className="flex flex-wrap gap-2">
            {storyMottos.map((m) => {
              const active = summary.activeMotto === m;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => void handleSelectMotto(m)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border-2 transition cursor-pointer ${
                    active
                      ? 'bg-amber-400 border-amber-600 text-slate-900'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-amber-50'
                  }`}
                >
                  {m}
                </button>
              );
            })}
          </div>
        </section>
      </div>
      )}

      {/* 區塊三：戰鬥能力完整拆解表 ＋ 目前裝備＆套裝共鳴 */}
      <div className="grid lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 clay-card p-5 space-y-3">
          <h3 className="font-display text-base font-extrabold text-slate-900 flex items-center gap-2">
            <Swords className="w-4 h-4 text-rose-500" /> 角色能力數值來源明細
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b-2 border-slate-100 text-slate-500 font-extrabold">
                  <th className="py-2 pr-2">加成來源</th>
                  <th className="py-2 px-2 text-right text-rose-600">
                    <Swords className="w-3 h-3 inline mr-0.5" /> 攻擊
                  </th>
                  <th className="py-2 px-2 text-right text-sky-600">
                    <Shield className="w-3 h-3 inline mr-0.5" /> 防禦
                  </th>
                  <th className="py-2 px-2 text-right text-emerald-600">
                    <Clover className="w-3 h-3 inline mr-0.5" /> 幸運
                  </th>
                  <th className="py-2 pl-2 text-right text-amber-700">
                    <Heart className="w-3 h-3 inline mr-0.5" /> 血量
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-bold text-slate-700">
                {summary.statBreakdown.map((row) => (
                  <tr key={row.source}>
                    <td className="py-2.5 pr-2">{row.source}</td>
                    <td className="py-2.5 px-2 text-right font-mono text-rose-700">+{row.atk}</td>
                    <td className="py-2.5 px-2 text-right font-mono text-sky-700">+{row.def}</td>
                    <td className="py-2.5 px-2 text-right font-mono text-emerald-700">+{row.luck}</td>
                    <td className="py-2.5 pl-2 text-right font-mono text-amber-800">+{row.hp}</td>
                  </tr>
                ))}
                <tr className="bg-indigo-50/70 font-extrabold text-slate-900">
                  <td className="py-2.5 pr-2 rounded-l-xl">合計總能力</td>
                  <td className="py-2.5 px-2 text-right font-mono text-rose-700">{summary.combatStats.attack}</td>
                  <td className="py-2.5 px-2 text-right font-mono text-sky-700">{summary.combatStats.defense}</td>
                  <td className="py-2.5 px-2 text-right font-mono text-emerald-700">{summary.combatStats.luck}</td>
                  <td className="py-2.5 pl-2 text-right font-mono text-amber-800 rounded-r-xl">{summary.combatStats.maxHp}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="lg:col-span-5 clay-card p-5 space-y-3">
          <h3 className="font-display text-base font-extrabold text-slate-900 flex items-center gap-2">
            <Shield className="w-4 h-4 text-blue-600" /> 目前裝備與套裝共鳴
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {equippedList.map(({ slotLabel, id }) => {
              const item = id ? EQUIPMENT_BY_ID[id] : null;
              const enhLv = id ? getGearEnhanceLevel(progress, id) : 0;
              const iconUrl = item ? getGearIconUrl(item) : null;
              return (
                <div key={slotLabel} className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 flex items-center gap-2">
                  {iconUrl ? (
                    <img src={iconUrl} alt={item?.name ?? slotLabel} className="w-9 h-9 object-contain shrink-0" />
                  ) : (
                    <div className="w-9 h-9 rounded-lg bg-slate-200 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold text-slate-500">
                      {slotLabel} {item ? `・${getRarityLabel(item.rarity)}` : ''}
                    </div>
                    <div className="text-xs font-extrabold text-slate-800 truncate">
                      {item ? localizeGearItem(item).name : '未穿戴'}
                      {enhLv > 0 && <span className="ml-1 text-amber-600">+{enhLv}</span>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          {synergies.length > 0 ? (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {synergies.map((syn) => (
                <span
                  key={syn.id}
                  className="px-2.5 py-1 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-[11px] font-extrabold"
                >
                  {syn.emoji} {syn.name}：{syn.bonusDesc}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-[11px] text-slate-500">
              💡 搭配指定武器、寵物與坐騎即可觸發【森林共鳴／星空學者／破霧先鋒】套裝共鳴！
            </p>
          )}
        </section>
      </div>

      {/* 區塊四：學習冒險履歷與圖鑑收藏度 */}
      <div className="grid md:grid-cols-2 gap-4">
        <section className="clay-card p-5 space-y-3">
          <h3 className="font-display text-base font-extrabold text-slate-900 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-emerald-600" /> 各領域闖關與學習履歷
          </h3>
          <div className="grid grid-cols-2 gap-2.5 text-xs font-bold">
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-3">
              <div className="text-rose-700">國語領域</div>
              <div className="font-display text-lg font-extrabold text-rose-900">
                第 {floors.mandarin ?? 1} 層・徽章 {progress.badges?.mandarin ?? 0}
              </div>
            </div>
            <div className="rounded-xl bg-blue-50 border border-blue-200 p-3">
              <div className="text-blue-700">數學領域</div>
              <div className="font-display text-lg font-extrabold text-blue-900">
                第 {floors.math ?? 1} 層・徽章 {progress.badges?.math ?? 0}
              </div>
            </div>
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3">
              <div className="text-emerald-700">社會領域</div>
              <div className="font-display text-lg font-extrabold text-emerald-900">
                第 {floors.social ?? 1} 層・徽章 {progress.badges?.social ?? 0}
              </div>
            </div>
            <div className="rounded-xl bg-violet-50 border border-violet-200 p-3">
              <div className="text-violet-700">魔界副本／錯題訂正</div>
              <div className="font-display text-lg font-extrabold text-violet-900">
                第 {floors.demon ?? 1} 層・訂正 {summary.wrongMasteredTotal} 題
              </div>
            </div>
          </div>
        </section>

        {allowCollection && (
        <section className="clay-card p-5 space-y-3">
          <h3 className="font-display text-base font-extrabold text-slate-900 flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-500" /> 冒險收藏圖鑑進度
          </h3>
          <div className="space-y-2.5 text-xs font-bold">
            {[
              { label: '⚔️ 裝備武器收藏', owned: summary.collections.gearOwned, total: summary.collections.gearTotal, bar: 'from-blue-500 to-indigo-500' },
              { label: '🐾 冒險寵物收藏', owned: summary.collections.petsOwned, total: summary.collections.petsTotal, bar: 'from-pink-500 to-rose-500' },
              { label: '🦄 奇幻坐騎收藏', owned: summary.collections.mountsOwned, total: summary.collections.mountsTotal, bar: 'from-emerald-500 to-teal-500' },
              { label: '🏝️ 小島家具收藏', owned: summary.collections.furnitureOwned, total: summary.collections.furnitureTotal, bar: 'from-amber-400 to-orange-500' },
            ].map((c) => {
              const pct = Math.min(100, Math.round((c.owned / Math.max(1, c.total)) * 100));
              return (
                <div key={c.label}>
                  <div className="flex justify-between text-slate-700 mb-1">
                    <span>{c.label}</span>
                    <span className="font-mono text-indigo-700">
                      {c.owned} / {c.total} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className={`h-full rounded-full bg-gradient-to-r ${c.bar}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
        )}
      </div>
    </div>
  );
}
