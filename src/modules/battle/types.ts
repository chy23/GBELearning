import type { AnswerLog, BattleMode, Question } from '@core/types';

export interface MonsterProfile {
  id: string;
  name: string;
  subject: BattleMode;
  floor: number;
  maxHp: number;
  attack: number;
  defense: number;
  primaryColor: number;
  accentColor: number;
}

export interface BattleVisualCue {
  id: number;
  type: 'hero_attack' | 'hero_crit' | 'monster_attack' | 'victory' | 'defeat';
  damage?: number;
  label?: string;
}

export interface BattleState {
  subject: BattleMode;
  floor: number;
  isReviewMode: boolean;
  minQuestionsRequired: number;
  answeredCount: number;
  monster: MonsterProfile;
  heroHp: number;
  heroMaxHp: number;
  heroAttack: number;
  heroDefense: number;
  heroLuck: number;
  monsterHp: number;
  combo: number;
  maxCombo: number;
  deck: Question[];
  currentIndex: number;
  status: 'answering' | 'showing_explanation' | 'victory' | 'defeat';
  lastOutcome: {
    isCorrect: boolean;
    submittedAnswer: string;
    damageDealt: number;
    damageTaken: number;
    isCrit: boolean;
    question: Question;
  } | null;
  logs: AnswerLog[];
  masteredWrongIds: string[];
  newWrongEntries: Array<{ questionId: string; selectedAnswer: string }>;
}

export interface BattleRewards {
  coinsEarned: number;
  expEarned: number;
  badgeEarned: number;
  floorAdvanced: boolean;
  rewardMultiplier: number;
  lootDrop?: {
    itemId: string;
    itemName: string;
    rarity: string;
    isDuplicate: boolean;
    bonusCoins: number;
  };
  /** 戰術道具掉落（打怪勝利約 5% 機率獲得，可用於戰鬥與小隊交換架） */
  tacticalDrop?: {
    itemId: string;
    itemName: string;
  };
  /** 本場獲得之寵物專屬飼料「智慧果實」數量 */
  fruitsEarned?: number;
}
