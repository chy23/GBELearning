export const BATTLE_MODULE_ID = 'battle' as const;

export type { BattleRewards, BattleState, BattleVisualCue, MonsterProfile } from './types';
export type { ChallengeStageInfo } from './logic/battleEngine';
export {
  acknowledgeExplanation,
  applyRewardsAndWrongBook,
  calculateBattleRewards,
  computeDamage,
  createBattleState,
  getChallengeStageInfo,
  getMonsterForSubject,
  MAX_SUBJECT_FLOOR,
  MIN_QUESTIONS_TO_CLEAR,
  submitBattleAnswer,
} from './logic/battleEngine';
export { BattleView } from './ui/BattleView';
