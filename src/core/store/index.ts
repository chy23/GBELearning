import { eventBus } from '../event-bus';
import { repository } from '../repository';
import type { PlayerProgress, SyncStatus, UserProfile } from '../types';

export interface SessionState {
  user: UserProfile | null;
  token: string | null;
  progress: PlayerProgress | null;
  syncStatus: SyncStatus;
  syncMessage: string;
}

type Subscriber = (state: SessionState) => void;

class AppStore {
  private state: SessionState = {
    user: null,
    token: null,
    progress: null,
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
        void repository.flushPendingQueue();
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

  setSession(user: UserProfile, token: string, progress: PlayerProgress): void {
    this.patch({ user, token, progress, syncStatus: 'synced', syncMessage: '已載入進度' });
    eventBus.emit('auth:logged_in', { user, progress });
  }

  logout(): void {
    this.patch({ user: null, token: null, progress: null, syncStatus: 'idle', syncMessage: '' });
    eventBus.emit('auth:logged_out', undefined);
  }

  async updateProgress(updater: (prev: PlayerProgress) => PlayerProgress, reason: string): Promise<void> {
    if (!this.state.progress || !this.state.token) return;
    const next = updater(this.state.progress);
    this.patch({ progress: next });
    eventBus.emit('progress:updated', { progress: next, reason });
    await repository.saveProgress(next, this.state.token);
  }
}

export const appStore = new AppStore();
