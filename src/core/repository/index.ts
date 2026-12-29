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
} from './types';

const gasUrl = (import.meta.env.VITE_GAS_API_URL as string | undefined)?.trim();

export const repository: IRepository = gasUrl
  ? new GoogleSheetsRepository(gasUrl)
  : new LocalMockRepository();
