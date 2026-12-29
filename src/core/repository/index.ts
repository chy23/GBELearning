import { GoogleSheetsRepository } from './GoogleSheetsRepository';
import { LocalMockRepository } from './LocalMockRepository';
import type { IRepository } from './types';

export type {
  AuthCredentials,
  AuthResult,
  BatchCreateResult,
  ClassSummaryRow,
  IRepository,
  RegisterPayload,
  StudentCreateInput,
  StudentSnapshotResult,
} from './types';

export const CUSTOM_GAS_URL_KEY = 'gbe_custom_gas_url_v1';

export function getConfiguredGasUrl(): string {
  const envUrl = (import.meta.env.VITE_GAS_API_URL as string | undefined)?.trim();
  if (envUrl) return envUrl;
  if (typeof window !== 'undefined') {
    return (localStorage.getItem(CUSTOM_GAS_URL_KEY) ?? '').trim();
  }
  return '';
}

const activeGasUrl = getConfiguredGasUrl();

export const repository: IRepository = activeGasUrl
  ? new GoogleSheetsRepository(activeGasUrl)
  : new LocalMockRepository();
