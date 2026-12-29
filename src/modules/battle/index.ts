export const BATTLE_MODULE_ID = 'battle' as const;

export type { BattleRewards, BattleState, BattleVisualCue, MonsterProfile } from './types';
export {
  acknowledgeExplanation,
  applyRewardsAndWrongBook,
  calculateBattleRewards,
  computeDamage,
  createBattleState,
  getMonsterForSubject,
  submitBattleAnswer,
} from './logic/battleEngine';
export { BattleView } from './ui/BattleView';
