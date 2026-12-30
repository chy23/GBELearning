import type { PetState, PlayerProgress, Subject } from '@core/types';
import { getTotalBadges } from '@data/catalogs/equipmentCatalog';
import {
  PET_COSMETIC_BY_ID,
  PET_FOOD_BY_ID,
  PET_SPECIES_BY_ID,
} from '@data/catalogs/petCatalog';

export interface CompanionBonus {
  atk: number;
  def: number;
  luck: number;
  hp: number;
}

export function getPetLevelThreshold(level: number): number {
  return Math.max(1, level) * 50;
}

export function getActivePet(progress: PlayerProgress): PetState | null {
  const pets = progress.pets ?? [];
  return pets.find((p) => p.isActive) ?? pets[0] ?? null;
}

export function getPetBonus(pet: PetState | null): CompanionBonus {
  if (!pet) return { atk: 0, def: 0, luck: 0, hp: 0 };
  const species = PET_SPECIES_BY_ID[pet.speciesId];
  if (!species) return { atk: 0, def: 0, luck: 0, hp: 0 };

  const lvBonus = Math.max(0, (pet.level || 1) - 1);
  let atk = species.baseAtk + lvBonus * 3;
  let def = species.baseDef + lvBonus * 2;
  let luck = species.baseLuck + lvBonus * 2;
  let hp = species.baseHp + lvBonus * 8;

  if (pet.outfitId && PET_COSMETIC_BY_ID[pet.outfitId]) {
    const o = PET_COSMETIC_BY_ID[pet.outfitId];
    atk += o.atk;
    def += o.def;
    luck += o.luck;
    hp += o.hp;
  }
  if (pet.accessoryId && PET_COSMETIC_BY_ID[pet.accessoryId]) {
    const a = PET_COSMETIC_BY_ID[pet.accessoryId];
    atk += a.atk;
    def += a.def;
    luck += a.luck;
    hp += a.hp;
  }

  return { atk, def, luck, hp };
}

export function getActivePetBonus(progress: PlayerProgress): CompanionBonus {
  return getPetBonus(getActivePet(progress));
}

function deductBadges(badges: Record<Subject, number>, cost: number): Record<Subject, number> {
  const next = { ...badges };
  let remaining = cost;
  for (const subj of ['mandarin', 'math', 'social'] as const) {
    if (remaining <= 0) break;
    const take = Math.min(next[subj] ?? 0, remaining);
    next[subj] = (next[subj] ?? 0) - take;
    remaining -= take;
  }
  return next;
}

export function adoptPet(
  progress: PlayerProgress,
  speciesId: string,
  currency: 'coins' | 'badges',
): { ok: boolean; error?: string; nextProgress?: PlayerProgress } {
  const species = PET_SPECIES_BY_ID[speciesId];
  if (!species) return { ok: false, error: '找不到這隻寵物' };

  const existing = (progress.pets ?? []).some((p) => p.speciesId === speciesId);
  if (existing) return { ok: false, error: '你已經領養過這隻寵物囉！' };

  let nextCoins = progress.coins;
  let nextBadges = progress.badges;

  if (currency === 'coins') {
    if (species.coinPrice === null) return { ok: false, error: '這隻寵物只能用徽章領養！' };
    if (progress.coins < species.coinPrice) {
      return { ok: false, error: `金幣不足！還差 ${species.coinPrice - progress.coins} 金幣` };
    }
    nextCoins -= species.coinPrice;
  } else {
    if (species.badgePrice === null) return { ok: false, error: '這隻寵物不支援徽章兌換！' };
    const total = getTotalBadges(progress.badges);
    if (total < species.badgePrice) {
      return { ok: false, error: `徽章不足！還差 ${species.badgePrice - total} 枚徽章` };
    }
    nextBadges = deductBadges(progress.badges, species.badgePrice);
  }

  const newPet: PetState = {
    petId: `pet-${speciesId}-${Date.now()}`,
    speciesId,
    nickname: species.name,
    level: 1,
    affection: 0,
    outfitId: null,
    accessoryId: null,
    isActive: true,
  };

  const nextPets = (progress.pets ?? []).map((p) => ({ ...p, isActive: false }));
  nextPets.push(newPet);

  return {
    ok: true,
    nextProgress: {
      ...progress,
      coins: nextCoins,
      badges: nextBadges,
      pets: nextPets,
      updatedAt: new Date().toISOString(),
    },
  };
}

export function setActivePet(progress: PlayerProgress, petId: string): PlayerProgress {
  const nextPets = (progress.pets ?? []).map((p) => ({
    ...p,
    isActive: p.petId === petId,
  }));
  return {
    ...progress,
    pets: nextPets,
    updatedAt: new Date().toISOString(),
  };
}

export function feedPet(
  progress: PlayerProgress,
  petId: string,
  foodId: string,
): { ok: boolean; leveledUp?: boolean; error?: string; nextProgress?: PlayerProgress } {
  const food = PET_FOOD_BY_ID[foodId];
  if (!food) return { ok: false, error: '找不到此點心' };
  if (progress.coins < food.coinPrice) {
    return { ok: false, error: `金幣不足！需要 ${food.coinPrice} 金幣` };
  }

  const target = (progress.pets ?? []).find((p) => p.petId === petId);
  if (!target) return { ok: false, error: '找不到要餵食的寵物' };

  let level = Math.max(1, target.level || 1);
  let affection = (target.affection || 0) + food.affectionGain;
  let leveledUp = false;

  while (affection >= getPetLevelThreshold(level) && level < 30) {
    affection -= getPetLevelThreshold(level);
    level += 1;
    leveledUp = true;
  }

  const nextPets = (progress.pets ?? []).map((p) =>
    p.petId === petId ? { ...p, level, affection } : p,
  );

  return {
    ok: true,
    leveledUp,
    nextProgress: {
      ...progress,
      coins: progress.coins - food.coinPrice,
      pets: nextPets,
      updatedAt: new Date().toISOString(),
    },
  };
}

export const DAILY_PET_PLAY_REWARD_LIMIT = 3;

export function getTodayPetPlayCount(progress: PlayerProgress, now = new Date()): number {
  const key = `pet_play_${now.toISOString().slice(0, 10)}`;
  return progress.dailyBattleCounts?.[key] ?? 0;
}

/** 寵物互動小遊戲通關獎勵親密度（每日最多領取 3 次獎勵，超過仍可免費遊玩） */
export function rewardPetPlayAffection(
  progress: PlayerProgress,
  petId: string,
  affectionGain = 25,
  now = new Date(),
): {
  ok: boolean;
  rewarded: boolean;
  leveledUp: boolean;
  nextLevel: number;
  remainingToday: number;
  nextProgress: PlayerProgress;
} {
  const key = `pet_play_${now.toISOString().slice(0, 10)}`;
  const used = progress.dailyBattleCounts?.[key] ?? 0;
  const target = (progress.pets ?? []).find((p) => p.petId === petId) ?? getActivePet(progress);
  if (!target) {
    return { ok: false, rewarded: false, leveledUp: false, nextLevel: 1, remainingToday: 0, nextProgress: progress };
  }
  if (used >= DAILY_PET_PLAY_REWARD_LIMIT) {
    return {
      ok: true,
      rewarded: false,
      leveledUp: false,
      nextLevel: target.level,
      remainingToday: 0,
      nextProgress: progress,
    };
  }

  let level = Math.max(1, target.level || 1);
  let affection = (target.affection || 0) + affectionGain;
  let leveledUp = false;
  while (affection >= getPetLevelThreshold(level) && level < 30) {
    affection -= getPetLevelThreshold(level);
    level += 1;
    leveledUp = true;
  }

  const nextUsed = used + 1;
  return {
    ok: true,
    rewarded: true,
    leveledUp,
    nextLevel: level,
    remainingToday: Math.max(0, DAILY_PET_PLAY_REWARD_LIMIT - nextUsed),
    nextProgress: {
      ...progress,
      pets: (progress.pets ?? []).map((p) => (p.petId === target.petId ? { ...p, level, affection } : p)),
      dailyBattleCounts: {
        ...(progress.dailyBattleCounts ?? {}),
        [key]: nextUsed,
      },
      updatedAt: now.toISOString(),
    },
  };
}

export function buyOrEquipPetCosmetic(
  progress: PlayerProgress,
  petId: string,
  cosmeticId: string,
): { ok: boolean; purchased?: boolean; error?: string; nextProgress?: PlayerProgress } {
  const cosmetic = PET_COSMETIC_BY_ID[cosmeticId];
  if (!cosmetic) return { ok: false, error: '找不到此寵物服裝／配件' };

  const target = (progress.pets ?? []).find((p) => p.petId === petId);
  if (!target) return { ok: false, error: '請先領養一隻寵物！' };

  const owned = new Set(progress.inventoryIds ?? []);
  let nextCoins = progress.coins;
  let nextInventory = progress.inventoryIds ?? [];
  let purchased = false;

  if (!owned.has(cosmeticId)) {
    if (progress.coins < cosmetic.coinPrice) {
      return { ok: false, error: `金幣不足！還差 ${cosmetic.coinPrice - progress.coins} 金幣` };
    }
    nextCoins -= cosmetic.coinPrice;
    nextInventory = [...nextInventory, cosmeticId];
    purchased = true;
  }

  const nextPets = (progress.pets ?? []).map((p) => {
    if (p.petId !== petId) return p;
    if (cosmetic.slot === 'outfit') {
      return { ...p, outfitId: p.outfitId === cosmeticId ? null : cosmeticId };
    }
    return { ...p, accessoryId: p.accessoryId === cosmeticId ? null : cosmeticId };
  });

  return {
    ok: true,
    purchased,
    nextProgress: {
      ...progress,
      coins: nextCoins,
      inventoryIds: nextInventory,
      pets: nextPets,
      updatedAt: new Date().toISOString(),
    },
  };
}
