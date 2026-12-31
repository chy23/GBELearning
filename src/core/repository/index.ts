import {
  APP_CHANNEL,
  getActiveClassLabel,
  getActiveClassSlug,
  getChannelStorageSuffix,
  getRuntimeClassConfig,
} from '../channelStorage';
import { GoogleSheetsRepository } from './GoogleSheetsRepository';
import { LocalMockRepository } from './LocalMockRepository';
import type { IRepository } from './types';

export { APP_CHANNEL, getActiveClassLabel, getActiveClassSlug };

export type {
  ActiveSessionRow,
  AuthCredentials,
  AuthResult,
  BatchCreateResult,
  ClassSummaryRow,
  ClassTruthTreeStatus,
  ClassWrongStatRow,
  HonorBoardData,
  IRepository,
  RegisterPayload,
  StudentCreateInput,
  StudentSnapshotResult,
  WorldBossFetchResult,
  WorldBossState,
} from './types';

export const STORAGE_SUFFIX = getChannelStorageSuffix();

export const CUSTOM_GAS_URL_KEY = `gbe_custom_gas_url_v1${STORAGE_SUFFIX}`;
export const LAST_ACTIVE_GAS_URL_KEY = `gbe_last_active_gas_url_v1${STORAGE_SUFFIX}`;
export const PUBLIC_SITE_URL_KEY = `gbe_public_site_url_v1${STORAGE_SUFFIX}`;
export const DEFAULT_GAS_API_URL =
  'https://script.google.com/macros/s/AKfycbxWJ6dE1v5r5niYxCVwf3mEm94GX9HSJ1NwHyWUJtELU9NrXwlJZVMiD0zSQhNQVIKj1A/exec';

/**
 * 切換 Google 試算表（GAS）連線目標時，清除舊班級殘留在瀏覽器本機的快取
 * （含名單草稿、模組開關、故事主題、出題範圍、公開網址與離線佇列），
 * 避免換新 GAS 登入後畫面仍顯示上一個試算表的舊資料。
 */
export function clearClassLocalCaches(): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem('gbe_teacher_slip_draft_v1');
    localStorage.removeItem('gbe_teacher_slip_draft_v1');
    localStorage.removeItem(PUBLIC_SITE_URL_KEY);
    localStorage.removeItem(`gbe_module_toggles_v1${STORAGE_SUFFIX}`);
    localStorage.removeItem(`gbe_story_config_v1${STORAGE_SUFFIX}`);
    localStorage.removeItem(`gbe_question_scope_v1${STORAGE_SUFFIX}`);
    localStorage.removeItem(`gbe_pending_progress_v1${STORAGE_SUFFIX}`);
    localStorage.removeItem(`gbe_pending_logs_v1${STORAGE_SUFFIX}`);
  } catch {
    // ignore storage errors
  }
}

export function normalizePublicSiteUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    if (typeof window !== 'undefined') return new URL('./', window.location.href).toString();
    return APP_CHANNEL === 'beta'
      ? 'https://twedu-ai.com/GBELearning/beta/'
      : 'https://twedu-ai.com/GBELearning/';
  }
  const withoutTeacher = trimmed.replace(/\/teacher\.html(?:[?#].*)?$/i, '/');
  return withoutTeacher.endsWith('/') ? withoutTeacher : `${withoutTeacher}/`;
}

export function getSavedPublicSiteUrl(): string {
  if (typeof window !== 'undefined') {
    const saved = (localStorage.getItem(PUBLIC_SITE_URL_KEY) ?? '').trim();
    if (saved) return normalizePublicSiteUrl(saved);
    return new URL('./', window.location.href).toString();
  }
  return APP_CHANNEL === 'beta'
    ? 'https://twedu-ai.com/GBELearning/beta/'
    : 'https://twedu-ai.com/GBELearning/';
}

export function saveLocalPublicSiteUrl(raw: string): string {
  const normalized = normalizePublicSiteUrl(raw);
  if (typeof window !== 'undefined') {
    localStorage.setItem(PUBLIC_SITE_URL_KEY, normalized);
  }
  return normalized;
}

export function getConfiguredGasUrl(): string {
  // 1. 優先讀取該頻道／該班級本機手動套用的 GAS 網址
  if (typeof window !== 'undefined') {
    const saved = (localStorage.getItem(CUSTOM_GAS_URL_KEY) ?? '').trim();
    if (saved) return saved;
  }
  // 2. 其次讀取該班級子路徑部署注入的專屬 GAS 網址（CLASS_SITES_JSON / BETA_CLASS_SITES_JSON）
  const classGasUrl = (getRuntimeClassConfig()?.gasUrl ?? '').trim();
  if (classGasUrl) return classGasUrl;
  // 3. 再讀取 GitHub Actions 注入的頻道預設 GAS 網址（VITE_GAS_API_URL / VITE_BETA_GAS_API_URL）
  const envUrl = (import.meta.env.VITE_GAS_API_URL as string | undefined)?.trim();
  if (envUrl) return envUrl;
  // 4. Beta 版或獨立班級路徑嚴禁自動回退到預設正式版試算表
  if (APP_CHANNEL === 'beta' || getActiveClassSlug()) return '';
  return DEFAULT_GAS_API_URL;
}

const activeGasUrl = getConfiguredGasUrl();

// 若本次啟動的 GAS 網址與上一次不同（例如老師切換新班級試算表或帶入不同 ?gas= 參數），
// 在 React 元件掛載前先自動清空舊班級快取，確保畫面直接從新試算表載入全新資料。
if (typeof window !== 'undefined') {
  try {
    const prevGasUrl = localStorage.getItem(LAST_ACTIVE_GAS_URL_KEY);
    if (prevGasUrl !== null && prevGasUrl !== activeGasUrl) {
      clearClassLocalCaches();
    }
    localStorage.setItem(LAST_ACTIVE_GAS_URL_KEY, activeGasUrl);
  } catch {
    // ignore storage errors
  }
}

export const repository: IRepository = activeGasUrl
  ? new GoogleSheetsRepository(activeGasUrl)
  : new LocalMockRepository();
