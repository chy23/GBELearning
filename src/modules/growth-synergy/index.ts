export const GROWTH_SYNERGY_MODULE_ID = 'growth-synergy' as const;

export {
  MAX_ENHANCE_LEVEL,
  createDefaultGrowthState,
  getGrowthState,
  getGearEnhanceLevel,
  getEnhanceMultiplier,
  getEnhanceCost,
  enhanceGearItem,
  setTransmogSkin,
  getEquippedPassives,
  getPetEvolutionStage,
  getPetRoleInfo,
  getPetMood,
  feedPetWithWisdomFruit,
  applyBattleGrowthProgress,
  getMountPatrolBonusPct,
  evaluateActiveSynergies,
  getPetSpeciesName,
  getSpecComboMultiplier,
  getSubjectWeaponBonusMult,
} from './logic/growthEngine';
export type {
  GrowthSystemState,
  PetEvolutionStage,
  PetRoleType,
  PetMoodState,
  ActiveSynergy,
  EquippedPassives,
} from './logic/growthEngine';
