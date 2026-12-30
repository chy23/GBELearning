import { eventBus } from '../event-bus';
import { repository } from '../repository';
import type { PlayerProgress, SyncStatus, UserProfile } from '../types';

import { getChannelStorageSuffix } from '../channelStorage';

const CHANNEL_SUFFIX = getChannelStorageSuffix();
export const TEACHER_PREVIEW_STORAGE_KEY = `gbe_teacher_preview_v1${CHANNEL_SUFFIX}`;

export interface SessionState {
  user: UserProfile | null;
  token: string | null;
  progress: PlayerProgress | null;
  needsIdentityConfirm: boolean;
  isTeacherPreview: boolean;
  syncStatus: SyncStatus;
  syncMessage: string;
}

type Subscriber = (state: SessionState) => void;

class AppStore {
  private state: SessionState = {
    user: null,
    token: null,
    progress: null,
    needsIdentityConfirm: false,
    isTeacherPreview: false,
    syncStatus: 'idle',
    syncMessage: '',
  };

  private subscribers = new Set<Subscriber>();

  constructor() {
    eventBus.on('sync:status_changed', ({ status, message }) => {
      this.patch({ syncStatus: status, syncMessage: message ?? '' });
    });

    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        if (!this.state.isTeacherPreview) {
          void repository.flushPendingQueue();
        }
      });
    }
  }

  getState(): SessionState {
    return this.state;
  }

  subscribe(listener: Subscriber): () => void {
    this.subscribers.add(listener);
    return () => {
      this.subscribers.delete(listener);
    };
  }

  private patch(partial: Partial<SessionState>): void {
    this.state = { ...this.state, ...partial };
    for (const sub of this.subscribers) {
      sub(this.state);
    }
  }

  setSession(
    user: UserProfile,
    token: string,
    progress: PlayerProgress,
    options?: { needsIdentityConfirm?: boolean },
  ): void {
    this.patch({
      user,
      token,
      progress,
      needsIdentityConfirm: Boolean(options?.needsIdentityConfirm),
      isTeacherPreview: false,
      syncStatus: 'synced',
      syncMessage: '已載入進度',
    });
    eventBus.emit('auth:logged_in', { user, progress });
  }

  setPreviewSession(user: UserProfile, progress: PlayerProgress): void {
    this.patch({
      user,
      token: 'teacher-preview',
      progress,
      needsIdentityConfirm: false,
      isTeacherPreview: true,
      syncStatus: 'synced',
      syncMessage: '教師模擬檢視模式（不寫入雲端）',
    });
  }

  confirmIdentity(): void {
    this.patch({ needsIdentityConfirm: false });
  }

  logout(): void {
    const prevToken = this.state.token;
    const wasPreview = this.state.isTeacherPreview;
    if (prevToken && !wasPreview) {
      void repository.logout(prevToken);
    }
    try {
      sessionStorage.removeItem('gbe_teacher_slip_draft_v1');
      // 清除公用電腦殘留之離線佇列（含舊 Session Token，依正式版／Beta 頻道各自隔離）
      localStorage.removeItem(`gbe_pending_progress_v1${CHANNEL_SUFFIX}`);
      localStorage.removeItem(`gbe_pending_logs_v1${CHANNEL_SUFFIX}`);
    } catch {
      // ignore storage errors
    }
    this.patch({
      user: null,
      token: null,
      progress: null,
      needsIdentityConfirm: false,
      isTeacherPreview: false,
      syncStatus: 'idle',
      syncMessage: '',
    });
    eventBus.emit('auth:logged_out', undefined);
  }

  async updateProgress(updater: (prev: PlayerProgress) => PlayerProgress, reason: string): Promise<void> {
    if (!this.state.progress || !this.state.token) return;
    const next = updater(this.state.progress);
    this.patch({ progress: next });
    eventBus.emit('progress:updated', { progress: next, reason });
    if (this.state.isTeacherPreview) {
      return;
    }
    await repository.saveProgress(next, this.state.token);
  }

  /**
   * 在不登出的狀態下，重新從雲端（或本機資料庫）抓取最新學生進度。
   */
  async refreshProgress(): Promise<boolean> {
    if (!this.state.user || !this.state.token) return false;
    if (this.state.isTeacherPreview) {
      this.patch({ syncStatus: 'synced', syncMessage: '教師模擬檢視模式（不寫入雲端）' });
      return true;
    }
    this.patch({ syncStatus: 'syncing', syncMessage: '正在重新整理雲端資料…' });
    try {
      await repository.flushPendingQueue();
      const latest = await repository.loadProgress(this.state.user.userId, this.state.token);
      this.patch({
        progress: latest,
        syncStatus: 'synced',
        syncMessage: '已重新整理最新資料',
      });
      eventBus.emit('progress:updated', { progress: latest, reason: 'manual_refresh' });
      return true;
    } catch {
      this.patch({ syncStatus: 'error', syncMessage: '重新整理失敗，請檢查網路連線' });
      return false;
    }
  }
}

export const appStore = new AppStore();
