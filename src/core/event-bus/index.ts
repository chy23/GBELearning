import type { AnswerLog, PlayerProgress, Subject, SyncStatus, UserProfile } from '../types';
import type { WorldBossState } from '../repository/types';

export interface GameEventMap {
  'auth:logged_in': { user: UserProfile; progress: PlayerProgress };
  'auth:logged_out': void;
  'auth:session_expired': { message: string };
  'battle:won': { subject: Subject; coinsEarned: number; expEarned: number; badgeEarned: number };
  'battle:lost': { subject: Subject };
  'question:answered': { log: AnswerLog };
  'progress:updated': { progress: PlayerProgress; reason: string };
  'sync:status_changed': { status: SyncStatus; message?: string };
  'shop:item_purchased': { itemId: string; cost: number };
  'island:layout_saved': { comfortScore: number };
  'world_boss:updated': { boss: WorldBossState };
}

type EventHandler<T> = (payload: T) => void;

class TypedEventBus {
  private listeners = new Map<keyof GameEventMap, Set<EventHandler<unknown>>>();

  on<K extends keyof GameEventMap>(event: K, handler: EventHandler<GameEventMap[K]>): () => void {
    const existing = this.listeners.get(event) ?? new Set<EventHandler<unknown>>();
    existing.add(handler as EventHandler<unknown>);
    this.listeners.set(event, existing);

    return () => {
      existing.delete(handler as EventHandler<unknown>);
    };
  }

  emit<K extends keyof GameEventMap>(event: K, payload: GameEventMap[K]): void {
    const handlers = this.listeners.get(event);
    if (!handlers) return;
    for (const handler of handlers) {
      handler(payload);
    }
  }

  clear(): void {
    this.listeners.clear();
  }
}

export const eventBus = new TypedEventBus();
