export const IDLE_TIMEOUT_MS = 15 * 60 * 1000; // 15 分鐘無操作自動登出
export const IDLE_WARNING_MS = 14 * 60 * 1000; // 14 分鐘預警（剩餘 60 秒）

export const EYE_CARE_REMIND_MS = 30 * 60 * 1000; // 連續使用 30 分鐘提醒休息
export const EYE_CARE_LIMIT_MS = 60 * 60 * 1000; // 連續使用 60 分鐘強制登出休息
export const EYE_CARE_REST_MS = 10 * 60 * 1000; // 每小時強制護眼休息 10 分鐘

const EYECARE_KEY_PREFIX = 'gbe_eyecare_v1_';
const LOGOUT_NOTICE_KEY = 'gbe_logout_notice_v1';

export interface EyeCareRecord {
  sessionStartAt: number;
  lastActiveAt: number;
  warned30: boolean;
  lockUntil: number;
}

export interface LogoutNotice {
  reason: 'idle' | 'eye_care';
  username?: string;
  lockUntil?: number;
  at: number;
}

function safeStorage(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

function keyFor(username: string): string {
  return `${EYECARE_KEY_PREFIX}${username.trim().toLowerCase()}`;
}

export function formatCountdown(ms: number): string {
  const clampedSec = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(clampedSec / 60);
  const secs = clampedSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getEyeCareRecord(username: string): EyeCareRecord | null {
  const storage = safeStorage();
  if (!storage || !username.trim()) return null;
  try {
    const raw = storage.getItem(keyFor(username));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<EyeCareRecord>;
    if (
      typeof parsed.sessionStartAt === 'number' &&
      typeof parsed.lastActiveAt === 'number'
    ) {
      return {
        sessionStartAt: parsed.sessionStartAt,
        lastActiveAt: parsed.lastActiveAt,
        warned30: Boolean(parsed.warned30),
        lockUntil: typeof parsed.lockUntil === 'number' ? parsed.lockUntil : 0,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function saveEyeCareRecord(username: string, record: EyeCareRecord): void {
  const storage = safeStorage();
  if (!storage || !username.trim()) return;
  try {
    storage.setItem(keyFor(username), JSON.stringify(record));
  } catch {
    // ignore storage quota errors
  }
}

export function getEyeCareLockRemainingMs(username: string, now = Date.now()): number {
  const rec = getEyeCareRecord(username);
  if (!rec || !rec.lockUntil) return 0;
  return Math.max(0, rec.lockUntil - now);
}

/**
 * 登入或恢復工作階段時呼叫：
 * - 若仍處於 10 分鐘護眼休息鎖定期間，回傳 blocked = true 與剩餘毫秒。
 * - 若距離上次活動未滿 10 分鐘（未充分休息），延續原本累計起始時間，防止登出秒重登繞過護眼。
 * - 若已休息滿 10 分鐘或首次登入，重新開始計算連續遊玩時間。
 */
export function startOrResumeEyeCareSession(
  username: string,
  now = Date.now(),
): { blocked: boolean; remainingLockMs: number; lockUntil: number; record: EyeCareRecord } {
  const existing = getEyeCareRecord(username);

  if (existing && existing.lockUntil > now) {
    return {
      blocked: true,
      remainingLockMs: existing.lockUntil - now,
      lockUntil: existing.lockUntil,
      record: existing,
    };
  }

  let next: EyeCareRecord;
  if (
    existing &&
    existing.lockUntil <= now &&
    existing.lockUntil === 0 &&
    now - existing.lastActiveAt < EYE_CARE_REST_MS
  ) {
    next = {
      ...existing,
      lastActiveAt: now,
    };
  } else {
    next = {
      sessionStartAt: now,
      lastActiveAt: now,
      warned30: false,
      lockUntil: 0,
    };
  }

  saveEyeCareRecord(username, next);
  return {
    blocked: false,
    remainingLockMs: 0,
    lockUntil: 0,
    record: next,
  };
}

/**
 * 定期檢查連續遊玩時間：
 * - 滿 30 分鐘：回傳 'remind_30'（該輪次僅提醒一次）
 * - 滿 60 分鐘：寫入 10 分鐘護眼鎖定 lockUntil，並回傳 'force_rest_60'
 */
export function tickEyeCareSession(
  username: string,
  now = Date.now(),
): { action: 'none' | 'remind_30' | 'force_rest_60'; elapsedMs: number; lockUntil?: number } {
  let rec = getEyeCareRecord(username);
  if (!rec) {
    rec = { sessionStartAt: now, lastActiveAt: now, warned30: false, lockUntil: 0 };
    saveEyeCareRecord(username, rec);
    return { action: 'none', elapsedMs: 0 };
  }

  if (rec.lockUntil > now) {
    return { action: 'force_rest_60', elapsedMs: EYE_CARE_LIMIT_MS, lockUntil: rec.lockUntil };
  }

  const elapsedMs = Math.max(0, now - rec.sessionStartAt);
  if (elapsedMs >= EYE_CARE_LIMIT_MS) {
    const lockUntil = now + EYE_CARE_REST_MS;
    saveEyeCareRecord(username, {
      ...rec,
      lastActiveAt: now,
      warned30: true,
      lockUntil,
    });
    return { action: 'force_rest_60', elapsedMs, lockUntil };
  }

  if (elapsedMs >= EYE_CARE_REMIND_MS && !rec.warned30) {
    saveEyeCareRecord(username, {
      ...rec,
      lastActiveAt: now,
      warned30: true,
    });
    return { action: 'remind_30', elapsedMs };
  }

  saveEyeCareRecord(username, {
    ...rec,
    lastActiveAt: now,
  });
  return { action: 'none', elapsedMs };
}

export function setLogoutNotice(notice: LogoutNotice | null): void {
  const storage = safeStorage();
  if (!storage) return;
  try {
    if (!notice) {
      storage.removeItem(LOGOUT_NOTICE_KEY);
    } else {
      storage.setItem(LOGOUT_NOTICE_KEY, JSON.stringify(notice));
    }
  } catch {
    // ignore
  }
}

export function getLogoutNotice(): LogoutNotice | null {
  const storage = safeStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(LOGOUT_NOTICE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LogoutNotice>;
    if (parsed.reason === 'idle' || parsed.reason === 'eye_care') {
      return {
        reason: parsed.reason,
        username: parsed.username,
        lockUntil: parsed.lockUntil,
        at: typeof parsed.at === 'number' ? parsed.at : Date.now(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function clearLogoutNotice(): void {
  setLogoutNotice(null);
}
