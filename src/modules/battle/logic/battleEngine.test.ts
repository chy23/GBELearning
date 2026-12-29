import { describe, expect, it } from 'vitest';
import { createDefaultProgress } from '@core/types';
import { MATH_QUESTIONS } from '@data/questions/mathQuestions';
import {
  acknowledgeExplanation,
  applyRewardsAndWrongBook,
  calculateBattleRewards,
  createBattleState,
  submitBattleAnswer,
} from './battleEngine';

describe('battle/logic/battleEngine', () => {
  it('deals combo and crit damage on consecutive correct answers', () => {
    const progress = createDefaultProgress('stu-1');
    const deck = MATH_QUESTIONS.slice(0, 5);
    let state = createBattleState('math', deck, progress);

    state = submitBattleAnswer(state, 'stu-1', deck[0].answer, 4);
    expect(state.combo).toBe(1);
    expect(state.lastOutcome?.isCorrect).toBe(true);
    expect(state.lastOutcome?.isCrit).toBe(false);

    state = submitBattleAnswer(state, 'stu-1', deck[1].answer, 3);
    state = submitBattleAnswer(state, 'stu-1', deck[2].answer, 3);
    expect(state.combo).toBe(3);
    expect(state.lastOutcome?.isCrit).toBe(true);
  });

  it('forces explanation state and records wrong question on wrong answer', () => {
    const progress = createDefaultProgress('stu-1');
    const deck = MATH_QUESTIONS.slice(0, 3);
    let state = createBattleState('math', deck, progress);

    state = submitBattleAnswer(state, 'stu-1', '絕對錯誤的答案', 5);
    expect(state.status).toBe('showing_explanation');
    expect(state.combo).toBe(0);
    expect(state.heroHp).toBeLessThan(state.heroMaxHp);
    expect(state.newWrongEntries).toHaveLength(1);
    expect(state.newWrongEntries[0].questionId).toBe(deck[0].id);

    state = acknowledgeExplanation(state);
    expect(state.status).toBe('answering');
    expect(state.currentIndex).toBe(1);
  });

  it('grants 2x rewards in review mode and clears mastered wrong questions', () => {
    const progress = createDefaultProgress('stu-1');
    const deck = [MATH_QUESTIONS[0]];
    progress.wrongBook[deck[0].id] = {
      questionId: deck[0].id,
      subject: 'math',
      wrongCount: 2,
      lastSelected: '✕',
      lastWrongAt: new Date().toISOString(),
    };

    let state = createBattleState('math', deck, progress, true);
    state = submitBattleAnswer(state, 'stu-1', deck[0].answer, 3);
    expect(state.status).toBe('victory');

    const rewards = calculateBattleRewards(state, 0);
    expect(rewards.rewardMultiplier).toBe(2);

    const updated = applyRewardsAndWrongBook(progress, state, rewards);
    expect(updated.wrongBook[deck[0].id]).toBeUndefined();
    expect(updated.coins).toBe(progress.coins + rewards.coinsEarned);
  });
});
