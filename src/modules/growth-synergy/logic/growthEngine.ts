import type { PlayerProgress, Subject } from '@core/types';
import { EQUIPMENT_BY_ID } from '@data/catalogs/equipmentCatalog';
import { MOUNT_BY_ID } from '@data/catalogs/mountCatalog';
import { PET_SPECIES_BY_ID } from '@data/catalogs/petCatalog';
import { getPetLevelThreshold } from '@modules/pet/logic/petEngine';

export const MAX_ENHANCE_LEVEL = 10;

export interface GrowthSystemState {
  /** 裝備無爆裝強化等級（+0 ~ +10），key 為裝備 ID */
  enhanceLevels: Record<string, number>;
  /** 外觀幻化設定（數值與外觀分離） */
  transmog: {
    weaponSkinId?: string | null;
    armorSkinId?: string | null;
    outfitSkinId?: string | null;
  };
  /** 智慧果實（每答對 10 題 +1、每完成 3 題錯題訂正 +1） */
  wisdomFruits: number;
  /** 累計答對題數（用於每 10 題產出 1 顆智慧果實） */
  correctCounterForFruit: number;
  /** 累計錯題訂正題數（用於每 3 題產出 1 顆智慧果實＋成就解鎖） */
  wrongMasteredTotal: number;
  /** 最近登入日期清單（YYYY-MM-DD，用於寵物元氣滿滿判定） */
  recentLoginDates: string[];
  /** 最近一次錯題訂正日期（YYYY-MM-DD） */
  lastReviewDate?: string;
  /** 角色基本資料：自選已解鎖稱號 */
  selectedTitle?: string;
  /** 角色基本資料：自選冒險座右銘（限正向預設標籤） */
  selectedMotto?: string;
}

export type PetEvolutionStage = 'baby' | 'growth' | 'awakened';
export type PetRoleType = 'wisdom' | 'healing' | 'attack';
export type PetMoodState = 'energetic' | 'normal' | 'sleepy';

export interface ActiveSynergy {
  id: string;
  name: string;
  emoji: string;
  bonusDesc: string;
  unlockedTitle?: string;
  coinBonusPct: number;
  comboDmgBonusPct: number;
  firstHitBonusPct: number;
  damageReductionBonusPct: number;
}

export interface EquippedPassives {
  mandarinBonusPct: number;
  combo3LightningPct: number;
  firstHitCritMult: number;
  firstWrongShield: boolean;
  reviewHealHalf: boolean;
  armorDamageReduction: number;
}

export function createDefaultGrowthState(): GrowthSystemState {
  return {
    enhanceLevels: {},
    transmog: {},
    wisdomFruits: 1, // 贈送 1 顆見面禮智慧果實讓新手體驗餵養
    correctCounterForFruit: 0,
    wrongMasteredTotal: 0,
    recentLoginDates: [],
  };
}

export function getGrowthState(progress: PlayerProgress): GrowthSystemState {
  const g = progress.growth;
  if (!g) return createDefaultGrowthState();
  return {
    enhanceLevels: g.enhanceLevels ?? {},
    transmog: g.transmog ?? {},
    wisdomFruits: Math.max(0, Number(g.wisdomFruits ?? 0)),
    correctCounterForFruit: Math.max(0, Number(g.correctCounterForFruit ?? 0)),
    wrongMasteredTotal: Math.max(0, Number(g.wrongMasteredTotal ?? 0)),
    recentLoginDates: Array.isArray(g.recentLoginDates) ? g.recentLoginDates : [],
    lastReviewDate: g.lastReviewDate,
    selectedTitle: typeof g.selectedTitle === 'string' ? g.selectedTitle : undefined,
    selectedMotto: typeof g.selectedMotto === 'string' ? g.selectedMotto : undefined,
  };
}

/** 取得裝備強化等級 (+0 ~ +10) */
export function getGearEnhanceLevel(progress: PlayerProgress, itemId?: string | null): number {
  if (!itemId) return 0;
  const raw = getGrowthState(progress).enhanceLevels[itemId] ?? 0;
  return Math.max(0, Math.min(MAX_ENHANCE_LEVEL, Math.floor(raw)));
}

/** 強化倍率公式：1 + 強化等級 * 0.1（最高 +10 為 2.0 倍） */
export function getEnhanceMultiplier(level: number): number {
  const lv = Math.max(0, Math.min(MAX_ENHANCE_LEVEL, Math.floor(level)));
  return Number((1 + lv * 0.1).toFixed(2));
}

/** 裝備無爆裝強化費用（消耗星光碎片，100% 成功不失敗不降級） */
export function getEnhanceCost(currentLevel: number): number {
  const lv = Math.max(0, Math.min(MAX_ENHANCE_LEVEL - 1, Math.floor(currentLevel)));
  return 60 + lv * 45;
}

/** 執行裝備無爆裝強化（100% 成功） */
export function enhanceGearItem(
  progress: PlayerProgress,
  itemId: string,
): { ok: boolean; error?: string; nextLevel?: number; cost?: number; nextProgress?: PlayerProgress } {
  const gear = EQUIPMENT_BY_ID[itemId];
  if (!gear) return { ok: false, error: '找不到此裝備' };
  const currentLv = getGearEnhanceLevel(progress, itemId);
  if (currentLv >= MAX_ENHANCE_LEVEL) {
    return { ok: false, error: `【${gear.name}】已達最高強化等級 +${MAX_ENHANCE_LEVEL}！` };
  }
  const cost = getEnhanceCost(currentLv);
  if (progress.coins < cost) {
    return { ok: false, error: `星光碎片不足！強化至 +${currentLv + 1} 需要 ${cost} 星光碎片。` };
  }
  const growth = getGrowthState(progress);
  const nextLv = currentLv + 1;
  return {
    ok: true,
    nextLevel: nextLv,
    cost,
    nextProgress: {
      ...progress,
      coins: progress.coins - cost,
      growth: {
        ...growth,
        enhanceLevels: {
          ...growth.enhanceLevels,
          [itemId]: nextLv,
        },
      },
      updatedAt: new Date().toISOString(),
    },
  };
}

/** 設定外觀幻化（數值維持穿戴最強裝備，外觀改顯示指定已擁有裝扮） */
export function setTransmogSkin(
  progress: PlayerProgress,
  slot: 'weapon' | 'armor' | 'outfit',
  skinItemId: string | null,
): PlayerProgress {
  const growth = getGrowthState(progress);
  const key = slot === 'weapon' ? 'weaponSkinId' : slot === 'armor' ? 'armorSkinId' : 'outfitSkinId';
  return {
    ...progress,
    growth: {
      ...growth,
      transmog: {
        ...growth.transmog,
        [key]: skinItemId,
      },
    },
    updatedAt: new Date().toISOString(),
  };
}

/** 解析目前已穿戴武器／防具的實戰被動特效 */
export function getEquippedPassives(progress: PlayerProgress): EquippedPassives {
  const wId = progress.equipment?.weaponId ?? '';
  const aId = progress.equipment?.armorId ?? '';
  const weapon = wId ? EQUIPMENT_BY_ID[wId] : undefined;
  const armor = aId ? EQUIPMENT_BY_ID[aId] : undefined;

  const mandarinBonusPct =
    wId.includes('ink') || wId.includes('scholar') || wId.includes('quill') ? 0.15 : 0;
  const combo3LightningPct =
    weapon && (weapon.rarity === 'epic' || wId.includes('star') || wId.includes('geo')) ? 0.5 : 0;
  const firstHitCritMult =
    weapon && (weapon.rarity === 'legendary' || weapon.rarity === 'mythic' || weapon.rarity === 'eternal')
      ? 1.5
      : 1;

  const armorRarity = armor?.rarity ?? 'common';
  const armorDamageReduction =
    armorRarity === 'eternal' || armorRarity === 'mythic'
      ? 0.28
      : armorRarity === 'legendary'
        ? 0.24
        : armorRarity === 'epic'
          ? 0.2
          : armorRarity === 'rare' || armorRarity === 'uncommon'
            ? 0.12
            : 0.05;

  const firstWrongShield =
    Boolean(armor) &&
    (armorRarity === 'uncommon' ||
      armorRarity === 'rare' ||
      armorRarity === 'epic' ||
      armorRarity === 'legendary' ||
      armorRarity === 'mythic' ||
      armorRarity === 'eternal');
  const reviewHealHalf =
    Boolean(armor) &&
    (armorRarity === 'epic' ||
      armorRarity === 'legendary' ||
      armorRarity === 'mythic' ||
      armorRarity === 'eternal');

  return {
    mandarinBonusPct,
    combo3LightningPct,
    firstHitCritMult,
    firstWrongShield,
    reviewHealHalf,
    armorDamageReduction,
  };
}

/** 寵物三階段進化判定：Lv.1–4 幼體 / Lv.5–9 成長體 / Lv.10+ 覺醒體（技能強化 +50%） */
export function getPetEvolutionStage(level: number): {
  stage: PetEvolutionStage;
  label: string;
  skillBoostMult: number;
  passiveDesc: string;
} {
  const lv = Math.max(1, Math.floor(level || 1));
  if (lv >= 10) {
    return {
      stage: 'awakened',
      label: '✨ 覺醒體',
      skillBoostMult: 1.5,
      passiveDesc: '發光覺醒外觀・寵物技能效果強化 +50%・星光碎片 +6%',
    };
  }
  if (lv >= 5) {
    return {
      stage: 'growth',
      label: '🌟 成長體',
      skillBoostMult: 1,
      passiveDesc: '進階外觀・已解鎖寵物專屬戰鬥輔助技能・星光碎片 +4%',
    };
  }
  return {
    stage: 'baby',
    label: '🥚 幼體',
    skillBoostMult: 1,
    passiveDesc: '可愛幼體陪伴・星光碎片 +3%（升至 Lv.5 解鎖成長體技能！）',
  };
}

/** 將 14 種寵物對應至三大戰鬥流派類型（智慧型／治癒型／攻擊型） */
export function getPetRoleInfo(speciesId?: string | null): {
  role: PetRoleType;
  roleLabel: string;
  skillName: string;
  skillDesc: string;
} {
  if (!speciesId) {
    return {
      role: 'healing',
      roleLabel: '治癒型',
      skillName: '嫩葉微光',
      skillDesc: '每達成 3 連對自動回復 15 點血量',
    };
  }
  const wisdomIds = new Set(['pet_owl', 'pet_slime', 'pet_fox', 'pet_hedgehog']);
  const attackIds = new Set(['pet_dragon', 'pet_phoenix', 'pet_redpanda', 'pet_penguin']);
  if (wisdomIds.has(speciesId)) {
    return {
      role: 'wisdom',
      roleLabel: '智慧型',
      skillName: '破霧凝視',
      skillDesc: '每答 5 題可主動點擊發動，自動刪除 1 個錯誤選項！',
    };
  }
  if (attackIds.has(speciesId)) {
    return {
      role: 'attack',
      roleLabel: '攻擊型',
      skillName: '烈焰星光噴吐',
      skillDesc: '每場戰鬥隨機觸發 1 次固定額外傷害（50～100 點，覺醒體 ×1.5）！',
    };
  }
  return {
    role: 'healing',
    roleLabel: '治癒型',
    skillName: '元氣治癒光波',
    skillDesc: '每達成 3 連對自動為主角回復 15 點血量（覺醒體回復 23 點）！',
  };
}

/** 寵物正向心情判定（連續 2 天登入或當日有錯題訂正 → 元氣滿滿 +10% 星光；超過 3 天未登入僅愛睏無懲罰） */
export function getPetMood(
  progress: PlayerProgress,
  now = new Date(),
): { mood: PetMoodState; label: string; coinBonusPct: number; desc: string } {
  const growth = getGrowthState(progress);
  const today = now.toISOString().slice(0, 10);
  const yesterday = new Date(now.getTime() - 86400 * 1000).toISOString().slice(0, 10);

  if (growth.lastReviewDate === today) {
    return {
      mood: 'energetic',
      label: '💖 元氣滿滿',
      coinBonusPct: 0.1,
      desc: '今日已完成弱點解析訂正！星光碎片獲取 +10%',
    };
  }
  if (growth.recentLoginDates.includes(today) && growth.recentLoginDates.includes(yesterday)) {
    return {
      mood: 'energetic',
      label: '💖 元氣滿滿',
      coinBonusPct: 0.1,
      desc: '連續登入 2 天以上！星光碎片獲取 +10%',
    };
  }

  const lastUpdateMs = Date.parse(progress.updatedAt || '');
  if (!Number.isNaN(lastUpdateMs) && now.getTime() - lastUpdateMs > 3 * 86400 * 1000) {
    return {
      mood: 'sleepy',
      label: '💤 愛睏打哈欠',
      coinBonusPct: 0,
      desc: '好幾天沒見面正在打盹～答對 1 題就會立刻醒來恢復元氣（無負面懲罰）！',
    };
  }

  return {
    mood: 'normal',
    label: '😊 開心陪伴',
    coinBonusPct: 0,
    desc: '連續登入 2 天或完成錯題訂正即可進入「元氣滿滿（星光 +10%）」！',
  };
}

/** 消耗 1 顆「智慧果實」餵養目前出戰寵物（大幅提升親密度與進化進度） */
export function feedPetWithWisdomFruit(
  progress: PlayerProgress,
  petId?: string,
): { ok: boolean; error?: string; leveledUp?: boolean; nextLevel?: number; nextProgress?: PlayerProgress } {
  const growth = getGrowthState(progress);
  if (growth.wisdomFruits <= 0) {
    return { ok: false, error: '目前沒有智慧果實喔！每答對 10 題或完成 3 題錯題訂正即可獲得 1 顆。' };
  }
  const pets = progress.pets ?? [];
  const target = (petId ? pets.find((p) => p.petId === petId) : pets.find((p) => p.isActive)) ?? pets[0];
  if (!target) return { ok: false, error: '請先領養一隻冒險寵物！' };

  let level = target.level || 1;
  let affection = (target.affection || 0) + 65;
  let leveledUp = false;
  while (affection >= getPetLevelThreshold(level)) {
    affection -= getPetLevelThreshold(level);
    level += 1;
    leveledUp = true;
  }

  return {
    ok: true,
    leveledUp,
    nextLevel: level,
    nextProgress: {
      ...progress,
      pets: pets.map((p) => (p.petId === target.petId ? { ...p, level, affection } : p)),
      growth: {
        ...growth,
        wisdomFruits: growth.wisdomFruits - 1,
      },
      updatedAt: new Date().toISOString(),
    },
  };
}

/** 戰鬥結算後發放智慧果實（每答對 10 題 +1 顆；每訂正 3 題錯題 +1 顆）與更新登入／訂正日期 */
export function applyBattleGrowthProgress(
  progress: PlayerProgress,
  params: { correctCount: number; masteredWrongCount: number; now?: Date },
): { nextGrowth: GrowthSystemState; fruitsEarned: number } {
  const prev = getGrowthState(progress);
  const now = params.now ?? new Date();
  const today = now.toISOString().slice(0, 10);

  const nextCorrectTotal = prev.correctCounterForFruit + Math.max(0, params.correctCount);
  const fruitsFromCorrect = Math.floor(nextCorrectTotal / 10);
  const remCorrect = nextCorrectTotal % 10;

  const prevWrongBuckets = Math.floor(prev.wrongMasteredTotal / 3);
  const nextWrongTotal = prev.wrongMasteredTotal + Math.max(0, params.masteredWrongCount);
  const fruitsFromWrong = Math.floor(nextWrongTotal / 3) - prevWrongBuckets;

  const fruitsEarned = fruitsFromCorrect + fruitsFromWrong;
  const loginDates = Array.from(new Set([...prev.recentLoginDates, today])).slice(-7);

  return {
    fruitsEarned,
    nextGrowth: {
      ...prev,
      wisdomFruits: prev.wisdomFruits + fruitsEarned,
      correctCounterForFruit: remCorrect,
      wrongMasteredTotal: nextWrongTotal,
      recentLoginDates: loginDates,
      lastReviewDate: params.masteredWrongCount > 0 ? today : prev.lastReviewDate,
    },
  };
}

/** 坐騎防線巡邏加成倍率（一般 +10%、精良 +15%、稀有 +20%、史詩／傳說／神話 +25%） */
export function getMountPatrolBonusPct(mountId?: string | null): number {
  if (!mountId) return 0;
  const spec = MOUNT_BY_ID[mountId];
  if (!spec) return 0.1;
  if (
    spec.rarity === 'eternal' ||
    spec.rarity === 'mythic' ||
    spec.rarity === 'legendary' ||
    spec.rarity === 'epic'
  ) {
    return 0.25;
  }
  if (spec.rarity === 'rare') return 0.2;
  if (spec.rarity === 'uncommon') return 0.15;
  return 0.1;
}

/** 評估目前已觸發的套裝共鳴（Set Synergy） */
export function evaluateActiveSynergies(progress: PlayerProgress): ActiveSynergy[] {
  const synergies: ActiveSynergy[] = [];
  const wId = progress.equipment?.weaponId ?? '';
  const aId = progress.equipment?.armorId ?? '';
  const weapon = wId ? EQUIPMENT_BY_ID[wId] : undefined;
  const activePet = (progress.pets ?? []).find((p) => p.isActive) ?? progress.pets?.[0];
  const equippedMount = (progress.mounts ?? []).find((m) => m.isEquipped);
  const petRole = activePet ? getPetRoleInfo(activePet.speciesId).role : null;

  // 1. 【森林共鳴】：見習／木葉／新手武器 ＋ 治癒型寵物
  const isForestWeapon =
    wId.includes('novice') || wId.includes('wood') || wId.includes('common') || wId.includes('starter');
  if (isForestWeapon && petRole === 'healing') {
    synergies.push({
      id: 'syn_forest',
      name: '森林共鳴',
      emoji: '🌿',
      bonusDesc: '星光碎片 +5%・解鎖稱號「綠意旅人」',
      unlockedTitle: '綠意旅人',
      coinBonusPct: 0.05,
      comboDmgBonusPct: 0,
      firstHitBonusPct: 0,
      damageReductionBonusPct: 0,
    });
  }

  // 2. 【星空學者】：星光／法杖／史詩以上武器 ＋ 智慧型寵物 ＋ 坐騎
  const isStarWeapon =
    wId.includes('star') ||
    wId.includes('ink') ||
    wId.includes('geo') ||
    (weapon && ['epic', 'legendary', 'mythic', 'eternal'].includes(weapon.rarity));
  if (isStarWeapon && petRole === 'wisdom' && equippedMount) {
    synergies.push({
      id: 'syn_star_scholar',
      name: '星空學者',
      emoji: '✨',
      bonusDesc: '連擊（Combo）額外傷害 +10%',
      coinBonusPct: 0,
      comboDmgBonusPct: 0.1,
      firstHitBonusPct: 0,
      damageReductionBonusPct: 0,
    });
  }

  // 3. 【破霧先鋒】：防具強化 ≥ +3 ＋ 攻擊型寵物 ＋ 坐騎
  const armorEnh = getGearEnhanceLevel(progress, aId);
  if (armorEnh >= 3 && petRole === 'attack' && equippedMount) {
    synergies.push({
      id: 'syn_mist_vanguard',
      name: '破霧先鋒',
      emoji: '🔥',
      bonusDesc: '首題重擊傷害 +10%・防具減傷 +5%',
      coinBonusPct: 0,
      comboDmgBonusPct: 0,
      firstHitBonusPct: 0.1,
      damageReductionBonusPct: 0.05,
    });
  }

  return synergies;
}

/** 取得寵物種類名稱（輔助顯示） */
export function getPetSpeciesName(speciesId?: string | null): string {
  if (!speciesId) return '冒險夥伴';
  return PET_SPECIES_BY_ID[speciesId]?.name ?? speciesId;
}

/** 連擊倍率公式（規格書第 6 節）：1–2 連 = 1.0；3–4 連 = 1.2；5 連以上 = 1.5 */
export function getSpecComboMultiplier(combo: number, synergyComboBonusPct = 0): number {
  const base = combo >= 5 ? 1.5 : combo >= 3 ? 1.2 : 1.0;
  return Number((base + (combo >= 3 ? synergyComboBonusPct : 0)).toFixed(2));
}

/** 領域加成（例如文墨／羽毛筆對國語魔物 +15%） */
export function getSubjectWeaponBonusMult(progress: PlayerProgress, subject: Subject): number {
  const passives = getEquippedPassives(progress);
  if (subject === 'mandarin' && passives.mandarinBonusPct > 0) {
    return 1 + passives.mandarinBonusPct;
  }
  return 1;
}
