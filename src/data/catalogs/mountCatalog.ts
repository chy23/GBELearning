import type { ItemRarity } from './equipmentCatalog';

export interface MountSpec {
  id: string;
  name: string;
  rarity: ItemRarity;
  description: string;
  speedTag: string;
  coinPrice: number | null;
  badgePrice: number | null;
  atk: number;
  def: number;
  luck: number;
  hp: number;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
}

export const MOUNT_CATALOG: MountSpec[] = [
  {
    id: 'mnt_corgi',
    name: '疾風大柯基',
    rarity: 'common',
    description: '短腿跑超快！毛茸茸的背鞍坐起來既舒適又能增加好運氣。',
    speedTag: '陸上疾走 ★',
    coinPrice: 220,
    badgePrice: 3,
    atk: 6,
    def: 8,
    luck: 6,
    hp: 35,
    primaryColor: '#F59E0B',
    secondaryColor: '#FFFBEB',
    accentColor: '#B45309',
  },
  {
    id: 'mnt_cloud',
    name: '觔斗雲朵',
    rarity: 'uncommon',
    description: '輕飄飄的奇幻飛雲，乘著它穿梭三大知識領域暢行無阻。',
    speedTag: '御風飛行 ★★',
    coinPrice: 420,
    badgePrice: 5,
    atk: 12,
    def: 12,
    luck: 10,
    hp: 50,
    primaryColor: '#38BDF8',
    secondaryColor: '#FFFFFF',
    accentColor: '#0284C7',
  },
  {
    id: 'mnt_deer',
    name: '森語神鹿',
    rarity: 'rare',
    description: '鹿角綻放翠綠微光的森林守護靈獸，大幅提升防禦與血量。',
    speedTag: '林間躍影 ★★★',
    coinPrice: 680,
    badgePrice: 7,
    atk: 16,
    def: 20,
    luck: 14,
    hp: 80,
    primaryColor: '#10B981',
    secondaryColor: '#D1FAE5',
    accentColor: '#F59E0B',
  },
  {
    id: 'mnt_griffin',
    name: '星翼獅鷲',
    rarity: 'epic',
    description: '展開金藍雙翼翱翔天際的王者坐騎，攻守兼備。',
    speedTag: '破空翱翔 ★★★★',
    coinPrice: null,
    badgePrice: 12,
    atk: 28,
    def: 24,
    luck: 18,
    hp: 105,
    primaryColor: '#6366F1',
    secondaryColor: '#E0E7FF',
    accentColor: '#F59E0B',
  },
  {
    id: 'mnt_pegasus',
    name: '彩虹天馬',
    rarity: 'legendary',
    description: '踏過之處會留下星塵彩虹的傳說天馬，帶來驚人的掉寶幸運！',
    speedTag: '虹光瞬移 ★★★★★',
    coinPrice: null,
    badgePrice: 20,
    atk: 38,
    def: 30,
    luck: 28,
    hp: 135,
    primaryColor: '#EC4899',
    secondaryColor: '#FDF2F8',
    accentColor: '#FBBF24',
  },
  {
    id: 'mnt_mechadragon',
    name: '深淵星辰魔龍',
    rarity: 'mythic',
    description: '唯有資深冒險家能駕馭的神話級星辰巨龍，全屬性極致爆發！',
    speedTag: '星域霸主 ★★★★★★',
    coinPrice: null,
    badgePrice: 28,
    atk: 52,
    def: 40,
    luck: 34,
    hp: 180,
    primaryColor: '#7E22CE',
    secondaryColor: '#F3E8FF',
    accentColor: '#F43F5E',
  },
];

export const MOUNT_BY_ID: Record<string, MountSpec> = Object.fromEntries(
  MOUNT_CATALOG.map((m) => [m.id, m]),
);
