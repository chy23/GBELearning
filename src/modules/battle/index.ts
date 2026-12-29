export const BATTLE_MODULE_ID = 'battle' as const;

export type { BattleRewards, BattleState, BattleVisualCue, MonsterProfile } from './types';
export {
  acknowledgeExplanation,
  applyRewardsAndWrongBook,
  calculateBattleRewards,
  computeDamage,
  createBattleState,
  getMonsterForSubject,
  MIN_QUESTIONS_TO_CLEAR,
  submitBattleAnswer,
} from './logic/battleEngine';
export { BattleView } from './ui/BattleView';
