import { describe, expect, it } from 'vitest';
import { createDefaultProgress } from '@core/types';
import {
  adoptPet,
  buyOrEquipPetCosmetic,
  feedPet,
  getActivePetBonus,
} from './petEngine';

describe('pet/logic/petEngine', () => {
  it('adopts a pet, feeds it to level up, and increases combat bonus', () => {
    const base = createDefaultProgress('stu-pet-1');
    base.coins = 500;

    const adopted = adoptPet(base, 'pet_shiba', 'coins');
    expect(adopted.ok).toBe(true);
    const p1 = adopted.nextProgress!;
    expect(p1.pets).toHaveLength(1);
    expect(p1.pets[0].isActive).toBe(true);
    const b1 = getActivePetBonus(p1);
    expect(b1.atk).toBeGreaterThan(0);

    const fed = feedPet(p1, p1.pets[0].petId, 'food_star_treat');
    expect(fed.ok).toBe(true);
    expect(fed.leveledUp).toBe(true);
    const p2 = fed.nextProgress!;
    expect(p2.pets[0].level).toBe(2);
    expect(getActivePetBonus(p2).atk).toBeGreaterThan(b1.atk);
  });

  it('buys and equips pet outfit & accessory and cleanly unequips on second toggle', () => {
    const base = createDefaultProgress('stu-pet-2');
    base.coins = 600;
    const p1 = adoptPet(base, 'pet_shiba', 'coins').nextProgress!;
    const petId = p1.pets[0].petId;
    const before = getActivePetBonus(p1);

    const dressed = buyOrEquipPetCosmetic(p1, petId, 'pet_outfit_scarf');
    expect(dressed.ok).toBe(true);
    expect(dressed.purchased).toBe(true);
    const p2 = dressed.nextProgress!;
    expect(getActivePetBonus(p2).atk).toBeGreaterThan(before.atk);

    // Toggling again unequips without charging coins again
    const undressed = buyOrEquipPetCosmetic(p2, petId, 'pet_outfit_scarf');
    expect(undressed.ok).toBe(true);
    expect(undressed.purchased).toBe(false);
    expect(undressed.nextProgress!.coins).toBe(p2.coins);
    expect(getActivePetBonus(undressed.nextProgress!)).toEqual(before);
  });
});
