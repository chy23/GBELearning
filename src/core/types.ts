export type Subject = 'mandarin' | 'math' | 'social';

export type BattleMode = Subject | 'demon';

export type HeroClass = 'swordsman' | 'mage' | 'archer' | 'rogue';

export type QuestionType = 'true_false' | 'choice' | 'short_answer';

import type { GrowthSystemState } from '@modules/growth-synergy/logic/growthEngine';

export type UserRole = 'student' | 'teacher';

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'offline_queued' | 'error';

export const SAVE_SCHEMA_VERSION = 2;

export interface UserProfile {
  userId: string;
  role: UserRole;
  username: string;
  displayName: string;
  seatNo?: string;
  lastLogin?: string;
}

export interface AvatarConfig {
  skinColor: string;
  hairStyle: string;
  hairColor: string;
  eyeStyle: string;
  eyeColor: string;
  mouthStyle: string;
  outfitId: string;
  outfitPrimaryColor: string;
  outfitSecondaryColor: string;
  outfitPattern: 'none' | 'stripes' | 'dots' | 'stars';
  /** 主角顯示模式：統一使用 Nano Banana 精繪立繪 */
  renderMode?: 'illustrated' | 'custom_svg';
  /** 自訂精繪角色外型皮膚（'auto' 或省略時依職業與裝備階級自動切換） */
  heroSkinId?: string;
}

export interface EquipmentSlots {
  weaponId: string | null;
  armorId: string | null;
  accessoryId: string | null;
}

export interface PetState {
  petId: string;
  speciesId: string;
  nickname: string;
  level: number;
  affection: number;
  outfitId: string | null;
  accessoryId: string | null;
  isActive: boolean;
}

export interface MountState {
  mountId: string;
  unlockedAt: string;
  isEquipped: boolean;
}

export interface IslandPlacement {
  instanceId: string;
  itemId: string;
  gridX: number;
  gridY: number;
  rotation: 0 | 90 | 180 | 270;
}

export interface IslandState {
  themeId: string;
  comfortScore: number;
  placements: IslandPlacement[];
}

export interface WrongBookEntry {
  questionId: string;
  subject: Subject;
  wrongCount: number;
  lastSelected: string;
  lastWrongAt: string;
}

export interface PlayerProgress {
  schemaVersion: number;
  userId: string;
  heroClass: HeroClass;
  /** 是否已完成 Lv.10 正式轉職（轉職後永久鎖定職業，無法再變換） */
  classLocked?: boolean;
  /** 各技能等級（鍵值為 SkillId，已解鎖預設 Lv.1，可消耗技能點升級） */
  skillLevels?: Record<string, number>;
  /** 已花費之升級技能點數（每升 1 級獲得 2 點技能點） */
  spentSkillPoints?: number;
  /** 裝備無爆裝強化 (+0~+10)、外觀幻化、智慧果實與寵物心情紀錄 */
  growth?: GrowthSystemState;
  level: number;
  exp: number;
  coins: number;
  badges: Record<Subject, number>;
  floors: Record<BattleMode, number>;
  avatar: AvatarConfig;
  equipment: EquipmentSlots;
  inventoryIds: string[];
  pets: PetState[];
  mounts: MountState[];
  island: IslandState;
  wrongBook: Record<string, WrongBookEntry>;
  dailyBattleCounts: Record<string, number>;
  updatedAt: string;
}

export interface ZhuyinToken {
  char: string;
  zhuyin?: string;
}

export interface Question {
  id: string;
  subject: Subject;
  unit: string;
  type: QuestionType;
  stem: string;
  zhuyinTokens?: ZhuyinToken[];
  imageUrl?: string;
  options: string[];
  answer: string;
  /** 簡答題額外可接受的答案（例如 "120" 與 "120人"） */
  acceptedAnswers?: string[];
  /** 答錯時強制顯示的錯題說明 */
  explanation: string;
  difficulty: 1 | 2 | 3;
  /** 題庫來源中繼資料（選填，向下相容舊題庫） */
  publisher?: string;
  gradeSemester?: string;
  packName?: string;
}

export interface AnswerLog {
  logId: string;
  userId: string;
  subject: Subject;
  questionId: string;
  selectedAnswer: string;
  isCorrect: boolean;
  timeSpentSec: number;
  createdAt: string;
}

export function createDefaultProgress(userId: string): PlayerProgress {
  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    userId,
    heroClass: 'swordsman',
    classLocked: false,
    skillLevels: {},
    spentSkillPoints: 0,
    level: 1,
    exp: 0,
    coins: 100,
    badges: { mandarin: 0, math: 0, social: 0 },
    floors: { mandarin: 1, math: 1, social: 1, demon: 1 },
    avatar: {
      skinColor: '#FFE0C4',
      hairStyle: 'fluffy_short',
      hairColor: '#3B2C35',
      eyeStyle: 'sparkle',
      eyeColor: '#2563EB',
      mouthStyle: 'smile',
      outfitId: 'novice_trainee_outfit',
      outfitPrimaryColor: '#38BDF8',
      outfitSecondaryColor: '#FBBF24',
      outfitPattern: 'stars',
    },
    equipment: {
      weaponId: 'novice_wood_wand',
      armorId: 'starter_cloth',
      accessoryId: 'starter_clover',
    },
    inventoryIds: [
      'novice_wood_wand',
      'novice_trainee_outfit',
      'sw_common_blade',
      'mg_common_wand',
      'ar_common_bow',
      'rg_common_dagger',
      'starter_cloth',
      'adventurer_cape',
      'starter_clover',
    ],
    pets: [],
    mounts: [],
    island: {
      themeId: 'sunny_meadow',
      comfortScore: 0,
      placements: [],
    },
    wrongBook: {},
    dailyBattleCounts: {},
    updatedAt: new Date().toISOString(),
  };
}

/**
 * 存檔版本遷移：確保舊版（v1）存檔載入後不會缺少 wrongBook 或 dailyBattleCounts。
 */
export function migrateProgress(raw: Partial<PlayerProgress> & { userId: string }): PlayerProgress {
  const base = createDefaultProgress(raw.userId);
  return {
    ...base,
    ...raw,
    heroClass: raw.heroClass ?? base.heroClass,
    classLocked: Boolean(raw.classLocked),
    skillLevels: raw.skillLevels ?? {},
    spentSkillPoints: typeof raw.spentSkillPoints === 'number' ? raw.spentSkillPoints : 0,
    schemaVersion: SAVE_SCHEMA_VERSION,
    badges: { ...base.badges, ...(raw.badges ?? {}) },
    floors: { ...base.floors, ...(raw.floors ?? {}) },
    avatar: { ...base.avatar, ...(raw.avatar ?? {}) },
    equipment: { ...base.equipment, ...(raw.equipment ?? {}) },
    island: { ...base.island, ...(raw.island ?? {}) },
    wrongBook: raw.wrongBook ?? {},
    dailyBattleCounts: raw.dailyBattleCounts ?? {},
  };
}
