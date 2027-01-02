/**
 * 統一全站主角升等經驗曲線：
 * - Lv.1～5：每打贏 1 場約獲得 120～200 EXP，設計成「每場穩升 1 級」（不會一次連跳 2～3 級）
 * - Lv.6～9：平順遞增至 Lv.10（共約 8～10 場即可輕鬆達成 Lv.10 轉職！）
 * - Lv.10 以上：配合高難度關卡經驗倍率加成，每級穩定成長 +50 EXP。
 */
const NOVICE_LEVEL_EXP_TABLE: readonly number[] = [
  110, // Lv.1 -> 2
  135, // Lv.2 -> 3
  160, // Lv.3 -> 4
  190, // Lv.4 -> 5
  220, // Lv.5 -> 6
  250, // Lv.6 -> 7
  280, // Lv.7 -> 8
  310, // Lv.8 -> 9
  345, // Lv.9 -> 10
];

export function getExpRequiredForLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(Number(level) || 1));
  if (safeLevel <= NOVICE_LEVEL_EXP_TABLE.length) {
    return NOVICE_LEVEL_EXP_TABLE[safeLevel - 1];
  }
  return 350 + (safeLevel - 9) * 50;
}
