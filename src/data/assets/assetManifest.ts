/**
 * GBELearning 統一模組化美術資源註冊表（Asset Manifest）
 *
 * 規則：
 * 1. 所有精繪圖片統一放在 public/assets/<category>/<id>.png
 * 2. 只要將該 ID 登記在對應陣列中，前端（Phaser 戰鬥舞台、大廳、寵物、坐騎、商店）
 *    就會自動優先載入高畫質精繪 PNG；未登記的項目自動優雅退回內建 SVG，零破壞。
 */

import { getStoryGearIconSvgDataUrl } from '@modules/story-theme/logic/storyGearLocalization';

export type AssetCategory =
  | 'monsters'
  | 'backgrounds'
  | 'pets'
  | 'pet-cosmetics'
  | 'mounts'
  | 'hero-classes'
  | 'gear-icons'
  | 'island'
  | 'tactical'
  | 'audio';

export const REGISTERED_ASSETS: Record<AssetCategory, readonly string[]> = {
  monsters: ['mon-ink-golem', 'mon-geo-bot', 'mon-time-guard', 'mon-chaos-lord', 'raid_chaos_behemoth'],
  backgrounds: ['bg-mandarin', 'bg-math', 'bg-social', 'bg-demon', 'bg-raid'],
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
  'pet-cosmetics': [
    'pet_outfit_scarf',
    'pet_outfit_cape',
    'pet_outfit_scholar',
    'pet_outfit_knight',
    'pet_acc_ribbon',
    'pet_acc_glasses',
    'pet_acc_crown',
    'pet_acc_halo',
    'food_cookie',
    'food_star_treat',
  ],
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
  'hero-classes': [
    'class_swordsman',
    'class_mage',
    'class_archer',
    'class_rogue',
    'hero_novice_base',
    'hero_swordsman_base',
    'hero_swordsman_epic',
    'hero_mage_base',
    'hero_mage_epic',
    'hero_archer_base',
    'hero_archer_epic',
    'hero_rogue_base',
    'hero_rogue_epic',
  ],
  'gear-icons': [
    'gear_sw_basic',
    'gear_sw_rare',
    'gear_sw_epic',
    'gear_sw_legendary',
    'gear_sw_eternal',
    'gear_mg_basic',
    'gear_mg_rare',
    'gear_mg_epic',
    'gear_mg_legendary',
    'gear_mg_eternal',
    'gear_ar_basic',
    'gear_ar_rare',
    'gear_ar_epic',
    'gear_ar_legendary',
    'gear_ar_eternal',
    'gear_rg_basic',
    'gear_rg_rare',
    'gear_rg_epic',
    'gear_rg_legendary',
    'gear_rg_eternal',
    'gear_armor_basic',
    'gear_armor_rare',
    'gear_armor_epic',
    'gear_armor_legendary',
    'gear_armor_eternal',
    'gear_outfit_basic',
    'gear_outfit_rare',
    'gear_outfit_epic',
    'gear_outfit_legendary',
    'gear_outfit_eternal',
    'gear_acc_basic',
    'gear_acc_epic',
    'gear_acc_legendary',
    'gear_acc_eternal',
  ],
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
  audio: ['bgm-lobby', 'bgm-battle', 'bgm-demon', 'bgm-island', 'bgm-shop', 'bgm-raid'],
  tactical: ['tac_magnifier', 'tac_hourglass', 'tac_wisdom_potion', 'tac_guardian_leaf'],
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
  tactical: new Set(REGISTERED_ASSETS.tactical),
  audio: new Set(REGISTERED_ASSETS.audio),
};

/**
 * 各故事模組專屬美術／配樂覆寫註冊表（未來為夢想打工島／律動星系／知識大富翁生成
 * Nano Banana 3 圖片或 Google Lyria 3.5 配樂後，只需放在 public/assets/stories/<storyId>/<category>/<id>.png|mp3
 * 並登記於此，未覆寫的項目會自動回退至預設資源，零破圖！）。
 */
export const STORY_ASSET_OVERRIDES: Record<string, Partial<Record<AssetCategory, readonly string[]>>> = {
  job_life_island: {
    backgrounds: ['bg-mandarin', 'bg-math', 'bg-social', 'bg-demon', 'bg-raid'],
    monsters: ['mon-ink-golem', 'mon-geo-bot', 'mon-time-guard', 'mon-chaos-lord', 'raid_chaos_behemoth'],
    tactical: ['tac_magnifier', 'tac_hourglass', 'tac_wisdom_potion', 'tac_guardian_leaf'],
    'hero-classes': [
      'hero_novice_base',
      'hero_swordsman_base',
      'hero_mage_base',
      'hero_archer_base',
      'hero_rogue_base',
    ],
    audio: ['bgm-lobby', 'bgm-battle'],
  },
  rhythm_planet: {
    backgrounds: ['bg-mandarin', 'bg-math', 'bg-social', 'bg-demon', 'bg-raid'],
    monsters: ['mon-ink-golem', 'mon-geo-bot', 'mon-time-guard', 'mon-chaos-lord', 'raid_chaos_behemoth'],
    tactical: ['tac_magnifier', 'tac_hourglass', 'tac_wisdom_potion', 'tac_guardian_leaf'],
    'hero-classes': [
      'hero_novice_base',
      'hero_swordsman_base',
      'hero_mage_base',
      'hero_archer_base',
      'hero_rogue_base',
    ],
    audio: ['bgm-lobby', 'bgm-battle'],
  },
  knowledge_monopoly: {
    backgrounds: ['bg-mandarin', 'bg-math', 'bg-social'],
    monsters: ['mon-ink-golem'],
    tactical: ['tac_magnifier', 'tac_hourglass'],
    audio: ['bgm-lobby', 'bgm-battle'],
  },
  cyber_debugger: {},
  galactic_chef: {},
  mystery_detective: {},
};

export const STORY_REQUIRED_ASSETS: Partial<Record<AssetCategory, readonly string[]>> = {
  backgrounds: ['bg-mandarin', 'bg-math', 'bg-social', 'bg-demon', 'bg-raid'],
  monsters: ['mon-ink-golem', 'mon-geo-bot', 'mon-time-guard', 'mon-chaos-lord', 'raid_chaos_behemoth'],
  tactical: ['tac_magnifier', 'tac_hourglass', 'tac_wisdom_potion', 'tac_guardian_leaf'],
  'hero-classes': [
    'hero_novice_base',
    'hero_swordsman_base',
    'hero_mage_base',
    'hero_archer_base',
    'hero_rogue_base',
  ],
  audio: ['bgm-lobby', 'bgm-battle'],
};

const TOTAL_STORY_ASSETS = Object.values(STORY_REQUIRED_ASSETS).reduce(
  (sum, list) => sum + (list?.length ?? 0),
  0,
);

/**
 * 動態計算指定故事模組的美術／音樂建構進度（總計 21 項核心資源）：
 * - 預設故事 learning_realm 永遠為 100% 完工
 * - 其餘故事依 STORY_ASSET_OVERRIDES 實際已登錄資源計算完成百分比
 */
export function getStoryCompletionStatus(storyId: string): {
  completed: boolean;
  pct: number;
  done: number;
  total: number;
} {
  if (storyId === 'learning_realm') {
    return { completed: true, pct: 100, done: TOTAL_STORY_ASSETS, total: TOTAL_STORY_ASSETS };
  }
  const overrides = STORY_ASSET_OVERRIDES[storyId] ?? {};
  let done = 0;
  for (const [cat, requiredList] of Object.entries(STORY_REQUIRED_ASSETS) as Array<
    [AssetCategory, readonly string[]]
  >) {
    const present = new Set(overrides[cat] ?? []);
    for (const id of requiredList) {
      if (present.has(id)) done += 1;
    }
  }
  const pct = TOTAL_STORY_ASSETS > 0 ? Math.round((done / TOTAL_STORY_ASSETS) * 100) : 100;
  return {
    completed: done >= TOTAL_STORY_ASSETS,
    pct,
    done,
    total: TOTAL_STORY_ASSETS,
  };
}

function readActiveStoryIdSafe(): string {
  try {
    if (typeof localStorage === 'undefined') return 'learning_realm';
    const suffix = import.meta.env.VITE_APP_CHANNEL === 'beta' ? '_beta' : '';
    const raw = localStorage.getItem(`gbe_story_config_v1${suffix}`);
    if (!raw) return 'learning_realm';
    const parsed = JSON.parse(raw) as { activeStoryId?: string };
    return parsed.activeStoryId || 'learning_realm';
  } catch {
    return 'learning_realm';
  }
}

export function hasCustomAsset(category: AssetCategory, id: string): boolean {
  return ASSET_SET[category].has(id);
}

/**
 * 取得相容 GitHub Pages 子路徑（import.meta.env.BASE_URL）的圖片／音訊網址；
 * 會優先查找目前啟用故事模組的覆寫資源，若尚未繪製則優雅回退至預設資源。
 */
export function getAssetUrl(category: AssetCategory, id: string, storyId?: string): string | null {
  const base = (import.meta.env.BASE_URL || './').replace(/\/?$/, '/');
  const ext = category === 'audio' ? 'mp3' : 'png';
  const activeStory = storyId ?? readActiveStoryIdSafe();
  const overrideList = STORY_ASSET_OVERRIDES[activeStory]?.[category];
  if (overrideList && overrideList.includes(id)) {
    return `${base}assets/stories/${activeStory}/${category}/${id}.${ext}`;
  }
  if (!hasCustomAsset(category, id)) return null;
  return `${base}assets/${category}/${id}.${ext}`;
}

/**
 * 取得裝備卡片專用 Nano Banana 精繪圖示（先找專屬 ID，找不到則依部位、職業與全 7 階自動對應分階精繪款）
 */
export function getGearIconUrl(item: {
  id: string;
  slot: 'weapon' | 'armor' | 'outfit' | 'accessory';
  classReq: 'swordsman' | 'mage' | 'archer' | 'rogue' | 'all';
  rarity: string;
}): string | null {
  const storyGearSvg = getStoryGearIconSvgDataUrl(item);
  if (storyGearSvg) return storyGearSvg;

  const base = import.meta.env.BASE_URL || './';
  const slotKey = item.slot === 'accessory' ? 'acc' : item.slot;

  // 1. 見習新手專屬裝備（武器／防具／衣服／飾品）使用專屬新手嫩芽圖示
  if (item.id.startsWith('novice_')) {
    return `${base}assets/gear-icons/gear_${slotKey}_novice.svg`;
  }

  // 2. 四大職業專屬防具／衣服／飾品使用各自職業專屬精繪圖示
  if (item.slot !== 'weapon' && item.classReq !== 'all') {
    const clsKey =
      item.classReq === 'mage'
        ? 'mg'
        : item.classReq === 'archer'
          ? 'ar'
          : item.classReq === 'rogue'
            ? 'rg'
            : 'sw';
    return `${base}assets/gear-icons/gear_${slotKey}_${clsKey}.svg`;
  }

  const direct = getAssetUrl('gear-icons', item.id);
  if (direct) return direct;

  const tierMap: Record<string, string> = {
    common: 'basic',
    uncommon: 'basic',
    rare: 'rare',
    epic: 'epic',
    legendary: 'legendary',
    mythic: 'legendary',
    eternal: 'eternal',
  };
  const tier = tierMap[item.rarity] ?? 'basic';

  if (item.slot === 'weapon') {
    const clsKey =
      item.classReq === 'mage'
        ? 'mg'
        : item.classReq === 'archer'
          ? 'ar'
          : item.classReq === 'rogue'
            ? 'rg'
            : 'sw';
    return (
      getAssetUrl('gear-icons', `gear_${clsKey}_${tier}`) ??
      getAssetUrl('gear-icons', `gear_${clsKey}_epic`) ??
      getAssetUrl('gear-icons', `gear_${clsKey}_basic`)
    );
  }
  if (item.slot === 'armor') {
    return (
      getAssetUrl('gear-icons', `gear_armor_${tier}`) ??
      getAssetUrl('gear-icons', 'gear_armor_epic') ??
      getAssetUrl('gear-icons', 'gear_armor_basic')
    );
  }
  if (item.slot === 'outfit') {
    return (
      getAssetUrl('gear-icons', `gear_outfit_${tier}`) ??
      getAssetUrl('gear-icons', 'gear_outfit_epic') ??
      getAssetUrl('gear-icons', 'gear_outfit_basic')
    );
  }
  return (
    getAssetUrl('gear-icons', `gear_acc_${tier}`) ??
    getAssetUrl('gear-icons', 'gear_acc_epic') ??
    getAssetUrl('gear-icons', 'gear_acc_basic')
  );
}

/**
 * 檢查目前啟用故事模組是否具備自訂角色立繪（例如夢想打工島、律動星系），
 * 若有自訂基礎款但無 *_epic 覺醒款，避免跨故事回退到「真理之樹」奇幻盔甲立繪！
 */
function resolveStorySafeHeroSpriteId(spriteId: string, storyId?: string): string {
  const activeStory = storyId ?? readActiveStoryIdSafe();
  if (activeStory === 'learning_realm') return spriteId;
  const overrides = STORY_ASSET_OVERRIDES[activeStory]?.['hero-classes'];
  if (!overrides || overrides.length === 0) return spriteId;
  if (overrides.includes(spriteId)) return spriteId;
  if (spriteId.endsWith('_epic')) {
    const baseFallback = spriteId.replace(/_epic$/, '_base');
    if (overrides.includes(baseFallback)) return baseFallback;
  }
  return spriteId;
}

/**
 * 取得目前故事模組可於換裝室挑選的精繪角色外型 ID 清單（避免在非奇幻故事出現重複或跨畫風的 *_epic 選項）
 */
export function getAvailableHeroSkinIds(storyId?: string): string[] {
  const activeStory = storyId ?? readActiveStoryIdSafe();
  const overrides = STORY_ASSET_OVERRIDES[activeStory]?.['hero-classes'];
  if (activeStory !== 'learning_realm' && overrides && overrides.length > 0) {
    return [...overrides];
  }
  return [
    'hero_novice_base',
    'hero_swordsman_base',
    'hero_swordsman_epic',
    'hero_mage_base',
    'hero_mage_epic',
    'hero_archer_base',
    'hero_archer_epic',
    'hero_rogue_base',
    'hero_rogue_epic',
  ];
}

/**
 * 取得主角 Nano Banana 精繪立繪（Lv.10 未轉職新手統一顯示「見習新手」裝扮；
 * 完成 Lv.10 轉職後依所選職業與史詩以上裝備進化為職業造型）
 */
export function getHeroSpriteUrl(
  equipment?: { weaponId?: string | null; armorId?: string | null; accessoryId?: string | null },
  outfitId?: string | null,
  explicitClass?: 'swordsman' | 'mage' | 'archer' | 'rogue',
  isNovice = false,
  heroSkinId?: string | null,
): string | null {
  if (heroSkinId && heroSkinId !== 'auto') {
    const safeSkinId = resolveStorySafeHeroSpriteId(heroSkinId);
    const customSkin = getAssetUrl('hero-classes', safeSkinId);
    if (customSkin) return customSkin;
  }
  if (isNovice) {
    return getAssetUrl('hero-classes', 'hero_novice_base');
  }
  const wid = equipment?.weaponId ?? '';
  const cls: 'swordsman' | 'mage' | 'archer' | 'rogue' =
    explicitClass ??
    (wid.startsWith('mg_')
      ? 'mage'
      : wid.startsWith('ar_')
        ? 'archer'
        : wid.startsWith('rg_')
          ? 'rogue'
          : 'swordsman');

  const ids = [wid, equipment?.armorId ?? '', equipment?.accessoryId ?? '', outfitId ?? ''].join(' ');
  const isHighTier = /(epic|legendary|mythic|eternal|valiant|excalibur|solaris|genesis|astral|phoenix|cosmos|celestial|void|titan|scholar|ranger|archmage)/i.test(
    ids,
  );
  const tier = isHighTier ? 'epic' : 'base';
  const safeSpriteId = resolveStorySafeHeroSpriteId(`hero_${cls}_${tier}`);
  return getAssetUrl('hero-classes', safeSpriteId);
}
