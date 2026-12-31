export interface RuntimeClassConfig {
  slug?: string;
  name?: string;
  gasUrl?: string;
}

declare global {
  interface Window {
    __GBE_CLASS_CONFIG__?: RuntimeClassConfig;
  }
}

export const APP_CHANNEL: 'prod' | 'beta' =
  import.meta.env.VITE_APP_CHANNEL === 'beta' ? 'beta' : 'prod';

export function getRuntimeClassConfig(): RuntimeClassConfig | null {
  if (typeof window === 'undefined') return null;
  const cfg = window.__GBE_CLASS_CONFIG__;
  return cfg && typeof cfg === 'object' ? cfg : null;
}

export function getActiveClassSlug(): string {
  const raw = getRuntimeClassConfig()?.slug ?? '';
  return raw.trim().replace(/[^a-zA-Z0-9_-]/g, '');
}

export function getActiveClassLabel(): string {
  const cfg = getRuntimeClassConfig();
  return (cfg?.name || cfg?.slug || '').trim();
}

export function getBuiltInGasUrl(): string {
  const runtimeGas = (getRuntimeClassConfig()?.gasUrl ?? '').trim();
  if (runtimeGas) return runtimeGas;
  const envUrl =
    APP_CHANNEL === 'beta'
      ? (import.meta.env.VITE_BETA_GAS_API_URL ?? '')
      : (import.meta.env.VITE_GAS_API_URL ?? '');
  return String(envUrl).trim();
}

/**
 * 依「正式版／Beta」與「班級子路徑（如 605、606）」產生獨立的 localStorage 後綴，
 * 確保同一台電腦同時開啟多班級或正式／Beta 版時資料 100% 隔離不互蓋。
 */
export function getChannelStorageSuffix(): string {
  const ch = APP_CHANNEL === 'beta' ? '_beta' : '';
  const slug = getActiveClassSlug();
  return `${ch}${slug ? `_${slug}` : ''}`;
}
