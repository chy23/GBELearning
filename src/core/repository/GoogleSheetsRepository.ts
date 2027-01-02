import { eventBus } from '../event-bus';
import { createDefaultProgress, migrateProgress } from '../types';
import type { AnswerLog, PlayerProgress, Question, Subject } from '../types';
import type {
  MemberContribution,
  Squad,
  TradeOffer,
  TradeOfferKind,
  TradeRequestMode,
} from '@modules/coop-squad/logic/squadEngine';
import type {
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

import {
  fetchClientIpBestEffort,
  getOrCreateDeviceId,
} from '@modules/auth-account/logic/clientIdentity';

import { getChannelStorageSuffix } from '../channelStorage';

const CHANNEL_SUFFIX = getChannelStorageSuffix();
const PENDING_PROGRESS_KEY = `gbe_pending_progress_v1${CHANNEL_SUFFIX}`;
const PENDING_LOGS_KEY = `gbe_pending_logs_v1${CHANNEL_SUFFIX}`;

interface PendingSave {
  progress: PlayerProgress;
  token: string;
}

/**
 * 串接 Google Apps Script (gas/Code.gs) 的雲端儲存庫。
 * 內建「本機緩衝＋斷線自動補傳」機制，避免教室網路不穩造成學生資料遺失。
 */
export class GoogleSheetsRepository implements IRepository {
  readonly mode = 'google_sheets' as const;
  private readonly apiUrl: string;

  constructor(apiUrl: string) {
    this.apiUrl = apiUrl;
  }

  private async post<T>(action: string, payload: Record<string, unknown>, maxRetries = 2): Promise<T> {
    let lastError: unknown = null;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const response = await fetch(this.apiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action, ...payload }),
        });
        if (!response.ok) {
          if ((response.status === 429 || response.status >= 500) && attempt < maxRetries) {
            await new Promise((r) => setTimeout(r, 350 * (attempt + 1) + Math.random() * 400));
            continue;
          }
          throw new Error(`GAS API HTTP ${response.status}`);
        }
        const json = (await response.json()) as T & { ok?: boolean; code?: string; error?: string };
        if (json && json.ok === false && json.code === 'SESSION_EXPIRED') {
          eventBus.emit('auth:session_expired', {
            message: json.error ?? '登入憑證已失效或已被老師強制登出，請重新登入。',
          });
        }
        return json;
      } catch (err) {
        lastError = err;
        if (attempt < maxRetries) {
          await new Promise((r) => setTimeout(r, 350 * (attempt + 1) + Math.random() * 400));
          continue;
        }
      }
    }
    throw lastError instanceof Error ? lastError : new Error('GAS API 連線逾時，請稍後再試');
  }

  async login(credentials: AuthCredentials): Promise<AuthResult> {
    eventBus.emit('sync:status_changed', { status: 'syncing', message: '正在載入雲端存檔…' });
    try {
      const [clientIp, deviceId] = await Promise.all([
        fetchClientIpBestEffort(),
        Promise.resolve(getOrCreateDeviceId()),
      ]);
      const res = await this.post<AuthResult>('login', {
        username: credentials.username.trim(),
        password: credentials.password,
        clientIp,
        deviceId,
      });
      if (res.ok && res.progress && res.user) {
        res.progress = migrateProgress({ ...res.progress, userId: res.user.userId });
      }
      eventBus.emit('sync:status_changed', { status: res.ok ? 'synced' : 'error', message: res.error });
      return res;
    } catch (err) {
      eventBus.emit('sync:status_changed', { status: 'error', message: '無法連線至 Google 試算表' });
      return { ok: false, error: err instanceof Error ? err.message : '連線失敗' };
    }
  }

  async logout(token: string): Promise<{ ok: boolean }> {
    try {
      return await this.post<{ ok: boolean }>('logout', { token }, 0);
    } catch {
      return { ok: false };
    }
  }

  async fetchActiveSessions(token: string): Promise<{ ok: boolean; sessions: ActiveSessionRow[]; error?: string }> {
    try {
      return await this.post<{ ok: boolean; sessions: ActiveSessionRow[]; error?: string }>(
        'fetchActiveSessions',
        { token },
      );
    } catch (err) {
      return { ok: false, sessions: [], error: err instanceof Error ? err.message : '連線失敗' };
    }
  }

  async kickStudentSession(targetUserId: string, token: string): Promise<{ ok: boolean; error?: string }> {
    try {
      return await this.post<{ ok: boolean; error?: string }>('kickStudentSession', { targetUserId, token });
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : '連線失敗' };
    }
  }

  async register(payload: RegisterPayload): Promise<AuthResult> {
    eventBus.emit('sync:status_changed', { status: 'syncing', message: '正在建立學生帳號…' });
    try {
      const res = await this.post<AuthResult>('register', {
        username: payload.username.trim(),
        password: payload.password,
        displayName: payload.displayName.trim(),
        seatNo: payload.seatNo?.trim() ?? '',
      });
      eventBus.emit('sync:status_changed', { status: res.ok ? 'synced' : 'error', message: res.error });
      return res;
    } catch (err) {
      eventBus.emit('sync:status_changed', { status: 'error', message: '無法連線至 Google 試算表' });
      return { ok: false, error: err instanceof Error ? err.message : '連線失敗' };
    }
  }

  async loadProgress(userId: string, token: string): Promise<PlayerProgress> {
    const res = await this.post<{ ok: boolean; progress?: PlayerProgress }>('loadProgress', {
      userId,
      token,
    });
    return res.progress ? migrateProgress({ ...res.progress, userId }) : createDefaultProgress(userId);
  }

  async saveProgress(progress: PlayerProgress, token: string): Promise<{ ok: boolean; error?: string }> {
    const updated: PlayerProgress = { ...progress, updatedAt: new Date().toISOString() };
    localStorage.setItem(PENDING_PROGRESS_KEY, JSON.stringify({ progress: updated, token } satisfies PendingSave));
    eventBus.emit('sync:status_changed', { status: 'syncing', message: '自動儲存至試算表中…' });

    try {
      const res = await this.post<{ ok: boolean; error?: string }>('saveProgress', {
        progress: updated,
        token,
      });
      if (res.ok) {
        localStorage.removeItem(PENDING_PROGRESS_KEY);
        eventBus.emit('sync:status_changed', { status: 'synced', message: '已同步至 Google 試算表' });
      } else {
        eventBus.emit('sync:status_changed', { status: 'offline_queued', message: res.error ?? '待重試同步' });
      }
      return res;
    } catch {
      eventBus.emit('sync:status_changed', {
        status: 'offline_queued',
        message: '暫存於本機，恢復連線後自動補傳',
      });
      return { ok: false, error: 'offline_queued' };
    }
  }

  async fetchQuestions(subject: Subject, token?: string): Promise<Question[]> {
    const res = await this.post<{ ok: boolean; questions?: Question[] }>('fetchQuestions', {
      subject,
      token: token ?? '',
    });
    return res.questions ?? [];
  }

  async appendAnswerLogs(logs: AnswerLog[], token: string): Promise<{ ok: boolean }> {
    try {
      const res = await this.post<{ ok: boolean }>('appendAnswerLogs', { logs, token });
      if (res.ok) return res;
    } catch {
      // Queue for retry
    }
    const existingRaw = localStorage.getItem(PENDING_LOGS_KEY);
    const existing = existingRaw ? (JSON.parse(existingRaw) as { logs: AnswerLog[]; token: string }) : { logs: [], token };
    localStorage.setItem(PENDING_LOGS_KEY, JSON.stringify({ logs: [...existing.logs, ...logs], token }));
    return { ok: false };
  }

  async fetchClassSummary(token: string): Promise<ClassSummaryRow[]> {
    const res = await this.post<{ ok: boolean; rows?: ClassSummaryRow[] }>('fetchClassSummary', { token });
    return res.rows ?? [];
  }

  async fetchStudentSnapshot(targetUserId: string, token: string): Promise<StudentSnapshotResult> {
    try {
      const res = await this.post<StudentSnapshotResult>('fetchStudentSnapshot', { targetUserId, token });
      if (res.ok && res.progress && res.user) {
        res.progress = migrateProgress({ ...res.progress, userId: res.user.userId });
      }
      return res;
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : '無法連線至 Google 試算表' };
    }
  }

  async fetchPeerProfile(targetUserId: string, token: string): Promise<StudentSnapshotResult> {
    try {
      const res = await this.post<StudentSnapshotResult>('fetchPeerProfile', { targetUserId, token });
      if (res.ok && res.progress && res.user) {
        res.progress = migrateProgress({ ...res.progress, userId: res.user.userId });
      }
      return res;
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : '無法連線至 Google 試算表' };
    }
  }

  async refreshGasCore(token: string): Promise<{ ok: boolean; message?: string; error?: string }> {
    try {
      return await this.post<{ ok: boolean; message?: string; error?: string }>('refreshRemote', { token });
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : '無法連線至 Google 試算表' };
    }
  }

  async batchCreateStudents(students: StudentCreateInput[], token: string): Promise<BatchCreateResult> {
    try {
      return await this.post<BatchCreateResult>('batchCreateStudents', { students, token });
    } catch (err) {
      return {
        ok: false,
        createdCount: 0,
        skippedUsernames: [],
        error: err instanceof Error ? err.message : '無法連線至 Google 試算表',
      };
    }
  }

  async updateStudentPasswords(
    updates: Array<{ username: string; password?: string; displayName?: string; seatNo?: string }>,
    token: string,
  ): Promise<{ ok: boolean; updatedCount: number; error?: string }> {
    try {
      return await this.post<{ ok: boolean; updatedCount: number; error?: string }>(
        'updateStudentPasswords',
        { updates, token },
      );
    } catch (err) {
      return { ok: false, updatedCount: 0, error: err instanceof Error ? err.message : '連線失敗' };
    }
  }

  async deleteStudents(
    usernames: string[],
    token: string,
  ): Promise<{ ok: boolean; deletedCount: number; error?: string }> {
    try {
      return await this.post<{ ok: boolean; deletedCount: number; error?: string }>(
        'deleteStudents',
        { usernames, token },
      );
    } catch (err) {
      return { ok: false, deletedCount: 0, error: err instanceof Error ? err.message : '連線失敗' };
    }
  }

  async fetchStudentPasswords(
    token: string,
  ): Promise<{ ok: boolean; passwords: Record<string, string>; error?: string }> {
    try {
      return await this.post<{ ok: boolean; passwords: Record<string, string>; error?: string }>(
        'fetchStudentPasswords',
        { token },
      );
    } catch (err) {
      return { ok: false, passwords: {}, error: err instanceof Error ? err.message : '連線失敗' };
    }
  }

  async saveStudentPasswords(
    passwords: Record<string, string>,
    token: string,
  ): Promise<{ ok: boolean; error?: string }> {
    try {
      return await this.post<{ ok: boolean; error?: string }>('saveStudentPasswords', {
        passwords,
        token,
      });
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : '連線失敗' };
    }
  }

  async updateTeacherCredentials(
    newUsername: string,
    newPassword: string,
    token: string,
  ): Promise<{ ok: boolean; error?: string }> {
    try {
      return await this.post<{ ok: boolean; error?: string }>('updateTeacherCredentials', {
        newUsername: newUsername.trim(),
        newPassword: newPassword.trim(),
        token,
      });
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : '連線失敗' };
    }
  }

  async importQuestions(
    subject: Subject,
    questions: Question[],
    mode: 'append' | 'replace' | 'upsert',
    token: string,
  ): Promise<{ ok: boolean; importedCount: number; updatedCount?: number; error?: string }> {
    try {
      return await this.post<{ ok: boolean; importedCount: number; updatedCount?: number; error?: string }>('importQuestions', {
        subject,
        questions,
        mode,
        token,
      });
    } catch (err) {
      return { ok: false, importedCount: 0, error: err instanceof Error ? err.message : '連線失敗' };
    }
  }

  async batchTagQuestions(
    payload: {
      subject: Subject;
      publisher: string;
      gradeSemester: string;
      packName: string;
      onlyUntagged?: boolean;
    },
    token: string,
  ): Promise<{ ok: boolean; updatedCount: number; error?: string }> {
    try {
      return await this.post<{ ok: boolean; updatedCount: number; error?: string }>(
        'batchTagQuestions',
        { ...payload, token },
      );
    } catch (err) {
      return { ok: false, updatedCount: 0, error: err instanceof Error ? err.message : '連線失敗' };
    }
  }

  async deleteQuestionPack(
    subject: Subject,
    packName: string,
    token: string,
    unitName?: string,
  ): Promise<{ ok: boolean; deletedCount: number; error?: string }> {
    try {
      return await this.post<{ ok: boolean; deletedCount: number; error?: string }>(
        'deleteQuestionPack',
        { subject, packName, token, unitName: unitName || undefined },
      );
    } catch (err) {
      return { ok: false, deletedCount: 0, error: err instanceof Error ? err.message : '連線失敗' };
    }
  }

  async getQuestionBankStatus(token: string) {
    try {
      return await this.post<{
        ok: boolean;
        isExternal?: boolean;
        bankId?: string;
        bankName?: string;
        counts?: Record<Subject, number>;
        error?: string;
      }>('getQuestionBankStatus', { token });
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : '連線失敗' };
    }
  }

  async setQuestionBankSpreadsheet(sheetUrlOrId: string, token: string) {
    try {
      return await this.post<{
        ok: boolean;
        isExternal?: boolean;
        bankId?: string;
        bankName?: string;
        counts?: Record<Subject, number>;
        error?: string;
      }>('setQuestionBankSpreadsheet', { sheetUrlOrId, token });
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : '連線失敗' };
    }
  }

  async migrateLocalQuestionsToExternal(token: string) {
    try {
      return await this.post<{
        ok: boolean;
        bankName?: string;
        copiedCounts?: Record<Subject, number>;
        totalCopied?: number;
        counts?: Record<Subject, number>;
        error?: string;
      }>('migrateLocalQuestionsToExternal', { token });
    } catch (err) {
      return { ok: false, totalCopied: 0, error: err instanceof Error ? err.message : '連線失敗' };
    }
  }

  async getAppSettings(token: string): Promise<Record<string, string>> {
    try {
      const res = await this.post<{ ok: boolean; settings?: Record<string, string> }>('getAppSettings', { token });
      return res.settings ?? {};
    } catch {
      return {};
    }
  }

  async saveAppSettings(
    settings: Record<string, string>,
    token: string,
  ): Promise<{ ok: boolean; error?: string }> {
    try {
      return await this.post<{ ok: boolean; error?: string }>('saveAppSettings', { settings, token });
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : '連線失敗' };
    }
  }

  async fetchClassTruthTree(token: string): Promise<ClassTruthTreeStatus | null> {
    try {
      const res = await this.post<{ ok: boolean; truthTree?: ClassTruthTreeStatus }>('fetchClassTruthTree', { token });
      return res.ok && res.truthTree ? res.truthTree : null;
    } catch {
      return null;
    }
  }

  async fetchClassWrongStats(token: string): Promise<ClassWrongStatRow[]> {
    try {
      const res = await this.post<{ ok: boolean; rows?: ClassWrongStatRow[] }>('fetchClassWrongStats', { token });
      return res.ok && Array.isArray(res.rows) ? res.rows : [];
    } catch {
      return [];
    }
  }

  async fetchMySquad(token: string) {
    try {
      return await this.post<{
        ok: boolean;
        squad: Squad | null;
        contributions: MemberContribution[];
        tradeOffers: TradeOffer[];
        memberNames: Record<string, string>;
        error?: string;
      }>('fetchMySquad', { token });
    } catch (err) {
      return {
        ok: false,
        squad: null,
        contributions: [],
        tradeOffers: [],
        memberNames: {},
        error: err instanceof Error ? err.message : '連線失敗',
      };
    }
  }

  async fetchAllSquads(token: string) {
    try {
      return await this.post<{
        ok: boolean;
        squads: Squad[];
        contributions: MemberContribution[];
        tradeOffers: TradeOffer[];
        error?: string;
      }>('fetchAllSquads', { token });
    } catch (err) {
      return {
        ok: false,
        squads: [],
        contributions: [],
        tradeOffers: [],
        error: err instanceof Error ? err.message : '連線失敗',
      };
    }
  }

  async saveSquadsConfig(squads: Squad[], token: string) {
    try {
      return await this.post<{ ok: boolean; savedCount: number; error?: string }>('saveSquadsConfig', {
        squads,
        token,
      });
    } catch (err) {
      return { ok: false, savedCount: 0, error: err instanceof Error ? err.message : '連線失敗' };
    }
  }

  private makeRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  }

  async submitSquadRelayAttack(
    payload: {
      squadId: string;
      subject: Subject;
      damageDealt: number;
      correctCount: number;
      answeredCount: number;
      cheerTag: string;
    },
    token: string,
  ) {
    try {
      return await this.post<{
        ok: boolean;
        effectiveDamage?: number;
        hitDailyCap?: boolean;
        shieldBrokenNow?: boolean;
        bossDefeatedNow?: boolean;
        squad?: Squad;
        error?: string;
      }>('submitSquadRelayAttack', { ...payload, requestId: this.makeRequestId(), token });
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : '連線失敗' };
    }
  }

  async claimSquadBossReward(squadId: string, token: string) {
    try {
      return await this.post<{
        ok: boolean;
        rewardCoins?: number;
        rewardExp?: number;
        tacticalItemId?: string;
        tacticalItemName?: string;
        progress?: PlayerProgress;
        squad?: Squad;
        error?: string;
      }>('claimSquadBossReward', { squadId, requestId: this.makeRequestId(), token });
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : '連線失敗' };
    }
  }

  async advanceSquadBoss(squadId: string, token: string) {
    try {
      return await this.post<{ ok: boolean; squad?: Squad; error?: string }>('advanceSquadBoss', {
        squadId,
        token,
      });
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : '連線失敗' };
    }
  }

  async createTradeOffer(
    payload: {
      squadId: string;
      offerKind: TradeOfferKind;
      offeredItemId: string;
      offeredRarity?: string;
      requestedMode: TradeRequestMode;
      requestedItemId?: string;
    },
    token: string,
  ) {
    try {
      return await this.post<{ ok: boolean; offer?: TradeOffer; progress?: PlayerProgress; error?: string }>(
        'createTradeOffer',
        { ...payload, requestId: this.makeRequestId(), token },
      );
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : '連線失敗' };
    }
  }

  async acceptTradeOffer(payload: { offerId: string; counterItemId?: string }, token: string) {
    try {
      return await this.post<{ ok: boolean; progress?: PlayerProgress; error?: string }>('acceptTradeOffer', {
        ...payload,
        requestId: this.makeRequestId(),
        token,
      });
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : '連線失敗' };
    }
  }

  async cancelTradeOffer(offerId: string, token: string) {
    try {
      return await this.post<{ ok: boolean; progress?: PlayerProgress; error?: string }>('cancelTradeOffer', {
        offerId,
        token,
      });
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : '連線失敗' };
    }
  }

  async fetchHonorBoard(token: string): Promise<{ ok: boolean; board: HonorBoardData | null; error?: string }> {
    try {
      return await this.post<{ ok: boolean; board: HonorBoardData | null; error?: string }>('fetchHonorBoard', {
        token,
      });
    } catch (err) {
      return { ok: false, board: null, error: err instanceof Error ? err.message : '連線失敗' };
    }
  }

  async fetchWorldBoss(token: string): Promise<WorldBossFetchResult> {
    try {
      return await this.post<WorldBossFetchResult>('fetchWorldBoss', { token });
    } catch (err) {
      return { ok: false, isOpen: false, boss: null, error: err instanceof Error ? err.message : '連線失敗' };
    }
  }

  async submitWorldBossHit(payload: { subject: Subject; damageDealt: number }, token: string) {
    try {
      return await this.post<{
        ok: boolean;
        appliedDamage?: number;
        defeatedNow?: boolean;
        boss?: WorldBossState;
        error?: string;
      }>('submitWorldBossHit', { ...payload, requestId: this.makeRequestId(), token });
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : '連線失敗' };
    }
  }

  async claimWorldBossReward(token: string) {
    try {
      return await this.post<{
        ok: boolean;
        rewardCoins?: number;
        rewardExp?: number;
        tacticalNames?: string[];
        progress?: PlayerProgress;
        boss?: WorldBossState;
        error?: string;
      }>('claimWorldBossReward', { requestId: this.makeRequestId(), token });
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : '連線失敗' };
    }
  }

  async flushPendingQueue(): Promise<void> {
    const pendingRaw = localStorage.getItem(PENDING_PROGRESS_KEY);
    if (pendingRaw) {
      const pending = JSON.parse(pendingRaw) as PendingSave;
      await this.saveProgress(pending.progress, pending.token);
    }
    const logsRaw = localStorage.getItem(PENDING_LOGS_KEY);
    if (logsRaw) {
      const pendingLogs = JSON.parse(logsRaw) as { logs: AnswerLog[]; token: string };
      if (pendingLogs.logs.length > 0) {
        const res = await this.post<{ ok: boolean }>('appendAnswerLogs', {
          logs: pendingLogs.logs,
          token: pendingLogs.token,
        });
        if (res.ok) localStorage.removeItem(PENDING_LOGS_KEY);
      }
    }
  }
}
