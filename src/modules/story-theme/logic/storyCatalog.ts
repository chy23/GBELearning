export type StorySwitchedModuleId =
  | 'narrative'
  | 'avatar'
  | 'equipment'
  | 'skills'
  | 'pet'
  | 'mount'
  | 'battle'
  | 'island'
  | 'sound-vfx';

export const ALL_STORY_SWITCHED_MODULES: Array<{ id: StorySwitchedModuleId; label: string }> = [
  { id: 'narrative', label: '劇情與引路人 NPC' },
  { id: 'avatar', label: '主角立繪與職業' },
  { id: 'equipment', label: '裝備、武器與貨幣' },
  { id: 'skills', label: '技能名稱與敘事' },
  { id: 'pet', label: '寵物系統' },
  { id: 'mount', label: '坐騎系統' },
  { id: 'battle', label: '戰鬥舞台與魔王' },
  { id: 'island', label: '個人小島家園' },
  { id: 'sound-vfx', label: '場景音樂與音效' },
];

export interface StoryPackManifest {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  currencyName: string;
  worldName: string;
  npcGuideName: string;
  switchedModules: StorySwitchedModuleId[];
  /** 未來新增故事時可覆寫的美術路徑（未覆寫者自動沿用預設資源） */
  assetOverrides?: Record<string, Record<string, string>>;
  /** 未來新增故事時可覆寫的顯示名稱（未覆寫者自動沿用預設名稱） */
  nameOverrides?: Record<string, string>;
}

export interface StoryConfigState {
  activeStoryId: string;
  activeProfileId: string;
  continueProgress: boolean;
  updatedAt?: string;
}

export const STORY_CONFIG_KEY = 'story_theme_config_json';
export const STORY_PROFILE_KEY = 'active_story_profile_id';
const LOCAL_STORY_CONFIG_KEY = 'gbe_story_config_v1';

/**
 * 目前僅註冊預設故事模組「霧影秘境：真理之樹」。
 * 未來新增全新故事時，只需於此陣列擴充新的 StoryPackManifest，
 * 教師後台下拉選單與學生端表現層即會自動支援切換！
 */
export const STORY_PACKS: StoryPackManifest[] = [
  {
    id: 'learning_realm',
    name: '霧影秘境：真理之樹',
    subtitle: '遺忘之霧與知識之樹',
    description:
      '奇幻冒險世界觀：年輕見習者與嫩葉精靈「葉芽」並肩作戰，淨化盤據文字迷宮、計算峽谷與時空群島的迷糊魔物，讓真理之樹重現生機。',
    currencyName: '星光碎片',
    worldName: '啟蒙大陸・真理之樹',
    npcGuideName: '葉芽',
    switchedModules: ALL_STORY_SWITCHED_MODULES.map((m) => m.id),
  },
];

export const DEFAULT_STORY_CONFIG: StoryConfigState = {
  activeStoryId: 'learning_realm',
  activeProfileId: 'default',
  continueProgress: true,
};

export function getStoryPackById(storyId?: string | null): StoryPackManifest {
  if (!storyId) return STORY_PACKS[0];
  return STORY_PACKS.find((p) => p.id === storyId) ?? STORY_PACKS[0];
}

export function resolveStoryName(storyId: string, key: string, fallback: string): string {
  const pack = getStoryPackById(storyId);
  return pack.nameOverrides?.[key] ?? fallback;
}

/**
 * 計算切換故事模組時的新設定與獨立／延續紀錄槽規則：
 * - 若 continueProgress = true：沿用 currentConfig.activeProfileId（保留全部等級、裝備與關卡，只換美術外觀與名稱）
 * - 若 continueProgress = false：保留原紀錄槽於試算表絕不刪除；切回 learning_realm 使用 'default'，其餘故事使用該 storyId 作為獨立紀錄槽
 */
export function resolveStorySwitchPlan(
  currentConfig: StoryConfigState,
  nextStoryId: string,
  continueProgress: boolean,
): StoryConfigState {
  const safeStory = getStoryPackById(nextStoryId).id;
  const nextProfileId = continueProgress
    ? currentConfig.activeProfileId || 'default'
    : safeStory === 'learning_realm'
      ? 'default'
      : safeStory;

  return {
    activeStoryId: safeStory,
    activeProfileId: nextProfileId,
    continueProgress,
    updatedAt: new Date().toISOString(),
  };
}

export function parseStoryConfig(raw?: string | null): StoryConfigState {
  if (!raw) return { ...DEFAULT_STORY_CONFIG };
  try {
    const parsed = JSON.parse(raw) as Partial<StoryConfigState>;
    const story = getStoryPackById(parsed.activeStoryId);
    const profileId =
      typeof parsed.activeProfileId === 'string' && parsed.activeProfileId.trim()
        ? parsed.activeProfileId.trim()
        : 'default';
    return {
      activeStoryId: story.id,
      activeProfileId: profileId,
      continueProgress: parsed.continueProgress !== false,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : undefined,
    };
  } catch {
    return { ...DEFAULT_STORY_CONFIG };
  }
}

export function loadLocalStoryConfig(): StoryConfigState {
  try {
    return parseStoryConfig(localStorage.getItem(LOCAL_STORY_CONFIG_KEY));
  } catch {
    return { ...DEFAULT_STORY_CONFIG };
  }
}

export function saveLocalStoryConfig(config: StoryConfigState): void {
  try {
    localStorage.setItem(LOCAL_STORY_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // ignore storage errors
  }
}
