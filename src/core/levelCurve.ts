/**
 * 統一全站主角升等經驗曲線：
 * - Lv.1～9（新手快速成長期）：共僅需 870 EXP（約 7～9 場勝利即可輕鬆升上 Lv.10 正式轉職！）
 * - Lv.10 以上（轉職後穩定成長期）：每級平緩增加 40 EXP，避免轉職後突然卡等。
 */
const NOVICE_LEVEL_EXP_TABLE: readonly number[] = [
  30,  // Lv.1 -> 2
  45,  // Lv.2 -> 3
  60,  // Lv.3 -> 4
  75,  // Lv.4 -> 5
  90,  // Lv.5 -> 6
  110, // Lv.6 -> 7
  130, // Lv.7 -> 8
  150, // Lv.8 -> 9
  180, // Lv.9 -> 10
];

export function getExpRequiredForLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(Number(level) || 1));
  if (safeLevel <= NOVICE_LEVEL_EXP_TABLE.length) {
    return NOVICE_LEVEL_EXP_TABLE[safeLevel - 1];
  }
  return 180 + (safeLevel - 9) * 40;
}
