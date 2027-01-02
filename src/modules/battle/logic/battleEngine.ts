import type { AnswerLog, BattleMode, HeroClass, PlayerProgress, Question } from '@core/types';
import { getExpRequiredForLevel } from '@core/levelCurve';
import { checkQuestionAnswer } from '@modules/question-bank';
import { computeCombatStats, getOwnedInventorySet, rollBattleLoot } from '@modules/economy-shop';
import { getRarityLabel } from '@data/catalogs/equipmentCatalog';
import { getThemedMonsterName } from '@modules/narrative';
import { rollTacticalItemDrop } from '@modules/coop-squad/logic/tacticalCatalog';
import {
  applyBattleGrowthProgress,
  evaluateActiveSynergies,
  getMountPatrolBonusPct,
  getPetEvolutionStage,
  getPetMood,
} from '@modules/growth-synergy/logic/growthEngine';
import type { BattleRewards, BattleState, MonsterProfile } from '../types';

export const MIN_QUESTIONS_TO_CLEAR = 8;

/** 三大領域最高挑戰關卡數（15 基礎 → 30 中階 → 45 進階，過關後重複刷第 45 關） */
export const MAX_SUBJECT_FLOOR = 45;

export interface ChallengeStageInfo {
  stageName: '基礎挑戰' | '中階挑戰' | '進階挑戰';
  stageTarget: 15 | 30 | 45;
  displayCleared: number;
  pct: number;
  isMaxCleared: boolean;
}

export function getChallengeStageInfo(rawClearedFloors: number): ChallengeStageInfo {
  const cleared = Math.max(0, rawClearedFloors);
  if (cleared < 15) {
    return {
      stageName: '基礎挑戰',
      stageTarget: 15,
      displayCleared: cleared,
      pct: Math.min(100, Math.round((cleared / 15) * 100)),
      isMaxCleared: false,
    };
  }
  if (cleared < 30) {
    return {
      stageName: '中階挑戰',
      stageTarget: 30,
      displayCleared: cleared,
      pct: Math.min(100, Math.round((cleared / 30) * 100)),
      isMaxCleared: false,
    };
  }
  const capped = Math.min(MAX_SUBJECT_FLOOR, cleared);
  return {
    stageName: '進階挑戰',
    stageTarget: 45,
    displayCleared: capped,
    pct: Math.min(100, Math.round((capped / MAX_SUBJECT_FLOOR) * 100)),
    isMaxCleared: cleared >= MAX_SUBJECT_FLOOR,
  };
}

const BASE_MONSTERS: Record<BattleMode, Omit<MonsterProfile, 'floor'>> = {
  mandarin: {
    id: 'mon-ink-golem',
    name: '文墨靈狐',
    subject: 'mandarin',
    maxHp: 180,
    attack: 20,
    defense: 12,
    primaryColor: 0xf43f5e,
    accentColor: 0xfda4af,
  },
  math: {
    id: 'mon-geo-bot',
    name: '幾何星核魔像',
    subject: 'math',
    maxHp: 190,
    attack: 22,
    defense: 14,
    primaryColor: 0x3b82f6,
    accentColor: 0x93c5fd,
  },
  social: {
    id: 'mon-time-guard',
    name: '時光羅盤幼龍',
    subject: 'social',
    maxHp: 185,
    attack: 20,
    defense: 13,
    primaryColor: 0x10b981,
    accentColor: 0x6ee7b7,
  },
  demon: {
    id: 'mon-chaos-lord',
    name: '混沌深淵魔王',
    subject: 'demon',
    maxHp: 1200,
    attack: 56,
    defense: 42,
    primaryColor: 0x7e22ce,
    accentColor: 0xef4444,
  },
};

/**
 * 依樓層計算怪物血量與屬性：
 * - 一般三科：每層 +50 HP、+2 ATK、+1.5 DEF（第 15 層最高 890 HP / 50 ATK / 35 DEF）
 * - 魔界大魔王：起跳 1200 HP / 56 ATK / 42 DEF（高於三科第 15 層魔王），每層 +120 HP、+4 ATK、+2 DEF
 */
export function getMonsterForSubject(subject: BattleMode, floor = 1): MonsterProfile {
  const safeFloor = Math.max(1, Math.floor(floor));
  const base = BASE_MONSTERS[subject];
  const isDemon = subject === 'demon';
  const hpStep = isDemon ? 120 : 50;
  const atkStep = isDemon ? 4 : 2;
  const defStep = isDemon ? 2 : 1.5;
  return {
    ...base,
    floor: safeFloor,
    name: getThemedMonsterName(subject, safeFloor),
    maxHp: base.maxHp + (safeFloor - 1) * hpStep,
    attack: base.attack + (safeFloor - 1) * atkStep,
    defense: base.defense + Math.floor((safeFloor - 1) * defStep),
  };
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
  subject: BattleMode,
  deck: Question[],
  progress: PlayerProgress,
  isReviewMode = false,
): BattleState {
  const rawFloor = Math.max(1, progress.floors?.[subject] ?? 1);
  // 三大領域通過第 45 關後，自動重複刷第 45 關（進階挑戰頂層）
  const floor = isReviewMode
    ? 1
    : subject === 'demon'
      ? rawFloor
      : Math.min(MAX_SUBJECT_FLOOR, rawFloor);
  const monster = getMonsterForSubject(subject, floor);
  const combatStats = computeCombatStats(progress);
  const minQuestionsRequired = isReviewMode
    ? Math.min(MIN_QUESTIONS_TO_CLEAR, Math.max(1, deck.length))
    : MIN_QUESTIONS_TO_CLEAR;

  const reviewMonsterHp = Math.max(20, deck.length * 22);
  return {
    subject,
    floor,
    isReviewMode,
    minQuestionsRequired,
    answeredCount: 0,
    monster: isReviewMode ? { ...monster, maxHp: reviewMonsterHp } : monster,
    heroHp: combatStats.maxHp,
    heroMaxHp: combatStats.maxHp,
    heroAttack: combatStats.attack,
    heroDefense: combatStats.defense,
    heroLuck: combatStats.luck,
    monsterHp: isReviewMode ? reviewMonsterHp : monster.maxHp,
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

function advanceIndex(currentIndex: number, deckLength: number): number {
  if (deckLength <= 0) return 0;
  return (currentIndex + 1) % deckLength;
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
  const nextAnsweredCount = state.answeredCount + 1;
  const log: AnswerLog = {
    logId: `log-${Date.now()}-${nextAnsweredCount}`,
    userId,
    subject: question.subject,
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

    // 過關條件：將怪物打敗 (monsterHp <= 0) 且至少答完 minQuestionsRequired (8) 題
    const hasCleared = nextMonsterHp <= 0 && nextAnsweredCount >= state.minQuestionsRequired;

    return {
      ...state,
      answeredCount: nextAnsweredCount,
      monsterHp: nextMonsterHp,
      combo: nextCombo,
      maxCombo: Math.max(state.maxCombo, nextCombo),
      currentIndex: hasCleared ? state.currentIndex : advanceIndex(state.currentIndex, state.deck.length),
      status: hasCleared ? 'victory' : 'answering',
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

  // 答錯：怪物反擊、Combo 歸零、強制顯示錯題說明並記錄錯題
  const damageTaken = computeDamage(state.monster.attack, state.heroDefense, 1);
  const nextHeroHp = Math.max(0, state.heroHp - damageTaken);

  return {
    ...state,
    answeredCount: nextAnsweredCount,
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
  // 失敗條件：被怪物擊敗 (heroHp <= 0)
  if (state.heroHp <= 0) {
    return { ...state, status: 'defeat' };
  }
  // 若怪物早已被擊倒且答完第 8 題（即使第 8 題答錯但主角仍存活），仍達成過關條件
  if (state.monsterHp <= 0 && state.answeredCount >= state.minQuestionsRequired) {
    return { ...state, status: 'victory' };
  }
  return {
    ...state,
    currentIndex: advanceIndex(state.currentIndex, state.deck.length),
    status: 'answering',
  };
}

/**
 * 計算戰鬥結算獎勵（含樓層加成、每日防刷分遞減＋錯題複習雙倍獎勵）。
 */
export function calculateBattleRewards(
  state: BattleState,
  todayBattleCountForSubject: number,
  ownedIds: string[] = [],
  heroClass: HeroClass = 'swordsman',
  progress?: PlayerProgress,
): BattleRewards {
  const correctCount = state.logs.filter((l) => l.isCorrect).length;
  const isDemonRealm = state.subject === 'demon';
  // Lv.10 以上挑戰高難度樓層（第 10 層起）與魔界副本時，關卡難度提高且經驗值同步明顯增加
  const highDifficultyBonus = isDemonRealm
    ? 0.8
    : state.floor >= 20
      ? 0.5
      : state.floor >= 10
        ? 0.25
        : 0;
  const floorBonus = 1 + (state.floor - 1) * 0.16 + highDifficultyBonus;
  const baseCoins = (correctCount * 10 + (state.status === 'victory' ? 30 : 8)) * floorBonus;
  // 即使戰鬥失敗撤退，仍提供保底鼓勵經驗值（至少 25 EXP），鼓勵學生勇於嘗試與訂正錯題
  const rawBaseExp = (correctCount * 14 + (state.status === 'victory' ? 35 : 22)) * floorBonus;
  const baseExp = state.status === 'defeat' ? Math.max(25, rawBaseExp) : rawBaseExp;

  let rewardMultiplier = 1;
  if (state.isReviewMode) {
    rewardMultiplier = 2;
  } else if (!isDemonRealm && todayBattleCountForSubject >= 3) {
    rewardMultiplier = 0.6;
  }

  // 成長系統加成：寵物元氣心情(+10%)、寵物進化階段(+3%~6%)、套裝共鳴(+5%)、坐騎防線巡邏(+10%~25%)
  let coinBonusMult = 1;
  let expBonusMult = 1;
  let fruitsEarned = 0;
  if (progress) {
    const mood = getPetMood(progress);
    const activePet = (progress.pets ?? []).find((p) => p.isActive) ?? progress.pets?.[0];
    const petStageCoinPct = activePet
      ? getPetEvolutionStage(activePet.level).stage === 'awakened'
        ? 0.06
        : getPetEvolutionStage(activePet.level).stage === 'growth'
          ? 0.04
          : 0.03
      : 0;
    const synergyCoinPct = evaluateActiveSynergies(progress).reduce((s, x) => s + x.coinBonusPct, 0);
    const equippedMount = (progress.mounts ?? []).find((m) => m.isEquipped);
    const mountPatrolPct = equippedMount ? getMountPatrolBonusPct(equippedMount.mountId) : 0;

    coinBonusMult = 1 + mood.coinBonusPct + petStageCoinPct + synergyCoinPct + mountPatrolPct;
    expBonusMult = 1 + mountPatrolPct;

    const previewGrowth = applyBattleGrowthProgress(progress, {
      correctCount,
      masteredWrongCount: state.masteredWrongIds.length,
    });
    fruitsEarned = previewGrowth.fruitsEarned;
  }

  let lootDrop: BattleRewards['lootDrop'];
  let tacticalDrop: BattleRewards['tacticalDrop'];
  let extraLootCoins = 0;
  if (state.status === 'victory') {
    const roll = rollBattleLoot({
      luck: state.heroLuck,
      floor: state.floor,
      isDemonRealm,
      heroClass,
      ownedIds,
    });
    if (roll.dropped && roll.item) {
      extraLootCoins = roll.bonusCoins ?? 0;
      lootDrop = {
        itemId: roll.item.id,
        itemName: roll.item.name,
        rarity: getRarityLabel(roll.item.rarity),
        isDuplicate: Boolean(roll.isDuplicate),
        bonusCoins: extraLootCoins,
      };
    }
    const tac = rollTacticalItemDrop();
    if (tac) {
      tacticalDrop = { itemId: tac.id, itemName: tac.name };
    }
  }

  return {
    coinsEarned: Math.round(baseCoins * rewardMultiplier * coinBonusMult) + extraLootCoins,
    expEarned: Math.round(baseExp * rewardMultiplier * expBonusMult),
    badgeEarned: state.status === 'victory' ? 1 : 0,
    floorAdvanced: state.status === 'victory' && !state.isReviewMode,
    rewardMultiplier,
    lootDrop,
    tacticalDrop,
    fruitsEarned,
  };
}

export function applyRewardsAndWrongBook(
  prev: PlayerProgress,
  state: BattleState,
  rewards: BattleRewards,
): PlayerProgress {
  let nextLevel = prev.level;
  let nextExp = prev.exp + rewards.expEarned;
  while (nextExp >= getExpRequiredForLevel(nextLevel)) {
    nextExp -= getExpRequiredForLevel(nextLevel);
    nextLevel += 1;
  }

  const nextWrongBook = { ...prev.wrongBook };

  for (const masteredId of state.masteredWrongIds) {
    delete nextWrongBook[masteredId];
  }

  const now = new Date().toISOString();
  const questionMap = new Map(state.deck.map((q) => [q.id, q.subject]));
  for (const item of state.newWrongEntries) {
    const existing = nextWrongBook[item.questionId];
    const qSubj = questionMap.get(item.questionId) ?? (state.subject === 'demon' ? 'mandarin' : state.subject);
    nextWrongBook[item.questionId] = {
      questionId: item.questionId,
      subject: qSubj,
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

  const currentFloor = prev.floors?.[state.subject] ?? 1;
  const maxStoredFloor = state.subject === 'demon' ? Infinity : MAX_SUBJECT_FLOOR + 1;
  const nextFloorVal = rewards.floorAdvanced ? Math.min(maxStoredFloor, currentFloor + 1) : currentFloor;
  const nextFloors = {
    ...(prev.floors ?? { mandarin: 1, math: 1, social: 1, demon: 1 }),
    [state.subject]: nextFloorVal,
  };

  const nextBadges =
    state.subject === 'demon'
      ? {
          mandarin: prev.badges.mandarin + rewards.badgeEarned,
          math: prev.badges.math + rewards.badgeEarned,
          social: prev.badges.social + rewards.badgeEarned,
        }
      : {
          ...prev.badges,
          [state.subject]: prev.badges[state.subject] + rewards.badgeEarned,
        };

  const nextInventoryIds = [...(prev.inventoryIds ?? [])];
  const ownedSet = getOwnedInventorySet(prev);
  if (rewards.lootDrop && !rewards.lootDrop.isDuplicate && !ownedSet.has(rewards.lootDrop.itemId)) {
    nextInventoryIds.push(rewards.lootDrop.itemId);
  }
  if (rewards.tacticalDrop) {
    nextInventoryIds.push(rewards.tacticalDrop.itemId);
  }

  const correctCount = state.logs.filter((l) => l.isCorrect).length;
  const { nextGrowth } = applyBattleGrowthProgress(prev, {
    correctCount,
    masteredWrongCount: state.masteredWrongIds.length,
  });

  return {
    ...prev,
    level: nextLevel,
    exp: nextExp,
    coins: prev.coins + rewards.coinsEarned,
    badges: nextBadges,
    floors: nextFloors,
    inventoryIds: nextInventoryIds,
    wrongBook: nextWrongBook,
    dailyBattleCounts: nextDailyCounts,
    growth: nextGrowth,
    updatedAt: now,
  };
}
