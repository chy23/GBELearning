export const SKILLS_MODULE_ID = 'skills' as const;

export {
  CLASS_ADVANCEMENT_GUIDES,
  CLASS_ADVANCEMENT_LEVEL,
  MAX_SKILL_LEVEL,
  SKILL_BY_ID,
  SKILL_CATALOG,
  SKILL_POINTS_PER_LEVEL,
  getNoviceSkills,
  getSkillsByClass,
} from './logic/skillCatalog';
export type {
  ClassAdvancementGuide,
  SkillDefinition,
  SkillKind,
  SkillTargetScope,
  SkillTier,
} from './logic/skillCatalog';

export {
  canChooseClassAdvancement,
  computeSkillStats,
  getAvailableSkillPoints,
  getSkillCurrentLevel,
  getTotalEarnedSkillPoints,
  getUnlockedBattleSkills,
  isSkillUnlockedForPlayer,
  lockInClassAdvancement,
  resetAllSkillPoints,
  upgradeSkillLevel,
} from './logic/skillEngine';
export type { SkillComputedStats } from './logic/skillEngine';

export { SkillClassView } from './ui/SkillClassView';
