import type { AnswerLog, PlayerProgress, Question, Subject, UserProfile } from '../types';

export interface AuthCredentials {
  username: string;
  password: string;
}

export interface RegisterPayload extends AuthCredentials {
  displayName: string;
  seatNo?: string;
}

export interface AuthResult {
  ok: boolean;
  error?: string;
  token?: string;
  user?: UserProfile;
  progress?: PlayerProgress;
}

export interface ClassSummaryRow {
  userId: string;
  displayName: string;
  seatNo?: string;
  level: number;
  coins: number;
  totalAnswered: number;
  correctRate: number;
  updatedAt: string;
}

export interface IRepository {
  readonly mode: 'google_sheets' | 'local_mock';
  login(credentials: AuthCredentials): Promise<AuthResult>;
  register(payload: RegisterPayload): Promise<AuthResult>;
  loadProgress(userId: string, token: string): Promise<PlayerProgress>;
  saveProgress(progress: PlayerProgress, token: string): Promise<{ ok: boolean; error?: string }>;
  fetchQuestions(subject: Subject): Promise<Question[]>;
  appendAnswerLogs(logs: AnswerLog[], token: string): Promise<{ ok: boolean }>;
  fetchClassSummary(token: string): Promise<ClassSummaryRow[]>;
  flushPendingQueue(): Promise<void>;
}
