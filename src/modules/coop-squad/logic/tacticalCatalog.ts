import type { PlayerProgress } from '@core/types';

export type TacticalItemId =
  | 'tac_magnifier'
  | 'tac_hourglass'
  | 'tac_wisdom_potion'
  | 'tac_guardian_leaf';

export interface TacticalItemSpec {
  id: TacticalItemId;
  name: string;
  emoji: string;
  shortEffect: string;
  description: string;
  accentClass: string;
}

/** 戰鬥勝利時隨機掉落戰術道具之機率（5%） */
export const TACTICAL_DROP_CHANCE = 0.05;

export const TACTICAL_ITEMS: TacticalItemSpec[] = [
  {
    id: 'tac_magnifier',
    name: '破霧放大鏡',
    emoji: '🔍',
    shortEffect: '刪除 1 個錯誤選項',
    description: '驅散選擇題的迷霧干擾，立即刪除 1 個錯誤選項，提高答對把握！',
    accentClass: 'bg-sky-50 border-sky-300 text-sky-900',
  },
  {
    id: 'tac_hourglass',
    name: '時光沙漏',
    emoji: '⏳',
    shortEffect: '凝滯時間・冷靜思考',
    description: '凍結戰場節奏，讓你有充裕時間仔細審題並附帶連擊保護！',
    accentClass: 'bg-amber-50 border-amber-300 text-amber-900',
  },
  {
    id: 'tac_wisdom_potion',
    name: '智慧藥水',
    emoji: '🧪',
    shortEffect: '下題答對傷害 ×2 倍',
    description: '喝下發光智慧靈藥，下一題答對時對魔王造成雙倍淨化傷害！',
    accentClass: 'bg-indigo-50 border-indigo-300 text-indigo-900',
  },
  {
    id: 'tac_guardian_leaf',
    name: '守護葉片',
    emoji: '🍃',
    shortEffect: '抵擋 1 次答錯扣血',
    description: '來自真理之樹的護身嫩葉，完全抵擋下一次迷霧反噬傷害！',
    accentClass: 'bg-emerald-50 border-emerald-300 text-emerald-900',
  },
];

export const TACTICAL_ITEM_BY_ID: Record<string, TacticalItemSpec> = Object.fromEntries(
  TACTICAL_ITEMS.map((item) => [item.id, item]),
);

export function isTacticalItemId(id: string): id is TacticalItemId {
  return id in TACTICAL_ITEM_BY_ID;
}

/** 戰鬥勝利時依 5% 機率隨機掉落 1 件戰術道具 */
export function rollTacticalItemDrop(rng: () => number = Math.random): TacticalItemSpec | null {
  if (rng() > TACTICAL_DROP_CHANCE) return null;
  const idx = Math.min(TACTICAL_ITEMS.length - 1, Math.floor(rng() * TACTICAL_ITEMS.length));
  return TACTICAL_ITEMS[idx];
}

/** 巡邏任務領獎時隨機贈送 1 件戰術道具 */
export function pickRandomTacticalItem(rng: () => number = Math.random): TacticalItemSpec {
  const idx = Math.min(TACTICAL_ITEMS.length - 1, Math.floor(rng() * TACTICAL_ITEMS.length));
  return TACTICAL_ITEMS[idx];
}

export function getTacticalItemCounts(inventoryIds: string[] = []): Record<TacticalItemId, number> {
  const counts: Record<TacticalItemId, number> = {
    tac_magnifier: 0,
    tac_hourglass: 0,
    tac_wisdom_potion: 0,
    tac_guardian_leaf: 0,
  };
  for (const id of inventoryIds) {
    if (isTacticalItemId(id)) {
      counts[id] += 1;
    }
  }
  return counts;
}

/** 從玩家背包消耗 1 件戰術道具 */
export function consumeTacticalItem(
  progress: PlayerProgress,
  itemId: TacticalItemId,
): { ok: boolean; nextProgress?: PlayerProgress } {
  const list = [...(progress.inventoryIds ?? [])];
  const idx = list.indexOf(itemId);
  if (idx === -1) return { ok: false };
  list.splice(idx, 1);
  return {
    ok: true,
    nextProgress: {
      ...progress,
      inventoryIds: list,
      updatedAt: new Date().toISOString(),
    },
  };
}
