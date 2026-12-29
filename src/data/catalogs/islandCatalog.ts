import type { ItemRarity } from './equipmentCatalog';

export interface IslandTheme {
  id: string;
  assetId: string;
  name: string;
  rarity: ItemRarity;
  coinPrice: number;
  groundClass: string;
  skyClass: string;
  description: string;
}

export interface IslandFurniture {
  id: string;
  name: string;
  category: '建築' | '自然' | '生活' | '奇觀';
  rarity: ItemRarity;
  coinPrice: number;
  comfort: number;
  color: string;
  accentColor: string;
  description: string;
}

export const ISLAND_GRID_COLS = 8;
export const ISLAND_GRID_ROWS = 5;

export const ISLAND_THEMES: IslandTheme[] = [
  {
    id: 'sunny_meadow',
    assetId: 'isl_bg_meadow',
    name: '陽光真理草地島',
    rarity: 'common',
    coinPrice: 0,
    skyClass: 'from-sky-200 via-sky-100 to-emerald-100',
    groundClass: 'from-emerald-400 to-green-500 border-emerald-600',
    description: '微風吹拂的翠綠浮島，最受見習學者喜愛的起點家園。',
  },
  {
    id: 'starlight_beach',
    assetId: 'isl_bg_beach',
    name: '星光貝殼海灘島',
    rarity: 'uncommon',
    coinPrice: 240,
    skyClass: 'from-cyan-200 via-sky-100 to-amber-100',
    groundClass: 'from-amber-200 to-amber-300 border-amber-500',
    description: '碧海藍天與細白星沙交織的渡假小島，夜晚會閃耀貝殼微光。',
  },
  {
    id: 'cloud_sanctuary',
    assetId: 'isl_bg_sky',
    name: '奇幻雲端浮空島',
    rarity: 'rare',
    coinPrice: 420,
    skyClass: 'from-indigo-300 via-purple-100 to-pink-100',
    groundClass: 'from-indigo-200 to-sky-200 border-indigo-400',
    description: '漂浮在真理之樹雲海之上的夢幻空中庭院。',
  },
];

export const ISLAND_FURNITURE: IslandFurniture[] = [
  {
    id: 'isl_house_wood',
    name: '冒險家小木屋',
    category: '建築',
    rarity: 'common',
    coinPrice: 120,
    comfort: 18,
    color: '#D97706',
    accentColor: '#92400E',
    description: '溫暖的紅頂小木屋，守望者休息整備的秘密基地。',
  },
  {
    id: 'isl_tree_sakura',
    name: '真理櫻花樹',
    category: '自然',
    rarity: 'common',
    coinPrice: 80,
    comfort: 12,
    color: '#F472B6',
    accentColor: '#9D174D',
    description: '花瓣會隨微風飄落的櫻花樹，為小島增添詩意。',
  },
  {
    id: 'isl_desk_study',
    name: '星光學習書桌',
    category: '生活',
    rarity: 'common',
    coinPrice: 90,
    comfort: 14,
    color: '#0284C7',
    accentColor: '#FDE047',
    description: '擺著羽毛筆與星象儀的書桌，寫完作業戰力倍增！',
  },
  {
    id: 'isl_campfire',
    name: '守望者營火',
    category: '生活',
    rarity: 'common',
    coinPrice: 70,
    comfort: 10,
    color: '#F97316',
    accentColor: '#FACC15',
    description: '劈啪作響的溫暖營火，葉芽最愛在旁邊烤棉花糖。',
  },
  {
    id: 'isl_bench',
    name: '草地休憩長椅',
    category: '生活',
    rarity: 'common',
    coinPrice: 60,
    comfort: 8,
    color: '#B45309',
    accentColor: '#FEF3C7',
    description: '看風景發呆必備的木頭長椅。',
  },
  {
    id: 'isl_flowerbed',
    name: '彩虹花圃',
    category: '自然',
    rarity: 'common',
    coinPrice: 65,
    comfort: 9,
    color: '#EC4899',
    accentColor: '#34D399',
    description: '種滿繽紛小花的花圃，吸引幸運蝴蝶來拜訪。',
  },
  {
    id: 'isl_pet_bed',
    name: '寵物暖暖窩',
    category: '生活',
    rarity: 'uncommon',
    coinPrice: 150,
    comfort: 20,
    color: '#FB7185',
    accentColor: '#FFF1F2',
    description: '毛茸茸的軟綿綿寵物小窩，星光柴犬一躺就不想起來！',
  },
  {
    id: 'isl_lantern',
    name: '文墨紅燈籠柱',
    category: '建築',
    rarity: 'uncommon',
    coinPrice: 140,
    comfort: 16,
    color: '#EF4444',
    accentColor: '#FBBF24',
    description: '散發暖黃墨香光暈的東方庭園燈籠。',
  },
  {
    id: 'isl_chest_gold',
    name: '星光寶藏箱',
    category: '奇觀',
    rarity: 'rare',
    coinPrice: 220,
    comfort: 25,
    color: '#F59E0B',
    accentColor: '#FEF08A',
    description: '裝滿星光碎片的閃亮寶箱，替小島帶來滿滿好運。',
  },
  {
    id: 'isl_fountain',
    name: '智慧許願噴泉',
    category: '奇觀',
    rarity: 'rare',
    coinPrice: 280,
    comfort: 32,
    color: '#38BDF8',
    accentColor: '#E0F2FE',
    description: '湧出晶瑩智慧泉水的大理石噴泉，大幅提升舒適度。',
  },
  {
    id: 'isl_telescope',
    name: '幾何觀星天文台',
    category: '奇觀',
    rarity: 'epic',
    coinPrice: 360,
    comfort: 42,
    color: '#6366F1',
    accentColor: '#FDE047',
    description: '以黃金比例打造的銅製觀星圓頂，能仰望啟蒙大陸星空。',
  },
  {
    id: 'isl_lighthouse',
    name: '時空羅盤燈塔',
    category: '奇觀',
    rarity: 'epic',
    coinPrice: 400,
    comfort: 48,
    color: '#10B981',
    accentColor: '#F59E0B',
    description: '驅散遠方遺忘之霧的宏偉燈塔，守望者小隊的榮耀地標！',
  },
];

export const ISLAND_THEME_BY_ID: Record<string, IslandTheme> = Object.fromEntries(
  ISLAND_THEMES.map((t) => [t.id, t]),
);

export const ISLAND_FURNITURE_BY_ID: Record<string, IslandFurniture> = Object.fromEntries(
  ISLAND_FURNITURE.map((f) => [f.id, f]),
);
