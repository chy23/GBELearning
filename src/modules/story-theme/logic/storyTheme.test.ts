import { describe, expect, it } from 'vitest';
import {
  ALL_STORY_SWITCHED_MODULES,
  DEFAULT_STORY_CONFIG,
  getStoryPackById,
  parseStoryConfig,
  resolveStoryName,
  resolveStorySwitchPlan,
} from './storyCatalog';

describe('story-theme/logic/storyCatalog', () => {
  it('registers learning_realm as the sole default active story covering all 9 modules', () => {
    const pack = getStoryPackById('learning_realm');
    expect(pack.id).toBe('learning_realm');
    expect(pack.name).toContain('霧影秘境');
    expect(pack.switchedModules).toHaveLength(ALL_STORY_SWITCHED_MODULES.length);
    expect(pack.switchedModules).toHaveLength(9);
  });

  it('keeps activeProfileId when continuing records and isolates profile when starting fresh', () => {
    const continued = resolveStorySwitchPlan(DEFAULT_STORY_CONFIG, 'future_space', true);
    // unknown id safely falls back to learning_realm while keeping profile slot
    expect(continued.activeProfileId).toBe('default');
    expect(continued.continueProgress).toBe(true);

    const customCurrent = {
      activeStoryId: 'learning_realm',
      activeProfileId: 'custom_slot',
      continueProgress: false,
    };
    const keepCustom = resolveStorySwitchPlan(customCurrent, 'learning_realm', true);
    expect(keepCustom.activeProfileId).toBe('custom_slot');

    const restoreDefault = resolveStorySwitchPlan(customCurrent, 'learning_realm', false);
    expect(restoreDefault.activeProfileId).toBe('default');
    expect(restoreDefault.continueProgress).toBe(false);
  });

  it('parses story config safely and resolves fallback names', () => {
    const parsed = parseStoryConfig(JSON.stringify({ activeStoryId: 'learning_realm', activeProfileId: 'slot_b', continueProgress: false }));
    expect(parsed.activeProfileId).toBe('slot_b');
    expect(parsed.continueProgress).toBe(false);
    expect(parseStoryConfig('invalid-json').activeStoryId).toBe('learning_realm');
    expect(resolveStoryName('learning_realm', 'currency', '星光碎片')).toBe('星光碎片');
  });
});
