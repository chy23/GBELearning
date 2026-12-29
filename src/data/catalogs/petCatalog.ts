import type { ItemRarity } from './equipmentCatalog';

export interface PetSpecies {
  id: string;
  name: string;
  rarity: ItemRarity;
  description: string;
  skillName: string;
  skillDesc: string;
  coinPrice: number | null;
  badgePrice: number | null;
  baseAtk: number;
  baseDef: number;
  baseLuck: number;
  baseHp: number;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
}

export interface PetCosmetic {
  id: string;
  slot: 'outfit' | 'accessory';
  name: string;
  rarity: ItemRarity;
  coinPrice: number;
  atk: number;
  def: number;
  luck: number;
  hp: number;
  color: string;
  description: string;
}

export interface PetFood {
  id: string;
  name: string;
  coinPrice: number;
  affectionGain: number;
  description: string;
}

export const PET_SPECIES: PetSpecies[] = [
  {
    id: 'pet_shiba',
    name: '星光柴犬',
    rarity: 'common',
    description: '活力滿滿的忠誠夥伴，最喜歡陪你一起闖關背單字與算數學！',
    skillName: '元氣汪汪',
    skillDesc: '出戰時提供穩定攻擊與幸運加成，每升 1 級全屬性成長。',
    coinPrice: 120,
    badgePrice: 2,
    baseAtk: 6,
    baseDef: 4,
    baseLuck: 5,
    baseHp: 20,
    primaryColor: '#F59E0B',
    secondaryColor: '#FEF3C7',
    accentColor: '#92400E',
  },
  {
    id: 'pet_owl',
    name: '文墨貓頭鷹',
    rarity: 'uncommon',
    description: '戴著知識羽冠的小學者，擅長守護主人的防禦與生命值。',
    skillName: '羽翼守護',
    skillDesc: '大幅提升防禦力與最大血量，讓回合戰鬥更穩健。',
    coinPrice: 260,
    badgePrice: 4,
    baseAtk: 8,
    baseDef: 10,
    baseLuck: 6,
    baseHp: 35,
    primaryColor: '#6366F1',
    secondaryColor: '#E0E7FF',
    accentColor: '#312E81',
  },
  {
    id: 'pet_fox',
    name: '炎尾小靈狐',
    rarity: 'rare',
    description: '尾巴閃耀著暖橘火光的靈巧小狐狸，能大幅提升攻擊與掉寶運。',
    skillName: '星火助威',
    skillDesc: '高攻擊與高幸運值加成，幫助刷出稀有以上裝備！',
    coinPrice: 480,
    badgePrice: 6,
    baseAtk: 14,
    baseDef: 7,
    baseLuck: 12,
    baseHp: 30,
    primaryColor: '#F97316',
    secondaryColor: '#FFEDD5',
    accentColor: '#DC2626',
  },
  {
    id: 'pet_slime',
    name: '幾何水晶史萊姆',
    rarity: 'rare',
    description: '透亮如星辰水晶的可愛史萊姆，能折射出雙倍幸運光芒。',
    skillName: '水晶祝福',
    skillDesc: '均衡提升血量、防禦與高幸運值。',
    coinPrice: 620,
    badgePrice: 7,
    baseAtk: 11,
    baseDef: 12,
    baseLuck: 14,
    baseHp: 48,
    primaryColor: '#06B6D4',
    secondaryColor: '#CFFAFE',
    accentColor: '#0E7490',
  },
  {
    id: 'pet_dragon',
    name: '翡翠雲龍寶寶',
    rarity: 'epic',
    description: '乘著雲霧誕生的小龍，擁有強大的戰力與滿滿的冒險幸運。',
    skillName: '雲龍吐息',
    skillDesc: '史詩級全能助戰，大幅拉高攻擊、血量與掉寶率。',
    coinPrice: null,
    badgePrice: 12,
    baseAtk: 22,
    baseDef: 16,
    baseLuck: 16,
    baseHp: 65,
    primaryColor: '#10B981',
    secondaryColor: '#D1FAE5',
    accentColor: '#F59E0B',
  },
  {
    id: 'pet_phoenix',
    name: '星辰鳳凰雛鳥',
    rarity: 'legendary',
    description: '傳說中浴星光而生的神鳥夥伴，能陪伴勇者征戰魔界深淵。',
    skillName: '鳳鳴覺醒',
    skillDesc: '傳說級頂級全屬性加成，魔界挑戰最強助手！',
    coinPrice: null,
    badgePrice: 20,
    baseAtk: 32,
    baseDef: 22,
    baseLuck: 24,
    baseHp: 90,
    primaryColor: '#EC4899',
    secondaryColor: '#FCE7F3',
    accentColor: '#FBBF24',
  },
];

export const PET_COSMETICS: PetCosmetic[] = [
  // 寵物服裝
  {
    id: 'pet_outfit_scarf',
    slot: 'outfit',
    name: '冒險紅領巾',
    rarity: 'common',
    coinPrice: 80,
    atk: 3,
    def: 2,
    luck: 2,
    hp: 10,
    color: '#EF4444',
    description: '經典可愛的紅色小領巾，讓寵物充滿精神！',
  },
  {
    id: 'pet_outfit_cape',
    slot: 'outfit',
    name: '星夜小斗篷',
    rarity: 'uncommon',
    coinPrice: 180,
    atk: 6,
    def: 5,
    luck: 4,
    hp: 18,
    color: '#4F46E5',
    description: '繡著星星圖案的深藍魔法斗篷。',
  },
  {
    id: 'pet_outfit_scholar',
    slot: 'outfit',
    name: '智慧學士小袍',
    rarity: 'rare',
    coinPrice: 320,
    atk: 9,
    def: 8,
    luck: 7,
    hp: 25,
    color: '#0D9488',
    description: '象徵博學多聞的典雅小袍，讓答題更有氣勢。',
  },
  {
    id: 'pet_outfit_knight',
    slot: 'outfit',
    name: '黃金騎士披風',
    rarity: 'epic',
    coinPrice: 520,
    atk: 14,
    def: 12,
    luck: 10,
    hp: 40,
    color: '#F59E0B',
    description: '閃耀金色光輝的迷你皇家披風。',
  },

  // 寵物配件
  {
    id: 'pet_acc_ribbon',
    slot: 'accessory',
    name: '粉彩蝴蝶結',
    rarity: 'common',
    coinPrice: 70,
    atk: 2,
    def: 2,
    luck: 4,
    hp: 8,
    color: '#EC4899',
    description: '綁在頭頂的超萌粉紅蝴蝶結。',
  },
  {
    id: 'pet_acc_glasses',
    slot: 'accessory',
    name: '學者圓眼鏡',
    rarity: 'uncommon',
    coinPrice: 160,
    atk: 5,
    def: 4,
    luck: 6,
    hp: 12,
    color: '#0284C7',
    description: '戴上去立刻看起來聰明一百倍！',
  },
  {
    id: 'pet_acc_crown',
    slot: 'accessory',
    name: '星星小皇冠',
    rarity: 'rare',
    coinPrice: 340,
    atk: 8,
    def: 7,
    luck: 10,
    hp: 24,
    color: '#FBBF24',
    description: '閃亮亮的小皇冠，最受歡迎的寵物飾品。',
  },
  {
    id: 'pet_acc_halo',
    slot: 'accessory',
    name: '彩虹天使光環',
    rarity: 'epic',
    coinPrice: 560,
    atk: 12,
    def: 10,
    luck: 15,
    hp: 36,
    color: '#A855F7',
    description: '散發幸運微光的夢幻天使光環。',
  },
];

export const PET_FOODS: PetFood[] = [
  {
    id: 'food_cookie',
    name: '蘋果小餅乾',
    coinPrice: 25,
    affectionGain: 25,
    description: '香甜可口，增加 25 點親密度。',
  },
  {
    id: 'food_star_treat',
    name: '星光能量魚乾',
    coinPrice: 60,
    affectionGain: 70,
    description: '營養滿分，一次增加 70 點親密度！',
  },
];

export const PET_SPECIES_BY_ID: Record<string, PetSpecies> = Object.fromEntries(
  PET_SPECIES.map((p) => [p.id, p]),
);

export const PET_COSMETIC_BY_ID: Record<string, PetCosmetic> = Object.fromEntries(
  PET_COSMETICS.map((c) => [c.id, c]),
);

export const PET_FOOD_BY_ID: Record<string, PetFood> = Object.fromEntries(
  PET_FOODS.map((f) => [f.id, f]),
);
