/**
 * 週末限時「全班世界魔王戰」台灣時間排程引擎（UTC+8）
 * 固定開放時段：每週六、日 早上 08:00 ～ 晚上 18:00（台灣時間）
 */

export interface WorldBossScheduleStatus {
  isOpen: boolean;
  taipeiDay: number; // 0=日 .. 6=六
  taipeiHour: number;
  taipeiMinute: number;
  statusText: string;
  scheduleLabel: string;
}

export function getWorldBossScheduleStatus(nowMs = Date.now(), forceOpen = false): WorldBossScheduleStatus {
  const taipei = new Date(nowMs + 8 * 3600 * 1000);
  const day = taipei.getUTCDay();
  const hour = taipei.getUTCHours();
  const minute = taipei.getUTCMinutes();
  const isScheduled = (day === 6 || day === 0) && hour >= 8 && hour < 18;
  const isOpen = isScheduled || forceOpen;

  let statusText: string;
  if (forceOpen && !isScheduled) {
    statusText = '🔥 老師已手動開啟特別加場！立即集火討伐！';
  } else if (isScheduled) {
    const minsLeft = (18 - hour) * 60 - minute;
    const h = Math.floor(minsLeft / 60);
    const m = minsLeft % 60;
    statusText = `🔥 限時開放中！距離今晚 18:00 結束還剩 ${h} 小時 ${m} 分`;
  } else if ((day === 6 || day === 0) && hour < 8) {
    const minsUntil = (8 - hour) * 60 - minute;
    const h = Math.floor(minsUntil / 60);
    const m = minsUntil % 60;
    statusText = `⏳ 距離今日 08:00 開戰還剩 ${h} 小時 ${m} 分`;
  } else if (day === 6 && hour >= 18) {
    statusText = '🌙 今日世界王已休戰，明天（週日）早上 08:00 準時再開！';
  } else {
    const daysToSat = day === 0 ? 6 : 6 - day;
    statusText = `📅 將於本週六早上 08:00 準時開戰（還有 ${daysToSat} 天）`;
  }

  return {
    isOpen,
    taipeiDay: day,
    taipeiHour: hour,
    taipeiMinute: minute,
    statusText,
    scheduleLabel: '每週六、日 08:00～18:00 限時開放',
  };
}
