import { getChannelStorageSuffix } from '@core/channelStorage';

export type ModuleId =
  | 'auth-account'
  | 'question-bank'
  | 'battle'
  | 'avatar'
  | 'character-profile'
  | 'equipment'
  | 'skills'
  | 'pet'
  | 'mount'
  | 'island'
  | 'shop'
  | 'backpack'
  | 'learning-analytics'
  | 'coop-squad'
  | 'honor-board'
  | 'session-safety'
  | 'teacher-admin'
  | 'sound-vfx';

export type SubFeatureId =
  // 寵物模組細部功能
  | 'pet.adopt'
  | 'pet.feed'
  | 'pet.cosmetics'
  | 'pet.playground'
  | 'pet.cinema'
  // 戰鬥模組細部功能
  | 'battle.active_skills'
  | 'battle.tactical_items'
  | 'battle.demon_realm'
  // 精緻主角換裝室細部功能
  | 'avatar.gear_swap'
  | 'avatar.skins'
  | 'avatar.aura'
  // 裝備配置細部功能
  | 'equipment.enhance'
  | 'equipment.transmog'
  | 'equipment.best_gear'
  // 技能與轉職細部功能
  | 'skills.class_advance'
  | 'skills.upgrade'
  // 坐騎模組細部功能
  | 'mount.buy'
  | 'mount.patrol'
  // 商店模組細部功能
  | 'shop.gear'
  | 'shop.pet_food'
  | 'shop.furniture'
  // 背包模組細部功能
  | 'backpack.sell'
  // 小島家園細部功能
  | 'island.decorate'
  | 'island.interact'
  // 小隊＆世界王細部功能
  | 'coop-squad.raid'
  | 'coop-squad.trade'
  | 'coop-squad.world_boss'
  // 學習歷程細部功能
  | 'learning-analytics.daily_quest'
  | 'learning-analytics.mastery'
  // 角色檔案細部功能
  | 'character-profile.motto'
  | 'character-profile.collection'
  // 榮譽榜細部功能
  | 'honor-board.peer_profile'
  // 音效細部功能
  | 'sound-vfx.bgm'
  | 'sound-vfx.sfx';

export interface ModuleDescriptor {
  id: ModuleId;
  name: string;
  phase: 0 | 1 | 2 | 3;
  description: string;
  teacherOnly?: boolean;
}

export interface SubFeatureDescriptor {
  id: SubFeatureId;
  parentModule: ModuleId;
  name: string;
  description: string;
}

export const MODULE_REGISTRY: ModuleDescriptor[] = [
  { id: 'auth-account', name: '帳號與雲端同步', phase: 0, description: '學生帳密登入、自動載入與儲存至 Google 試算表' },
  { id: 'question-bank', name: '錯題本與弱點解析', phase: 1, description: '學生錯題本介面、詳解複習與錯題特訓入口（關閉不影響戰鬥抽題）' },
  { id: 'battle', name: '回合制答題戰鬥', phase: 1, description: 'Phaser 3 戰鬥演出、答題攻擊、技能與獎勵結算' },
  { id: 'avatar', name: '精緻主角換裝室', phase: 1, description: '高畫質精繪主角外型挑選、服裝／武器／防具／飾品即時換裝與魔法光環展示台' },
  { id: 'character-profile', name: '角色基本資料與冒險履歷', phase: 1, description: '查看角色名片、完整能力數值來源明細、已解鎖稱號切換、座右銘與全圖鑑收藏進度' },
  { id: 'equipment', name: '裝備配置與職業換裝', phase: 1, description: '穿戴武器、防具、衣服與飾品，含行走／跑步／360° 旋轉／出招展示台' },
  { id: 'skills', name: '技能與職業轉職', phase: 1, description: '新手回血／攻擊技、Lv.10 正式轉職鎖定、五階職業技能樹與技能點升級（預留 3～5 人組隊定位）' },
  { id: 'pet', name: '寵物養成與換裝', phase: 1, description: '寵物領養、餵食升級、寵物專屬服裝配件與助戰屬性加成' },
  { id: 'mount', name: '坐騎收集系統', phase: 1, description: '坐騎解鎖、召喚騎乘展示與戰力／掉寶幸運加成' },
  { id: 'shop', name: '裝備與道具商店', phase: 1, description: '星光碎片與領域徽章交易、批量買入裝備／寵物點心／小島家具' },
  { id: 'backpack', name: '冒險背包倉庫', phase: 1, description: '查看與管理裝備、戰術道具、批量賣出與跨職業裝備收納' },
  { id: 'island', name: '個人小島家園', phase: 1, description: '無縫實景 2.5D 家園、四時段光影微粒與點擊建築互動' },
  { id: 'learning-analytics', name: '學習歷程與每日巡邏', phase: 1, description: '三科熟練度星等、守護者每日巡邏任務領獎與圖鑑收集度' },
  {
    id: 'coop-squad',
    name: '守望者小隊組隊＆週末世界王',
    phase: 2,
    description: '3～5 人非同步接力討伐魔王、三科破盾、營地物資交換架，與每週六日 08:00～18:00 限時全班世界魔王戰',
  },
  { id: 'honor-board', name: '每週進步王與雙軌榮譽榜', phase: 2, description: '班級每週進步王、雙軌榮譽榜與小組攻略進度榜' },
  { id: 'session-safety', name: '護眼休息與待機保護', phase: 1, description: '15 分鐘待機自動登出、30 分鐘護眼提醒與 60 分鐘強制休息 10 分鐘倒數' },
  { id: 'teacher-admin', name: '老師管理後台', phase: 1, description: '全班 25 人進度總覽、高頻錯題統計與題庫管理', teacherOnly: true },
  { id: 'sound-vfx', name: '音效與打擊手感', phase: 1, description: '答對特效與音效控制（支援教室一鍵靜音）' },
];

export const SUB_FEATURE_REGISTRY: SubFeatureDescriptor[] = [
  // 寵物模組
  { id: 'pet.adopt', parentModule: 'pet', name: '購買／領養寵物', description: '開啟或關閉領養新寵物頁籤' },
  { id: 'pet.feed', parentModule: 'pet', name: '餵食升級與進化', description: '餵食點心與智慧果實讓寵物升級進化' },
  { id: 'pet.cosmetics', parentModule: 'pet', name: '購買寵物服裝與飾品', description: '寵物衣櫥換裝與購買專屬配件' },
  { id: 'pet.playground', parentModule: 'pet', name: '與寵物玩小遊戲', description: '互動遊樂場（接星星／摸摸頭小遊戲）' },
  { id: 'pet.cinema', parentModule: 'pet', name: '觀看寵物互動影片', description: '寵物小劇場互動動畫影片' },

  // 戰鬥模組
  { id: 'battle.active_skills', parentModule: 'battle', name: '戰鬥主動技能列', description: '戰鬥中使用回血／護盾／攻擊蓄力技能' },
  { id: 'battle.tactical_items', parentModule: 'battle', name: '戰鬥戰術道具列', description: '戰鬥中使用放大鏡、沙漏、智慧藥水、守護葉片' },
  { id: 'battle.demon_realm', parentModule: 'battle', name: '魔界終極隱藏副本', description: '三科滿 15 關後解鎖的魔界混戰副本入口' },

  // 精緻主角換裝室
  { id: 'avatar.gear_swap', parentModule: 'avatar', name: '快速更換服裝與裝備', description: '在換裝室直接替換武器／防具／衣服／飾品' },
  { id: 'avatar.skins', parentModule: 'avatar', name: '自由切換精繪角色外型', description: '從 9 款高畫質精繪角色中任選幻化外型' },
  { id: 'avatar.aura', parentModule: 'avatar', name: '自訂專屬魔法光環', description: '調整角色外圍 256 色發光光環特效' },

  // 裝備配置
  { id: 'equipment.enhance', parentModule: 'equipment', name: '裝備強化（+0～+10）', description: '消耗星光碎片強化裝備數值' },
  { id: 'equipment.transmog', parentModule: 'equipment', name: '裝備外觀幻化', description: '分開設定數值裝備與顯示外觀' },
  { id: 'equipment.best_gear', parentModule: 'equipment', name: '一鍵穿戴最強裝備', description: '自動挑出並換上全身最高戰力裝備' },

  // 技能與轉職
  { id: 'skills.class_advance', parentModule: 'skills', name: 'Lv.10 正式轉職', description: '達 10 等時選擇四大職業正式轉職' },
  { id: 'skills.upgrade', parentModule: 'skills', name: '分配技能點升級', description: '消耗技能點學習與升級各階技能' },

  // 坐騎系統
  { id: 'mount.buy', parentModule: 'mount', name: '購買與解鎖坐騎', description: '消耗星光碎片購買或解鎖新坐騎' },
  { id: 'mount.patrol', parentModule: 'mount', name: '坐騎巡邏派遣領獎', description: '派遣坐騎外出巡邏並領取戰利品' },

  // 商店
  { id: 'shop.gear', parentModule: 'shop', name: '裝備商店（武／防／衣／飾）', description: '使用金幣與徽章購買四部位裝備' },
  { id: 'shop.pet_food', parentModule: 'shop', name: '寵物點心專區', description: '購買寵物飼料與點心' },
  { id: 'shop.furniture', parentModule: 'shop', name: '小島家具專區', description: '購買家園裝飾家具' },

  // 背包
  { id: 'backpack.sell', parentModule: 'backpack', name: '賣出與批量出售裝備', description: '將多餘裝備賣出換取星光碎片' },

  // 小島家園
  { id: 'island.decorate', parentModule: 'island', name: '擺放與佈置家具', description: '自由增減與調整小島家具佈置' },
  { id: 'island.interact', parentModule: 'island', name: '建築互動與領取獎勵', description: '點擊小島建築互動與收成' },

  // 小隊與世界王
  { id: 'coop-squad.raid', parentModule: 'coop-squad', name: '小隊接力討伐魔王', description: '組隊答題打王與三科破盾' },
  { id: 'coop-squad.trade', parentModule: 'coop-squad', name: '營地物資交換架', description: '同階裝備交換與免費贈送戰術道具' },
  { id: 'coop-squad.world_boss', parentModule: 'coop-squad', name: '週末限時世界魔王戰', description: '全班集火世界王與週末大獎' },

  // 學習歷程
  { id: 'learning-analytics.daily_quest', parentModule: 'learning-analytics', name: '每日巡邏任務領獎', description: '完成每日答題巡邏並領取獎勵' },
  { id: 'learning-analytics.mastery', parentModule: 'learning-analytics', name: '三科熟練度與圖鑑', description: '檢視三科星等熟練度與圖鑑進度' },

  // 角色檔案
  { id: 'character-profile.motto', parentModule: 'character-profile', name: '編輯座右銘與切換稱號', description: '自訂個人冒險座右銘與稱號' },
  { id: 'character-profile.collection', parentModule: 'character-profile', name: '全圖鑑收藏進度', description: '查看裝備、寵物與坐騎收藏率' },

  // 榮譽榜
  { id: 'honor-board.peer_profile', parentModule: 'honor-board', name: '查看同學角色名片', description: '點擊榮譽榜同學查看對方配裝與名片' },

  // 音效
  { id: 'sound-vfx.bgm', parentModule: 'sound-vfx', name: '背景音樂（BGM）', description: '開啟或停用遊戲場景背景音樂' },
  { id: 'sound-vfx.sfx', parentModule: 'sound-vfx', name: '答題與戰鬥音效', description: '開啟或停用答對、暴擊與按鈕音效' },
];

export type ModuleToggleMap = Record<ModuleId, boolean> & Partial<Record<SubFeatureId, boolean>>;

/** 核心模組（不可關閉，避免學生無法登入或同步存檔） */
export const CORE_REQUIRED_MODULES: ModuleId[] = ['auth-account'];

const CHANNEL_SUFFIX = getChannelStorageSuffix();
export const LOCAL_MODULE_TOGGLES_KEY = `gbe_module_toggles_v1${CHANNEL_SUFFIX}`;

const DEFAULT_SUB_FEATURE_TOGGLES: Record<SubFeatureId, boolean> = SUB_FEATURE_REGISTRY.reduce(
  (acc, item) => {
    acc[item.id] = true;
    return acc;
  },
  {} as Record<SubFeatureId, boolean>,
);

export const DEFAULT_MODULE_TOGGLES: ModuleToggleMap = {
  'auth-account': true,
  'question-bank': true,
  battle: true,
  avatar: true,
  'character-profile': true,
  equipment: true,
  skills: true,
  pet: true,
  mount: true,
  island: true,
  shop: true,
  backpack: true,
  'learning-analytics': true,
  'coop-squad': true,
  'honor-board': true,
  'session-safety': true,
  'teacher-admin': true,
  'sound-vfx': true,
  ...DEFAULT_SUB_FEATURE_TOGGLES,
};

export function getSubFeaturesForModule(moduleId: ModuleId): SubFeatureDescriptor[] {
  return SUB_FEATURE_REGISTRY.filter((sf) => sf.parentModule === moduleId);
}

export function parseModuleToggles(raw?: string | null): ModuleToggleMap {
  const result: ModuleToggleMap = { ...DEFAULT_MODULE_TOGGLES };
  if (!raw) return result;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (parsed && typeof parsed === 'object') {
      if (typeof parsed['economy-shop'] === 'boolean') {
        result.shop = parsed['economy-shop'];
        result.backpack = parsed['economy-shop'];
      }
      for (const key of Object.keys(DEFAULT_MODULE_TOGGLES) as Array<ModuleId | SubFeatureId>) {
        if (typeof parsed[key] === 'boolean') {
          (result as Record<string, boolean>)[key] = parsed[key] as boolean;
        }
      }
    }
  } catch {
    // ignore invalid json
  }
  for (const coreId of CORE_REQUIRED_MODULES) {
    result[coreId] = true;
  }
  return result;
}

export function loadLocalModuleToggles(): ModuleToggleMap {
  try {
    return parseModuleToggles(localStorage.getItem(LOCAL_MODULE_TOGGLES_KEY));
  } catch {
    return { ...DEFAULT_MODULE_TOGGLES };
  }
}

export function saveLocalModuleToggles(toggles: ModuleToggleMap): void {
  try {
    localStorage.setItem(LOCAL_MODULE_TOGGLES_KEY, JSON.stringify(toggles));
  } catch {
    // ignore storage quota errors
  }
}

export function isModuleEnabled(toggles: ModuleToggleMap, id: ModuleId): boolean {
  if (CORE_REQUIRED_MODULES.includes(id)) return true;
  return toggles[id] !== false;
}

/**
 * 檢查單一細部子功能是否啟用：
 * 1. 若其所屬主模組已關閉，所有細部功能自動一併停用。
 * 2. 若舊試算表尚未設定該細部功能鍵，預設為 true（100% 向下相容）。
 */
export function isSubFeatureEnabled(toggles: ModuleToggleMap, subId: SubFeatureId): boolean {
  const desc = SUB_FEATURE_REGISTRY.find((sf) => sf.id === subId);
  if (desc && !isModuleEnabled(toggles, desc.parentModule)) return false;
  return toggles[subId] !== false;
}

export function isSubFeatureEnabledGlobal(subId: SubFeatureId): boolean {
  return isSubFeatureEnabled(loadLocalModuleToggles(), subId);
}
