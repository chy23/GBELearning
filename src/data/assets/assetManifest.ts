/**
 * GBELearning 統一模組化美術資源註冊表（Asset Manifest）
 *
 * 規則：
 * 1. 所有精繪圖片統一放在 public/assets/<category>/<id>.png
 * 2. 只要將該 ID 登記在對應陣列中，前端（Phaser 戰鬥舞台、大廳、寵物、坐騎、商店）
 *    就會自動優先載入高畫質精繪 PNG；未登記的項目自動優雅退回內建 SVG，零破壞。
 */

export type AssetCategory =
  | 'monsters'
  | 'backgrounds'
  | 'pets'
  | 'pet-cosmetics'
  | 'mounts'
  | 'hero-classes'
  | 'gear-icons'
  | 'island'
  | 'audio';

export const REGISTERED_ASSETS: Record<AssetCategory, readonly string[]> = {
  monsters: ['mon-ink-golem', 'mon-geo-bot', 'mon-time-guard', 'mon-chaos-lord'],
  backgrounds: ['bg-mandarin', 'bg-math', 'bg-social', 'bg-demon'],
  pets: [
    'pet_shiba',
    'pet_calico',
    'pet_hamster',
    'pet_owl',
    'pet_penguin',
    'pet_rabbit',
    'pet_fox',
    'pet_slime',
    'pet_redpanda',
    'pet_otter',
    'pet_hedgehog',
    'pet_alpaca',
    'pet_dragon',
    'pet_phoenix',
  ],
  'pet-cosmetics': [],
  mounts: [
    'mnt_corgi',
    'mnt_scooter',
    'mnt_turtle',
    'mnt_cloud',
    'mnt_broom',
    'mnt_duck',
    'mnt_deer',
    'mnt_wolf',
    'mnt_whale',
    'mnt_griffin',
    'mnt_pegasus',
    'mnt_mechadragon',
  ],
  'hero-classes': [],
  'gear-icons': [],
  island: [
    'isl_bg_meadow',
    'isl_bg_beach',
    'isl_bg_sky',
    'isl_house_wood',
    'isl_tree_sakura',
    'isl_desk_study',
    'isl_campfire',
    'isl_bench',
    'isl_flowerbed',
    'isl_pet_bed',
    'isl_lantern',
    'isl_chest_gold',
    'isl_fountain',
    'isl_telescope',
    'isl_lighthouse',
  ],
  /** 放入 public/assets/audio/<id>.mp3 並登記於此即自動以 Lyria 音檔取代合成配樂 */
  audio: ['bgm-lobby', 'bgm-battle', 'bgm-demon', 'bgm-island', 'bgm-shop'],
};

const ASSET_SET: Record<AssetCategory, Set<string>> = {
  monsters: new Set(REGISTERED_ASSETS.monsters),
  backgrounds: new Set(REGISTERED_ASSETS.backgrounds),
  pets: new Set(REGISTERED_ASSETS.pets),
  'pet-cosmetics': new Set(REGISTERED_ASSETS['pet-cosmetics']),
  mounts: new Set(REGISTERED_ASSETS.mounts),
  'hero-classes': new Set(REGISTERED_ASSETS['hero-classes']),
  'gear-icons': new Set(REGISTERED_ASSETS['gear-icons']),
  island: new Set(REGISTERED_ASSETS.island),
  audio: new Set(REGISTERED_ASSETS.audio),
};

export function hasCustomAsset(category: AssetCategory, id: string): boolean {
  return ASSET_SET[category].has(id);
}

/**
 * 取得相容 GitHub Pages 子路徑（import.meta.env.BASE_URL）的圖片網址；
 * 若該 ID 尚未有精繪 PNG，回傳 null 以啟用 SVG 自動降級。
 */
export function getAssetUrl(category: AssetCategory, id: string): string | null {
  if (!hasCustomAsset(category, id)) return null;
  const base = (import.meta.env.BASE_URL || './').replace(/\/?$/, '/');
  const ext = category === 'audio' ? 'mp3' : 'png';
  return `${base}assets/${category}/${id}.${ext}`;
}
