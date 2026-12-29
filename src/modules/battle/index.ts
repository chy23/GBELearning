export const BATTLE_MODULE_ID = 'battle' as const;

export interface BattleSummary {
  victory: boolean;
  correctCount: number;
  totalQuestions: number;
  coinsEarned: number;
  expEarned: number;
}
