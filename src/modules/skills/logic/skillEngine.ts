import type { HeroClass, PlayerProgress } from '@core/types';
import { HERO_CLASSES } from '@data/catalogs/equipmentCatalog';
import {
  CLASS_ADVANCEMENT_LEVEL,
  getNoviceSkills,
  getSkillsByClass,
  MAX_SKILL_LEVEL,
  SKILL_BY_ID,
  SKILL_POINTS_PER_LEVEL,
} from './skillCatalog';
import type { SkillDefinition } from './skillCatalog';

export interface SkillComputedStats {
  skill: SkillDefinition;
  unlocked: boolean;
  level: number;
  damageMultiplier: number;
  healPct: number;
  shieldPct: number;
  bonusCoins: number;
}

/** 總共獲得的升級技能點（每升 1 級獲得 2 點：Lv.1 為 0 點、Lv.2 為 2 點、Lv.10 為 18 點） */
export function getTotalEarnedSkillPoints(level: number): number {
  return Math.max(0, (Math.max(1, Math.floor(level)) - 1) * SKILL_POINTS_PER_LEVEL);
}

/** 目前尚未分配的可用技能點數 */
export function getAvailableSkillPoints(progress: PlayerProgress): number {
  const total = getTotalEarnedSkillPoints(progress.level);
  const spent = Math.max(0, progress.spentSkillPoints ?? 0);
  return Math.max(0, total - spent);
}

/** 是否已達 Lv.10 且尚未完成正式轉職 */
export function canChooseClassAdvancement(progress: PlayerProgress): boolean {
  return progress.level >= CLASS_ADVANCEMENT_LEVEL && !progress.classLocked;
}

/** 取得某個技能對目前玩家而言是否已解鎖 */
export function isSkillUnlockedForPlayer(progress: PlayerProgress, skill: SkillDefinition): boolean {
  if (progress.level < skill.unlockLevel) return false;
  if (skill.ownerClass === 'novice') return true;
  // 職業專屬技能須於 Lv.10 完成正式轉職且職業相符才會解鎖
  return Boolean(progress.classLocked) && progress.heroClass === skill.ownerClass;
}

/** 取得某技能目前等級（未解鎖為 0，已解鎖保底 Lv.1） */
export function getSkillCurrentLevel(progress: PlayerProgress, skill: SkillDefinition): number {
  if (!isSkillUnlockedForPlayer(progress, skill)) return 0;
  const saved = progress.skillLevels?.[skill.id] ?? 1;
  return Math.max(1, Math.min(MAX_SKILL_LEVEL, saved));
}

/** 計算技能在當前等級的實際倍率、回血比例與額外效果 */
export function computeSkillStats(progress: PlayerProgress, skill: SkillDefinition): SkillComputedStats {
  const unlocked = isSkillUnlockedForPlayer(progress, skill);
  const level = unlocked ? getSkillCurrentLevel(progress, skill) : 1;
  const extraLevels = Math.max(0, level - 1);

  return {
    skill,
    unlocked,
    level: unlocked ? level : 0,
    damageMultiplier: Number((skill.baseDmgMult + skill.dmgMultPerLv * extraLevels).toFixed(2)),
    healPct: Number(Math.min(0.85, skill.baseHealPct + skill.healPctPerLv * extraLevels).toFixed(3)),
    shieldPct: skill.shieldPct ? Number(Math.min(0.8, skill.shieldPct + extraLevels * 0.02).toFixed(2)) : 0,
    bonusCoins: skill.bonusCoins ? Math.round(skill.bonusCoins + extraLevels * 4) : 0,
  };
}

/** 取得目前玩家在戰鬥中可施放的所有已解鎖技能（依解鎖等級排序） */
export function getUnlockedBattleSkills(progress: PlayerProgress): SkillComputedStats[] {
  const novice = getNoviceSkills();
  const classSkills = progress.classLocked ? getSkillsByClass(progress.heroClass) : [];
  return [...novice, ...classSkills]
    .filter((sk) => isSkillUnlockedForPlayer(progress, sk))
    .map((sk) => computeSkillStats(progress, sk));
}

/**
 * 執行 Lv.10 正式轉職（轉職後將永久鎖定職業 classLocked = true，無法再更換）
 */
export function lockInClassAdvancement(
  progress: PlayerProgress,
  chosenClass: HeroClass,
): { ok: boolean; error?: string; nextProgress?: PlayerProgress } {
  if (progress.classLocked) {
    return { ok: false, error: '已完成正式轉職，轉職後無法再變換職業！' };
  }
  if (progress.level < CLASS_ADVANCEMENT_LEVEL) {
    return { ok: false, error: `需達到 Lv.${CLASS_ADVANCEMENT_LEVEL} 才能進行正式轉職！` };
  }

  const starterWeapon = HERO_CLASSES[chosenClass].starterWeaponId;
  const invSet = new Set(progress.inventoryIds ?? []);
  invSet.add(starterWeapon);

  return {
    ok: true,
    nextProgress: {
      ...progress,
      heroClass: chosenClass,
      classLocked: true,
      inventoryIds: Array.from(invSet),
      equipment: {
        ...progress.equipment,
        weaponId: starterWeapon,
      },
      updatedAt: new Date().toISOString(),
    },
  };
}

/**
 * 消耗 1 點技能點升級指定已解鎖技能（最高 Lv.10）
 */
export function upgradeSkillLevel(
  progress: PlayerProgress,
  skillId: string,
): { ok: boolean; error?: string; nextProgress?: PlayerProgress } {
  const skill = SKILL_BY_ID[skillId];
  if (!skill) return { ok: false, error: '找不到此技能' };
  if (!isSkillUnlockedForPlayer(progress, skill)) {
    return { ok: false, error: '尚未解鎖此技能（請確認等級與是否已完成轉職）' };
  }
  const available = getAvailableSkillPoints(progress);
  if (available < 1) {
    return { ok: false, error: '技能點不足！升等可獲得 2 點技能點。' };
  }
  const curLv = getSkillCurrentLevel(progress, skill);
  if (curLv >= MAX_SKILL_LEVEL) {
    return { ok: false, error: `此技能已達最高等級 Lv.${MAX_SKILL_LEVEL}！` };
  }

  return {
    ok: true,
    nextProgress: {
      ...progress,
      skillLevels: {
        ...(progress.skillLevels ?? {}),
        [skillId]: curLv + 1,
      },
      spentSkillPoints: (progress.spentSkillPoints ?? 0) + 1,
      updatedAt: new Date().toISOString(),
    },
  };
}

/**
 * 免費重置所有已分配的技能點（所有已解鎖技能恢復 Lv.1，退還全部技能點）
 */
export function resetAllSkillPoints(progress: PlayerProgress): PlayerProgress {
  return {
    ...progress,
    skillLevels: {},
    spentSkillPoints: 0,
    updatedAt: new Date().toISOString(),
  };
}
