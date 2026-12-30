import type { BattleMode, HeroClass, Subject } from '@core/types';
import { loadLocalStoryConfig } from './storyCatalog';

export type StoryMood = 'glow' | 'battle' | 'sweat';

export type StoryEventKey =
  | 'first_meet'
  | 'single_correct'
  | 'combo_3'
  | 'single_wrong'
  | 'wrong_streak_comfort'
  | 'defeat_retreat'
  | 'replay_patrol'
  | 'magnifier_used'
  | 'victory_clear';

export interface StoryDialogueLine {
  id: string;
  text: string;
  mood: StoryMood;
}

export interface StoryChapterSpec {
  step: number;
  id: string;
  name: string;
  subtitle: string;
  desc: string;
}

export interface StoryWorldRuntime {
  id: string;
  bannerGradient: string;
  terms: {
    currencyName: string;
    currencyUnit: string;
    expLabel: string;
    wrongBookName: string;
    dailyQuestName: string;
    classGoalTitle: string;
    classGoalUnit: string;
    retreatTitle: string;
    retreatLabel: string;
    replayLabel: string;
    magnifierName: string;
    hiddenRealmTitle: string;
    hiddenRealmDesc: string;
  };
  rankTitles: [string, string, string, string];
  chapters: StoryChapterSpec[];
  subjectCards: Record<Subject, { title: string; desc: string }>;
  monsterPools: Record<BattleMode, string[]>;
  stageIntros: Record<BattleMode | 'review', (floor: number) => string>;
  classLabels: Record<HeroClass, { name: string; tagline: string }>;
  npc: {
    id: string;
    name: string;
    nickname: string;
    title: string;
    avatarEmoji: string;
    moodLabels: Record<StoryMood, string>;
    chatCta: string;
    dialogues: Record<StoryEventKey, StoryDialogueLine[]>;
  };
}

export const STORY_WORLDS_DATA: Record<string, StoryWorldRuntime> = {
  // 1. 霧影秘境：真理之樹（預設奇幻冒險世界觀）
  learning_realm: {
    id: 'learning_realm',
    bannerGradient: 'from-blue-600 via-indigo-600 to-violet-600',
    terms: {
      currencyName: '星光碎片',
      currencyUnit: '碎片',
      expLabel: '智慧共鳴',
      wrongBookName: '弱點解析',
      dailyQuestName: '巡邏任務',
      classGoalTitle: '全班共同點亮真理之樹',
      classGoalUnit: '層淨化',
      retreatTitle: '情報撤退（重整再戰）',
      retreatLabel: '霧氣太濃，我們已記錄魔物弱點，先回營地整備再戰！',
      replayLabel: '防線巡邏',
      magnifierName: '破霧放大鏡',
      hiddenRealmTitle: '迷霧之塔（魔界混戰）',
      hiddenRealmDesc: '國語、數學、社會皆通過第 15 關後開啟，挑戰混淆領主並掉落全七階神裝！',
    },
    rankTitles: ['見習學者', '破霧旅人', '領域騎士', '真理守護者'],
    chapters: [
      {
        step: 1,
        id: 'prologue',
        name: '序章：啟程之森',
        subtitle: '喚醒葉芽・初試身手',
        desc: '在真理之樹下遇見知識嫩葉精靈「葉芽」，學會把答對題目轉化為破霧光芒。',
      },
      {
        step: 2,
        id: 'four_realms',
        name: '中盤：四大領域',
        subtitle: '淨化領地・擊退小頭目',
        desc: '深入文字迷宮、計算峽谷與時空群島，擊敗無點史萊姆與漏算哥布林。',
      },
      {
        step: 3,
        id: 'fog_tower',
        name: '高潮：迷霧之塔',
        subtitle: '綜合評量・挑戰混淆領主',
        desc: '三科皆通過第 15 關後解鎖隱藏魔界，迎戰由常見迷思合體而成的混淆領主！',
      },
      {
        step: 4,
        id: 'dawn_rebirth',
        name: '終章：黎明新生',
        subtitle: '點亮石碑・榮耀加冕',
        desc: '遺忘之霧散去，將你的名字刻上啟蒙石碑，成為傳說中的真理守護者！',
      },
    ],
    subjectCards: {
      mandarin: {
        title: '文字迷宮・文墨秘境',
        desc: '國語 6上第 1～12 課：淨化無點史萊姆與鬼畫符妖精，找回課文字句光芒',
      },
      math: {
        title: '計算峽谷・幾何要塞',
        desc: '數學 6上第 1～9 單元：擊退漏算哥布林與度量衡幻影，奪回算式結晶',
      },
      social: {
        title: '時空群島・歷史港灣',
        desc: '社會 6上第 1～4 單元：驅散古道迷霧，校準臺灣歷史與世界的時空羅盤',
      },
    },
    monsterPools: {
      mandarin: ['無點史萊姆', '鬼畫符妖精', '張冠李戴獸', '文墨靈狐'],
      math: ['漏算哥布林', '度量衡幻影', '繞口令石像', '幾何星核魔像'],
      social: ['時光迷航蟹', '年代錯置幽靈', '古道迷霧獸', '時光羅盤幼龍'],
      demon: ['粗心大意魔王・混淆領主', '混沌深淵魔王・遺忘之主'],
    },
    stageIntros: {
      review: () => '遺忘之霧凝聚成舊題殘影！展開「弱點解析」，看穿魔物偽裝就能造成雙倍淨化傷害！',
      demon: (floor) => `迷霧之塔第 ${floor} 層！由各種粗心陷阱合體而成的「混淆領主」現身，展現全科實力吧！`,
      mandarin: (floor) => `踏入文字迷宮第 ${floor} 層，無點史萊姆與鬼畫符妖精正偷走課文字句，快用智慧共鳴淨化牠們！`,
      math: (floor) => `抵達計算峽谷第 ${floor} 層，漏算哥布林藏起算式關鍵，仔細看清數字與單位就能一擊破霧！`,
      social: (floor) => `航向時空群島第 ${floor} 層，歷史羅盤被迷霧遮蔽了，用你的觀察力找回臺灣與世界的線索！`,
    },
    classLabels: {
      swordsman: { name: '劍士', tagline: '高防高血・護盾守護' },
      mage: { name: '法師', tagline: '超高魔攻・元素爆發' },
      archer: { name: '弓箭手', tagline: '高速連射・團隊鼓舞' },
      rogue: { name: '盜賊', tagline: '極致暴擊・幸運尋寶' },
    },
    npc: {
      id: 'leafy',
      name: '葉芽',
      nickname: '小芽',
      title: '真理之樹的知識嫩葉精靈',
      avatarEmoji: '🌱',
      moodLabels: {
        glow: '葉芽・共鳴發光',
        battle: '葉芽・破霧應援',
        sweat: '葉芽・暖心擋招',
      },
      chatCta: '點小芽聊聊 ▸',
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
          { id: 'ws_01', text: '別慌！這隻怪物的煙霧彈太賊了，我們深呼吸看清楚再試一次！', mood: 'sweat' },
          { id: 'ws_02', text: '沒事沒事，我剛也差點被騙到。點開「弱點解析」，下次加倍奉還！', mood: 'sweat' },
          { id: 'ws_03', text: '這題有點狡猾對吧？別怕，我幫你擋著，慢慢想就好！', mood: 'battle' },
        ],
        defeat_retreat: [
          { id: 'dr_01', text: '霧氣太濃，先進行情報撤退！不過我們已經記下牠的弱點了，回營地整備一下，等等一定打贏！', mood: 'sweat' },
          { id: 'dr_02', text: '這次只是讓牠多囂張五分鐘！我把牠的招式都抄下來了，重新挑戰保證換牠哭！', mood: 'battle' },
        ],
        replay_patrol: [
          { id: 'rp_01', text: '警報！遺忘之霧又偷偷凝聚殘影了！來幫這區做個「防線巡邏」，順便收集星光碎片吧！', mood: 'battle' },
          { id: 'rp_02', text: '記憶會隨時間長草，魔物也是！今天來除個草，把防線顧得穩穩的！', mood: 'glow' },
        ],
        magnifier_used: [
          { id: 'mg_01', text: '破霧放大鏡啟動！幫你吹散一個假選項，剩下的就交給你啦！', mood: 'glow' },
        ],
        victory_clear: [
          { id: 'vc_01', text: '大勝利！這片區域的遺忘之霧散開了，真理之樹又亮了一格！', mood: 'glow' },
          { id: 'vc_02', text: '太帥了！迷糊魔物被我們淨化得服服貼貼，快收下星光碎片吧！', mood: 'battle' },
        ],
      },
    },
  },

  // 2. 夢想打工島：職人進化論
  job_life_island: {
    id: 'job_life_island',
    bannerGradient: 'from-amber-500 via-orange-500 to-rose-500',
    terms: {
      currencyName: '打工薪資',
      currencyUnit: '元',
      expLabel: '職人評價',
      wrongBookName: 'SOP 失誤筆記',
      dailyQuestName: '今日班表',
      classGoalTitle: '全班合資蓋夢幻觀光大樓',
      classGoalUnit: '件委託',
      retreatTitle: '今日打烊休息',
      retreatLabel: '體力透支啦！先把客訴筆記收好，明天精神飽滿再來賺回這筆！',
      replayLabel: '熟客回訪',
      magnifierName: '前輩支援券',
      hiddenRealmTitle: '年度大案・市集策劃戰',
      hiddenRealmDesc: '三大商圈皆完成第 15 件委託後解鎖！正面解決連環改稿的「終極大奧客」，賺進超狂獎金與神裝！',
    },
    rankTitles: ['實習生', '正職達人', '區店長', '創辦人'],
    chapters: [
      {
        step: 1,
        id: 'prologue',
        name: '序章：超商新兵',
        subtitle: '結帳找零・領取第一筆時薪',
        desc: '拿到人生第一張打工證，跟著阿凱店長學會接待客人與完成基本任務！',
      },
      {
        step: 2,
        id: 'four_districts',
        name: '中盤：四大商圈',
        subtitle: '接委託・解決奧客難題',
        desc: '前往文青書店街、會計金融區與市政觀光區，解決錯字合約與找錯錢危機。',
      },
      {
        step: 3,
        id: 'annual_project',
        name: '高潮：年度大案',
        subtitle: '市集策劃・迎戰終極大奧客',
        desc: '承接全鎮最大市集策劃案，完美處理連鎖突發狀況與改稿魔王！',
      },
      {
        step: 4,
        id: 'ace_manager',
        name: '終章：王牌店長',
        subtitle: '存夠基金・開創招牌店面',
        desc: '累積滿滿評價與營收，成為夢想小鎮最閃亮的王牌創辦人！',
      },
    ],
    subjectCards: {
      mandarin: {
        title: '文青書店街・文字委託',
        desc: '國語委託：解決錯字合約客、雞同鴨講外送員與標點消失的菜單！',
      },
      math: {
        title: '會計金融區・精算任務',
        desc: '數學委託：修好找錯錢的收銀機、搞定單位亂跳批發商與特價算術大魔王！',
      },
      social: {
        title: '市政觀光區・導覽案場',
        desc: '社會委託：完成臺灣歷史導覽、市政規劃與觀光客諮詢任務！',
      },
    },
    monsterPools: {
      mandarin: ['錯字合約客', '雞同鴨講外送員', '標點消失的菜單', '挑剔主編'],
      math: ['找錯錢的收銀機', '單位亂跳的批發商', '算錯帳實習生', '特價算術大魔王'],
      social: ['迷路觀光客', '搞混法規的檢查員', '路線大打結導遊', '市政評鑑專員'],
      demon: ['連環改稿・終極大奧客', '年度總檢驗・魔鬼業主'],
    },
    stageIntros: {
      review: () => '打開「SOP 失誤筆記」！這題上次差點被客訴，今天看懂流程直接加薪結案！',
      demon: (floor) => `年度市集大案第 ${floor} 關！連環要求改稿的「終極大奧客」上門了，穩住陣腳拿出專業！`,
      mandarin: (floor) => `抵達文青書店街第 ${floor} 號案場！合約和菜單又出包啦，發揮文字功力火速搞定！`,
      math: (floor) => `會計金融區第 ${floor} 關！收銀機和批發商報表大亂，看清楚數字與單位準沒錯！`,
      social: (floor) => `市政觀光區第 ${floor} 關！外賓團準備進場，靠你的歷史地理知識完美導覽！`,
    },
    classLabels: {
      swordsman: { name: '店長學徒', tagline: '耐操抗壓・穩健控場' },
      mage: { name: '精算會計師', tagline: '神速解案・高效率產出' },
      archer: { name: '行銷企劃師', tagline: '精準提案・好評連連' },
      rogue: { name: '王牌業務員', tagline: '超高小費・談單大師' },
    },
    npc: {
      id: 'akai',
      name: '阿凱店長',
      nickname: '阿凱',
      title: '夢想小鎮的熱血鴨舌帽店長',
      avatarEmoji: '🧢',
      moodLabels: {
        glow: '阿凱店長・好評加薪',
        battle: '阿凱店長・熱血打氣',
        sweat: '阿凱店長・先喝珍奶',
      },
      chatCta: '找店長聊聊 ▸',
      dialogues: {
        first_meet: [
          {
            id: 'jl_fm_01',
            text: '喲！新來的實習生，歡迎光臨夢想打工島！喝口珍奶提提神，今天外面奧客不少，但只要你把題目解對，時薪、小費跟好評我全罩你！',
            mood: 'glow',
          },
          {
            id: 'jl_fm_02',
            text: '第一天上工別緊張！我雖然愛唸你粗心，但其實超看好你的！準備好接第一張委託賺零用錢了嗎？',
            mood: 'battle',
          },
        ],
        single_correct: [
          { id: 'jl_sc_01', text: '水啦！這單收得超漂亮，客人直接五星好評！', mood: 'glow' },
          { id: 'jl_sc_02', text: '專業！你的時薪我看很快就要破表囉！', mood: 'battle' },
          { id: 'jl_sc_03', text: '不愧是我帶出來的實習生，效率一級棒！', mood: 'glow' },
        ],
        combo_3: [
          { id: 'jl_c3_01', text: '連解三單！今天店裡業績靠你扛了，等等請你喝珍奶加珍珠！', mood: 'glow' },
          { id: 'jl_c3_02', text: '奧客排隊也擋不住你，這就是王牌職人的氣勢！', mood: 'battle' },
        ],
        single_wrong: [
          { id: 'jl_sw_01', text: '哎呀！被記了一筆客訴警告，別灰心，看看 SOP 再重來就好！', mood: 'sweat' },
          { id: 'jl_sw_02', text: '小失誤而已，薪水一毛都沒扣！看清楚需求再結帳～', mood: 'sweat' },
        ],
        wrong_streak_comfort: [
          { id: 'jl_ws_01', text: '深呼吸～這客人需求寫得超模糊我也看錯兩次，我幫你擋一下，慢慢想！', mood: 'sweat' },
          { id: 'jl_ws_02', text: '別慌別慌！記進「SOP 失誤筆記」，下次遇到同類案件直接加薪！', mood: 'battle' },
        ],
        defeat_retreat: [
          { id: 'jl_dr_01', text: '體力透支啦，今日先打烊休息！客訴筆記收好，明天精神飽滿再來賺回這筆！', mood: 'sweat' },
          { id: 'jl_dr_02', text: '店長核准提早下班！先回宿舍休息整備，明天換我們叫大奧客閉嘴！', mood: 'battle' },
        ],
        replay_patrol: [
          { id: 'jl_rp_01', text: '叮咚！有熟客回訪啦！順便例行盤點一下，工作越熟練小費給越高喔！', mood: 'glow' },
        ],
        magnifier_used: [
          { id: 'jl_mg_01', text: '前輩支援券生效！阿凱店長幫你刪掉一個雷選項，剩下的交給你啦！', mood: 'glow' },
        ],
        victory_clear: [
          { id: 'jl_vc_01', text: '收工結帳！這件大案完美搞定，全班觀光大樓進度又往上一層啦！', mood: 'glow' },
        ],
      },
    },
  },

  // 3. 律動星系：節拍練習生
  rhythm_planet: {
    id: 'rhythm_planet',
    bannerGradient: 'from-fuchsia-600 via-pink-500 to-indigo-600',
    terms: {
      currencyName: '粉絲應援光',
      currencyUnit: 'Like',
      expLabel: '人氣值',
      wrongBookName: '彩排回放',
      dailyQuestName: '今日練舞打卡',
      classGoalTitle: '全班解鎖巨蛋萬人燈海',
      classGoalUnit: '場安可',
      retreatTitle: '中場休息調整',
      retreatLabel: '音響稍微有點狀況，我們先回後台喝口水對拍子，等一下重新登台！',
      replayLabel: '安可加場',
      magnifierName: '降噪耳機',
      hiddenRealmTitle: '巨蛋總決賽・走音決戰',
      hiddenRealmDesc: '三大舞台皆通過第 15 場後解鎖！正面對決專讓人冷場的「大跑調魔王」，點亮整座星系應援海！',
    },
    rankTitles: ['練習生', '潛力新星', '主打偶像', '傳奇巨星'],
    chapters: [
      {
        step: 1,
        id: 'prologue',
        name: '序章：地下練習室',
        subtitle: '踩準節拍・解鎖專屬麥克風',
        desc: '在嘟嘟製作人指導下完成暖身，準備好迎接全星系的第一道聚光燈！',
      },
      {
        step: 2,
        id: 'four_stages',
        name: '中盤：四大巡迴舞台',
        subtitle: '歌詞・節拍・音樂節巡演',
        desc: '挑戰歌詞創作坊、節拍計算廳與世界音樂節，用完美合聲驅散走音雜訊！',
      },
      {
        step: 3,
        id: 'dome_final',
        name: '高潮：巨蛋總決賽',
        subtitle: '萬人舞台・對決大跑調魔王',
        desc: '迎戰由所有干擾音合體的大跑調魔王，用知識節拍炒熱全場！',
      },
      {
        step: 4,
        id: 'legend_idol',
        name: '終章：傳奇巨星',
        subtitle: '應援海點亮・專屬安可演唱會',
        desc: '讓整顆律動星重新響起完美旋律，舉辦屬於你的傳奇安可演唱會！',
      },
    ],
    subjectCards: {
      mandarin: {
        title: '歌詞創作坊・文字韻律',
        desc: '國語舞台：擊退吃掉歌詞的「忘詞怪」與亂押韻的「結巴精靈」！',
      },
      math: {
        title: '節拍計算廳・律動算術',
        desc: '數學舞台：征服拍子數錯的「搶拍史萊姆」與節奏大亂「錯拍節拍器」！',
      },
      social: {
        title: '世界音樂節・巡迴文化',
        desc: '社會舞台：探索歷史與世界文化脈絡，點燃各地粉絲的應援熱情！',
      },
    },
    monsterPools: {
      mandarin: ['忘詞怪', '結巴精靈', '漏字合音獸', '走音作詞人'],
      math: ['搶拍史萊姆', '錯拍節拍器', '拍數混亂鼓手', '節奏變形蟲'],
      social: ['冷場廣播員', '斷訊舞台機', '失聲DJ', '巡演迷航怪'],
      demon: ['大跑調魔王・雜訊混音師', '寂靜深淵・無聲領主'],
    },
    stageIntros: {
      review: () => '進入「彩排回放」！把這段有點掉拍的副歌練熟，下次登台穩炸全場！',
      demon: (floor) => `巨蛋總決賽第 ${floor} 輪！干擾音合體的「大跑調魔王」降臨，用 Perfect 合聲震翻全場！`,
      mandarin: (floor) => `歌詞創作坊第 ${floor} 場開演！忘詞怪正偷吃歌詞，用你的語文節奏補回每一句！`,
      math: (floor) => `節拍計算廳第 ${floor} 場！搶拍史萊姆搞亂速度，精準算出答案就是最帥的節拍！`,
      social: (floor) => `世界音樂節第 ${floor} 站！聚光燈已打亮，展現你對歷史與社會的舞台魅力！`,
    },
    classLabels: {
      swordsman: { name: '主舞擔當', tagline: '穩健氣場・全場焦點' },
      mage: { name: '高音主唱', tagline: '天籟爆發・震撼全場' },
      archer: { name: '節拍製作人', tagline: '神準踩點・流暢編曲' },
      rogue: { name: '舞台 Rapper', tagline: '爆棚魅力・粉絲狂刷讚' },
    },
    npc: {
      id: 'dudu',
      name: '嘟嘟',
      nickname: 'Dudu',
      title: '耳機精靈・王牌音樂製作人',
      avatarEmoji: '🎧',
      moodLabels: {
        glow: '嘟嘟・PERFECT!',
        battle: '嘟嘟・全場尖叫',
        sweat: '嘟嘟・重對拍子',
      },
      chatCta: '跟製作人聊聊 ▸',
      dialogues: {
        first_meet: [
          {
            id: 'rp_fm_01',
            text: 'Yo! 我是耳機精靈製作人嘟嘟！走音雜訊把律動星的燈海都偷走了，準備好跟我一起答題踩拍、炸翻巨蛋了嗎？3、2、1，Action!',
            mood: 'glow',
          },
          {
            id: 'rp_fm_02',
            text: '歡迎出道，未來巨星！你答對的每一題都是超閃耀的 Perfect 合聲，全場觀眾已經拿好應援棒等你開場囉！',
            mood: 'battle',
          },
        ],
        single_correct: [
          { id: 'rp_sc_01', text: 'PERFECT！這個拍點超準，台下燈海亮爆啦！', mood: 'glow' },
          { id: 'rp_sc_02', text: '哇喔！這句高音穩得跟錄音室一樣！', mood: 'battle' },
        ],
        combo_3: [
          { id: 'rp_c3_01', text: 'COMBO x3！全場大喊安可，粉絲應援光瘋狂刷屏啦！', mood: 'glow' },
          { id: 'rp_c3_02', text: '這就是 C 位氣勢！雜訊怪物完全被你的氣場輾壓了！', mood: 'battle' },
        ],
        single_wrong: [
          { id: 'rp_sw_01', text: '小小掉拍沒關係！我們把副歌重聽一次馬上就能抓準～', mood: 'sweat' },
        ],
        wrong_streak_comfort: [
          { id: 'rp_ws_01', text: '別緊張！這段節奏本來就超難抓，打開「彩排回放」，下次直接炸翻全場！', mood: 'sweat' },
          { id: 'rp_ws_02', text: '製作人幫你降噪一下！深呼吸看準提示再出發！', mood: 'battle' },
        ],
        defeat_retreat: [
          { id: 'rp_dr_01', text: '音響稍微有點狀況，先中場休息調整！回後台喝口水對一下拍子，等一下重新登台！', mood: 'sweat' },
        ],
        replay_patrol: [
          { id: 'rp_rp_01', text: '安可加場開始！越熟練的舞台應援分數就越高喔，Let’s Go！', mood: 'glow' },
        ],
        magnifier_used: [
          { id: 'rp_mg_01', text: '降噪耳機啟動！幫你過濾掉一個雜訊錯誤選項！', mood: 'glow' },
        ],
        victory_clear: [
          { id: 'rp_vc_01', text: 'Encore 大成功！全場掌聲雷動，巨蛋應援燈海又亮了一大片！', mood: 'glow' },
        ],
      },
    },
  },

  // 4. 知識大富翁：億萬地產王
  knowledge_monopoly: {
    id: 'knowledge_monopoly',
    bannerGradient: 'from-emerald-600 via-teal-600 to-amber-500',
    terms: {
      currencyName: '富豪幣',
      currencyUnit: '$',
      expLabel: '總資產',
      wrongBookName: '理財健檢報告',
      dailyQuestName: '每日簽到領股息',
      classGoalTitle: '全班合建環球奇蹟地標',
      classGoalUnit: '棟地標',
      retreatTitle: '申請融資重整',
      retreatLabel: '現金流暫時卡關，銀行已為你凍結債務並整理好「理財健檢」，重新佈局再翻盤！',
      replayLabel: '收租巡視',
      magnifierName: '排雷卡',
      hiddenRealmTitle: '財閥總決戰・中央廣場',
      hiddenRealmDesc: '三大環線皆買下第 15 塊地產後解鎖！正面對決「壟斷大富豪」，爭奪億萬傳奇地產王寶座！',
    },
    rankTitles: ['小資族', '地產新貴', '商業大亨', '知識首富'],
    chapters: [
      {
        step: 1,
        id: 'prologue',
        name: '序章：起點銀行',
        subtitle: '領取資金・買下第一塊地',
        desc: '在金幣先生的指引下領取起始資金，擲出神骰完成第一次完美收購！',
      },
      {
        step: 2,
        id: 'four_loops',
        name: '中盤：四大環線',
        subtitle: '收購地產・蓋起知識地標',
        desc: '繞行圖書館大街、金融交易所與環球觀光線，趕走黑心建商與漏洞律師！',
      },
      {
        step: 3,
        id: 'tycoon_clash',
        name: '高潮：財閥總決戰',
        subtitle: '中央廣場・資產大 PK',
        desc: '正面對決霸佔中央廣場的壟斷大富豪，用機智策略上演神翻盤！',
      },
      {
        step: 4,
        id: 'knowledge_billionaire',
        name: '終章：知識首富',
        subtitle: '全圖地標・傳奇大亨誕生',
        desc: '達成富豪群島全地圖建設，把你的大名刻進環球奇蹟地標！',
      },
    ],
    subjectCards: {
      mandarin: {
        title: '圖書館大街・合約智謀',
        desc: '國語地段：識破文字遊戲合約怪，擊敗專吃條款標點的「漏洞律師」！',
      },
      math: {
        title: '金融交易所・億萬精算',
        desc: '數學地段：踢爆偷改利率的「黑心銀行家」與亂算坪數的「灌水建商」！',
      },
      social: {
        title: '環球觀光線・地標佈局',
        desc: '社會地段：精通臺灣與世界人文歷史，將整條觀光大街升級成摩天大樓！',
      },
    },
    monsterPools: {
      mandarin: ['文字遊戲合約怪', '漏洞律師', '咬文嚼字經紀人', '條款陷阱王'],
      math: ['黑心銀行家', '灌水建商', '利率魔術師', '稅務怪獸'],
      social: ['觀光黃牛怪', '封路路障員', '山寨地標商', '環球炒房客'],
      demon: ['壟斷大富豪・財閥魔王', '億萬陷阱王・中央霸主'],
    },
    stageIntros: {
      review: () => '打開「理財健檢報告」！避開以前的財務地雷，這次答對收租直接翻倍！',
      demon: (floor) => `財閥總決戰第 ${floor} 關！「壟斷大富豪」設下天價路障，擲出知識神骰神翻盤！`,
      mandarin: (floor) => `抵達圖書館大街第 ${floor} 號地段！漏洞律師正想偷改合約，看清每個字句反將一軍！`,
      math: (floor) => `金融交易所第 ${floor} 關！黑心銀行家偷改利率，算出正確數字守住你的資產！`,
      social: (floor) => `環球觀光線第 ${floor} 站！掌握歷史地理情報，立刻蓋起屬於你的地標建築！`,
    },
    classLabels: {
      swordsman: { name: '地產建築師', tagline: '穩健收租・高防抗跌' },
      mage: { name: '金融精算師', tagline: '爆發獲利・神速翻盤' },
      archer: { name: '地標策劃師', tagline: '精準佈局・穩步擴張' },
      rogue: { name: '機會操盤手', tagline: '暴擊神骰・滿手好運' },
    },
    npc: {
      id: 'mr_coin',
      name: '金幣先生',
      nickname: 'Mr. Coin',
      title: '富豪群島的機智老管家',
      avatarEmoji: '🎩',
      moodLabels: {
        glow: '金幣先生・資產暴漲',
        battle: '金幣先生・擲出神骰',
        sweat: '金幣先生・凍結風險',
      },
      chatCta: '請教老管家 ▸',
      dialogues: {
        first_meet: [
          {
            id: 'km_fm_01',
            text: '日安，未來的知識首富！我是管家金幣先生。這座富豪群島正被炒房團霸佔，答對題目就能擲出神骰收購黃金地段，準備好大顯身手了嗎？',
            mood: 'glow',
          },
          {
            id: 'km_fm_02',
            text: '您的起始資金已經入帳！只要避開陷阱卡、善用智慧策略，下一個擁有整條街摩天大樓的人就是您！',
            mood: 'battle',
          },
        ],
        single_correct: [
          { id: 'km_sc_01', text: '漂亮的一手！成功收購黃金地段，富豪幣入帳！', mood: 'glow' },
          { id: 'km_sc_02', text: '神骰六點！對手的臉都綠啦，繼續擴張！', mood: 'battle' },
        ],
        combo_3: [
          { id: 'km_c3_01', text: '連贏三回合！整條大街即將升格成您的摩天大樓王國！', mood: 'glow' },
          { id: 'km_c3_02', text: '太精彩了，這波操作簡直是財經教科書等級的翻盤！', mood: 'battle' },
        ],
        single_wrong: [
          { id: 'km_sw_01', text: '哎呀，不小心踩到過路費陷阱卡！看看明細，下次一定加倍賺回來！', mood: 'sweat' },
        ],
        wrong_streak_comfort: [
          { id: 'km_ws_01', text: '投資難免遇到波動，老管家替您開一份「理財健檢報告」，看穿地雷就能穩賺不賠！', mood: 'sweat' },
          { id: 'km_ws_02', text: '別急，我還留著一張好牌在袖口，冷靜思考再擲出下一顆神骰！', mood: 'battle' },
        ],
        defeat_retreat: [
          { id: 'km_dr_01', text: '現金流暫時卡關，銀行已協助您「申請融資重整」並凍結債務！整理好報告，下一局強勢翻盤！', mood: 'sweat' },
        ],
        replay_patrol: [
          { id: 'km_rp_01', text: '又到了地產升級與收租巡視的日子，每重刷一次就把平房升級成摩天大樓吧！', mood: 'glow' },
        ],
        magnifier_used: [
          { id: 'km_mg_01', text: '排雷卡發動！已為您排除一個高額罰金陷阱選項！', mood: 'glow' },
        ],
        victory_clear: [
          { id: 'km_vc_01', text: '恭喜大獲全勝！整條街都是您的地標，全班環球奇蹟地標進度大幅提升！', mood: 'glow' },
        ],
      },
    },
  },

  // 5. 數位方舟：除錯特攻隊
  cyber_debugger: {
    id: 'cyber_debugger',
    bannerGradient: 'from-cyan-600 via-sky-700 to-indigo-900',
    terms: {
      currencyName: '數據晶幣',
      currencyUnit: 'Byte',
      expLabel: '算力值',
      wrongBookName: '除錯日誌 (Debug Log)',
      dailyQuestName: '日常系統體檢',
      classGoalTitle: '全班解鎖全頻寬超級伺服器',
      classGoalUnit: '區修復',
      retreatTitle: '安全模式重啟',
      retreatLabel: '系統偵測到高強度雜訊，已自動存檔漏洞位置並安全撤回基地，整備完畢隨時重戰！',
      replayLabel: '系統定期掃毒',
      magnifierName: '掃毒濾鏡',
      hiddenRealmTitle: '主控塔防火牆・終極藍屏戰',
      hiddenRealmDesc: '三大核心磁區皆修復至第 15 層後解鎖！正面對決讓系統大當機的「終極藍屏魔王」，奪取傳說神裝！',
    },
    rankTitles: ['見習除錯員', '防火牆工程師', '核心架構師', '方舟守護神'],
    chapters: [
      {
        step: 1,
        id: 'prologue',
        name: '序章：新手訓練伺服器',
        subtitle: '連線測試・發射修復代碼',
        desc: '領取最高權限終端機，與像素機器貓 Bit 小幫手一起完成第一次系統除錯！',
      },
      {
        step: 2,
        id: 'four_sectors',
        name: '中盤：四大核心磁區',
        subtitle: '語料庫・處理器・資料庫修復',
        desc: '深入語料庫陣列、運算處理器與全球資料庫，清除吞字木馬與溢位哥布林！',
      },
      {
        step: 3,
        id: 'firewall_tower',
        name: '高潮：主控塔防火牆',
        subtitle: '綜合除錯・對決終極藍屏魔王',
        desc: '與專攻粗心與未存檔的終極藍屏魔王正面交鋒，寫下最強修復指令！',
      },
      {
        step: 4,
        id: 'system_reboot',
        name: '終章：系統重啟完成',
        subtitle: '100% 順暢・傳奇工程師名人堂',
        desc: '數位方舟全面恢復運作，你的玩家 ID 將永久刻上「傳奇工程師名人堂」！',
      },
    ],
    subjectCards: {
      mandarin: {
        title: '語料庫陣列・語文除錯',
        desc: '國語磁區：清除吃掉標點的「吞字木馬」與製造錯別字的「亂碼史萊姆」！',
      },
      math: {
        title: '運算處理器・演算法修復',
        desc: '數學磁區：修復讓小數點亂跑的「溢位哥布林」與公式反轉的「死循環機甲」！',
      },
      social: {
        title: '全球資料庫・歷史還原',
        desc: '社會磁區：還原被病毒加密的臺灣與世界檔案，守護數位方舟的雲端記憶！',
      },
    },
    monsterPools: {
      mandarin: ['吞字木馬', '亂碼史萊姆', '斷句病毒蟲', '雜訊字庫怪'],
      math: ['溢位哥布林', '死循環機甲', '小數點蠕蟲', '錯誤演算法核心'],
      social: ['歷史空白木馬', '座標偏移蟲', '加密檔案怪', '防火牆干擾機'],
      demon: ['終極藍屏魔王・系統崩潰者', '深網黑洞・零日領主'],
    },
    stageIntros: {
      review: () => '開啟「除錯日誌 (Debug Log)」！已定位上次漏洞位置，這次雙倍清理同型病毒！',
      demon: (floor) => `主控塔防火牆第 ${floor} 層！「終極藍屏魔王」發動當機風暴，輸入精準 Patch 擊破牠！`,
      mandarin: (floor) => `連線語料庫陣列第 ${floor} 磁區！吞字木馬正啃食標點與字句，立刻發射修復代碼！`,
      math: (floor) => `進入運算處理器第 ${floor} 磁區！溢位哥布林讓數字大亂，冷靜驗算就能秒殺 Bug！`,
      social: (floor) => `掃描全球資料庫第 ${floor} 磁區！歷史檔案出現空白區塊，靠你的知識還原真相！`,
    },
    classLabels: {
      swordsman: { name: '防火牆守衛', tagline: '高穩防禦・堅不可摧' },
      mage: { name: '核心演算法師', tagline: '高頻算力・瞬間除錯' },
      archer: { name: '網路狙擊手', tagline: '精準定位・連環修復' },
      rogue: { name: '白帽滲透師', tagline: '漏洞暴擊・晶幣滿載' },
    },
    npc: {
      id: 'bit_cat',
      name: 'Bit 小幫手',
      nickname: 'Bit',
      title: '像素機器貓・數位方舟系統精靈',
      avatarEmoji: '🤖',
      moodLabels: {
        glow: 'Bit (^ω^)・修復成功',
        battle: 'Bit (ง •̀_•́)ง・火力除錯',
        sweat: 'Bit (・_・;)・安全防護',
      },
      chatCta: '跟 Bit 連線 ▸',
      dialogues: {
        first_meet: [
          {
            id: 'cd_fm_01',
            text: '逼逼～(^ω^) 連線成功！我是像素機器貓 Bit！病毒蟲把數位方舟搞得亂七八糟，快拿起最高權限終端機，跟我一起發射修復指令吧！',
            mood: 'glow',
          },
          {
            id: 'cd_fm_02',
            text: '歡迎報到，見習除錯員！(ง •̀_•́)ง 你每答對一題就是一段超帥的 Patch，讓那些亂碼木馬見識一下你的算力吧！',
            mood: 'battle',
          },
        ],
        single_correct: [
          { id: 'cd_sc_01', text: 'Patch 套用成功！(^▽^) 病毒血條瞬間掉一大格！', mood: 'glow' },
          { id: 'cd_sc_02', text: '0 Error 0 Warning！這個精準度簡直是神級工程師！', mood: 'battle' },
        ],
        combo_3: [
          { id: 'cd_c3_01', text: 'COMBO x3！算力超頻飆升，防火牆全線綠燈！(★ω★)', mood: 'glow' },
          { id: 'cd_c3_02', text: '連環除錯太猛啦，病毒蟲準備打包退散了！', mood: 'battle' },
        ],
        single_wrong: [
          { id: 'cd_sw_01', text: '(・_・;) 偵測到雜訊干擾，穩定度微降！看一眼除錯日誌馬上修好～', mood: 'sweat' },
        ],
        wrong_streak_comfort: [
          { id: 'cd_ws_01', text: '別緊張！這隻 Bug 藏得很深，已寫入「除錯日誌」，看懂漏洞下次直接雙倍清理！', mood: 'sweat' },
          { id: 'cd_ws_02', text: 'Bit 幫你開啟防毒護盾擋雜訊！慢慢讀題一定抓得到破綻！', mood: 'battle' },
        ],
        defeat_retreat: [
          { id: 'cd_dr_01', text: '啟動「安全模式重啟」！已自動存檔漏洞位置並安全撤回基地，整備完畢隨時重戰！', mood: 'sweat' },
        ],
        replay_patrol: [
          { id: 'cd_rp_01', text: '叮咚！系統定期掃毒與安全性更新時間到，順便多刷一點數據晶幣 Byte 吧！', mood: 'glow' },
        ],
        magnifier_used: [
          { id: 'cd_mg_01', text: '掃毒濾鏡啟動！已幫你隔離並刪除一個偽裝錯誤選項！', mood: 'glow' },
        ],
        victory_clear: [
          { id: 'cd_vc_01', text: '磁區 100% 修復完成！(^ω^) 全班超級伺服器頻寬又升級啦！', mood: 'glow' },
        ],
      },
    },
  },

  // 6. 星際料理王：味覺大作戰
  galactic_chef: {
    id: 'galactic_chef',
    bannerGradient: 'from-orange-500 via-rose-500 to-amber-500',
    terms: {
      currencyName: '美味星幣',
      currencyUnit: '星幣',
      expLabel: '星級評分',
      wrongBookName: '主廚秘傳筆記',
      dailyQuestName: '今日備料清單',
      classGoalTitle: '全班合辦星際大辦桌美食祭',
      classGoalUnit: '道佳餚',
      retreatTitle: '回備料間試菜調整',
      retreatLabel: '哎呀，這鍋稍微煮過頭了！先把火關小、翻一下秘傳筆記調整比例，下一鍋一定香到爆！',
      replayLabel: '老饕回訪加點',
      magnifierName: '試吃小湯匙',
      hiddenRealmTitle: '星際廚神爭霸戰・黑暗廚房',
      hiddenRealmDesc: '三大美食星球皆通過第 15 道考驗後解鎖！正面對決「黑暗料理總主廚」，端出傳說級滿漢全席！',
    },
    rankTitles: ['見習小當家', '副主廚', '摘星主廚', '傳奇星際食神'],
    chapters: [
      {
        step: 1,
        id: 'prologue',
        name: '序章：街角餐車',
        subtitle: '掌握火候・端出第一道招牌菜',
        desc: '領取閃亮星際鍋鏟，跟著黃金飯匙精靈「阿勺師」學會精準調味！',
      },
      {
        step: 2,
        id: 'four_planets',
        name: '中盤：四大美食星球',
        subtitle: '茶樓・烘焙・環球夜市巡禮',
        desc: '探索詩意茶樓星、黃金比例烘焙星與環球夜市星，用黃金料理征服黑暗怪獸！',
      },
      {
        step: 3,
        id: 'chef_championship',
        name: '高潮：星際廚神爭霸戰',
        subtitle: '終極對決・黑暗料理總主廚',
        desc: '直面專做焦黑怪味餐的黑暗料理總主廚，守護全星系的味覺幸福！',
      },
      {
        step: 4,
        id: 'cosmic_feast',
        name: '終章：傳奇星際食神',
        subtitle: '傳說食譜・宇宙滿漢全席',
        desc: '集齊全星系閃亮食譜，成為眾人景仰的傳奇星際食神！',
      },
    ],
    subjectCards: {
      mandarin: {
        title: '詩意茶樓星・菜單語文',
        desc: '國語星球：擊退吃掉菜名的「漏字貪吃鬼」與亂翻譯菜單的「雞同鴨講鍋」！',
      },
      math: {
        title: '黃金比例烘焙星・精準算術',
        desc: '數學星球：制伏偷加鹽巴的「亂算調味罐」與份量亂跳的「爆漿秤重怪」！',
      },
      social: {
        title: '環球夜市星・飲食文化',
        desc: '社會星球：品嘗臺灣與世界各地的歷史人文佳餚，收服挑剔老饕！',
      },
    },
    monsterPools: {
      mandarin: ['漏字貪吃鬼', '雞同鴨講鍋', '無味標點湯', '錯字食譜怪'],
      math: ['亂算調味罐', '爆漿秤重怪', '爆鹽比例麵', '失控計時烤箱'],
      social: ['迷路美食評論家', '搶位饕客怪', '夜市斷電怪', '仿冒招牌廚'],
      demon: ['黑暗料理總主廚・焦黑魔王', '味覺破壞王・宇宙暗黑鍋'],
    },
    stageIntros: {
      review: () => '翻開「主廚秘傳筆記」！抓到上次差一點的黃金比例，這次端上桌直接加倍美味！',
      demon: (floor) => `星際廚神爭霸戰第 ${floor} 回合！「黑暗料理總主廚」端出怪味黑鍋，用完美料理反擊！`,
      mandarin: (floor) => `來到詩意茶樓星第 ${floor} 桌！漏字貪吃鬼把菜單咬得坑坑巴巴，快用文采補齊佳餚！`,
      math: (floor) => `黃金比例烘焙星第 ${floor} 關！亂算調味罐偷加鹽巴，算對比例就能烤出閃耀黃金點心！`,
      social: (floor) => `環球夜市星第 ${floor} 攤！各星球老饕排起長龍，用你的歷史與地理知識驚豔全場！`,
    },
    classLabels: {
      swordsman: { name: '鐵鍋大廚', tagline: '大火快炒・耐力滿點' },
      mage: { name: '分子魔廚', tagline: '華麗擺盤・美味爆發' },
      archer: { name: '刀工快手', tagline: '精準切配・流暢出餐' },
      rogue: { name: '香料尋味師', tagline: '秘傳暴擊・星幣爆棚' },
    },
    npc: {
      id: 'master_spoon',
      name: '阿勺師',
      nickname: '阿勺',
      title: '黃金飯匙精靈・星際毒舌食評師',
      avatarEmoji: '🥄',
      moodLabels: {
        glow: '阿勺師・太美味啦！',
        battle: '阿勺師・大火開炒！',
        sweat: '阿勺師・火候微調',
      },
      chatCta: '聽阿勺師講評 ▸',
      dialogues: {
        first_meet: [
          {
            id: 'gc_fm_01',
            text: '哼哼，我是黃金飯匙精靈阿勺師！黑暗料理團把全星系的食譜都攪亂了，拿起你的鍋鏟，答對題目煮出會發光的黃金料理讓我嚐嚐看吧！',
            mood: 'glow',
          },
          {
            id: 'gc_fm_02',
            text: '見習小當家報到！別看我嘴巴嚴格，只要你算準比例、寫對字句，我保證給你最高的米其林星級評分！',
            mood: 'battle',
          },
        ],
        single_correct: [
          { id: 'gc_sc_01', text: '哇啊！這道菜在發光耶！香氣、火候跟知識比例都滿分！', mood: 'glow' },
          { id: 'gc_sc_02', text: '漂亮的一手翻鍋！評審席已經起立鼓掌啦！', mood: 'battle' },
        ],
        combo_3: [
          { id: 'gc_c3_01', text: '連出三道滿分佳餚！根本是星際食神降臨，我都快感動到流淚了！', mood: 'glow' },
          { id: 'gc_c3_02', text: '黑暗料理團完全被你的香氣震飛啦，趁熱繼續上菜！', mood: 'battle' },
        ],
        single_wrong: [
          { id: 'gc_sw_01', text: '哎呀，稍微火候過頭了一點！沒事，調整一下比例馬上變好吃～', mood: 'sweat' },
        ],
        wrong_streak_comfort: [
          { id: 'gc_ws_01', text: '別洩氣！連大主廚也會試菜失敗，記進「主廚秘傳筆記」，下次煮這道直接加倍美味！', mood: 'sweat' },
          { id: 'gc_ws_02', text: '阿勺師幫你把火轉小！慢慢看清楚食材與題目再下鍋！', mood: 'battle' },
        ],
        defeat_retreat: [
          { id: 'gc_dr_01', text: '先「回備料間試菜調整」！翻一下秘傳筆記抓準比例，下一鍋保證香到爆！', mood: 'sweat' },
        ],
        replay_patrol: [
          { id: 'gc_rp_01', text: '老饕回訪加點囉！再刷一次精進火候，順便衝刺滿星米其林評級！', mood: 'glow' },
        ],
        magnifier_used: [
          { id: 'gc_mg_01', text: '試吃小湯匙出動！阿勺師幫你挑掉一個最難吃的錯誤選項！', mood: 'glow' },
        ],
        victory_clear: [
          { id: 'gc_vc_01', text: '完美上菜！挑剔怪獸吃得心滿意足，全班星際大辦桌離完成又更近一步！', mood: 'glow' },
        ],
      },
    },
  },

  // 7. 迷霧偵探社：真相只有一個
  mystery_detective: {
    id: 'mystery_detective',
    bannerGradient: 'from-slate-800 via-indigo-900 to-amber-700',
    terms: {
      currencyName: '偵探懸賞金',
      currencyUnit: '懸賞金',
      expLabel: '破案積分',
      wrongBookName: '案情重演筆記',
      dailyQuestName: '今日委託案件',
      classGoalTitle: '全班拼出怪盜秘密基地地圖',
      classGoalUnit: '件破案',
      retreatTitle: '退回事務所重組線索',
      retreatLabel: '目前的證據還差一點點，我們先帶著新線索回事務所喝杯可可，整理完再來抓人！',
      replayLabel: '舊案卷宗複查',
      magnifierName: '測謊放大鏡',
      hiddenRealmTitle: '鐘樓對決・怪盜粗心終極戰',
      hiddenRealmDesc: '三大案發現場皆偵破第 15 案後解鎖！與「怪盜粗心」於古典鐘樓正面舉證對決，奪回傳說寶物！',
    },
    rankTitles: ['見習偵探', '銀牌警探', '首席推理師', '傳奇名偵探'],
    chapters: [
      {
        step: 1,
        id: 'prologue',
        name: '序章：遺失的鑰匙',
        subtitle: '初次辦案・取得專屬放大鏡',
        desc: '與柯基警探「夏洛克柯基」偵辦第一起失竊案，學會用鐵證反駁謊言！',
      },
      {
        step: 2,
        id: 'four_scenes',
        name: '中盤：四大案發現場',
        subtitle: '暗號・金庫・博物館大追查',
        desc: '深入圖書館暗號案、金庫密碼案與博物館失竊案，一一揭穿說謊共犯！',
      },
      {
        step: 3,
        id: 'clocktower_duel',
        name: '高潮：鐘樓對決',
        subtitle: '連環舉證・破解怪盜最終詭計',
        desc: '與愛出陷阱題挑釁的「怪盜粗心」正面交鋒，真相永遠只有一個！',
      },
      {
        step: 4,
        id: 'case_closed',
        name: '終章：結案榮譽',
        subtitle: '島嶼和平・傳奇名偵探榮譽牆',
        desc: '學園迷霧島重歸平靜，你的名字將刻上「傳奇名偵探榮譽牆」！',
      },
    ],
    subjectCards: {
      mandarin: {
        title: '圖書館暗號案・語文推理',
        desc: '國語現場：抓出藏起關鍵字的「煙霧暗號犯」與顛倒證詞的「說謊鸚鵡」！',
      },
      math: {
        title: '金庫密碼案・邏輯精算',
        desc: '數學現場：識破竄改帳本的「偽造會計師」與偷換時間的「壞掉懷錶怪」！',
      },
      social: {
        title: '博物館失竊案・史料鑑識',
        desc: '社會現場：比對臺灣與世界歷史檔案，找出怪盜調包古物的鐵證！',
      },
    },
    monsterPools: {
      mandarin: ['煙霧暗號犯', '說謊鸚鵡', '塗改筆記客', '無名挑釁信'],
      math: ['偽造會計師', '壞掉懷錶怪', '密碼鎖干擾者', '錯帳管家'],
      social: ['假古董商', '地圖塗改犯', '幽靈館員', '時空偽造者'],
      demon: ['怪盜粗心・千面詭計師', '鐘樓黑影・終極怪盜'],
    },
    stageIntros: {
      review: () => '翻開「案情重演筆記」！我們已經抓到這起案件的破綻，這次對質直接一擊揭穿！',
      demon: (floor) => `鐘樓對決第 ${floor} 回合！「怪盜粗心」發出最終預告函，甩出鐵證擊破他的心理防線！`,
      mandarin: (floor) => `圖書館暗號案第 ${floor} 頁！說謊鸚鵡正顛倒證詞，用你的語文推理指認真相！`,
      math: (floor) => `金庫密碼案第 ${floor} 層！偽造會計師偷改了帳本數字，精準驗算就能當場逮人！`,
      social: (floor) => `博物館失竊案第 ${floor} 展廳！歷史文獻出現可疑破綻，快還原真正的歷史線索！`,
    },
    classLabels: {
      swordsman: { name: '重裝警探', tagline: '堅定防線・現場鎮壓' },
      mage: { name: '首席推理師', tagline: '邏輯爆發・瞬間破案' },
      archer: { name: '鑑識追蹤手', tagline: '神準取證・連環反駁' },
      rogue: { name: '秘密線人', tagline: '看穿破綻・高額懸賞' },
    },
    npc: {
      id: 'sherlock_corgi',
      name: '夏洛克柯基',
      nickname: '夏洛克',
      title: '披風柯基警探・首席推理搭檔',
      avatarEmoji: '🕵️',
      moodLabels: {
        glow: '夏洛克柯基・抓到你了！',
        battle: '夏洛克柯基・甩出鐵證！',
        sweat: '夏洛克柯基・重組線索',
      },
      chatCta: '跟柯基警探討論 ▸',
      dialogues: {
        first_meet: [
          {
            id: 'md_fm_01',
            text: '汪！真相永遠只有一個！我是叼著放大鏡的夏洛克柯基。怪盜粗心又留挑釁信了，答對題目就是甩出鐵證，跟我一起破案吧！（破案後可以吃肉乾嗎？）',
            mood: 'glow',
          },
          {
            id: 'md_fm_02',
            text: '見習名偵探就位！我已經嗅到怪盜留下的破綻味道了，準備好進入第一個案發現場了嗎？',
            mood: 'battle',
          },
        ],
        single_correct: [
          { id: 'md_sc_01', text: '抓到你了！這份鐵證無懈可擊，犯人開始冒冷汗啦！', mood: 'glow' },
          { id: 'md_sc_02', text: '汪嗚！精彩的反駁，推理完全命中核心！', mood: 'battle' },
        ],
        combo_3: [
          { id: 'md_c3_01', text: '三連舉證！怪盜粗心的詭計被你徹底拆穿，簡直是傳奇名偵探！', mood: 'glow' },
          { id: 'md_c3_02', text: '太神啦！我決定把今天的骨頭零食分你一半（精神上）！', mood: 'battle' },
        ],
        single_wrong: [
          { id: 'md_sw_01', text: '唔，推理稍微受阻了！別慌，這只是怪盜設的障眼法，再檢視一次證物～', mood: 'sweat' },
        ],
        wrong_streak_comfort: [
          { id: 'md_ws_01', text: '沒關係，先收進「案情重演筆記」！看懂破綻後，下次對質直接一擊揭穿！', mood: 'sweat' },
          { id: 'md_ws_02', text: '柯基警探幫你聞一聞線索！冷靜排除假證詞就能找到真相！', mood: 'battle' },
        ],
        defeat_retreat: [
          { id: 'md_dr_01', text: '我們先「退回事務所重組線索」！喝杯熱可可整理好新線索，馬上回來逮住怪盜！', mood: 'sweat' },
        ],
        replay_patrol: [
          { id: 'md_rp_01', text: '來做個「舊案卷宗複查」吧！說不定怪盜又偷偷留下了新的隱藏線索喔！', mood: 'glow' },
        ],
        magnifier_used: [
          { id: 'md_mg_01', text: '測謊放大鏡發動！汪！已經幫你揪出並刪除一個說謊選項！', mood: 'glow' },
        ],
        victory_clear: [
          { id: 'md_vc_01', text: '宣布結案！全班的「怪盜秘密基地藏寶地圖」又多拼上一塊拼圖啦！', mood: 'glow' },
        ],
      },
    },
  },
};

export function getStoryWorldRuntime(storyId?: string | null): StoryWorldRuntime {
  const id = storyId ?? loadLocalStoryConfig().activeStoryId;
  return STORY_WORLDS_DATA[id] ?? STORY_WORLDS_DATA.learning_realm;
}
