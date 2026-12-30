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
import { getChannelStorageSuffix } from '@core/channelStorage';

const CHANNEL_SUFFIX = getChannelStorageSuffix();
const LOCAL_STORY_CONFIG_KEY = `gbe_story_config_v1${CHANNEL_SUFFIX}`;

/**
 * 已註冊之故事（遊戲情境）模組清單（教師後台下拉選單自動讀取）：
 * 1. learning_realm — 霧影秘境：真理之樹（預設奇幻冒險）
 * 2. job_life_island — 夢想打工島：職人進化論（職場模擬）
 * 3. rhythm_planet — 律動星系：節拍練習生（偶像節奏）
 * 4. knowledge_monopoly — 知識大富翁：億萬地產王（桌遊策略）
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
  {
    id: 'job_life_island',
    name: '夢想打工島：職人進化論',
    subtitle: '職場委託與店面創業',
    description:
      '現實職場模擬世界觀：跟著熱血的「阿凱店長」接案打工、化解奧客難題、累積好評與薪資，合資蓋起全班夢幻觀光大樓！',
    currencyName: '打工薪資（元）',
    worldName: '夢想小鎮・四大商圈',
    npcGuideName: '阿凱店長',
    switchedModules: ALL_STORY_SWITCHED_MODULES.map((m) => m.id),
  },
  {
    id: 'rhythm_planet',
    name: '律動星系：節拍練習生',
    subtitle: '偶像巡演與舞台應援',
    description:
      '熱血偶像養成世界觀：跟著耳機精靈製作人「嘟嘟」答題踩準完美節拍，驅散走音雜訊與大跑調魔王，點亮巨蛋萬人燈海！',
    currencyName: '粉絲應援光（Like）',
    worldName: '律動星・巡迴巨蛋',
    npcGuideName: '嘟嘟 (Dudu)',
    switchedModules: ALL_STORY_SWITCHED_MODULES.map((m) => m.id),
  },
  {
    id: 'knowledge_monopoly',
    name: '知識大富翁：億萬地產王',
    subtitle: '桌遊策略與地標爭霸',
    description:
      '機智策略大富翁世界觀：與管家「金幣先生」擲出知識神骰，合法收購四大環線地段、擊敗黑心炒房團，成為知識首富！',
    currencyName: '富豪幣（$）',
    worldName: '富豪群島・中央廣場',
    npcGuideName: '金幣先生 (Mr. Coin)',
    switchedModules: ALL_STORY_SWITCHED_MODULES.map((m) => m.id),
  },
  {
    id: 'cyber_debugger',
    name: '數位方舟：除錯特攻隊',
    subtitle: '賽博龐克與系統除錯',
    description:
      '未來科技防毒世界觀：與像素機器貓「Bit 小幫手」發射修復代碼，清除吞字木馬與溢位哥布林，打倒終極藍屏魔王！',
    currencyName: '數據晶幣（Byte）',
    worldName: '數位方舟・四大核心磁區',
    npcGuideName: 'Bit 小幫手',
    switchedModules: ALL_STORY_SWITCHED_MODULES.map((m) => m.id),
  },
  {
    id: 'galactic_chef',
    name: '星際料理王：味覺大作戰',
    subtitle: '宇宙美食與料理對決',
    description:
      '熱鬧宇宙美食世界觀：與黃金飯匙精靈「阿勺師」掌握黃金比例，用閃耀料理擊敗黑暗料理總主廚，籌備星際大辦桌！',
    currencyName: '美味星幣',
    worldName: '美味星系・四大美食星球',
    npcGuideName: '阿勺師',
    switchedModules: ALL_STORY_SWITCHED_MODULES.map((m) => m.id),
  },
  {
    id: 'mystery_detective',
    name: '迷霧偵探社：真相只有一個',
    subtitle: '懸疑推理與鐵證反駁',
    description:
      '古典懸疑推理世界觀：與披風警探「夏洛克柯基」深入四大案發現場甩出鐵證，破解「怪盜粗心」的鐘樓最終詭計！',
    currencyName: '偵探懸賞金',
    worldName: '學園迷霧島・四大案發現場',
    npcGuideName: '夏洛克柯基',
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
