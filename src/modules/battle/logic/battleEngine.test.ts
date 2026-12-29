import { describe, expect, it } from 'vitest';
import type { Question } from '@core/types';
import { createDefaultProgress } from '@core/types';
import {
  acknowledgeExplanation,
  applyRewardsAndWrongBook,
  calculateBattleRewards,
  createBattleState,
  getMonsterForSubject,
  MIN_QUESTIONS_TO_CLEAR,
  submitBattleAnswer,
} from './battleEngine';

function makeTestDeck(count: number): Question[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `TEST-M-${i + 1}`,
    subject: 'math',
    unit: '單元測試',
    type: 'short_answer',
    stem: `${i + 2} + ${i + 3} = ?`,
    options: [],
    answer: String(i * 2 + 5),
    explanation: `${i + 2} + ${i + 3} = ${i * 2 + 5}`,
    difficulty: 1,
  }));
}

describe('battle/logic/battleEngine', () => {
  it('increases monster HP progressively on each floor', () => {
    const f1 = getMonsterForSubject('math', 1);
    const f2 = getMonsterForSubject('math', 2);
    const f3 = getMonsterForSubject('math', 3);
    expect(f2.maxHp).toBeGreaterThan(f1.maxHp);
    expect(f3.maxHp).toBeGreaterThan(f2.maxHp);
  });

  it('starts Demon Realm floor 1 strictly stronger than floor 15 of all normal subjects', () => {
    const demonF1 = getMonsterForSubject('demon', 1);
    const demonF2 = getMonsterForSubject('demon', 2);
    for (const subject of ['mandarin', 'math', 'social'] as const) {
      const normalF15 = getMonsterForSubject(subject, 15);
      expect(demonF1.maxHp).toBeGreaterThan(normalF15.maxHp);
      expect(demonF1.attack).toBeGreaterThan(normalF15.attack);
      expect(demonF1.defense).toBeGreaterThan(normalF15.defense);
    }
    expect(demonF2.maxHp).toBeGreaterThan(demonF1.maxHp);
  });

  it('requires BOTH monster defeated AND at least 8 questions answered to win', () => {
    const progress = createDefaultProgress('stu-1');
    progress.level = 20;
    const deck = makeTestDeck(12);
    let state = createBattleState('math', deck, progress);

    for (let i = 0; i < 7; i++) {
      state = submitBattleAnswer(state, 'stu-1', deck[state.currentIndex].answer, 3);
      expect(state.status).toBe('answering');
    }
    expect(state.monsterHp).toBe(0);
    expect(state.answeredCount).toBe(7);

    state = submitBattleAnswer(state, 'stu-1', deck[state.currentIndex].answer, 3);
    expect(state.answeredCount).toBe(MIN_QUESTIONS_TO_CLEAR);
    expect(state.status).toBe('victory');

    const rewards = calculateBattleRewards(state, 0);
    expect(rewards.floorAdvanced).toBe(true);
    const nextProgress = applyRewardsAndWrongBook(progress, state, rewards);
    expect(nextProgress.floors.math).toBe(2);
  });

  it('defeats player only when hero HP reaches 0 after reading explanation', () => {
    const progress = createDefaultProgress('stu-1');
    const deck = makeTestDeck(12);
    let state = createBattleState('math', deck, progress);

    let guard = 0;
    while (state.status !== 'defeat' && guard < 20) {
      state = submitBattleAnswer(state, 'stu-1', '絕對錯誤的答案', 4);
      expect(state.status).toBe('showing_explanation');
      state = acknowledgeExplanation(state);
      guard++;
    }
    expect(state.heroHp).toBe(0);
    expect(state.status).toBe('defeat');
  });

  it('grants 2x rewards in review mode and clears mastered wrong questions', () => {
    const progress = createDefaultProgress('stu-1');
    const deck = makeTestDeck(1);
    progress.wrongBook[deck[0].id] = {
      questionId: deck[0].id,
      subject: 'math',
      wrongCount: 2,
      lastSelected: '0',
      lastWrongAt: new Date().toISOString(),
    };

    let state = createBattleState('math', deck, progress, true);
    state = submitBattleAnswer(state, 'stu-1', deck[0].answer, 3);
    expect(state.status).toBe('victory');

    const rewards = calculateBattleRewards(state, 0);
    expect(rewards.rewardMultiplier).toBe(2);
    expect(rewards.floorAdvanced).toBe(false);

    const updated = applyRewardsAndWrongBook(progress, state, rewards);
    expect(updated.wrongBook[deck[0].id]).toBeUndefined();
    expect(updated.coins).toBe(progress.coins + rewards.coinsEarned);
  });
});
