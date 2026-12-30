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
export const PUBLIC_SITE_URL_KEY = `gbe_public_site_url_v1${STORAGE_SUFFIX}`;
export const DEFAULT_GAS_API_URL =
  'https://script.google.com/macros/s/AKfycbxWJ6dE1v5r5niYxCVwf3mEm94GX9HSJ1NwHyWUJtELU9NrXwlJZVMiD0zSQhNQVIKj1A/exec';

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

export const repository: IRepository = activeGasUrl
  ? new GoogleSheetsRepository(activeGasUrl)
  : new LocalMockRepository();
