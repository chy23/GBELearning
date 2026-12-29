export type Subject = 'mandarin' | 'math' | 'social';

export type UserRole = 'student' | 'teacher';

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'offline_queued' | 'error';

export const SAVE_SCHEMA_VERSION = 1;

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
  mouthStyle: string;
  outfitId: string;
  outfitPrimaryColor: string;
  outfitSecondaryColor: string;
  outfitPattern: 'none' | 'stripes' | 'dots' | 'stars';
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

export interface PlayerProgress {
  schemaVersion: number;
  userId: string;
  level: number;
  exp: number;
  coins: number;
  badges: Record<Subject, number>;
  avatar: AvatarConfig;
  equipment: EquipmentSlots;
  inventoryIds: string[];
  pets: PetState[];
  mounts: MountState[];
  island: IslandState;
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
  type: 'choice' | 'true_false' | 'fill_blank';
  stem: string;
  zhuyinTokens?: ZhuyinToken[];
  imageUrl?: string;
  options: string[];
  answer: string;
  explanation: string;
  difficulty: 1 | 2 | 3;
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
    level: 1,
    exp: 0,
    coins: 100,
    badges: { mandarin: 0, math: 0, social: 0 },
    avatar: {
      skinColor: '#FDE2C4',
      hairStyle: 'short_bob',
      hairColor: '#3B2F2F',
      eyeStyle: 'bright',
      mouthStyle: 'smile',
      outfitId: 'starter_tunic',
      outfitPrimaryColor: '#38BDF8',
      outfitSecondaryColor: '#FBBF24',
      outfitPattern: 'none',
    },
    equipment: {
      weaponId: null,
      armorId: null,
      accessoryId: null,
    },
    inventoryIds: ['starter_tunic'],
    pets: [],
    mounts: [],
    island: {
      themeId: 'sunny_meadow',
      comfortScore: 0,
      placements: [],
    },
    updatedAt: new Date().toISOString(),
  };
}
