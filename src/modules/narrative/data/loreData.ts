import type { BattleMode, PlayerProgress } from '@core/types';

export type LeafyMood = 'glow' | 'battle' | 'sweat';

export type LeafyEventKey =
  | 'first_meet'
  | 'single_correct'
  | 'combo_3'
  | 'single_wrong'
  | 'wrong_streak_comfort'
  | 'defeat_retreat'
  | 'replay_patrol'
  | 'magnifier_used'
  | 'victory_clear';

export interface LeafyDialogueLine {
  id: string;
  text: string;
  mood: LeafyMood;
}

export const LEAFY_NPC = {
  profile: {
    id: 'leafy',
    name: '葉芽',
    englishName: 'Leafy',
    nickname: '小芽',
    title: '真理之樹的知識嫩葉精靈',
  },
  dialogues: {
    first_meet: [
      {
        id: 'fm_01',
        text: '哈囉！我是真理之樹掉下來的葉芽。遺忘之霧把大家都搞得迷迷糊糊，連我都快忘記午餐吃什麼了……總之，你負責動腦，我負責幫你加油，一起把光找回來吧！',
        mood: 'glow',
      },
      {
        id: 'fm_02',
        text: '太好了，終於等到有好奇心的見習者！別小看我頭上這片葉子，你每答對一題，它就會變超強。準備好跟我去教訓那些迷糊魔物了嗎？',
        mood: 'battle',
      },
    ],
    single_correct: [
      { id: 'sc_01', text: '漂亮！知識結晶正中目標！', mood: 'glow' },
      { id: 'sc_02', text: '不錯喔，繼續保持這個破霧節奏！', mood: 'battle' },
      { id: 'sc_03', text: '我的葉子發光啦！你超穩的！', mood: 'glow' },
    ],
    combo_3: [
      { id: 'c3_01', text: '連擊 x3！我的葉子亮到快閃瞎牠啦！', mood: 'glow' },
      { id: 'c3_02', text: '這點小霧，吹口氣就散啦！趁勝追擊！', mood: 'battle' },
      { id: 'c3_03', text: '太扯了，你腦袋裡裝的是真理之樹的根嗎？！', mood: 'glow' },
    ],
    single_wrong: [
      { id: 'sw_01', text: '遭到迷霧反噬了！別急，看懂弱點解析再反擊～', mood: 'sweat' },
      { id: 'sw_02', text: '差一點點！這隻魔物很會設陷阱，我們看穿牠！', mood: 'sweat' },
    ],
    wrong_streak_comfort: [
      {
        id: 'ws_01',
        text: '別慌！這隻怪物的煙霧彈太賊了，我們深呼吸看清楚再試一次！',
        mood: 'sweat',
      },
      {
        id: 'ws_02',
        text: '沒事沒事，我剛也差點被騙到。點開「弱點解析」，下次加倍奉還！',
        mood: 'sweat',
      },
      {
        id: 'ws_03',
        text: '這題有點狡猾對吧？別怕，我幫你擋著，慢慢想就好！',
        mood: 'battle',
      },
    ],
    defeat_retreat: [
      {
        id: 'dr_01',
        text: '霧氣太濃，先進行情報撤退！不過我們已經記下牠的弱點了，回營地整備一下，等等一定打贏！',
        mood: 'sweat',
      },
      {
        id: 'dr_02',
        text: '這次只是讓牠多囂張五分鐘！我把牠的招式都抄下來了，重新挑戰保證換牠哭！',
        mood: 'battle',
      },
    ],
    replay_patrol: [
      {
        id: 'rp_01',
        text: '警報！遺忘之霧又偷偷凝聚殘影了！來幫這區做個「防線巡邏」，順便收集星光碎片吧！',
        mood: 'battle',
      },
      {
        id: 'rp_02',
        text: '記憶會隨時間長草，魔物也是！今天來除個草，把防線顧得穩穩的！',
        mood: 'glow',
      },
    ],
    magnifier_used: [
      {
        id: 'mg_01',
        text: '破霧放大鏡啟動！幫你吹散一個假選項，剩下的就交給你啦！',
        mood: 'glow',
      },
    ],
    victory_clear: [
      {
        id: 'vc_01',
        text: '大勝利！這片區域的遺忘之霧散開了，真理之樹又亮了一格！',
        mood: 'glow',
      },
      {
        id: 'vc_02',
        text: '太帥了！迷糊魔物被我們淨化得服服貼貼，快收下星光碎片吧！',
        mood: 'battle',
      },
    ],
  } satisfies Record<LeafyEventKey, LeafyDialogueLine[]>,
};

export function getNpcLine(eventKey: LeafyEventKey): LeafyDialogueLine {
  const pool = LEAFY_NPC.dialogues[eventKey];
  return pool[Math.floor(Math.random() * pool.length)] ?? LEAFY_NPC.dialogues.first_meet[0];
}

/** 智慧共鳴稱號進階：見習學者 → 破霧旅人 → 領域騎士 → 真理守護者 */
export function getScholarTitle(level: number): { title: string; nextHint: string } {
  if (level >= 16) {
    return { title: '真理守護者', nextHint: '已達最高守望者階級' };
  }
  if (level >= 11) {
    return { title: '領域騎士', nextHint: `Lv.16 晉升「真理守護者」` };
  }
  if (level >= 6) {
    return { title: '破霧旅人', nextHint: `Lv.11 晉升「領域騎士」` };
  }
  return { title: '見習學者', nextHint: `Lv.6 晉升「破霧旅人」` };
}

/** 依領域與樓層回傳具象化學習痛點的魔物稱號 */
export function getThemedMonsterName(mode: BattleMode, floor: number): string {
  const safeFloor = Math.max(1, Math.floor(floor));
  const pools: Record<BattleMode, string[]> = {
    mandarin: ['無點史萊姆', '鬼畫符妖精', '張冠李戴獸', '文墨靈狐'],
    math: ['漏算哥布林', '度量衡幻影', '繞口令石像', '幾何星核魔像'],
    social: ['時光迷航蟹', '年代錯置幽靈', '古道迷霧獸', '時光羅盤幼龍'],
    demon: ['粗心大意魔王・混淆領主', '混沌深淵魔王・遺忘之主'],
  };
  const list = pools[mode];
  // 每逢 5 的倍數樓層由領域大頭目鎮守，其餘樓層輪替趣味痛點魔物
  const picked =
    mode !== 'demon' && safeFloor % 5 === 0
      ? list[list.length - 1]
      : list[(safeFloor - 1) % list.length];
  return `第 ${safeFloor} 層・${picked}`;
}

/** 進關前的 50 字內簡短劇情提示 */
export function getStageIntroLine(mode: BattleMode, floor: number, isReviewMode: boolean): string {
  if (isReviewMode) {
    return '遺忘之霧凝聚成舊題殘影！展開「弱點解析」，看穿魔物偽裝就能造成雙倍淨化傷害！';
  }
  if (mode === 'demon') {
    return `迷霧之塔第 ${floor} 層！由各種粗心陷阱合體而成的「混淆領主」現身，展現全科實力吧！`;
  }
  if (mode === 'mandarin') {
    return `踏入文字迷宮第 ${floor} 層，無點史萊姆與鬼畫符妖精正偷走課文字句，快用智慧共鳴淨化牠們！`;
  }
  if (mode === 'math') {
    return `抵達計算峽谷第 ${floor} 層，漏算哥布林藏起算式關鍵，仔細看清數字與單位就能一擊破霧！`;
  }
  return `航向時空群島第 ${floor} 層，歷史羅盤被迷霧遮蔽了，用你的觀察力找回臺灣與世界的線索！`;
}

export interface StoryChapter {
  step: number;
  id: string;
  name: string;
  subtitle: string;
  desc: string;
}

export const STORY_CHAPTERS: StoryChapter[] = [
  {
    step: 1,
    id: 'prologue',
    name: '序章：啟程之森',
    subtitle: '喚醒葉芽・初試身手',
    desc: '在真理之樹下遇見知識嫩葉精靈「葉芽」，學會把答對題目轉化為破霧光芒。',
  },
  {
    step: 2,
    id: 'realms',
    name: '中盤：三大知識領域',
    subtitle: '文字迷宮・計算峽谷・時空群島',
    desc: '深入三座被遺忘之霧佔領的領地，淨化迷糊魔物並收集星光碎片與徽章。',
  },
  {
    step: 3,
    id: 'mist_tower',
    name: '高潮：迷霧之塔（魔界）',
    subtitle: '挑戰全科合體・混淆領主',
    desc: '三科皆通過第 15 關後開啟迷霧之塔，直面粗心大意魔王並奪取神話／永恆裝備！',
  },
  {
    step: 4,
    id: 'dawn',
    name: '終章：黎明新生',
    subtitle: '刻名啟蒙石碑・真理守護者',
    desc: '淨化迷霧之塔並成為「真理守護者」，讓真理之樹在啟蒙大陸重現永恆光芒。',
  },
];

export function getCurrentStoryChapter(progress: PlayerProgress): number {
  const f = progress.floors ?? { mandarin: 1, math: 1, social: 1, demon: 1 };
  const totalCleared = Math.max(0, (f.mandarin ?? 1) - 1) + Math.max(0, (f.math ?? 1) - 1) + Math.max(0, (f.social ?? 1) - 1);
  if ((f.demon ?? 1) > 3 || progress.level >= 16) return 4;
  if ((f.mandarin ?? 1) > 15 && (f.math ?? 1) > 15 && (f.social ?? 1) > 15) return 3;
  if (totalCleared >= 3) return 2;
  return 1;
}

export interface ContinentLoreCard {
  id: string;
  title: string;
  unlockRequirementText: string;
  isUnlocked: (progress: PlayerProgress) => boolean;
  summary: string;
}

export const CONTINENT_LORE_CARDS: ContinentLoreCard[] = [
  {
    id: 'lore_tree',
    title: '檔案 01｜真理之樹的種子',
    unlockRequirementText: '加入守望者小隊自動解鎖',
    isUnlocked: () => true,
    summary: '啟蒙大陸中央的真理之樹，每一片發光嫩葉都記錄著孩子們「原來如此！」的那一瞬間。',
  },
  {
    id: 'lore_mandarin',
    title: '檔案 02｜文字迷宮的墨香',
    unlockRequirementText: '國語通過第 3 關解鎖',
    isUnlocked: (p) => (p.floors?.mandarin ?? 1) > 3,
    summary: '無點史萊姆其實不是壞蛋，牠只是太愛吃句號和逗號，只要幫句子補好標點牠就會乖乖睡著。',
  },
  {
    id: 'lore_math',
    title: '檔案 03｜計算峽谷的黃金比例',
    unlockRequirementText: '數學通過第 3 關解鎖',
    isUnlocked: (p) => (p.floors?.math ?? 1) > 3,
    summary: '漏算哥布林最怕兩件事：驗算紙和細心對齊小數點，只要寫下算式牠的霧氣就會立刻消散。',
  },
  {
    id: 'lore_social',
    title: '檔案 04｜時空群島的古羅盤',
    unlockRequirementText: '社會通過第 3 關解鎖',
    isUnlocked: (p) => (p.floors?.social ?? 1) > 3,
    summary: '海港廣場的巨大石羅盤，記錄了先民渡海、鐵道開通與民主萌芽的每一個歷史座標。',
  },
  {
    id: 'lore_tower',
    title: '檔案 05｜迷霧之塔的秘密',
    unlockRequirementText: '三科皆通過第 15 關解鎖',
    isUnlocked: (p) =>
      (p.floors?.mandarin ?? 1) > 15 &&
      (p.floors?.math ?? 1) > 15 &&
      (p.floors?.social ?? 1) > 15,
    summary: '混淆領主並非憑空誕生，而是由沒看清題目的急躁凝聚而成；冷靜思考就是牠最大的弱點！',
  },
  {
    id: 'lore_dawn',
    title: '檔案 06｜啟蒙石碑上的名字',
    unlockRequirementText: '通過迷霧之塔第 1 層解鎖',
    isUnlocked: (p) => (p.floors?.demon ?? 1) > 1,
    summary: '當第一道晨光穿透迷霧之塔，你的名字已刻上啟蒙石碑——這不是終點，而是更寬廣世界的起點！',
  },
];

/** 計算個人對「真理之樹・守望者小隊」的淨化光能貢獻度（0~100%） */
export function computeTruthTreeProgress(progress: PlayerProgress): {
  clearedTotal: number;
  targetTotal: number;
  percent: number;
} {
  const f = progress.floors ?? { mandarin: 1, math: 1, social: 1, demon: 1 };
  const clearedTotal =
    Math.min(15, Math.max(0, (f.mandarin ?? 1) - 1)) +
    Math.min(15, Math.max(0, (f.math ?? 1) - 1)) +
    Math.min(15, Math.max(0, (f.social ?? 1) - 1));
  const targetTotal = 45;
  return {
    clearedTotal,
    targetTotal,
    percent: Math.min(100, Math.round((clearedTotal / targetTotal) * 100)),
  };
}
