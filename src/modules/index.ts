export type ModuleId =
  | 'auth-account'
  | 'question-bank'
  | 'battle'
  | 'avatar'
  | 'skills'
  | 'pet'
  | 'mount'
  | 'island'
  | 'economy-shop'
  | 'learning-analytics'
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
  { id: 'question-bank', name: '三大領域題庫', phase: 1, description: '國語、數學、社會抽題引擎、直式注音與錯題本' },
  { id: 'battle', name: '回合制答題戰鬥', phase: 1, description: 'Phaser 3 戰鬥演出、答題攻擊、技能與獎勵結算' },
  { id: 'avatar', name: '主角捏臉與裝扮', phase: 1, description: 'SVG 紙娃娃捏臉、服裝配色設計、裝備與飾品' },
  { id: 'skills', name: '技能與職業轉職', phase: 1, description: '新手回血／攻擊技、Lv.10 正式轉職鎖定、五階職業技能樹與技能點升級（預留 3～5 人組隊定位）' },
  { id: 'pet', name: '寵物養成與換裝', phase: 1, description: '寵物領養、餵食升級、寵物專屬服裝配件與助戰屬性加成' },
  { id: 'mount', name: '坐騎收集系統', phase: 1, description: '坐騎解鎖、召喚騎乘展示與戰力／掉寶幸運加成' },
  { id: 'economy-shop', name: '商店與背包', phase: 1, description: '金幣與三領域徽章交易、道具與裝扮管理' },
  { id: 'island', name: '個人小島家園', phase: 1, description: '8×5 互動網格家園編輯器，購買並自由擺放家具提升舒適度與幸運' },
  { id: 'learning-analytics', name: '學習歷程與每日巡邏', phase: 1, description: '三科熟練度星等、守護者每日巡邏任務領獎與圖鑑收集度' },
  { id: 'teacher-admin', name: '老師管理後台', phase: 1, description: '全班 25 人進度總覽、高頻錯題統計與題庫管理', teacherOnly: true },
  { id: 'sound-vfx', name: '音效與打擊手感', phase: 1, description: '答對特效與音效控制（支援教室一鍵靜音）' },
];

export type ModuleToggleMap = Record<ModuleId, boolean>;

/** 核心模組（不可關閉，避免學生無法登入或同步存檔） */
export const CORE_REQUIRED_MODULES: ModuleId[] = ['auth-account'];

export const LOCAL_MODULE_TOGGLES_KEY = 'gbe_module_toggles_v1';

export const DEFAULT_MODULE_TOGGLES: ModuleToggleMap = {
  'auth-account': true,
  'question-bank': true,
  battle: true,
  avatar: true,
  skills: true,
  pet: true,
  mount: true,
  island: true,
  'economy-shop': true,
  'learning-analytics': true,
  'teacher-admin': true,
  'sound-vfx': true,
};

export function parseModuleToggles(raw?: string | null): ModuleToggleMap {
  const result: ModuleToggleMap = { ...DEFAULT_MODULE_TOGGLES };
  if (!raw) return result;
  try {
    const parsed = JSON.parse(raw) as Partial<Record<ModuleId, unknown>>;
    if (parsed && typeof parsed === 'object') {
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
