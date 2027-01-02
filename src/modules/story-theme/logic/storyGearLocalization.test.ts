import { describe, expect, it } from 'vitest';
import { EQUIPMENT_BY_ID } from '@data/catalogs/equipmentCatalog';
import {
  getStoryClassLabel,
  getStoryGearIconSvgDataUrl,
  getStorySlotLabel,
  localizeGearItem,
} from './storyGearLocalization';

describe('storyGearLocalization', () => {
  it('localizes rhythm_planet gear into instruments, microphones, DJ decks, and stage outfits', () => {
    expect(getStoryClassLabel('swordsman', 'rhythm_planet')).toBe('搖滾吉他手');
    expect(getStoryClassLabel('mage', 'rhythm_planet')).toBe('電音主唱');
    expect(getStorySlotLabel('weapon', 'rhythm_planet')).toBe('樂器＆麥克風');

    const sw = EQUIPMENT_BY_ID.sw_common_blade;
    const mg = EQUIPMENT_BY_ID.mg_common_wand;
    expect(localizeGearItem(sw, 'rhythm_planet').name).toContain('吉他');
    expect(localizeGearItem(mg, 'rhythm_planet').name).toContain('麥克風');
    expect(getStoryGearIconSvgDataUrl(sw, 'rhythm_planet')).toMatch(/^data:image\/svg\+xml;utf8,/);
  });

  it('localizes job_life_island gear into workplace tools and uniforms', () => {
    expect(getStoryClassLabel('swordsman', 'job_life_island')).toBe('門市店長');
    expect(getStoryClassLabel('mage', 'job_life_island')).toBe('精算會計師');
    expect(getStorySlotLabel('weapon', 'job_life_island')).toBe('職人工具');

    const sw = EQUIPMENT_BY_ID.sw_common_blade;
    const mg = EQUIPMENT_BY_ID.mg_common_wand;
    expect(localizeGearItem(sw, 'job_life_island').name).toContain('條碼掃描器');
    expect(localizeGearItem(mg, 'job_life_island').name).toContain('計算機');
    expect(getStoryGearIconSvgDataUrl(mg, 'job_life_island')).toMatch(/^data:image\/svg\+xml;utf8,/);
  });

  it('keeps learning_realm fantasy gear names and delegates icons to PNGs', () => {
    const sw = EQUIPMENT_BY_ID.sw_common_blade;
    expect(getStoryClassLabel('swordsman', 'learning_realm')).toBe('劍士');
    expect(localizeGearItem(sw, 'learning_realm').name).toBe(sw.name);
    expect(getStoryGearIconSvgDataUrl(sw, 'learning_realm')).toBeNull();
  });
});
