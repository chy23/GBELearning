import { useState } from 'react';
import type { PlayerProgress } from '@core/types';
import { appStore } from '@core/store';
import { getRarityLabel, getTotalBadges } from '@data/catalogs/equipmentCatalog';
import {
  PET_COSMETICS,
  PET_FOODS,
  PET_SPECIES,
  PET_SPECIES_BY_ID,
} from '@data/catalogs/petCatalog';
import { soundVfx } from '@modules/sound-vfx';
import {
  feedPetWithWisdomFruit,
  getGrowthState,
  getPetEvolutionStage,
  getPetMood,
  getPetRoleInfo,
} from '@modules/growth-synergy';
import { getAssetUrl } from '@data/assets/assetManifest';
import {
  adoptPet,
  buyOrEquipPetCosmetic,
  feedPet,
  getActivePet,
  getPetBonus,
  getPetLevelThreshold,
  setActivePet,
} from '../logic/petEngine';
import { PetPreview } from './PetPreview';
import { PetPlaygroundTab } from './PetPlaygroundTab';
import type { PetVideoSceneId } from './PetPlaygroundTab';
import { isSubFeatureEnabledGlobal } from '@modules/index';
import {
  ArrowLeft,
  Award,
  Check,
  Coins,
  Heart,
  PawPrint,
  Sparkles,
  Utensils,
} from 'lucide-react';

interface PetStudioViewProps {
  progress: PlayerProgress;
  onBack: () => void;
}

export function PetStudioView({ progress, onBack }: PetStudioViewProps) {
  const [tab, setTab] = useState<'my_pets' | 'play' | 'adopt' | 'cosmetics'>('my_pets');
  const [initialVideoScene, setInitialVideoScene] = useState<PetVideoSceneId | null>(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const pets = progress.pets ?? [];
  const activePet = getActivePet(progress);
  const ownedSet = new Set(progress.inventoryIds ?? []);
  const totalBadges = getTotalBadges(progress.badges);
  const growth = getGrowthState(progress);
  const petMood = getPetMood(progress);

  async function handleFeedWisdomFruit() {
    if (!activePet) return;
    setBusy(true);
    setNotice('');
    try {
      const res = feedPetWithWisdomFruit(progress, activePet.petId);
      if (!res.ok || !res.nextProgress) {
        soundVfx.playWrong();
        setNotice(res.error ?? '餵食智慧果實失敗');
        return;
      }
      soundVfx.playPetHappy();
      await appStore.updateProgress(() => res.nextProgress!, `pet_feed_wisdom_fruit`);
      setNotice(
        res.leveledUp
          ? `🍎 ${activePet.nickname} 吃下智慧果實後進化升至 Lv.${res.nextLevel}！技能與戰力大提升！`
          : `🍎 ${activePet.nickname} 開心吃下智慧果實，親密度大幅提升 +65！`,
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleAdopt(speciesId: string, currency: 'coins' | 'badges') {
    setBusy(true);
    setNotice('');
    try {
      const res = adoptPet(progress, speciesId, currency);
      if (!res.ok || !res.nextProgress) {
        soundVfx.playWrong();
        setNotice(res.error ?? '領養失敗');
        return;
      }
      soundVfx.playPetHappy();
      await appStore.updateProgress(() => res.nextProgress!, `pet_adopt_${speciesId}`);
      setNotice(`成功領養【${PET_SPECIES_BY_ID[speciesId]?.name}】並設為出戰夥伴！`);
      setTab('my_pets');
    } finally {
      setBusy(false);
    }
  }

  async function handleSetActive(petId: string) {
    soundVfx.playClick();
    await appStore.updateProgress((prev) => setActivePet(prev, petId), `pet_active_${petId}`);
    setNotice('已切換出戰夥伴，戰力即時更新！');
  }

  async function handleFeed(foodId: string) {
    if (!activePet) return;
    setBusy(true);
    setNotice('');
    try {
      const res = feedPet(progress, activePet.petId, foodId);
      if (!res.ok || !res.nextProgress) {
        soundVfx.playWrong();
        setNotice(res.error ?? '餵食失敗');
        return;
      }
      soundVfx.playPetHappy();
      await appStore.updateProgress(() => res.nextProgress!, `pet_feed_${foodId}`);
      setNotice(
        res.leveledUp
          ? `${activePet.nickname} 開心吃下點心並升級了！屬性全面提升！`
          : `${activePet.nickname} 吃得很開心，親密度提升了！`,
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleCosmetic(cosmeticId: string) {
    if (!activePet) {
      setNotice('請先領養一隻寵物才能幫牠換裝！');
      return;
    }
    setBusy(true);
    setNotice('');
    try {
      const res = buyOrEquipPetCosmetic(progress, activePet.petId, cosmeticId);
      if (!res.ok || !res.nextProgress) {
        soundVfx.playWrong();
        setNotice(res.error ?? '操作失敗');
        return;
      }
      if (res.purchased) soundVfx.playCoin();
      else soundVfx.playEquip();
      await appStore.updateProgress(() => res.nextProgress!, `pet_cosmetic_${cosmeticId}`);
      setNotice(res.purchased ? '購買成功並已幫寵物換上！' : '已更新寵物穿搭！');
    } finally {
      setBusy(false);
    }
  }

  const allowAdopt = isSubFeatureEnabledGlobal('pet.adopt');
  const allowFeed = isSubFeatureEnabledGlobal('pet.feed');
  const allowCosmetics = isSubFeatureEnabledGlobal('pet.cosmetics');
  const allowPlayground = isSubFeatureEnabledGlobal('pet.playground');
  const allowCinema = isSubFeatureEnabledGlobal('pet.cinema');
  const allowPlayTab = allowPlayground || allowCinema;

  const visibleTabs = [
    { id: 'my_pets' as const, label: `我的寵物 (${pets.length})`, enabled: true },
    {
      id: 'play' as const,
      label:
        allowPlayground && allowCinema
          ? '🎮 互動遊戲＆影片'
          : allowPlayground
            ? '🎮 寵物小遊戲'
            : '🎬 寵物互動影片',
      enabled: allowPlayTab,
    },
    { id: 'adopt' as const, label: '寵物領養中心', enabled: allowAdopt },
    { id: 'cosmetics' as const, label: '服裝與配件', enabled: allowCosmetics },
  ].filter((t) => t.enabled);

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
              <PawPrint className="w-5 h-5 text-pink-500" /> 冒險寵物小屋
            </h2>
            <p className="text-xs text-slate-500">
              領養寵物、餵食升級、購買服裝與配件，出戰寵物會直接提升主角戰力與掉寶幸運！
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-100 border-2 border-amber-300 text-amber-900 text-sm font-display font-extrabold">
            <Coins className="w-4 h-4 text-amber-600" /> {progress.coins}
          </span>
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-indigo-50 border-2 border-indigo-200 text-indigo-800 text-sm font-display font-extrabold">
            <Award className="w-4 h-4 text-indigo-500" /> 徽章 {totalBadges}
          </span>
        </div>
      </div>

      {notice && (
        <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-200 px-4 py-2.5 text-sm font-bold text-emerald-800">
          {notice}
        </div>
      )}

      {/* 頁籤 */}
      <div
        className={`grid gap-1.5 sm:gap-2 bg-white/80 border-2 border-blue-100 p-1.5 rounded-2xl ${
          visibleTabs.length <= 2 ? 'grid-cols-2' : visibleTabs.length === 3 ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'
        }`}
      >
        {visibleTabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              soundVfx.playClick();
              if (t.id !== 'play') setInitialVideoScene(null);
              setTab(t.id);
            }}
            className={`min-h-[44px] py-2 px-1.5 rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer ${
              tab === t.id
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-blue-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'my_pets' && (
        <div className="space-y-5">
          {!activePet ? (
            <div className="clay-card p-10 text-center space-y-4">
              <PawPrint className="w-12 h-12 text-pink-400 mx-auto" />
              <p className="font-display text-lg font-extrabold text-slate-800">
                你還沒有領養任何冒險寵物！
              </p>
              <p className="text-xs text-slate-500">
                前往「寵物領養中心」用金幣或徽章帶回你的第一位冒險夥伴吧！
              </p>
              <button
                type="button"
                onClick={() => setTab('adopt')}
                className="clay-btn px-6 py-2.5 rounded-2xl bg-pink-500 border-pink-700 text-white font-extrabold text-sm"
              >
                前往領養寵物
              </button>
            </div>
          ) : (
            <>
              {/* 出戰寵物互動卡片 */}
              {(() => {
                const species = PET_SPECIES_BY_ID[activePet.speciesId];
                const bonus = getPetBonus(activePet);
                const threshold = getPetLevelThreshold(activePet.level);
                const pct = Math.min(100, Math.round((activePet.affection / threshold) * 100));
                const stage = getPetEvolutionStage(activePet.level);
                const roleInfo = getPetRoleInfo(activePet.speciesId);
                return (
                  <div className="clay-card p-6 grid md:grid-cols-2 gap-6 items-center">
                    <div className="flex items-center gap-5">
                      <div
                        className={`w-32 h-32 rounded-3xl bg-gradient-to-br from-blue-50 to-pink-50 border-2 flex items-center justify-center shrink-0 ${
                          stage.stage === 'awakened'
                            ? 'border-amber-400 ring-4 ring-amber-300/50 shadow-[0_0_20px_rgba(251,191,36,0.45)]'
                            : 'border-blue-200'
                        }`}
                      >
                        <PetPreview
                          speciesId={activePet.speciesId}
                          outfitId={activePet.outfitId}
                          accessoryId={activePet.accessoryId}
                          evolutionStage={stage.stage}
                          className="w-28 h-28"
                          animate
                        />
                      </div>
                      <div className="space-y-2 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-pink-100 text-pink-700">
                            <Sparkles className="w-3 h-3" /> 出戰中・Lv.{activePet.level}
                          </span>
                          <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                            {stage.label}
                          </span>
                          <span
                            title={petMood.desc}
                            className={`text-[11px] font-extrabold px-2 py-0.5 rounded-full ${
                              petMood.mood === 'energetic'
                                ? 'bg-rose-100 text-rose-700'
                                : petMood.mood === 'sleepy'
                                  ? 'bg-slate-200 text-slate-600'
                                  : 'bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            {petMood.label}
                          </span>
                        </div>
                        <h3 className="font-display text-2xl font-extrabold text-slate-900">
                          {activePet.nickname}
                        </h3>
                        <p className="text-xs text-slate-600">
                          <span className="font-extrabold text-indigo-700">[{roleInfo.roleLabel}] {roleInfo.skillName}：</span>
                          {roleInfo.skillDesc}
                        </p>
                        <p className="text-[11px] text-slate-500">{stage.passiveDesc}・{species?.skillDesc}</p>
                        <div>
                          <div className="flex justify-between text-[11px] font-bold text-slate-600 mb-1">
                            <span className="inline-flex items-center gap-1">
                              <Heart className="w-3 h-3 text-rose-500 fill-rose-500" /> 親密度升級進度
                            </span>
                            <span>
                              {activePet.affection} / {threshold}
                            </span>
                          </div>
                          <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-pink-500 to-amber-400 transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1.5 text-[11px] font-extrabold pt-1">
                          <span className="px-2 py-0.5 rounded-lg bg-rose-50 text-rose-700">攻 +{bonus.atk}</span>
                          <span className="px-2 py-0.5 rounded-lg bg-sky-50 text-sky-700">防 +{bonus.def}</span>
                          <span className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700">幸 +{bonus.luck}</span>
                          <span className="px-2 py-0.5 rounded-lg bg-amber-50 text-amber-800">血 +{bonus.hp}</span>
                        </div>

                        {/* 三階段進化路線圖 */}
                        <div className="mt-2 rounded-2xl bg-indigo-50/70 border border-indigo-200 p-2.5 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-extrabold text-indigo-900">
                              ✨ 進化路線：{activePet.level < 5 ? `再升 ${5 - activePet.level} 級自動進化【成長體】` : activePet.level < 10 ? `再升 ${10 - activePet.level} 級自動進化【覺醒體】` : '已達最終【覺醒體】！'}
                            </span>
                            {allowCinema && (
                            <button
                              type="button"
                              onClick={() => {
                                setInitialVideoScene('evolve');
                                setTab('play');
                              }}
                              className="text-[10px] font-extrabold px-2 py-0.5 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer shrink-0"
                            >
                              🎬 進化短片
                            </button>
                            )}
                          </div>
                          <div className="grid grid-cols-3 gap-1 text-center text-[10px] font-extrabold">
                            <div className={`rounded-lg py-1 px-1 ${activePet.level >= 1 ? 'bg-white text-indigo-800 border border-indigo-300' : 'bg-slate-100 text-slate-400'}`}>
                              🥚 幼體 Lv.1
                            </div>
                            <div className={`rounded-lg py-1 px-1 ${activePet.level >= 5 ? 'bg-indigo-600 text-white' : 'bg-white/60 text-slate-400 border border-dashed border-slate-300'}`}>
                              🌟 成長體 Lv.5
                            </div>
                            <div className={`rounded-lg py-1 px-1 ${activePet.level >= 10 ? 'bg-amber-400 text-slate-900' : 'bg-white/60 text-slate-400 border border-dashed border-slate-300'}`}>
                              👑 覺醒體 Lv.10
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* 餵食區：知識餵養「智慧果實」＋金幣點心 */}
                    {allowFeed && (
                    <div className="bg-blue-50/70 rounded-2xl border-2 border-blue-100 p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-extrabold text-slate-800 text-sm flex items-center gap-1.5">
                          <Utensils className="w-4 h-4 text-amber-600" /> 知識餵養與點心進化
                        </h4>
                        <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                          🍎 智慧果實 × {growth.wisdomFruits}
                        </span>
                      </div>

                      <button
                        type="button"
                        disabled={busy || growth.wisdomFruits <= 0}
                        onClick={() => void handleFeedWisdomFruit()}
                        className="clay-btn w-full text-left p-3 rounded-xl bg-gradient-to-r from-emerald-50 to-lime-50 border-2 border-emerald-300 border-b-emerald-500 disabled:opacity-50"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-extrabold text-xs text-emerald-950">
                            🍎 餵食【智慧果實】（+65 親密度・不消耗金幣）
                          </span>
                          <span className="text-xs font-display font-extrabold text-emerald-700 shrink-0">
                            剩 {growth.wisdomFruits} 顆
                          </span>
                        </div>
                        <p className="text-[11px] text-emerald-800/80 mt-0.5">
                          每答對 10 題或完成 3 題「弱點解析」自動獲得 1 顆，升至 Lv.5 進化成長體、Lv.10 覺醒體！
                        </p>
                      </button>

                      <div className="grid sm:grid-cols-2 gap-2.5">
                        {PET_FOODS.map((food) => (
                          <button
                            key={food.id}
                            type="button"
                            disabled={busy || progress.coins < food.coinPrice}
                            onClick={() => void handleFeed(food.id)}
                            className="clay-btn text-left p-3 rounded-xl bg-white border-2 border-amber-200 border-b-amber-400 disabled:opacity-50"
                          >
                            <div className="flex items-center gap-2.5">
                              {(() => {
                                const iconUrl = getAssetUrl('pet-cosmetics', food.id);
                                return iconUrl ? (
                                  <img
                                    src={iconUrl}
                                    alt={food.name}
                                    className="w-10 h-10 rounded-lg bg-amber-50 border border-amber-200/70 p-0.5 object-contain shrink-0"
                                  />
                                ) : null;
                              })()}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-1">
                                  <span className="font-extrabold text-xs text-slate-800">{food.name}</span>
                                  <span className="text-xs font-display font-extrabold text-amber-700 shrink-0">
                                    {food.coinPrice} 金幣
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-500 mt-0.5">{food.description}</p>
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                    )}
                  </div>
                );
              })()}

              {/* 已擁有寵物列表 */}
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {pets.map((pet) => {
                  const bonus = getPetBonus(pet);
                  return (
                    <div
                      key={pet.petId}
                      className={`clay-card p-4 flex items-center justify-between gap-3 ${
                        pet.isActive ? 'ring-3 ring-pink-400/40' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <PetPreview
                          speciesId={pet.speciesId}
                          outfitId={pet.outfitId}
                          accessoryId={pet.accessoryId}
                          className="w-16 h-16 shrink-0"
                          animate
                        />
                        <div>
                          <div className="font-extrabold text-slate-800 text-sm">
                            {pet.nickname} <span className="text-xs text-blue-600">Lv.{pet.level}</span>
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            攻+{bonus.atk} 防+{bonus.def} 幸+{bonus.luck}
                          </div>
                        </div>
                      </div>
                      {pet.isActive ? (
                        <span className="inline-flex items-center gap-1 text-xs font-extrabold text-pink-700 bg-pink-50 px-2.5 py-1 rounded-full">
                          <Check className="w-3.5 h-3.5" /> 出戰中
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void handleSetActive(pet.petId)}
                          className="clay-btn px-3 py-1.5 rounded-xl bg-blue-600 border-blue-800 text-white text-xs font-extrabold"
                        >
                          設為出戰
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {tab === 'play' && allowPlayTab && (
        activePet ? (
          <PetPlaygroundTab
            progress={progress}
            activePet={activePet}
            initialScene={initialVideoScene}
            onNotice={setNotice}
          />
        ) : (
          <div className="clay-card p-10 text-center space-y-3">
            <PawPrint className="w-10 h-10 text-pink-400 mx-auto" />
            <p className="font-display text-base font-extrabold text-slate-800">
              請先至「寵物領養中心」領養一隻寵物，就能陪牠玩互動遊戲＆看短片喔！
            </p>
          </div>
        )
      )}

      {tab === 'adopt' && allowAdopt && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {PET_SPECIES.map((sp) => {
            const alreadyOwned = pets.some((p) => p.speciesId === sp.id);
            const canCoins = sp.coinPrice !== null && progress.coins >= sp.coinPrice;
            const canBadges = sp.badgePrice !== null && totalBadges >= sp.badgePrice;
            return (
              <div
                key={sp.id}
                className={`rounded-[22px] p-5 flex flex-col justify-between gap-4 rarity-card-${sp.rarity}`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-white/90 border border-slate-200 text-slate-700">
                      {getRarityLabel(sp.rarity)}
                    </span>
                    {alreadyOwned && (
                      <span className="text-[11px] font-extrabold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                        已領養
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <PetPreview speciesId={sp.id} className="w-20 h-20 shrink-0" animate />
                    <div>
                      <h3 className="font-display text-lg font-extrabold text-slate-900">{sp.name}</h3>
                      <p className="text-[11px] font-bold text-indigo-700">{sp.skillName}</p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{sp.description}</p>
                  <div className="flex flex-wrap gap-1.5 text-[11px] font-extrabold">
                    <span className="px-2 py-0.5 rounded-lg bg-rose-50 text-rose-700">攻 +{sp.baseAtk}</span>
                    <span className="px-2 py-0.5 rounded-lg bg-sky-50 text-sky-700">防 +{sp.baseDef}</span>
                    <span className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700">幸 +{sp.baseLuck}</span>
                    <span className="px-2 py-0.5 rounded-lg bg-amber-50 text-amber-800">血 +{sp.baseHp}</span>
                  </div>
                </div>

                {alreadyOwned ? (
                  <div className="w-full py-2.5 rounded-xl bg-slate-100 text-slate-500 text-xs font-extrabold text-center">
                    已在你的寵物小屋中
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {sp.coinPrice !== null && (
                      <button
                        type="button"
                        disabled={busy || !canCoins}
                        onClick={() => void handleAdopt(sp.id, 'coins')}
                        className={`clay-btn w-full py-2 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 ${
                          canCoins
                            ? 'bg-amber-400 border-amber-600 text-slate-900'
                            : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        <Coins className="w-3.5 h-3.5" />
                        {canCoins ? `${sp.coinPrice} 金幣領養` : `金幣不足（需 ${sp.coinPrice}）`}
                      </button>
                    )}
                    {sp.badgePrice !== null && (
                      <button
                        type="button"
                        disabled={busy || !canBadges}
                        onClick={() => void handleAdopt(sp.id, 'badges')}
                        className={`clay-btn w-full py-2 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 ${
                          canBadges
                            ? 'bg-blue-600 border-blue-800 text-white'
                            : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        <Award className="w-3.5 h-3.5" />
                        {canBadges ? `${sp.badgePrice} 枚徽章領養` : `徽章不足（需 ${sp.badgePrice} 枚）`}
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {tab === 'cosmetics' && allowCosmetics && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {PET_COSMETICS.map((item) => {
            const owned = ownedSet.has(item.id);
            const equipped =
              activePet &&
              (item.slot === 'outfit' ? activePet.outfitId === item.id : activePet.accessoryId === item.id);
            const canBuy = progress.coins >= item.coinPrice;

            return (
              <div
                key={item.id}
                className={`rounded-[22px] p-4 flex flex-col justify-between gap-3 rarity-card-${item.rarity} ${
                  equipped ? 'ring-3 ring-pink-400/50' : ''
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-extrabold">
                    <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700">
                      {item.slot === 'outfit' ? '寵物服裝' : '寵物配件'}
                    </span>
                    <span
                      className="w-4 h-4 rounded-full border border-slate-300"
                      style={{ backgroundColor: item.color }}
                    />
                  </div>
                  <div className="flex items-center gap-2.5">
                    {(() => {
                      const iconUrl = getAssetUrl('pet-cosmetics', item.id);
                      return iconUrl ? (
                        <img
                          src={iconUrl}
                          alt={item.name}
                          className="w-12 h-12 rounded-xl bg-white/85 border border-slate-200/80 p-1 object-contain shrink-0"
                        />
                      ) : null;
                    })()}
                    <div className="min-w-0">
                      <h4 className="font-display font-extrabold text-slate-900">{item.name}</h4>
                      <p className="text-xs text-slate-500">{item.description}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1 text-[11px] font-extrabold">
                    <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700">攻+{item.atk}</span>
                    <span className="px-1.5 py-0.5 rounded bg-sky-50 text-sky-700">防+{item.def}</span>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700">幸+{item.luck}</span>
                    <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800">血+{item.hp}</span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={busy || !activePet || (!owned && !canBuy)}
                  onClick={() => void handleCosmetic(item.id)}
                  className={`clay-btn w-full py-2 rounded-xl text-xs font-extrabold ${
                    equipped
                      ? 'bg-slate-200 border-slate-300 text-slate-700'
                      : owned
                        ? 'bg-blue-600 border-blue-800 text-white'
                        : canBuy
                          ? 'bg-amber-400 border-amber-600 text-slate-900'
                          : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {!activePet
                    ? '請先領養寵物'
                    : equipped
                      ? '點擊脫下'
                      : owned
                        ? '幫寵物穿上'
                        : `${item.coinPrice} 金幣購買`}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
