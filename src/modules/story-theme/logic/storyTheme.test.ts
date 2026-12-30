import { describe, expect, it } from 'vitest';
import {
  ALL_STORY_SWITCHED_MODULES,
  DEFAULT_STORY_CONFIG,
  STORY_PACKS,
  getStoryPackById,
  parseStoryConfig,
  resolveStoryName,
  resolveStorySwitchPlan,
} from './storyCatalog';
import { STORY_WORLDS_DATA, getStoryWorldRuntime } from './storyWorldsData';

describe('story-theme/logic/storyCatalog', () => {
  it('registers all 7 complete story worlds covering all 9 switched modules', () => {
    expect(STORY_PACKS.map((p) => p.id)).toEqual([
      'learning_realm',
      'job_life_island',
      'rhythm_planet',
      'knowledge_monopoly',
      'cyber_debugger',
      'galactic_chef',
      'mystery_detective',
    ]);
    for (const pack of STORY_PACKS) {
      expect(pack.switchedModules).toHaveLength(ALL_STORY_SWITCHED_MODULES.length);
      expect(STORY_WORLDS_DATA[pack.id]).toBeDefined();
      expect(getStoryWorldRuntime(pack.id).chapters).toHaveLength(4);
    }
    expect(getStoryPackById('learning_realm').name).toContain('霧影秘境');
    expect(getStoryWorldRuntime('job_life_island').npc.name).toBe('阿凱店長');
    expect(getStoryWorldRuntime('rhythm_planet').npc.name).toBe('嘟嘟');
    expect(getStoryWorldRuntime('knowledge_monopoly').npc.name).toBe('金幣先生');
    expect(getStoryWorldRuntime('cyber_debugger').npc.name).toBe('Bit 小幫手');
    expect(getStoryWorldRuntime('galactic_chef').npc.name).toBe('阿勺師');
    expect(getStoryWorldRuntime('mystery_detective').npc.name).toBe('夏洛克柯基');
  });

  it('keeps activeProfileId when continuing records and isolates profile when starting fresh', () => {
    const continued = resolveStorySwitchPlan(DEFAULT_STORY_CONFIG, 'job_life_island', true);
    expect(continued.activeStoryId).toBe('job_life_island');
    expect(continued.activeProfileId).toBe('default');
    expect(continued.continueProgress).toBe(true);

    const freshJob = resolveStorySwitchPlan(DEFAULT_STORY_CONFIG, 'job_life_island', false);
    expect(freshJob.activeStoryId).toBe('job_life_island');
    expect(freshJob.activeProfileId).toBe('job_life_island');
    expect(freshJob.continueProgress).toBe(false);

    const restoreDefault = resolveStorySwitchPlan(freshJob, 'learning_realm', false);
    expect(restoreDefault.activeStoryId).toBe('learning_realm');
    expect(restoreDefault.activeProfileId).toBe('default');
    expect(restoreDefault.continueProgress).toBe(false);
  });

  it('parses story config safely and resolves fallback names', () => {
    const parsed = parseStoryConfig(
      JSON.stringify({ activeStoryId: 'rhythm_planet', activeProfileId: 'rhythm_planet', continueProgress: false }),
    );
    expect(parsed.activeStoryId).toBe('rhythm_planet');
    expect(parsed.activeProfileId).toBe('rhythm_planet');
    expect(parsed.continueProgress).toBe(false);
    expect(parseStoryConfig('invalid-json').activeStoryId).toBe('learning_realm');
    expect(resolveStoryName('learning_realm', 'currency', '星光碎片')).toBe('星光碎片');
  });
});
