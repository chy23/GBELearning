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

export interface ModuleDescriptor {
  id: ModuleId;
  name: string;
  phase: 0 | 1 | 2 | 3;
  description: string;
  teacherOnly?: boolean;
}

export const MODULE_REGISTRY: ModuleDescriptor[] = [
  { id: 'auth-account', name: '帳號與雲端同步', phase: 0, description: '學生帳密登入、自動載入與儲存至 Google 試算表' },
  { id: 'question-bank', name: '錯題本與弱點解析', phase: 1, description: '學生錯題本介面、詳解複習與錯題特訓入口（關閉不影響戰鬥抽題）' },
  { id: 'battle', name: '回合制答題戰鬥', phase: 1, description: 'Phaser 3 戰鬥演出、答題攻擊、技能與獎勵結算' },
  { id: 'avatar', name: '主角捏臉換裝室', phase: 1, description: '高精細動漫紙娃娃自由捏臉、換裝、即時穿戴武器防具飾品，並支援精繪原畫魔法光環' },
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

export type ModuleToggleMap = Record<ModuleId, boolean>;

/** 核心模組（不可關閉，避免學生無法登入或同步存檔） */
export const CORE_REQUIRED_MODULES: ModuleId[] = ['auth-account'];

import { getChannelStorageSuffix } from '@core/channelStorage';

const CHANNEL_SUFFIX = getChannelStorageSuffix();
export const LOCAL_MODULE_TOGGLES_KEY = `gbe_module_toggles_v1${CHANNEL_SUFFIX}`;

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
};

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
      for (const key of Object.keys(DEFAULT_MODULE_TOGGLES) as ModuleId[]) {
        if (typeof parsed[key] === 'boolean') {
          result[key] = parsed[key] as boolean;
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
