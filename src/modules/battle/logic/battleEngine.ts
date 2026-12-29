import type { AnswerLog, PlayerProgress, Question, Subject } from '@core/types';
import { checkQuestionAnswer } from '@modules/question-bank';
import type { BattleRewards, BattleState, MonsterProfile } from '../types';

const MONSTERS: Record<Subject, MonsterProfile> = {
  mandarin: {
    id: 'mon-ink-golem',
    name: '文墨靈狐',
    subject: 'mandarin',
    maxHp: 120,
    attack: 22,
    defense: 12,
    primaryColor: 0xf43f5e,
    accentColor: 0xfda4af,
  },
  math: {
    id: 'mon-geo-bot',
    name: '幾何星核魔像',
    subject: 'math',
    maxHp: 130,
    attack: 24,
    defense: 15,
    primaryColor: 0x3b82f6,
    accentColor: 0x93c5fd,
  },
  social: {
    id: 'mon-time-guard',
    name: '時光羅盤幼龍',
    subject: 'social',
    maxHp: 125,
    attack: 21,
    defense: 14,
    primaryColor: 0x10b981,
    accentColor: 0x6ee7b7,
  },
};

export function getMonsterForSubject(subject: Subject): MonsterProfile {
  return MONSTERS[subject];
}

/**
 * RPG 傷害比例公式（rpg skill）：dmg * K / (K + def)，避免堆防禦出現 0 傷免疫。
 */
export function computeDamage(rawAttack: number, targetDefense: number, multiplier = 1): number {
  const K = 100;
  const mitigated = (rawAttack * multiplier * K) / (K + Math.max(0, targetDefense));
  return Math.max(5, Math.round(mitigated));
}

export function createBattleState(
  subject: Subject,
  deck: Question[],
  progress: PlayerProgress,
  isReviewMode = false,
): BattleState {
  const monster = getMonsterForSubject(subject);
  const heroMaxHp = 100 + (progress.level - 1) * 10;
  const heroAttack = 28 + (progress.level - 1) * 3;
  const heroDefense = 10 + (progress.level - 1) * 2;
  const scaledMonsterHp = Math.max(60, Math.min(monster.maxHp, deck.length * 26));

  return {
    subject,
    isReviewMode,
    monster: { ...monster, maxHp: scaledMonsterHp },
    heroHp: heroMaxHp,
    heroMaxHp,
    heroAttack,
    heroDefense,
    monsterHp: scaledMonsterHp,
    combo: 0,
    maxCombo: 0,
    deck,
    currentIndex: 0,
    status: 'answering',
    lastOutcome: null,
    logs: [],
    masteredWrongIds: [],
    newWrongEntries: [],
  };
}

export function submitBattleAnswer(
  state: BattleState,
  userId: string,
  submittedAnswer: string,
  timeSpentSec: number,
): BattleState {
  if (state.status !== 'answering') return state;
  const question = state.deck[state.currentIndex];
  if (!question) return state;

  const isCorrect = checkQuestionAnswer(question, submittedAnswer);
  const log: AnswerLog = {
    logId: `log-${Date.now()}-${state.currentIndex}`,
    userId,
    subject: state.subject,
    questionId: question.id,
    selectedAnswer: submittedAnswer.trim(),
    isCorrect,
    timeSpentSec: Math.max(1, Math.round(timeSpentSec)),
    createdAt: new Date().toISOString(),
  };

  if (isCorrect) {
    const nextCombo = state.combo + 1;
    const isCrit = nextCombo >= 3;
    const comboMult = 1 + (nextCombo - 1) * 0.15 + (isCrit ? 0.35 : 0);
    const damageDealt = computeDamage(state.heroAttack, state.monster.defense, comboMult);
    const nextMonsterHp = Math.max(0, state.monsterHp - damageDealt);

    const masteredWrongIds = state.isReviewMode
      ? [...state.masteredWrongIds, question.id]
      : state.masteredWrongIds;

    const reachedEnd = nextMonsterHp <= 0 || state.currentIndex + 1 >= state.deck.length;

    return {
      ...state,
      monsterHp: nextMonsterHp,
      combo: nextCombo,
      maxCombo: Math.max(state.maxCombo, nextCombo),
      currentIndex: reachedEnd ? state.currentIndex : state.currentIndex + 1,
      status: reachedEnd ? 'victory' : 'answering',
      lastOutcome: {
        isCorrect: true,
        submittedAnswer,
        damageDealt,
        damageTaken: 0,
        isCrit,
        question,
      },
      logs: [...state.logs, log],
      masteredWrongIds,
    };
  }

  // 答錯：怪物反擊、Combo 歸零、強制進入「錯題說明」階段並記錄錯題
  const damageTaken = computeDamage(state.monster.attack, state.heroDefense, 1);
  const nextHeroHp = Math.max(0, state.heroHp - damageTaken);

  return {
    ...state,
    heroHp: nextHeroHp,
    combo: 0,
    status: 'showing_explanation',
    lastOutcome: {
      isCorrect: false,
      submittedAnswer,
      damageDealt: 0,
      damageTaken,
      isCrit: false,
      question,
    },
    logs: [...state.logs, log],
    newWrongEntries: [...state.newWrongEntries, { questionId: question.id, selectedAnswer: submittedAnswer }],
  };
}

export function acknowledgeExplanation(state: BattleState): BattleState {
  if (state.status !== 'showing_explanation') return state;
  if (state.heroHp <= 0) {
    return { ...state, status: 'defeat' };
  }
  if (state.currentIndex + 1 >= state.deck.length) {
    const correctCount = state.logs.filter((l) => l.isCorrect).length;
    return {
      ...state,
      status: correctCount >= Math.ceil(state.deck.length * 0.5) ? 'victory' : 'defeat',
    };
  }
  return {
    ...state,
    currentIndex: state.currentIndex + 1,
    status: 'answering',
  };
}

/**
 * 計算戰鬥結算獎勵（含每日防刷分遞減＋錯題複習雙倍獎勵）。
 */
export function calculateBattleRewards(
  state: BattleState,
  todayBattleCountForSubject: number,
): BattleRewards {
  const correctCount = state.logs.filter((l) => l.isCorrect).length;
  const baseCoins = correctCount * 12 + (state.status === 'victory' ? 25 : 5);
  const baseExp = correctCount * 15 + (state.status === 'victory' ? 30 : 10);

  let rewardMultiplier = 1;
  if (state.isReviewMode) {
    rewardMultiplier = 2; // 錯題複習戰雙倍獎勵
  } else if (todayBattleCountForSubject >= 3) {
    rewardMultiplier = 0.6; // 同領域當日超過 3 場獎勵遞減，避免只刷簡單題
  }

  return {
    coinsEarned: Math.round(baseCoins * rewardMultiplier),
    expEarned: Math.round(baseExp * rewardMultiplier),
    badgeEarned: state.status === 'victory' ? 1 : 0,
    rewardMultiplier,
  };
}

export function applyRewardsAndWrongBook(
  prev: PlayerProgress,
  state: BattleState,
  rewards: BattleRewards,
): PlayerProgress {
  let nextLevel = prev.level;
  let nextExp = prev.exp + rewards.expEarned;
  while (nextExp >= nextLevel * 100) {
    nextExp -= nextLevel * 100;
    nextLevel += 1;
  }

  const nextWrongBook = { ...prev.wrongBook };

  // 移除在錯題複習戰中已答對的題目
  for (const masteredId of state.masteredWrongIds) {
    delete nextWrongBook[masteredId];
  }

  // 寫入本場答錯的題目
  const now = new Date().toISOString();
  for (const item of state.newWrongEntries) {
    const existing = nextWrongBook[item.questionId];
    nextWrongBook[item.questionId] = {
      questionId: item.questionId,
      subject: state.subject,
      wrongCount: (existing?.wrongCount ?? 0) + 1,
      lastSelected: item.selectedAnswer,
      lastWrongAt: now,
    };
  }

  const todayKey = `${now.slice(0, 10)}_${state.subject}`;
  const nextDailyCounts = {
    ...prev.dailyBattleCounts,
    [todayKey]: (prev.dailyBattleCounts[todayKey] ?? 0) + 1,
  };

  return {
    ...prev,
    level: nextLevel,
    exp: nextExp,
    coins: prev.coins + rewards.coinsEarned,
    badges: {
      ...prev.badges,
      [state.subject]: prev.badges[state.subject] + rewards.badgeEarned,
    },
    wrongBook: nextWrongBook,
    dailyBattleCounts: nextDailyCounts,
    updatedAt: now,
  };
}
