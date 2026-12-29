export type GearSlot = 'weapon' | 'armor' | 'outfit' | 'accessory';
export type ItemRarity = 'starter' | 'common' | 'rare' | 'epic' | 'legendary';

export interface GearItem {
  id: string;
  slot: GearSlot;
  name: string;
  rarity: ItemRarity;
  price: number;
  atk: number;
  def: number;
  luck: number;
  hp: number;
  description: string;
  /** 若為衣服，對應 AvatarConfig.outfitId；若為武器/飾品，對應 SVG 視覺樣式 */
  visualId?: string;
}

export const STARTER_ITEM_IDS = [
  'starter_wand',
  'starter_cloth',
  'adventurer_cape',
  'starter_clover',
] as const;

export const EQUIPMENT_CATALOG: GearItem[] = [
  // ==================== 武器 (Weapon) ====================
  {
    id: 'starter_wand',
    slot: 'weapon',
    name: '新手木法杖',
    rarity: 'starter',
    price: 0,
    atk: 5,
    def: 0,
    luck: 1,
    hp: 0,
    visualId: 'star_wand',
    description: '冒險學院發放的入門法杖，輕巧好上手。',
  },
  {
    id: 'ink_brush',
    slot: 'weapon',
    name: '神筆文墨杖',
    rarity: 'common',
    price: 120,
    atk: 12,
    def: 2,
    luck: 4,
    hp: 0,
    visualId: 'ink_brush',
    description: '凝聚國語文墨之力的毛筆法杖，揮毫就能釋放靈力！',
  },
  {
    id: 'geo_staff',
    slot: 'weapon',
    name: '幾何水晶杖',
    rarity: 'rare',
    price: 220,
    atk: 20,
    def: 4,
    luck: 6,
    hp: 10,
    visualId: 'geo_staff',
    description: '鑲嵌幾何棱鏡的水晶法杖，大幅提升攻擊與精準度。',
  },
  {
    id: 'star_wand',
    slot: 'weapon',
    name: '星光魔導杖',
    rarity: 'epic',
    price: 360,
    atk: 28,
    def: 6,
    luck: 12,
    hp: 15,
    visualId: 'star_wand',
    description: '蘊含星辰魔力的魔導杖，帶來高額攻擊與幸運掉寶加成！',
  },
  {
    id: 'hero_sword',
    slot: 'weapon',
    name: '傳說勇者聖劍',
    rarity: 'legendary',
    price: 550,
    atk: 40,
    def: 10,
    luck: 15,
    hp: 25,
    visualId: 'hero_sword',
    description: '只有頂尖學霸勇者才能駕馭的聖劍，斬破高層魔物！',
  },

  // ==================== 防具 (Armor) ====================
  {
    id: 'starter_cloth',
    slot: 'armor',
    name: '新手布甲',
    rarity: 'starter',
    price: 0,
    atk: 0,
    def: 5,
    luck: 0,
    hp: 10,
    description: '輕便的入門布甲，提供基礎防護。',
  },
  {
    id: 'leather_vest',
    slot: 'armor',
    name: '探險皮胸甲',
    rarity: 'common',
    price: 110,
    atk: 2,
    def: 12,
    luck: 2,
    hp: 20,
    description: '結實耐用的冒險者皮甲，答錯時大幅減少傷害。',
  },
  {
    id: 'mithril_mail',
    slot: 'armor',
    name: '秘銀星紋甲',
    rarity: 'rare',
    price: 240,
    atk: 4,
    def: 22,
    luck: 5,
    hp: 35,
    description: '輕盈卻極為堅固的秘銀鎖甲，兼顧防禦與體力上限。',
  },
  {
    id: 'dragon_plate',
    slot: 'armor',
    name: '時光龍鱗戰甲',
    rarity: 'epic',
    price: 420,
    atk: 8,
    def: 34,
    luck: 8,
    hp: 55,
    description: '以時光龍鱗鍛造的史詩戰甲，挑戰高層必備防禦神裝！',
  },

  // ==================== 衣服 (Outfit) ====================
  {
    id: 'adventurer_cape',
    slot: 'outfit',
    name: '勇者新手披風裝',
    rarity: 'starter',
    price: 0,
    atk: 1,
    def: 2,
    luck: 2,
    hp: 5,
    visualId: 'adventurer_cape',
    description: '每位冒險島新生都有的經典披風服裝。',
  },
  {
    id: 'festival_haori',
    slot: 'outfit',
    name: '學院羽織禮服',
    rarity: 'common',
    price: 130,
    atk: 5,
    def: 8,
    luck: 6,
    hp: 15,
    visualId: 'festival_haori',
    description: '典雅俐落的學院羽織，穿上後氣質與防禦力雙雙提升。',
  },
  {
    id: 'cyber_jacket',
    slot: 'outfit',
    name: '未來探險夾克',
    rarity: 'rare',
    price: 250,
    atk: 10,
    def: 14,
    luck: 10,
    hp: 25,
    visualId: 'cyber_jacket',
    description: '內建能量護盾纖維的帥氣夾克，攻守兼備！',
  },
  {
    id: 'magic_robe',
    slot: 'outfit',
    name: '星辰大魔導袍',
    rarity: 'epic',
    price: 400,
    atk: 16,
    def: 18,
    luck: 16,
    hp: 35,
    visualId: 'magic_robe',
    description: '繡滿星辰符文的魔導長袍，大幅提升魔攻與尋寶運氣！',
  },

  // ==================== 飾品 (Accessory) ====================
  {
    id: 'starter_clover',
    slot: 'accessory',
    name: '新手幸運草別針',
    rarity: 'starter',
    price: 0,
    atk: 0,
    def: 1,
    luck: 4,
    hp: 0,
    visualId: 'none',
    description: '帶來一點點好運的入門飾品。',
  },
  {
    id: 'glasses',
    slot: 'accessory',
    name: '學院智慧圓眼鏡',
    rarity: 'common',
    price: 100,
    atk: 6,
    def: 4,
    luck: 8,
    hp: 5,
    visualId: 'glasses',
    description: '戴上後思緒更清晰，提升攻擊與答題尋寶運氣！',
  },
  {
    id: 'goggles',
    slot: 'accessory',
    name: '探險家護目鏡',
    rarity: 'rare',
    price: 200,
    atk: 9,
    def: 8,
    luck: 14,
    hp: 10,
    visualId: 'goggles',
    description: '能看穿隱藏寶箱位置的專業護目鏡，幸運值大幅上升！',
  },
  {
    id: 'cat_ears',
    slot: 'accessory',
    name: '俏皮幸運貓耳箍',
    rarity: 'epic',
    price: 320,
    atk: 12,
    def: 10,
    luck: 22,
    hp: 15,
    visualId: 'cat_ears',
    description: '超人氣招財貓耳飾品，幸運掉寶率直接飆升！',
  },
  {
    id: 'halo',
    slot: 'accessory',
    name: '星辰祝福光環',
    rarity: 'legendary',
    price: 520,
    atk: 18,
    def: 16,
    luck: 30,
    hp: 30,
    visualId: 'halo',
    description: '傳說級祝福光環，全屬性全面強化、掉寶機率大爆發！',
  },
];

export const EQUIPMENT_BY_ID: Record<string, GearItem> = Object.fromEntries(
  EQUIPMENT_CATALOG.map((item) => [item.id, item]),
);

export function getGearBySlot(slot: GearSlot): GearItem[] {
  return EQUIPMENT_CATALOG.filter((item) => item.slot === slot);
}

export function getRarityLabel(rarity: ItemRarity): string {
  switch (rarity) {
    case 'starter':
      return '新手';
    case 'common':
      return '精良';
    case 'rare':
      return '稀有';
    case 'epic':
      return '史詩';
    case 'legendary':
      return '傳說';
  }
}

export function getSlotLabel(slot: GearSlot): string {
  switch (slot) {
    case 'weapon':
      return '武器';
    case 'armor':
      return '防具';
    case 'outfit':
      return '衣服';
    case 'accessory':
      return '飾品';
  }
}
