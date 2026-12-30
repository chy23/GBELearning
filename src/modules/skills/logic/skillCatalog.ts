import type { HeroClass } from '@core/types';

export type SkillTier = 'novice' | 'basic' | 'intermediate' | 'advanced' | 'divine' | 'legendary';
export type SkillKind = 'attack' | 'heal' | 'buff_heal' | 'hybrid';

/** 預留未來 3～5 人組隊副本之目標範圍定義 */
export type SkillTargetScope =
  | 'single_enemy'
  | 'all_enemies'
  | 'self'
  | 'party_all'
  | 'party_lowest_hp';

export interface SkillDefinition {
  id: string;
  name: string;
  /** 'novice' 表示全職業統一新手技能；其餘為轉職後對應職業專屬技能 */
  ownerClass: 'novice' | HeroClass;
  unlockLevel: 1 | 5 | 10 | 15 | 25 | 35 | 50;
  tier: SkillTier;
  tierLabel: string;
  kind: SkillKind;
  /** 施放後需答對幾題才能再次施放 */
  cooldownTurns: number;
  /** 基礎攻擊倍率（攻擊／複合技有效） */
  baseDmgMult: number;
  /** 每升 1 級增加之攻擊倍率 */
  dmgMultPerLv: number;
  /** 基礎回復最大血量比例（0.22 = 22%） */
  baseHealPct: number;
  /** 每升 1 級增加之回復比例 */
  healPctPerLv: number;
  /** 護盾減傷比例（0.35 = 減傷 35%，持續 2 回合） */
  shieldPct?: number;
  /** 額外星光碎片獎勵（盜賊類技能） */
  bonusCoins?: number;
  /** 是否必中暴擊 */
  guaranteedCrit?: boolean;
  /** 未來 3～5 人組隊目標範圍 */
  targetScope: SkillTargetScope;
  /** 單人戰鬥說明 */
  description: string;
  /** 未來 3～5 人組隊副本擴充效果預告 */
  partyFutureNote: string;
  /** 視覺主題色 */
  accentClass: string;
  emoji: string;
}

export interface ClassAdvancementGuide {
  id: HeroClass;
  name: string;
  tagline: string;
  partyRole: string;
  partySynergy: string;
  growthSummary: string;
  recommendedFor: string;
  colorClass: string;
  badgeClass: string;
}

export const CLASS_ADVANCEMENT_LEVEL = 10;
export const SKILL_POINTS_PER_LEVEL = 2;
export const MAX_SKILL_LEVEL = 10;

export const CLASS_ADVANCEMENT_GUIDES: ClassAdvancementGuide[] = [
  {
    id: 'swordsman',
    name: '劍士・聖盾守護者',
    tagline: '高防高血・護盾反擊・團隊最可靠的前排壁壘',
    partyRole: '前排坦克 / 護盾守護（3～5 人組隊必備）',
    partySynergy: '未來組隊副本中可嘲諷魔物、替全隊展開聖光護盾並吸收迷霧反噬傷害。',
    growthSummary: '防禦＋血量成長最高，搭配回血與減傷壁壘，容錯率全職業第一！',
    recommendedFor: '喜歡穩紮穩打、高血量不怕扣血、想保護隊友的冒險者',
    colorClass: 'from-amber-500 to-orange-500',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
  },
  {
    id: 'mage',
    name: '法師・星界奧術師',
    tagline: '超高魔攻・元素爆發・全隊魔力與治療共鳴',
    partyRole: '主力爆發 / 群體治療支援（3～5 人組隊核心）',
    partySynergy: '未來組隊副本中可施放範圍元素風暴與全隊智慧泉源回血，瞬間扭轉戰局。',
    growthSummary: '技能倍率全職業最高，後期神級與傳說技擁有毀滅級爆發力！',
    recommendedFor: '喜歡高傷害數字、華麗星辰法術與掌控戰場節奏的冒險者',
    colorClass: 'from-indigo-500 to-purple-600',
    badgeClass: 'bg-indigo-100 text-indigo-900 border-indigo-300',
  },
  {
    id: 'archer',
    name: '弓箭手・蒼穹神射手',
    tagline: '高速連射・必中破甲・團隊鼓舞與穩定輸出',
    partyRole: '遠程連擊 / 團隊增益光環（3～5 人組隊引擎）',
    partySynergy: '未來組隊副本中可為全隊附加森語疾風祝福，並用萬箭齊發穿透高防魔王。',
    growthSummary: '攻擊與幸運雙修、技能冷卻短、貫穿必暴箭讓每一題都威力十足！',
    recommendedFor: '喜歡流暢連擊節奏、攻守平衡又能兼顧掉寶幸運的冒險者',
    colorClass: 'from-emerald-500 to-teal-500',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  },
  {
    id: 'rogue',
    name: '盜賊・星辰暗影斥候',
    tagline: '極致暴擊・煙霧閃避・全職業最高掉寶與星光收益',
    partyRole: '弱點破防 / 幸運尋寶斥候（3～5 人組隊奇兵）',
    partySynergy: '未來組隊副本中可標記魔王弱點讓全隊傷害 +25%，並大幅拉高全隊掉寶運！',
    growthSummary: '最高幸運值＋高暴擊倍率＋額外星光碎片掉落，刷裝打寶效率王者！',
    recommendedFor: '喜歡高暴擊秒殺、煙霧閃避與收集傳說神話神裝的冒險者',
    colorClass: 'from-fuchsia-500 to-violet-600',
    badgeClass: 'bg-fuchsia-100 text-fuchsia-900 border-fuchsia-300',
  },
];

export const SKILL_CATALOG: SkillDefinition[] = [
  // ================= 統一新手技能（Lv.1 & Lv.5） =================
  {
    id: 'sk_novice_heal',
    name: '真理微光治癒',
    ownerClass: 'novice',
    unlockLevel: 1,
    tier: 'novice',
    tierLabel: '新手回血',
    kind: 'heal',
    cooldownTurns: 3,
    baseDmgMult: 0,
    dmgMultPerLv: 0,
    baseHealPct: 0.22,
    healPctPerLv: 0.035,
    targetScope: 'self',
    description: '凝聚真理之樹微光立即回復自身血量，危急時刻保命首選！',
    partyFutureNote: '組隊模式：可指定治療隊伍中血量最低的夥伴。',
    accentClass: 'from-emerald-400 to-teal-500',
    emoji: '💚',
  },
  {
    id: 'sk_novice_strike',
    name: '好奇之心衝擊',
    ownerClass: 'novice',
    unlockLevel: 5,
    tier: 'novice',
    tierLabel: '新手攻擊',
    kind: 'attack',
    cooldownTurns: 2,
    baseDmgMult: 1.38,
    dmgMultPerLv: 0.14,
    baseHealPct: 0,
    healPctPerLv: 0,
    targetScope: 'single_enemy',
    description: '蓄力後於下一題答對時釋放知識光束，造成強化攻擊傷害！',
    partyFutureNote: '組隊模式：與隊友同時施放可觸發「見習合擊」額外傷害。',
    accentClass: 'from-sky-400 to-blue-500',
    emoji: '⚡',
  },

  // ================= ⚔️ 劍士（10 / 15 / 25 / 35 / 50） =================
  {
    id: 'sk_sw_10',
    name: '破霧烈焰斬',
    ownerClass: 'swordsman',
    unlockLevel: 10,
    tier: 'basic',
    tierLabel: '初級技能',
    kind: 'attack',
    cooldownTurns: 2,
    baseDmgMult: 1.65,
    dmgMultPerLv: 0.16,
    baseHealPct: 0,
    healPctPerLv: 0,
    targetScope: 'single_enemy',
    description: '將烈焰劍氣灌注於答題攻擊，對魔物劈出剛猛斬擊！',
    partyFutureNote: '組隊模式：命中後吸引魔王仇恨，保護後排隊友。',
    accentClass: 'from-amber-400 to-orange-500',
    emoji: '🔥',
  },
  {
    id: 'sk_sw_15',
    name: '聖光守護壁壘',
    ownerClass: 'swordsman',
    unlockLevel: 15,
    tier: 'intermediate',
    tierLabel: '中級技能',
    kind: 'buff_heal',
    cooldownTurns: 3,
    baseDmgMult: 0,
    dmgMultPerLv: 0,
    baseHealPct: 0.2,
    healPctPerLv: 0.03,
    shieldPct: 0.45,
    targetScope: 'party_all',
    description: '立即回復血量並張開聖光護盾，大幅降低接下來 2 次迷霧反噬傷害！',
    partyFutureNote: '組隊模式：替 3～5 人全隊同時張開聖光減傷護盾。',
    accentClass: 'from-yellow-400 to-amber-500',
    emoji: '🛡️',
  },
  {
    id: 'sk_sw_25',
    name: '真理審判重擊',
    ownerClass: 'swordsman',
    unlockLevel: 25,
    tier: 'advanced',
    tierLabel: '高級技能',
    kind: 'hybrid',
    cooldownTurns: 3,
    baseDmgMult: 2.15,
    dmgMultPerLv: 0.2,
    baseHealPct: 0.1,
    healPctPerLv: 0.015,
    shieldPct: 0.35,
    targetScope: 'single_enemy',
    description: '以巨劍重擊震懾魔物，打出高額傷害同時獲得護盾與微量回復。',
    partyFutureNote: '組隊模式：削弱魔王攻擊力 25%，降低全隊承受傷害。',
    accentClass: 'from-orange-500 to-red-500',
    emoji: '⚔️',
  },
  {
    id: 'sk_sw_35',
    name: '不屈戰神領域',
    ownerClass: 'swordsman',
    unlockLevel: 35,
    tier: 'divine',
    tierLabel: '神級技能',
    kind: 'hybrid',
    cooldownTurns: 4,
    baseDmgMult: 2.65,
    dmgMultPerLv: 0.24,
    baseHealPct: 0.26,
    healPctPerLv: 0.025,
    shieldPct: 0.55,
    targetScope: 'party_all',
    description: '召喚戰神金光領域，重創魔物並同時回復大量血量與展開神級護盾！',
    partyFutureNote: '組隊模式：全隊防禦 +40% 並同步回復全隊生命值。',
    accentClass: 'from-amber-500 to-rose-600',
    emoji: '👑',
  },
  {
    id: 'sk_sw_50',
    name: '永恆聖劍・黎明裁決',
    ownerClass: 'swordsman',
    unlockLevel: 50,
    tier: 'legendary',
    tierLabel: '傳說技能',
    kind: 'hybrid',
    cooldownTurns: 4,
    baseDmgMult: 3.45,
    dmgMultPerLv: 0.3,
    baseHealPct: 0.32,
    healPctPerLv: 0.03,
    shieldPct: 0.65,
    guaranteedCrit: true,
    targetScope: 'all_enemies',
    description: '劍士終極傳說奧義！必暴聖劍從天而降，淨化迷霧並賦予不破護盾！',
    partyFutureNote: '組隊模式：對全場敵人造成聖光裁決，並賦予全隊 1 次無敵護盾。',
    accentClass: 'from-yellow-400 via-amber-500 to-rose-600',
    emoji: '🌟',
  },

  // ================= 🔮 法師（10 / 15 / 25 / 35 / 50） =================
  {
    id: 'sk_mg_10',
    name: '星光奧術彈',
    ownerClass: 'mage',
    unlockLevel: 10,
    tier: 'basic',
    tierLabel: '初級技能',
    kind: 'attack',
    cooldownTurns: 2,
    baseDmgMult: 1.75,
    dmgMultPerLv: 0.17,
    baseHealPct: 0,
    healPctPerLv: 0,
    targetScope: 'single_enemy',
    description: '凝聚高純度星光魔力，下一題答對時穿透魔物防禦造成高額魔傷！',
    partyFutureNote: '組隊模式：附帶奧術共鳴，使隊友下次魔法傷害 +15%。',
    accentClass: 'from-indigo-400 to-blue-600',
    emoji: '✨',
  },
  {
    id: 'sk_mg_15',
    name: '智慧泉源詠唱',
    ownerClass: 'mage',
    unlockLevel: 15,
    tier: 'intermediate',
    tierLabel: '中級技能',
    kind: 'buff_heal',
    cooldownTurns: 3,
    baseDmgMult: 0,
    dmgMultPerLv: 0,
    baseHealPct: 0.28,
    healPctPerLv: 0.035,
    shieldPct: 0.3,
    targetScope: 'party_all',
    description: '詠唱古老咒文召喚智慧之泉，大幅回復自身血量並附加魔力護膜！',
    partyFutureNote: '組隊模式：為 3～5 人全隊同步回復大量血量。',
    accentClass: 'from-cyan-400 to-indigo-500',
    emoji: '💧',
  },
  {
    id: 'sk_mg_25',
    name: '元素風暴漩渦',
    ownerClass: 'mage',
    unlockLevel: 25,
    tier: 'advanced',
    tierLabel: '高級技能',
    kind: 'attack',
    cooldownTurns: 3,
    baseDmgMult: 2.35,
    dmgMultPerLv: 0.22,
    baseHealPct: 0,
    healPctPerLv: 0,
    targetScope: 'all_enemies',
    description: '喚起冰火雷三元素風暴，於答對瞬間席捲戰場打出驚人爆發！',
    partyFutureNote: '組隊模式：對複數副本魔物同時造成全額範圍元素傷害。',
    accentClass: 'from-violet-500 to-indigo-600',
    emoji: '🌀',
  },
  {
    id: 'sk_mg_35',
    name: '星界真理流星',
    ownerClass: 'mage',
    unlockLevel: 35,
    tier: 'divine',
    tierLabel: '神級技能',
    kind: 'attack',
    cooldownTurns: 4,
    baseDmgMult: 2.9,
    dmgMultPerLv: 0.26,
    baseHealPct: 0,
    healPctPerLv: 0,
    guaranteedCrit: true,
    targetScope: 'all_enemies',
    description: '從星界召喚真理流星雨墜落，必中暴擊並瞬間蒸發大量魔王血量！',
    partyFutureNote: '組隊模式：全場流星轟炸並降低所有敵人魔防 30%。',
    accentClass: 'from-purple-500 to-pink-600',
    emoji: '☄️',
  },
  {
    id: 'sk_mg_50',
    name: '創世星河・真理超新星',
    ownerClass: 'mage',
    unlockLevel: 50,
    tier: 'legendary',
    tierLabel: '傳說技能',
    kind: 'hybrid',
    cooldownTurns: 4,
    baseDmgMult: 3.8,
    dmgMultPerLv: 0.34,
    baseHealPct: 0.22,
    healPctPerLv: 0.025,
    guaranteedCrit: true,
    targetScope: 'all_enemies',
    description: '法師最高傳說禁咒！引爆整片真理星河，造成極致必暴魔傷並回復元氣！',
    partyFutureNote: '組隊模式：全屏終極爆發，並重置隊友所有基礎技能冷卻！',
    accentClass: 'from-indigo-500 via-purple-600 to-pink-500',
    emoji: '🌌',
  },

  // ================= 🏹 弓箭手（10 / 15 / 25 / 35 / 50） =================
  {
    id: 'sk_ar_10',
    name: '疾風二連矢',
    ownerClass: 'archer',
    unlockLevel: 10,
    tier: 'basic',
    tierLabel: '初級技能',
    kind: 'attack',
    cooldownTurns: 2,
    baseDmgMult: 1.68,
    dmgMultPerLv: 0.16,
    baseHealPct: 0,
    healPctPerLv: 0,
    targetScope: 'single_enemy',
    description: '以風之精靈祝福連射兩箭，冷卻短、輸出極度穩定流暢！',
    partyFutureNote: '組隊模式：快速累積團隊連擊數（Combo +2）。',
    accentClass: 'from-emerald-400 to-green-600',
    emoji: '🏹',
  },
  {
    id: 'sk_ar_15',
    name: '森語祝福之風',
    ownerClass: 'archer',
    unlockLevel: 15,
    tier: 'intermediate',
    tierLabel: '中級技能',
    kind: 'buff_heal',
    cooldownTurns: 3,
    baseDmgMult: 0,
    dmgMultPerLv: 0,
    baseHealPct: 0.22,
    healPctPerLv: 0.03,
    shieldPct: 0.35,
    targetScope: 'party_all',
    description: '喚來森語清風治癒傷勢並敏捷閃避部分迷霧反噬！',
    partyFutureNote: '組隊模式：全隊攻擊力與敏捷提升 20%，持續 3 回合。',
    accentClass: 'from-teal-400 to-emerald-500',
    emoji: '🍃',
  },
  {
    id: 'sk_ar_25',
    name: '穿雲破甲箭',
    ownerClass: 'archer',
    unlockLevel: 25,
    tier: 'advanced',
    tierLabel: '高級技能',
    kind: 'attack',
    cooldownTurns: 3,
    baseDmgMult: 2.25,
    dmgMultPerLv: 0.21,
    baseHealPct: 0,
    healPctPerLv: 0,
    guaranteedCrit: true,
    targetScope: 'single_enemy',
    description: '鎖定魔物要害射出貫穿神箭，必然觸發暴擊並瓦解魔物裝甲！',
    partyFutureNote: '組隊模式：施加「破甲」狀態，全隊後續物理傷害 +25%。',
    accentClass: 'from-lime-500 to-emerald-600',
    emoji: '🎯',
  },
  {
    id: 'sk_ar_35',
    name: '萬箭齊發・流星雨',
    ownerClass: 'archer',
    unlockLevel: 35,
    tier: 'divine',
    tierLabel: '神級技能',
    kind: 'attack',
    cooldownTurns: 4,
    baseDmgMult: 2.8,
    dmgMultPerLv: 0.25,
    baseHealPct: 0,
    healPctPerLv: 0,
    guaranteedCrit: true,
    targetScope: 'all_enemies',
    description: '朝蒼穹射出星光神箭化作萬道箭雨，無差別貫穿強敵防線！',
    partyFutureNote: '組隊模式：全場高頻率貫穿箭雨，打斷魔王蓄力大招。',
    accentClass: 'from-emerald-500 to-cyan-600',
    emoji: '🌠',
  },
  {
    id: 'sk_ar_50',
    name: '蒼穹聖弓・破曉星矢',
    ownerClass: 'archer',
    unlockLevel: 50,
    tier: 'legendary',
    tierLabel: '傳說技能',
    kind: 'hybrid',
    cooldownTurns: 4,
    baseDmgMult: 3.6,
    dmgMultPerLv: 0.32,
    baseHealPct: 0.24,
    healPctPerLv: 0.025,
    guaranteedCrit: true,
    targetScope: 'all_enemies',
    description: '弓箭手傳說聖技！射出劃破黑夜的破曉之矢，必暴貫穿並同時回血！',
    partyFutureNote: '組隊模式：全隊獲得「破曉光環」（必暴＋回血）。',
    accentClass: 'from-teal-400 via-emerald-500 to-sky-600',
    emoji: '🏹',
  },

  // ================= 🗡️ 盜賊（10 / 15 / 25 / 35 / 50） =================
  {
    id: 'sk_rg_10',
    name: '影步突襲',
    ownerClass: 'rogue',
    unlockLevel: 10,
    tier: 'basic',
    tierLabel: '初級技能',
    kind: 'attack',
    cooldownTurns: 2,
    baseDmgMult: 1.72,
    dmgMultPerLv: 0.17,
    baseHealPct: 0,
    healPctPerLv: 0,
    bonusCoins: 8,
    targetScope: 'single_enemy',
    description: '化作殘影繞背突襲，造成俐落傷害並順手奪取額外星光碎片！',
    partyFutureNote: '組隊模式：為魔物標記弱點，提高隊友暴擊率。',
    accentClass: 'from-fuchsia-400 to-purple-600',
    emoji: '🗡️',
  },
  {
    id: 'sk_rg_15',
    name: '幸運煙霧彈',
    ownerClass: 'rogue',
    unlockLevel: 15,
    tier: 'intermediate',
    tierLabel: '中級技能',
    kind: 'buff_heal',
    cooldownTurns: 3,
    baseDmgMult: 0,
    dmgMultPerLv: 0,
    baseHealPct: 0.2,
    healPctPerLv: 0.03,
    shieldPct: 0.5,
    bonusCoins: 12,
    targetScope: 'party_all',
    description: '投出星光煙霧彈回復血量、高度閃避反噬，並撿回散落的星光碎片！',
    partyFutureNote: '組隊模式：全隊閃避率與掉寶幸運值大幅提升。',
    accentClass: 'from-purple-400 to-violet-600',
    emoji: '💨',
  },
  {
    id: 'sk_rg_25',
    name: '弱點連環刺',
    ownerClass: 'rogue',
    unlockLevel: 25,
    tier: 'advanced',
    tierLabel: '高級技能',
    kind: 'attack',
    cooldownTurns: 3,
    baseDmgMult: 2.3,
    dmgMultPerLv: 0.22,
    baseHealPct: 0,
    healPctPerLv: 0,
    guaranteedCrit: true,
    bonusCoins: 18,
    targetScope: 'single_enemy',
    description: '看穿魔物破綻連續精準刺擊，必然暴擊並掠奪豐厚星光碎片！',
    partyFutureNote: '組隊模式：偷取魔王強化效果轉移給我方隊友。',
    accentClass: 'from-pink-500 to-fuchsia-600',
    emoji: '💎',
  },
  {
    id: 'sk_rg_35',
    name: '幻影分身亂舞',
    ownerClass: 'rogue',
    unlockLevel: 35,
    tier: 'divine',
    tierLabel: '神級技能',
    kind: 'attack',
    cooldownTurns: 4,
    baseDmgMult: 2.85,
    dmgMultPerLv: 0.26,
    baseHealPct: 0,
    healPctPerLv: 0,
    guaranteedCrit: true,
    bonusCoins: 28,
    targetScope: 'all_enemies',
    description: '分出三道星辰幻影同時高速瞬斬，打出爆發必暴傷害與大量星光！',
    partyFutureNote: '組隊模式：標記全場魔物，使其承受全隊傷害 +25%。',
    accentClass: 'from-violet-500 to-fuchsia-600',
    emoji: '⚡',
  },
  {
    id: 'sk_rg_50',
    name: '永夜神盜・星辰絕殺',
    ownerClass: 'rogue',
    unlockLevel: 50,
    tier: 'legendary',
    tierLabel: '傳說技能',
    kind: 'hybrid',
    cooldownTurns: 4,
    baseDmgMult: 3.7,
    dmgMultPerLv: 0.33,
    baseHealPct: 0.2,
    healPctPerLv: 0.025,
    guaranteedCrit: true,
    bonusCoins: 45,
    targetScope: 'single_enemy',
    description: '盜賊傳說絕學！一閃即逝的星辰絕殺，超高必暴重創魔王並爆出巨量星光！',
    partyFutureNote: '組隊模式：必暴斬殺並替全隊額外掉落珍稀星光寶袋！',
    accentClass: 'from-fuchsia-500 via-purple-600 to-amber-500',
    emoji: '🌙',
  },
];

export const SKILL_BY_ID: Record<string, SkillDefinition> = Object.fromEntries(
  SKILL_CATALOG.map((s) => [s.id, s]),
);

export function getSkillsByClass(heroClass: HeroClass): SkillDefinition[] {
  return SKILL_CATALOG.filter((s) => s.ownerClass === heroClass).sort(
    (a, b) => a.unlockLevel - b.unlockLevel,
  );
}

export function getNoviceSkills(): SkillDefinition[] {
  return SKILL_CATALOG.filter((s) => s.ownerClass === 'novice').sort(
    (a, b) => a.unlockLevel - b.unlockLevel,
  );
}
