const DEVICE_ID_KEY = 'gbe_device_fp_v1';

/**
 * 取得或建立本裝置的唯一裝置指紋（用於教室同一對外 NAT IP 下仍能辨識不同電腦／平板，防止重複登入）
 */
export function getOrCreateDeviceId(): string {
  if (typeof window === 'undefined') return 'server';
  try {
    const existing = localStorage.getItem(DEVICE_ID_KEY);
    if (existing && existing.length >= 8) return existing;
    const rand =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
        : `dev${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(DEVICE_ID_KEY, rand);
    return rand;
  } catch {
    return 'unknown';
  }
}

/**
 * 盡力取得目前對外公開 IP（1.8 秒逾時不阻塞登入，失敗自動回傳 'unknown'）
 */
export async function fetchClientIpBestEffort(): Promise<string> {
  if (typeof window === 'undefined' || typeof fetch !== 'function') return 'unknown';
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 1800);
  try {
    const res = await fetch('https://api.ipify.org?format=json', { signal: controller.signal });
    if (!res.ok) return 'unknown';
    const data = (await res.json()) as { ip?: string };
    return typeof data.ip === 'string' && data.ip.trim() ? data.ip.trim() : 'unknown';
  } catch {
    return 'unknown';
  } finally {
    window.clearTimeout(timer);
  }
}
