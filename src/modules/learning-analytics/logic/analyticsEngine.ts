import type { PlayerProgress, Subject } from '@core/types';
import { getExpRequiredForLevel } from '@core/levelCurve';
import { EQUIPMENT_CATALOG } from '@data/catalogs/equipmentCatalog';
import { PET_SPECIES } from '@data/catalogs/petCatalog';
import { MOUNT_CATALOG } from '@data/catalogs/mountCatalog';
import { computeIslandComfortScore } from '@modules/island';
import { getChallengeStageInfo } from '@modules/battle/logic/battleEngine';
import { pickRandomTacticalItem } from '@modules/coop-squad/logic/tacticalCatalog';

export interface SubjectMasteryRow {
  subject: Subject;
  label: string;
  realmName: string;
  clearedFloors: number;
  stageName: '基礎挑戰' | '中階挑戰' | '進階挑戰';
  stageTarget: 15 | 30 | 45;
  isMaxCleared: boolean;
  stars: number; // 1..5
  badges: number;
  pendingWrongCount: number;
  masteryPct: number;
}

export interface DailyPatrolQuest {
  id: string;
  title: string;
  description: string;
  current: number;
  target: number;
  rewardCoins: number;
  rewardExp: number;
  completed: boolean;
  claimed: boolean;
}

export function getTodayKey(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function computeSubjectMastery(progress: PlayerProgress): SubjectMasteryRow[] {
  const wrongList = Object.values(progress.wrongBook ?? {});
  const defs: Array<{ subject: Subject; label: string; realmName: string }> = [
    { subject: 'mandarin', label: '國語', realmName: '文字迷宮' },
    { subject: 'math', label: '數學', realmName: '計算峽谷' },
    { subject: 'social', label: '社會', realmName: '時空群島' },
  ];

  return defs.map((d) => {
    const rawCleared = Math.max(0, (progress.floors?.[d.subject] ?? 1) - 1);
    const stage = getChallengeStageInfo(rawCleared);
    const pendingWrongCount = wrongList.filter((w) => w.subject === d.subject).length;
    const tierProgress = stage.displayCleared > 0 && stage.displayCleared % 15 === 0 ? 15 : (stage.displayCleared % 15) + 1;
    const stars = Math.min(5, Math.max(1, Math.ceil(tierProgress / 3)));
    return {
      subject: d.subject,
      label: d.label,
      realmName: d.realmName,
      clearedFloors: stage.displayCleared,
      stageName: stage.stageName,
      stageTarget: stage.stageTarget,
      isMaxCleared: stage.isMaxCleared,
      stars,
      badges: progress.badges?.[d.subject] ?? 0,
      pendingWrongCount,
      masteryPct: stage.pct,
    };
  });
}

export function computeCollectionStats(progress: PlayerProgress) {
  const owned = new Set(progress.inventoryIds ?? []);
  const ownedGear = EQUIPMENT_CATALOG.filter((g) => owned.has(g.id)).length;
  return {
    gearOwned: ownedGear,
    gearTotal: EQUIPMENT_CATALOG.length,
    petsOwned: (progress.pets ?? []).length,
    petsTotal: PET_SPECIES.length,
    mountsOwned: (progress.mounts ?? []).length,
    mountsTotal: MOUNT_CATALOG.length,
    islandComfort: computeIslandComfortScore(progress.island?.placements ?? []),
  };
}

export function getDailyPatrolQuests(progress: PlayerProgress, todayKey = getTodayKey()): DailyPatrolQuest[] {
  const counts = progress.dailyBattleCounts ?? {};
  const todaySubjects = (['mandarin', 'math', 'social', 'demon'] as const).map(
    (subj) => counts[`${todayKey}_${subj}`] ?? 0,
  );
  const totalBattlesToday = todaySubjects.reduce((a, b) => a + b, 0);
  const distinctSubjectsToday = todaySubjects.filter((c) => c > 0).length;
  const comfort = computeIslandComfortScore(progress.island?.placements ?? []);

  const isClaimed = (questId: string) => Boolean(counts[`${todayKey}_claim_${questId}`]);

  return [
    {
      id: 'patrol_any_1',
      title: '守望者首勝巡邏',
      description: '今日完成 1 場任意領域的防線巡邏戰鬥。',
      current: Math.min(1, totalBattlesToday),
      target: 1,
      rewardCoins: 60,
      rewardExp: 25,
      completed: totalBattlesToday >= 1,
      claimed: isClaimed('patrol_any_1'),
    },
    {
      id: 'patrol_any_3',
      title: '驅霧精銳連戰',
      description: '今日累積完成 3 場防線巡邏，穩固啟蒙大陸防線！',
      current: Math.min(3, totalBattlesToday),
      target: 3,
      rewardCoins: 140,
      rewardExp: 60,
      completed: totalBattlesToday >= 3,
      claimed: isClaimed('patrol_any_3'),
    },
    {
      id: 'patrol_multi_2',
      title: '跨領域知識巡查',
      description: '今日在至少 2 個不同知識領域完成挑戰。',
      current: Math.min(2, distinctSubjectsToday),
      target: 2,
      rewardCoins: 100,
      rewardExp: 45,
      completed: distinctSubjectsToday >= 2,
      claimed: isClaimed('patrol_multi_2'),
    },
    {
      id: 'patrol_island',
      title: '小島家園設計師',
      description: '佈置個人小島家園，使舒適度達到 30 點以上。',
      current: Math.min(30, comfort),
      target: 30,
      rewardCoins: 80,
      rewardExp: 30,
      completed: comfort >= 30,
      claimed: isClaimed('patrol_island'),
    },
  ];
}

export function claimDailyPatrolQuest(
  progress: PlayerProgress,
  questId: string,
  todayKey = getTodayKey(),
): { ok: boolean; error?: string; tacticalItemName?: string; nextProgress?: PlayerProgress } {
  const quests = getDailyPatrolQuests(progress, todayKey);
  const target = quests.find((q) => q.id === questId);
  if (!target) return { ok: false, error: '找不到此巡邏任務' };
  if (!target.completed) return { ok: false, error: '任務條件尚未達成喔！' };
  if (target.claimed) return { ok: false, error: '今天的這項獎勵已經領取過囉！' };

  let level = Math.max(1, progress.level || 1);
  let exp = (progress.exp || 0) + target.rewardExp;
  while (exp >= getExpRequiredForLevel(level)) {
    exp -= getExpRequiredForLevel(level);
    level += 1;
  }

  // 巡邏任務穩定贈送 1 個隨機戰術道具，讓學生可用於戰鬥與守望者小隊物資交換架
  const bonusTactical = pickRandomTacticalItem();

  return {
    ok: true,
    tacticalItemName: bonusTactical.name,
    nextProgress: {
      ...progress,
      level,
      exp,
      coins: progress.coins + target.rewardCoins,
      inventoryIds: [...(progress.inventoryIds ?? []), bonusTactical.id],
      dailyBattleCounts: {
        ...(progress.dailyBattleCounts ?? {}),
        [`${todayKey}_claim_${questId}`]: 1,
      },
      updatedAt: new Date().toISOString(),
    },
  };
}
