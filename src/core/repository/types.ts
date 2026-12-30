import type { AnswerLog, PlayerProgress, Question, Subject, UserProfile } from '../types';
import type {
  MemberContribution,
  Squad,
  TradeOffer,
  TradeOfferKind,
  TradeRequestMode,
} from '@modules/coop-squad/logic/squadEngine';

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
  code?: string;
  error?: string;
  ipAlert?: string;
  token?: string;
  user?: UserProfile;
  progress?: PlayerProgress;
}

export interface ActiveSessionRow {
  userId: string;
  displayName: string;
  ipAddress: string;
  deviceId: string;
  lastSeenAt: string;
  loginAt: string;
  alertNote: string;
  previousIp: string;
  isOnline: boolean;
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
  logout(token: string): Promise<{ ok: boolean }>;
  fetchActiveSessions(token: string): Promise<{ ok: boolean; sessions: ActiveSessionRow[]; error?: string }>;
  kickStudentSession(targetUserId: string, token: string): Promise<{ ok: boolean; error?: string }>;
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
  fetchMySquad(token: string): Promise<{
    ok: boolean;
    squad: Squad | null;
    contributions: MemberContribution[];
    tradeOffers: TradeOffer[];
    memberNames: Record<string, string>;
    error?: string;
  }>;
  fetchAllSquads(token: string): Promise<{
    ok: boolean;
    squads: Squad[];
    contributions: MemberContribution[];
    tradeOffers: TradeOffer[];
    error?: string;
  }>;
  saveSquadsConfig(
    squads: Squad[],
    token: string,
  ): Promise<{ ok: boolean; savedCount: number; error?: string }>;
  submitSquadRelayAttack(
    payload: {
      squadId: string;
      subject: Subject;
      damageDealt: number;
      correctCount: number;
      answeredCount: number;
      cheerTag: string;
    },
    token: string,
  ): Promise<{
    ok: boolean;
    effectiveDamage?: number;
    hitDailyCap?: boolean;
    shieldBrokenNow?: boolean;
    bossDefeatedNow?: boolean;
    squad?: Squad;
    error?: string;
  }>;
  claimSquadBossReward(
    squadId: string,
    token: string,
  ): Promise<{
    ok: boolean;
    rewardCoins?: number;
    rewardExp?: number;
    tacticalItemId?: string;
    tacticalItemName?: string;
    progress?: PlayerProgress;
    squad?: Squad;
    error?: string;
  }>;
  advanceSquadBoss(
    squadId: string,
    token: string,
  ): Promise<{ ok: boolean; squad?: Squad; error?: string }>;
  createTradeOffer(
    payload: {
      squadId: string;
      offerKind: TradeOfferKind;
      offeredItemId: string;
      offeredRarity?: string;
      requestedMode: TradeRequestMode;
      requestedItemId?: string;
    },
    token: string,
  ): Promise<{ ok: boolean; offer?: TradeOffer; progress?: PlayerProgress; error?: string }>;
  acceptTradeOffer(
    payload: { offerId: string; counterItemId?: string },
    token: string,
  ): Promise<{ ok: boolean; progress?: PlayerProgress; error?: string }>;
  cancelTradeOffer(
    offerId: string,
    token: string,
  ): Promise<{ ok: boolean; progress?: PlayerProgress; error?: string }>;
  flushPendingQueue(): Promise<void>;
}
