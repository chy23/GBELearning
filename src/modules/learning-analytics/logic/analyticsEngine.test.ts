import { describe, expect, it } from 'vitest';
import { createDefaultProgress } from '@core/types';
import {
  claimDailyPatrolQuest,
  computeSubjectMastery,
  getDailyPatrolQuests,
} from './analyticsEngine';

describe('learning-analytics/logic/analyticsEngine', () => {
  it('computes subject mastery stars and daily patrol quest rewards without double-claim', () => {
    const p = createDefaultProgress('stu-la-1');
    p.floors = { mandarin: 7, math: 4, social: 1, demon: 1 };
    p.dailyBattleCounts = {
      '2026-12-29_mandarin': 2,
      '2026-12-29_math': 1,
    };

    const mastery = computeSubjectMastery(p);
    expect(mastery[0].clearedFloors).toBe(6);
    expect(mastery[0].stars).toBeGreaterThanOrEqual(3);

    const quests = getDailyPatrolQuests(p, '2026-12-29');
    expect(quests.find((q) => q.id === 'patrol_any_1')?.completed).toBe(true);
    expect(quests.find((q) => q.id === 'patrol_any_3')?.completed).toBe(true);
    expect(quests.find((q) => q.id === 'patrol_multi_2')?.completed).toBe(true);

    const claimed = claimDailyPatrolQuest(p, 'patrol_any_1', '2026-12-29');
    expect(claimed.ok).toBe(true);
    expect(claimed.nextProgress!.coins).toBe(p.coins + 60);

    // Double claim rejected
    const second = claimDailyPatrolQuest(claimed.nextProgress!, 'patrol_any_1', '2026-12-29');
    expect(second.ok).toBe(false);
  });
});
