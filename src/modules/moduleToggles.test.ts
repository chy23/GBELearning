import { describe, expect, it } from 'vitest';
import {
  DEFAULT_MODULE_TOGGLES,
  getSubFeaturesForModule,
  isSubFeatureEnabled,
  parseModuleToggles,
} from './index';

describe('modules/moduleToggles (fine-grained sub-feature controls)', () => {
  it('defaults all pet sub-features to enabled for backward compatibility', () => {
    const parsed = parseModuleToggles(JSON.stringify({ pet: true }));
    expect(isSubFeatureEnabled(parsed, 'pet.adopt')).toBe(true);
    expect(isSubFeatureEnabled(parsed, 'pet.playground')).toBe(true);
    expect(isSubFeatureEnabled(parsed, 'pet.cinema')).toBe(true);
    expect(isSubFeatureEnabled(parsed, 'pet.cosmetics')).toBe(true);
  });

  it('disables individual sub-features independently while keeping sibling features on', () => {
    const parsed = parseModuleToggles(
      JSON.stringify({ pet: true, 'pet.cinema': false, 'pet.playground': false }),
    );
    expect(isSubFeatureEnabled(parsed, 'pet.adopt')).toBe(true);
    expect(isSubFeatureEnabled(parsed, 'pet.cosmetics')).toBe(true);
    expect(isSubFeatureEnabled(parsed, 'pet.cinema')).toBe(false);
    expect(isSubFeatureEnabled(parsed, 'pet.playground')).toBe(false);
  });

  it('automatically disables all child sub-features when parent module is turned off', () => {
    const toggles = { ...DEFAULT_MODULE_TOGGLES, pet: false };
    for (const sf of getSubFeaturesForModule('pet')) {
      expect(isSubFeatureEnabled(toggles, sf.id)).toBe(false);
    }
  });
});
