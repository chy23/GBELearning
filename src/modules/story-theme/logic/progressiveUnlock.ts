import type { PlayerProgress } from '@core/types';
import type { ModuleId } from '@modules/index';

export interface ProgressiveUnlockMilestone {
  remaining: number;
  label: string;
}

export interface ProgressiveUnlockState {
  active: boolean;
  clearedBattles: number;
  lockedModules: Set<ModuleId>;
  nextMilestone: ProgressiveUnlockMilestone | null;
}

/**
 * 「真理之樹（learning_realm）」專屬新手漸進式解鎖：
 * - 僅於教師開啟開關且目前故事為 learning_realm 時生效；夢想打工島、律動星系等其他故事完全不受影響。
 * - 第 0 關：先專注答題戰鬥
 * - 通關 1 場：解鎖裝備、換裝、背包、技能與角色檔案
 * - 通關 3 場：解鎖寵物、商店、坐騎、小島與學習歷程
 * - 通關 5 場（或達 Lv.4）：解鎖守望者小隊、世界王與榮譽榜（全部功能開啟）
 */
export function getProgressiveUnlockState(
  progress: PlayerProgress,
  activeStoryId: string,
  enabled: boolean,
): ProgressiveUnlockState {
  const floors = progress.floors ?? { mandarin: 1, math: 1, social: 1, demon: 1 };
  const clearedBattles = Math.max(
    0,
    Math.max(0, (floors.mandarin || 1) - 1) +
      Math.max(0, (floors.math || 1) - 1) +
      Math.max(0, (floors.social || 1) - 1),
  );

  if (!enabled || activeStoryId !== 'learning_realm') {
    return {
      active: false,
      clearedBattles,
      lockedModules: new Set<ModuleId>(),
      nextMilestone: null,
    };
  }

  const locked = new Set<ModuleId>();
  let nextMilestone: ProgressiveUnlockMilestone | null = null;

  if (clearedBattles < 1) {
    for (const m of [
      'equipment',
      'avatar',
      'backpack',
      'skills',
      'character-profile',
      'pet',
      'shop',
      'mount',
      'island',
      'learning-analytics',
      'coop-squad',
      'honor-board',
    ] as ModuleId[]) {
      locked.add(m);
    }
    nextMilestone = { remaining: 1, label: '裝備、換裝、背包與技能系統' };
  } else if (clearedBattles < 3) {
    for (const m of [
      'pet',
      'shop',
      'mount',
      'island',
      'learning-analytics',
      'coop-squad',
      'honor-board',
    ] as ModuleId[]) {
      locked.add(m);
    }
    nextMilestone = { remaining: 3 - clearedBattles, label: '寵物、商店、坐騎與個人小島' };
  } else if (clearedBattles < 5 && (progress.level || 1) < 4) {
    locked.add('coop-squad');
    locked.add('honor-board');
    nextMilestone = { remaining: 5 - clearedBattles, label: '守望者小隊、世界王與榮譽榜' };
  }

  return {
    active: true,
    clearedBattles,
    lockedModules: locked,
    nextMilestone,
  };
}
