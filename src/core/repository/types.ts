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
  username: string;
  displayName: string;
  seatNo?: string;
  level: number;
  coins: number;
  totalAnswered: number;
  correctRate: number;
  updatedAt: string;
}

export interface StudentCreateInput {
  seatNo: string;
  displayName: string;
  username: string;
  password: string;
}

export interface BatchCreateResult {
  ok: boolean;
  createdCount: number;
  skippedUsernames: string[];
  error?: string;
}

export interface StudentSnapshotResult {
  ok: boolean;
  user?: UserProfile;
  progress?: PlayerProgress;
  error?: string;
}

export interface ClassTruthTreeStatus {
  activeGuardians: number;
  totalFloorsCleared: number;
  targetClassFloors: number;
  percent: number;
  stageLabel: string;
}

export interface ClassWrongStatRow {
  questionId: string;
  subject: Subject;
  wrongCount: number;
  uniqueStudents: number;
  studentNames: string[];
  latestWrongAt: string;
}

export interface IRepository {
  readonly mode: 'google_sheets' | 'local_mock';
  login(credentials: AuthCredentials): Promise<AuthResult>;
  register(payload: RegisterPayload): Promise<AuthResult>;
  loadProgress(userId: string, token: string): Promise<PlayerProgress>;
  saveProgress(progress: PlayerProgress, token: string): Promise<{ ok: boolean; error?: string }>;
  fetchQuestions(subject: Subject, token?: string): Promise<Question[]>;
  appendAnswerLogs(logs: AnswerLog[], token: string): Promise<{ ok: boolean }>;
  fetchClassSummary(token: string): Promise<ClassSummaryRow[]>;
  fetchStudentSnapshot(targetUserId: string, token: string): Promise<StudentSnapshotResult>;
  batchCreateStudents(students: StudentCreateInput[], token: string): Promise<BatchCreateResult>;
  updateStudentPasswords(
    updates: Array<{ username: string; password: string }>,
    token: string,
  ): Promise<{ ok: boolean; updatedCount: number; error?: string }>;
  updateTeacherCredentials(newUsername: string, newPassword: string, token: string): Promise<{ ok: boolean; error?: string }>;
  importQuestions(
    subject: Subject,
    questions: Question[],
    mode: 'append' | 'replace',
    token: string,
  ): Promise<{ ok: boolean; importedCount: number; error?: string }>;
  batchTagQuestions(
    payload: {
      subject: Subject;
      publisher: string;
      gradeSemester: string;
      packName: string;
      onlyUntagged?: boolean;
    },
    token: string,
  ): Promise<{ ok: boolean; updatedCount: number; error?: string }>;
  deleteQuestionPack(
    subject: Subject,
    packName: string,
    token: string,
  ): Promise<{ ok: boolean; deletedCount: number; error?: string }>;
  getAppSettings(token: string): Promise<Record<string, string>>;
  saveAppSettings(settings: Record<string, string>, token: string): Promise<{ ok: boolean; error?: string }>;
  fetchClassTruthTree(token: string): Promise<ClassTruthTreeStatus | null>;
  fetchClassWrongStats(token: string): Promise<ClassWrongStatRow[]>;
  flushPendingQueue(): Promise<void>;
}
