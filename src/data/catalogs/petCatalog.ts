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
    id: 'pet_calico',
    name: '墨點三花貓',
    rarity: 'common',
    description: '踩著輕盈步伐的書院三花貓，擅長在答題時帶來好心情與靈巧攻勢。',
    skillName: '貓掌拍拍',
    skillDesc: '均衡提升攻擊與幸運，陪伴新手輕鬆起步。',
    coinPrice: 130,
    badgePrice: 2,
    baseAtk: 7,
    baseDef: 4,
    baseLuck: 6,
    baseHp: 18,
    primaryColor: '#FB923C',
    secondaryColor: '#FFF7ED',
    accentColor: '#1E293B',
  },
  {
    id: 'pet_hamster',
    name: '葵花倉鼠球',
    rarity: 'common',
    description: '雙頰塞滿星光瓜子的圓滾滾倉鼠，最擅長保護主人多撐幾回合！',
    skillName: '圓球護盾',
    skillDesc: '提供充沛的最大血量與防禦加成，減少反噬壓力。',
    coinPrice: 140,
    badgePrice: 2,
    baseAtk: 5,
    baseDef: 6,
    baseLuck: 5,
    baseHp: 28,
    primaryColor: '#EAB308',
    secondaryColor: '#FEF9C3',
    accentColor: '#A16207',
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
    id: 'pet_penguin',
    name: '算盤小企鵝',
    rarity: 'uncommon',
    description: '隨身帶著迷你算盤的冰原企鵝，防禦力與血量都非常可靠！',
    skillName: '冰晶壁壘',
    skillDesc: '強化防禦與血量，對抗高層魔物反擊特別有效。',
    coinPrice: 270,
    badgePrice: 4,
    baseAtk: 7,
    baseDef: 12,
    baseLuck: 5,
    baseHp: 40,
    primaryColor: '#0284C7',
    secondaryColor: '#E0F2FE',
    accentColor: '#F59E0B',
  },
  {
    id: 'pet_rabbit',
    name: '雲朵垂耳兔',
    rarity: 'uncommon',
    description: '耳朵軟綿綿如雲朵的幸運小兔，總能嗅出隱藏在關卡裡的寶藏！',
    skillName: '幸運跳躍',
    skillDesc: '精良級高幸運特化夥伴，提升掉寶率與攻擊力。',
    coinPrice: 280,
    badgePrice: 4,
    baseAtk: 9,
    baseDef: 7,
    baseLuck: 11,
    baseHp: 28,
    primaryColor: '#F472B6',
    secondaryColor: '#FDF2F8',
    accentColor: '#BE185D',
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
    id: 'pet_redpanda',
    name: '楓葉小熊貓',
    rarity: 'rare',
    description: '抱著真理楓葉書籤的俏皮小熊貓，攻擊與幸運表現都很亮眼！',
    skillName: '楓葉旋風',
    skillDesc: '高攻擊搭配優良幸運值，快速擊敗知識魔物。',
    coinPrice: 520,
    badgePrice: 6,
    baseAtk: 15,
    baseDef: 9,
    baseLuck: 11,
    baseHp: 38,
    primaryColor: '#EA580C',
    secondaryColor: '#FEF3C7',
    accentColor: '#7C2D12',
  },
  {
    id: 'pet_otter',
    name: '溪流海獺師',
    rarity: 'rare',
    description: '肚皮上放著發光鵝卵石的聰明海獺，擅長用溫柔水幕守護隊友。',
    skillName: '清流護體',
    skillDesc: '防禦與血量雙高，最適合挑戰中階與進階長關卡。',
    coinPrice: 540,
    badgePrice: 6,
    baseAtk: 11,
    baseDef: 15,
    baseLuck: 9,
    baseHp: 54,
    primaryColor: '#0EA5E9',
    secondaryColor: '#E0F2FE',
    accentColor: '#78350F',
  },
  {
    id: 'pet_hedgehog',
    name: '星刺小刺蝟',
    rarity: 'rare',
    description: '背上閃耀金色星芒的小刺蝟，攻守兼備讓魔物不敢輕舉妄動！',
    skillName: '星刺反震',
    skillDesc: '高攻擊＋高防禦組合，穩定輸出又耐打。',
    coinPrice: 560,
    badgePrice: 7,
    baseAtk: 16,
    baseDef: 13,
    baseLuck: 8,
    baseHp: 40,
    primaryColor: '#A16207',
    secondaryColor: '#FEF9C3',
    accentColor: '#F59E0B',
  },
  {
    id: 'pet_alpaca',
    name: '彩虹小羊駝',
    rarity: 'rare',
    description: '毛色泛著夢幻彩虹光澤的軟萌羊駝，全屬性均衡且超會招財！',
    skillName: '彩虹祝福',
    skillDesc: '全屬性優秀加上高幸運值，刷寶與闖關都好用。',
    coinPrice: 600,
    badgePrice: 7,
    baseAtk: 13,
    baseDef: 11,
    baseLuck: 15,
    baseHp: 46,
    primaryColor: '#C084FC',
    secondaryColor: '#FAF5FF',
    accentColor: '#EC4899',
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

/** 會飛天的空中系寵物（貓頭鷹、雲龍、鳳凰） */
export const FLYING_PET_IDS = new Set<string>(['pet_owl', 'pet_dragon', 'pet_phoenix']);

export function isFlyingPet(speciesId?: string | null): boolean {
  return Boolean(speciesId && FLYING_PET_IDS.has(speciesId));
}
