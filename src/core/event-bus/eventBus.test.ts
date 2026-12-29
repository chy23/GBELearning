import { describe, expect, it, vi } from 'vitest';
import { eventBus } from './index';
import { createDefaultProgress, SAVE_SCHEMA_VERSION } from '../types';

describe('core/event-bus & core/types', () => {
  it('delivers typed events and supports unsubscribing', () => {
    const handler = vi.fn();
    const unsubscribe = eventBus.on('battle:won', handler);

    eventBus.emit('battle:won', {
      subject: 'math',
      coinsEarned: 50,
      expEarned: 30,
      badgeEarned: 1,
    });
    expect(handler).toHaveBeenCalledTimes(1);

    unsubscribe();
    eventBus.emit('battle:won', {
      subject: 'math',
      coinsEarned: 20,
      expEarned: 10,
      badgeEarned: 0,
    });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('creates default progress with current schema version', () => {
    const progress = createDefaultProgress('stu-01');
    expect(progress.schemaVersion).toBe(SAVE_SCHEMA_VERSION);
    expect(progress.coins).toBe(100);
    expect(progress.badges).toEqual({ mandarin: 0, math: 0, social: 0 });
  });
});
