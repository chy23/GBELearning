import type { PlayerProgress } from '@core/types';
import {
  EQUIPMENT_BY_ID,
  EQUIPMENT_CATALOG,
  getTotalBadges,
  HERO_CLASSES,
} from '@data/catalogs/equipmentCatalog';
import { PET_SPECIES } from '@data/catalogs/petCatalog';
import { MOUNT_CATALOG } from '@data/catalogs/mountCatalog';
import { ISLAND_FURNITURE } from '@data/catalogs/islandCatalog';
import {
  computeCombatStats,
  getOwnedInventorySet,
  isNovicePlayer,
} from '@modules/economy-shop';
import { getActivePetBonus } from '@modules/pet';
import { getEquippedMountBonus } from '@modules/mount';
import { getIslandBonus } from '@modules/island';
import {
  evaluateActiveSynergies,
  getEnhanceMultiplier,
  getGearEnhanceLevel,
  getGrowthState,
} from '@modules/growth-synergy';
import { getUnlockedBattleSkills } from '@modules/skills';

export const PROFILE_MOTTOS = [
  '每答對一題，遺忘之霧就少一分！',
  '錯題不可怕，看懂直接變超強！',
  '跟寵物和坐騎一起衝上最高層！',
  '守望者小隊集合，接力打倒大魔王！',
  '每天進步一點點，就是最強冒險家！',
  '今天也要保持 5 連擊，星光拿滿滿！',
  '細心看清題目，答案就在眼前！',
  '真理之樹因我們的努力而閃耀！',
] as const;

const STORY_MOTTOS: Record<string, readonly string[]> = {
  job_life_island: [
    '今日班表準時打卡，奧客通通交給我！',
    '看完 SOP 失誤筆記，下次直接加薪！',
    '存夠創業基金，夢想觀光大樓蓋起來！',
    '阿凱店長罩著，每天業績創新高！',
    '細心結帳不找錯錢，五星好評拿滿滿！',
    '全班合資衝營收，我就是王牌店長！',
  ],
  rhythm_planet: [
    '每答對一題都是 Perfect 完美節拍！',
    '驅散走音雜訊，點亮巨蛋應援海！',
    '彩排回放練熟了，下次穩炸全場！',
    '跟著嘟嘟製作人，衝向傳奇巨星！',
  ],
  knowledge_monopoly: [
    '擲出神骰收購地產，穩當知識首富！',
    '避開財務地雷，下次收租加倍！',
    '金幣先生神助攻，絕地大翻盤！',
    '全班合力蓋起環球奇蹟地標！',
  ],
  cyber_debugger: [
    '精準輸入修復指令，病毒 Bug 全清空！',
    '看完除錯日誌，防毒效率翻倍！',
    'Bit 小幫手上線，方舟 100% 順暢運作！',
    '擊破藍屏魔王，登上工程師名人堂！',
  ],
  galactic_chef: [
    '抓到黃金比例，端出閃亮滿漢全席！',
    '翻完主廚秘傳筆記，下一鍋香到爆！',
    '阿勺師認證，打倒黑暗料理團！',
    '全班一起籌備宇宙級星際美食祭！',
  ],
  mystery_detective: [
    '真相只有一個！鐵證反駁怪盜粗心！',
    '案情重演筆記看穿破綻，一擊揭穿！',
    '夏洛克柯基出動，拼出秘密藏寶圖！',
    '細心觀察每個線索，成為傳奇名偵探！',
  ],
};

export function getProfileMottosForStory(storyId?: string): readonly string[] {
  if (storyId && STORY_MOTTOS[storyId]) return STORY_MOTTOS[storyId];
  return PROFILE_MOTTOS;
}

export interface ProfileTitleOption {
  id: string;
  label: string;
  emoji: string;
  condition: string;
  unlocked: boolean;
}

export interface StatSourceRow {
  source: string;
  atk: number;
  def: number;
  luck: number;
  hp: number;
}

export interface CharacterProfileSummary {
  isNovice: boolean;
  classLabel: string;
  activeTitle: string;
  activeMotto: string;
  unlockedTitles: ProfileTitleOption[];
  combatStats: ReturnType<typeof computeCombatStats>;
  statBreakdown: StatSourceRow[];
  totalBadges: number;
  totalClearedFloors: number;
  wrongBookCount: number;
  wrongMasteredTotal: number;
  wisdomFruits: number;
  unlockedSkillCount: number;
  maxEnhanceLevelOwned: number;
  collections: {
    gearOwned: number;
    gearTotal: number;
    petsOwned: number;
    petsTotal: number;
    mountsOwned: number;
    mountsTotal: number;
    furnitureOwned: number;
    furnitureTotal: number;
  };
}

export function getUnlockedTitles(progress: PlayerProgress, storyId?: string): ProfileTitleOption[] {
  const growth = getGrowthState(progress);
  const ownedSet = getOwnedInventorySet(progress);
  const floors = progress.floors ?? { mandarin: 1, math: 1, social: 1, demon: 1 };
  const totalCleared =
    Math.max(0, (floors.mandarin ?? 1) - 1) +
    Math.max(0, (floors.math ?? 1) - 1) +
    Math.max(0, (floors.social ?? 1) - 1) +
    Math.max(0, (floors.demon ?? 1) - 1);
  const maxEnh = Object.values(growth.enhanceLevels ?? {}).reduce((m, v) => Math.max(m, Number(v || 0)), 0);
  const synergies = evaluateActiveSynergies(progress);
  const hasForest = synergies.some((s) => s.id === 'syn_forest');

  const isJob = storyId === 'job_life_island';
  const isRhythm = storyId === 'rhythm_planet';
  const isMono = storyId === 'knowledge_monopoly';
  const isCyber = storyId === 'cyber_debugger';
  const isChef = storyId === 'galactic_chef';
  const isDet = storyId === 'mystery_detective';

  return [
    {
      id: 'novice_sprout',
      label: isJob ? '超商新兵' : isRhythm ? '地下練習生' : isMono ? '創業小資族' : isCyber ? '見習除錯員' : isChef ? '街角小當家' : isDet ? '見習小偵探' : '見習新芽',
      emoji: isJob ? '🏪' : isRhythm ? '🎤' : isMono ? '🎲' : isCyber ? '💻' : isChef ? '🍳' : isDet ? '🔍' : '🌱',
      condition: '初始解鎖',
      unlocked: true,
    },
    {
      id: 'mist_traveler',
      label: isJob ? '正職達人' : isRhythm ? '潛力新星' : isMono ? '地產新貴' : isCyber ? '防火牆工程師' : isChef ? '副主廚' : isDet ? '銀牌警探' : '破霧旅人',
      emoji: '🧭',
      condition: '角色達 Lv.5',
      unlocked: progress.level >= 5,
    },
    {
      id: 'class_graduate',
      label: isJob ? '王牌區店長' : isRhythm ? '主打偶像' : isMono ? '商業大亨' : isCyber ? '核心架構師' : isChef ? '摘星主廚' : isDet ? '首席推理師' : '正式職業者',
      emoji: '⚔️',
      condition: '達 Lv.10 並完成正式選擇職業',
      unlocked: !isNovicePlayer(progress),
    },
    {
      id: 'green_traveler',
      label: isJob ? '五星好評王' : '綠意旅人',
      emoji: '🌿',
      condition: '觸發【森林共鳴】套裝效果',
      unlocked: hasForest,
    },
    {
      id: 'weakness_buster',
      label: isJob ? 'SOP 零失誤王' : isCyber ? '除錯達人' : '弱點克星',
      emoji: '📖',
      condition: '累計完成 10 題錯題訂正',
      unlocked: growth.wrongMasteredTotal >= 10,
    },
    {
      id: 'floor_challenger',
      label: isJob ? '夢想創辦人' : isRhythm ? '傳奇巨星' : isMono ? '知識首富' : isCyber ? '方舟守護神' : isChef ? '傳奇星際食神' : isDet ? '傳奇名偵探' : '百戰勇者',
      emoji: '🏰',
      condition: '各領域累計通關 15 層',
      unlocked: totalCleared >= 15,
    },
    {
      id: 'master_smith',
      label: '星光鍛造師',
      emoji: '🔨',
      condition: '任一裝備強化達 +5 以上',
      unlocked: maxEnh >= 5,
    },
    {
      id: 'gear_collector',
      label: '秘境收藏家',
      emoji: '💎',
      condition: '背包收集達 12 件裝備以上',
      unlocked: ownedSet.size >= 12,
    },
  ];
}

export function setSelectedProfileTitle(progress: PlayerProgress, title: string): PlayerProgress {
  const g = getGrowthState(progress);
  return {
    ...progress,
    growth: {
      ...g,
      selectedTitle: title,
    },
    updatedAt: new Date().toISOString(),
  };
}

export function setSelectedProfileMotto(progress: PlayerProgress, motto: string): PlayerProgress {
  const g = getGrowthState(progress);
  return {
    ...progress,
    growth: {
      ...g,
      selectedMotto: motto,
    },
    updatedAt: new Date().toISOString(),
  };
}

export function computeCharacterProfileSummary(
  progress: PlayerProgress,
  storyId?: string,
): CharacterProfileSummary {
  const novice = isNovicePlayer(progress);
  const level = Math.max(1, progress.level || 1);
  const heroClass = progress.heroClass ?? 'swordsman';
  const classInfo = HERO_CLASSES[heroClass];
  const growth = getGrowthState(progress);
  const titles = getUnlockedTitles(progress, storyId);
  const unlockedOnes = titles.filter((t) => t.unlocked);
  const activeTitle =
    growth.selectedTitle && unlockedOnes.some((t) => t.label === growth.selectedTitle)
      ? growth.selectedTitle
      : (unlockedOnes[unlockedOnes.length - 1]?.label ?? titles[0]?.label ?? '見習新芽');
  const storyMottos = getProfileMottosForStory(storyId);
  const activeMotto = growth.selectedMotto || storyMottos[0];

  // 能力值來源拆解
  const baseRow: StatSourceRow = {
    source: `等級 Lv.${level}＋${novice ? '見習新手' : classInfo.name}`,
    atk: 18 + (level - 1) * 3 + (novice ? 6 : classInfo.bonusAtk),
    def: 6 + (level - 1) * 2 + (novice ? 4 : classInfo.bonusDef),
    luck: 4 + (level - 1) + (novice ? 6 : classInfo.bonusLuck),
    hp: 100 + (level - 1) * 12 + (novice ? 15 : classInfo.bonusHp),
  };

  let gearAtk = 0;
  let gearDef = 0;
  let gearLuck = 0;
  let gearHp = 0;
  for (const gid of [
    progress.equipment?.weaponId,
    progress.equipment?.armorId,
    progress.avatar?.outfitId,
    progress.equipment?.accessoryId,
  ]) {
    if (!gid) continue;
    const item = EQUIPMENT_BY_ID[gid];
    if (!item) continue;
    const mult = getEnhanceMultiplier(getGearEnhanceLevel(progress, gid));
    gearAtk += Math.round(item.atk * mult);
    gearDef += Math.round(item.def * mult);
    gearLuck += Math.round(item.luck * mult);
    gearHp += Math.round(item.hp * mult);
  }
  const gearRow: StatSourceRow = {
    source: '四部位裝備（含強化倍率）',
    atk: gearAtk,
    def: gearDef,
    luck: gearLuck,
    hp: gearHp,
  };

  const petBonus = getActivePetBonus(progress);
  const mountBonus = getEquippedMountBonus(progress);
  const islandBonus = getIslandBonus(progress);

  const statBreakdown: StatSourceRow[] = [
    baseRow,
    gearRow,
    { source: '出戰寵物加成', ...petBonus },
    { source: '騎乘坐騎加成', ...mountBonus },
    {
      source: '個人小島舒適度',
      atk: 0,
      def: 0,
      luck: islandBonus.luckBonus,
      hp: islandBonus.hpBonus,
    },
  ];

  const ownedSet = getOwnedInventorySet(progress);
  const gearIds = new Set(EQUIPMENT_CATALOG.map((g) => g.id));
  const gearOwned = Array.from(ownedSet).filter((id) => gearIds.has(id)).length;
  const furnitureIds = new Set(ISLAND_FURNITURE.map((f) => f.id));
  const furnitureOwned = Array.from(ownedSet).filter((id) => furnitureIds.has(id)).length;

  const floors = progress.floors ?? { mandarin: 1, math: 1, social: 1, demon: 1 };
  const totalClearedFloors =
    Math.max(0, (floors.mandarin ?? 1) - 1) +
    Math.max(0, (floors.math ?? 1) - 1) +
    Math.max(0, (floors.social ?? 1) - 1) +
    Math.max(0, (floors.demon ?? 1) - 1);

  const maxEnhanceLevelOwned = Object.values(growth.enhanceLevels ?? {}).reduce(
    (m, v) => Math.max(m, Number(v || 0)),
    0,
  );

  return {
    isNovice: novice,
    classLabel: novice ? '見習新手' : classInfo.name,
    activeTitle,
    activeMotto,
    unlockedTitles: titles,
    combatStats: computeCombatStats(progress),
    statBreakdown,
    totalBadges: getTotalBadges(progress.badges),
    totalClearedFloors,
    wrongBookCount: Object.keys(progress.wrongBook ?? {}).length,
    wrongMasteredTotal: growth.wrongMasteredTotal,
    wisdomFruits: growth.wisdomFruits,
    unlockedSkillCount: getUnlockedBattleSkills(progress).length,
    maxEnhanceLevelOwned,
    collections: {
      gearOwned,
      gearTotal: EQUIPMENT_CATALOG.length,
      petsOwned: (progress.pets ?? []).length,
      petsTotal: PET_SPECIES.length,
      mountsOwned: (progress.mounts ?? []).length,
      mountsTotal: MOUNT_CATALOG.length,
      furnitureOwned,
      furnitureTotal: ISLAND_FURNITURE.length,
    },
  };
}
