export interface ChangelogItem {
  category: '功能' | '美術' | '優化' | '題庫' | '修正';
  /** 學生端與教師端皆會顯示的重點標題 */
  title: string;
  /** 僅於教師端顯示的完整細節與教學／系統說明 */
  details: string;
}

export interface ChangelogRelease {
  version: string;
  date: string;
  headline: string;
  items: ChangelogItem[];
}

/**
 * GBELearning 連續性版本更新紀錄（由新到舊排序）
 * - 學生端（audience="student"）：僅呈現版本號、日期與更新項目重點標題。
 * - 教師端（audience="teacher"）：完整呈現版本摘要、重點標題與細節說明。
 */
export interface BuildCreditGroup {
  title: string;
  items: Array<{
    name: string;
    role: string;
    url?: string;
  }>;
}

/**
 * 本站開發所使用的 AI 工具、Agent Skills 與開源專案參考（顯示於更新紀錄最上方）
 */
export const BUILD_CREDITS: BuildCreditGroup[] = [
  {
    title: 'AI 開發與生成軟體',
    items: [
      {
        name: 'Google Antigravity',
        role: '全站模組化架構設計、程式碼開發、單元測試與自動化部署',
      },
      {
        name: 'Nano Banana (Gemini Image)',
        role: '領域大魔王、寬銀幕戰鬥場景、冒險寵物與奇幻坐騎 2D 精繪',
      },
      {
        name: 'Google Lyria 3.5',
        role: '五大遊戲場景原創管弦與奇幻配樂（大廳、戰鬥、魔界、小島、商店）',
      },
      {
        name: 'Google Apps Script + Google Sheets',
        role: '班級雲端資料庫、自動同步存檔與雙語工作表後端',
      },
    ],
  },
  {
    title: '採用的 Agent Skills',
    items: [
      {
        name: 'AI GameDev Skills',
        role: 'phaser-core、rpg、save-systems、game-feel、game-ui-ux、create-game-assets',
        url: 'https://atmarketing.tw/ai-gamedev-skills-github/',
      },
      {
        name: 'UI/UX Pro Max (ui-ux-pro-max)',
        role: '雙站設計系統（學生端 Claymorphism＋Glassmorphism／教師端 Flat Teal LMS）',
      },
      {
        name: 'Gemini API CLI (gemini-api-cli)',
        role: '多模態音訊（Google Lyria）與遊戲媒體資源整合管線',
      },
    ],
  },
  {
    title: '開源框架與參考專案',
    items: [
      {
        name: 'awesome-gamedev-agent-skills',
        role: '遊戲開發最佳實踐與模組化規則庫參考',
        url: 'https://github.com/gamedev-skills/awesome-gamedev-agent-skills',
      },
      {
        name: 'React 19 + TypeScript + Vite + Tailwind CSS v4',
        role: '雙站安全隔離前端架構與響應式介面',
      },
      {
        name: 'Phaser 3 + Web Audio API + Vitest',
        role: '2D 回合制戰鬥舞台、多軌和聲遊戲音效與自動化測試',
      },
    ],
  },
];

export const CHANGELOG_ENTRIES: ChangelogRelease[] = [
  {
    version: 'v1.14.2',
    date: '2026-12-30',
    headline: '精繪奇幻立繪支援即時 256+ 色染色與魔法光環，調整五官自動切換自訂捏臉',
    items: [
      {
        category: '修正',
        title: '「精繪奇幻立繪」改色立即生效，支援純白銀甲、暗影黑甲、全光譜色調與魔法光環',
        details:
          '建立 heroColorFilter 引擎，在精繪奇幻立繪模式下點選「服裝主色」即時透過 HSL 色相／明度／飽和度轉換為盔甲染色（含無彩銀白／暗影模式），點選「披風／領巾配色」同步套用專屬光環，並自動同步至大廳、2.5D 小島與 Phaser 3 戰鬥舞台；另提供「恢復立繪原色」一鍵還原按鈕。',
      },
      {
        category: '優化',
        title: '在捏臉室點選臉型、髮型、五官或印花圖案時，自動切換至「256色自訂捏臉」即時預覽',
        details:
          '修正先前處於精繪立繪模式時調整膚色、髮型、五官或印花圖案沒有視覺回饋的困惑，點選該類選項即自動切換至自訂 SVG 捏臉模式並即時呈現。',
      },
    ],
  },
  {
    version: 'v1.14.1',
    date: '2026-12-30',
    headline: '修正戰鬥背景音樂預設自動播放與主角精準坐進坐騎背鞍',
    items: [
      {
        category: '修正',
        title: '背景音樂改為預設開啟並支援首次點擊自動解鎖，進戰鬥立即響起 Lyria 3.5 配樂',
        details:
          '修正先前 SoundManager 預設 bgmEnabled 為關閉導致進入戰鬥無配樂的問題，改為預設開啟並加入瀏覽器自動播放防呆解鎖機制（點擊畫面任一處即自動淡入播放 Google Lyria 3.5 場景配樂）。',
      },
      {
        category: '修正',
        title: '校準全 12 款坐騎的背鞍騎乘座標，讓主角穩穩坐進鞍座不再懸空',
        details:
          '於 BattleScene 建立 12 款坐騎專屬背鞍座標（MOUNT_SADDLE_OFFSETS）並同步微調 2.5D 小島騎乘高度，消除主角腳底懸空感；另於魔物血量歸零但未滿 8 題時在血條右側清楚標示「已擊倒・封印中（還差 X 題）」。',
      },
    ],
  },
  {
    version: 'v1.14.0',
    date: '2026-12-30',
    headline: '實裝「真騎乘系統」、空中／陸地夥伴分層翱翔與電影級多段出招動畫',
    items: [
      {
        category: '美術',
        title: '主角正式「騎上坐騎」，飛天寵物與飛天坐騎高空翱翔、陸地夥伴腳踏實地',
        details:
          '建立 isFlyingPet（鳳凰／貓頭鷹／雲龍）與 isFlyingMount（觔斗雲／飛天掃帚／飛天鯨／獅鷲／天馬／星辰魔龍）分層系統；於戰鬥舞台與 2.5D 小島中主角直接騎坐於坐騎背鞍上，空中系夥伴於高空 8 字形盤旋並投射動態地面陰影與星光尾流。',
      },
      {
        category: '優化',
        title: '全面升級角色、坐騎、寵物與魔王的動態待機與多段式出招動畫',
        details:
          '告別單調原地跳躍！導入呼吸擠壓伸展、蓄力後拉光環、衝刺殘影、雙重斬擊光弧、飛天寵物高空俯衝連擊、陸地寵物飛撲與魔王暗霧撲擊受擊反震動畫。',
      },
    ],
  },
  {
    version: 'v1.13.0',
    date: '2026-12-30',
    headline: '主角全面升級 Nano Banana 3 四大職業精繪立繪（初階／史詩神裝進化）＋全 7 階裝備獨立圖示',
    items: [
      {
        category: '美術',
        title: '新增 8 張四大職業精繪主角立繪，隨職業與史詩以上裝備自動進化造型',
        details:
          '透過 Nano Banana 3 繪製劍士、法師、弓箭手、盜賊之「初階冒險裝」與「史詩神裝」共 8 張 512×512 原生透明主角立繪，自動套用於大廳、戰鬥舞台、裝備頁與 2.5D 小島；捏臉工作室保留「✨ 精繪奇幻立繪 / 🎨 256色自訂捏臉」一鍵自由切換。',
      },
      {
        category: '美術',
        title: '補齊 20 張分階裝備與服裝精繪圖示（累計 34 張涵蓋全 7 階稀有度外觀）',
        details:
          '新增稀有、傳說、神話、永恆各階獨立武器、防具、衣服與飾品精繪圖示，讓商店、背包與裝備頁從新手鐵裝到永恆神裝每一階都有截然不同的視覺升級感。',
      },
    ],
  },
  {
    version: 'v1.12.1',
    date: '2026-12-30',
    headline: '全面實裝 28 張裝備、寵物服飾點心與四大職業 Nano Banana 3 精繪圖示',
    items: [
      {
        category: '美術',
        title: '商店、背包、裝備與寵物介面全面升級 Nano Banana 3 原生透明道具圖示',
        details:
          '透過 Nano Banana 3 生成 28 張 256×256 原生透明精繪圖示：10 張寵物服裝／配件／點心圖示、14 張全職業與四部位進階裝備代表圖示、以及 4 張四大職業精繪徽章，全面實裝於 ShopView、BackpackView、EquipmentView 與 PetStudioView。',
      },
    ],
  },
  {
    version: 'v1.12.0',
    date: '2026-12-30',
    headline: '大型內容擴充！稀有以下寵物／坐騎 3 倍化（+14 精繪夥伴）與史詩裝備 3 倍化（+14 件）',
    items: [
      {
        category: '功能',
        title: '稀有級以下冒險寵物擴充至 3 倍（新增 8 隻萌寵，總計 14 隻全精繪）',
        details:
          '新增墨點三花貓、葵花倉鼠球（一般）；算盤小企鵝、雲朵垂耳兔（精良）；楓葉小熊貓、溪流海獺師、星刺小刺蝟、彩虹小羊駝（稀有），並以 Nano Banana 3 原生透明精繪全數上線。',
      },
      {
        category: '功能',
        title: '稀有級以下奇幻坐騎擴充至 3 倍（新增 6 款坐騎，總計 12 款全精繪）',
        details:
          '新增木輪小滑板車、綠苔慢活龜（一般）；學徒飛天掃帚、黃金大肥鴨（精良）；霜風蒼狼、夢境飛天鯨（稀有），全數具備 Nano Banana 3 原生透明立繪與大廳／戰鬥／小島連動。',
      },
      {
        category: '功能',
        title: '史詩級裝備擴充至 3 倍（新增 14 件多流派史詩裝，總裝備達 63 件）',
        details:
          '四大職業武器各新增 2 件史詩武器（爆攻／坦防／極致幸運流派），防具、衣服與飾品亦各新增 2 件史詩裝備，皆支援徽章兌換、高層掉落、魔界全裝備池掉落與背包批量賣出。',
      },
    ],
  },
  {
    version: 'v1.11.2',
    date: '2026-12-30',
    headline: '個人 2.5D 小島全數 12 件家具升級 Nano Banana 3 原生透明精繪圖',
    items: [
      {
        category: '美術',
        title: '個人小島 12 件家園家具全制霸！全部升級為 Nano Banana 3 原生透明精繪圖',
        details:
          '透過 gemini-api CLI 呼叫 Nano Banana 3（原生透明 RGBA）補齊剩餘 10 件 2.5D 等角家具（真理櫻花樹、星光學習書桌、守望者營火、草地休憩長椅、彩虹花圃、文墨紅燈籠柱、星光寶藏箱、智慧許願噴泉、幾何觀星天文台、時空羅盤燈塔），全站 12 件小島家具與 3 款小島景觀全數精繪化。',
      },
    ],
  },
  {
    version: 'v1.11.1',
    date: '2026-12-30',
    headline: '全面實裝 Google Lyria 3.5 五大場景原創奇幻 RPG 配樂',
    items: [
      {
        category: '優化',
        title: '五大遊戲場景全面升級 Google Lyria 3.5 高音質原創配樂',
        details:
          '透過 Google Lyria 3.5 生成並實裝 5 首專屬場景原創 MP3 配樂：冒險大廳（bgm-lobby）、三領域戰鬥（bgm-battle）、魔界終極頭目戰（bgm-demon）、個人浮空小島（bgm-island）與綜合商店／寵物坐騎（bgm-shop），支援柔和淡入切換與教室一鍵靜音。',
      },
    ],
  },
  {
    version: 'v1.11.0',
    date: '2026-12-30',
    headline: '教師後台新增「全班高頻錯題排行榜」＋本機產出全三科 51 題看圖題終極包',
    items: [
      {
        category: '功能',
        title: '教師後台新增「全班高頻錯題排行榜（Top 30）」方便課堂精準檢討',
        details:
          '於 gas/core.js 新增 fetchClassWrongStats API 彙整全班作答錯誤次數、答錯人數與學生名單，教師後台「全班進度總覽」分頁可依國語／數學／社會篩選並即時呈現題幹、上下分數、附圖與解析。',
      },
      {
        category: '題庫',
        title: '完成國語第 7 課園區地圖題＋數學第 3 批 12 題進階看圖題（合計 51 題看圖題）',
        details:
          '本機產出國語 1 題、社會 14 題、數學 36 題（涵蓋葉片面積、操場半圓、圓內接正方形、太極對稱、正六邊形與方格線對稱、比例尺路徑、正方體展開圖、無蓋水槽容積、排水法與火柴棒／圓點規律）全三科看圖題終極包。',
      },
    ],
  },
  {
    version: 'v1.10.4',
    date: '2026-12-30',
    headline: '魔界副本開放掉落全七階與全職業所有裝備',
    items: [
      {
        category: '優化',
        title: '魔界副本掉寶池擴充為全七階（一般～永恆）與四大職業所有裝備',
        details:
          '解除魔界副本原本僅限神話／永恆與單一職業的掉寶限制，現在在維持最高 20% 掉寶率上限的前提下，魔界可隨機掉落全遊戲所有非新手裝備（且神話／永恆權重依然顯著高於一般關卡），多餘裝備可於冒險背包批量賣出換取星光碎片。',
      },
    ],
  },
  {
    version: 'v1.10.3',
    date: '2026-12-30',
    headline: '掉寶率上限重設為 20%＋新增基礎／中階／進階三階段 45 關挑戰制度',
    items: [
      {
        category: '優化',
        title: '重新設計裝備掉寶率曲線，最高上限嚴格鎖定為 20%',
        details:
          '一般副本調整為基礎 4% 起跳、隨幸運值遞減曲線最高至 20%（魔界為 8%～20%），維持各階裝備稀有度與商店／背包交易價值。',
      },
      {
        category: '功能',
        title: '建立基礎（15 關）／中階（30 關）／進階（45 關）三階段挑戰與 45 關頂層重刷',
        details:
          '三大領域闖關改採三階段里程碑顯示：累計 15 關為「基礎挑戰」、30 關為「中階挑戰」、45 關為「進階挑戰」，完整通過 45 關後將穩定重複挑戰第 45 關；大廳與學習分析頁面同步顯示當前階段與精準百分比。',
      },
      {
        category: '美術',
        title: '個人小島首批 2.5D 等角家具精繪圖上線（冒險家小木屋、寵物暖暖窩）',
        details:
          '完成 Nano Banana 精繪小島家具 isl_house_wood 與 isl_pet_bed 去背與 AssetManifest 登錄（剩餘 10 件家具待額度重置後補齊），並於教師本機產出數學第 2 批 12 題立體體積／速率線段圖／統計圖表 SVG 看圖題。',
      },
    ],
  },
  {
    version: 'v1.10.2',
    date: '2026-12-30',
    headline: '補齊全數 6 隻寵物、6 隻坐騎與 3 款小島主題 Nano Banana 精繪圖，並強化錯題本附圖顯示',
    items: [
      {
        category: '美術',
        title: '全數 6 隻寵物、6 隻坐騎與 3 款浮空小島主題升級為 Nano Banana 高畫質精繪圖',
        details:
          '完成第 2 批剩餘 5 隻寵物（文墨貓頭鷹、炎尾小靈狐、幾何水晶史萊姆、翡翠雲龍寶寶、星辰鳳凰雛鳥）、3 隻坐騎（星翼獅鷲、彩虹天馬、深淵星辰魔龍）與 3 款個人小島浮空景觀背景（草地島、海灘島、雲端島），透過 AssetManifest 自動上線。',
      },
      {
        category: '題庫',
        title: '錯題本（弱點解析）支援同步顯示題目附圖，配合社會／數學看圖題上線',
        details:
          '於 WrongBookView 補齊題目圖片（imageUrl）顯示；另於教師本機產出社會科 14 題與數學第 1 批 12 題精確 SVG 看圖題（採 Base64 WebP／SVG 內嵌，符合 Google 試算表單格上限，可於後台一鍵匯入）。',
      },
    ],
  },
  {
    version: 'v1.10.1',
    date: '2026-12-30',
    headline: '正式清除公開專案內建題庫，全站切換為 100% 私人 Google 試算表題庫模式',
    items: [
      {
        category: '題庫',
        title: '移除公開專案所有內建題庫資料，全面改由班級專屬 Google 試算表讀取',
        details:
          '徹底刪除 src/data/questions/ 內的三科抽題 JSON 與預置題目，確保公開 GitHub 儲存庫不含任何私人教材題庫；教師於後台「試算表題庫」一鍵匯入本機 JSON／CSV 檔後，全班學生即即時讀取雲端試算表作答。',
      },
    ],
  },
  {
    version: 'v1.10.0',
    date: '2026-12-29',
    headline: '新增「冒險背包」倉庫與商店／背包 ＋－ 批量買入賣出系統',
    items: [
      {
        category: '功能',
        title: '新增「冒險背包」統一收納所有裝備、寵物點心裝扮與小島家具',
        details:
          '建立獨立 BackpackView 與 backpackEngine 模組，完整顯示所有持有裝備與購買道具的堆疊數量（×N），支援從背包直接穿戴裝備或餵食出戰寵物。',
      },
      {
        category: '功能',
        title: '商店與背包支援 ＋ / － 數量選擇器，一鍵批量買入與批量賣出',
        details:
          '綜合商店整合裝備、寵物點心與小島家具，皆提供 ＋ / － 數量加減與底部購物車一鍵結帳；背包提供 ＋ / － 與「全選」批量賣出換回星光碎片，並自動保護新手專屬與穿戴／擺放中物品避免誤賣。',
      },
    ],
  },
  {
    version: 'v1.9.9',
    date: '2026-12-29',
    headline: '「冒險功能模組」移至教師後台並提供雲端開關控制',
    items: [
      {
        category: '功能',
        title: '教師後台新增「冒險功能模組」獨立開關與專注測驗模式',
        details:
          '將「冒險功能模組」清單從學生端大廳移除，移至教師後台專屬分頁並提供各模組即時開關（同步儲存於試算表 AppConfig）；支援一鍵切換「專注測驗模式」或「全部開啟」，關閉的模組將自動隱藏於學生端導覽列與大廳（關閉音效模組時同步強制靜音）。',
      },
    ],
  },
  {
    version: 'v1.9.8',
    date: '2026-12-29',
    headline: '教師後台「學生建帳＆小通知單」自動同步試算表既有學生名單',
    items: [
      {
        category: '修正',
        title: '學生建帳分頁自動載入 Google 試算表既有全班名單，不再顯示預設範例',
        details:
          '開啟教師後台時會自動從 Google 試算表同步全班既有座號、姓名與帳號至「學生建帳＆小通知單」清單，移除舊版預設王小明／陳小美範例資料；並新增「從試算表同步名單」按鈕與資安密碼留空保護，避免在遠端電腦誤覆蓋既有密碼。',
      },
    ],
  },
  {
    version: 'v1.9.7',
    date: '2026-12-29',
    headline: '暫時恢復雲端優先＋預設題庫備援模式（待匯入試算表後再移除）',
    items: [
      {
        category: '優化',
        title: '暫時恢復試算表空白時的預設題庫備援，確保隨時可測試',
        details:
          '保留 Google 試算表優先讀取與後台 JSON/CSV 上傳功能，當試算表尚未匯入題目時暫時自動備援讀取，待教師於本機匯入試算表後可隨時再次移除。',
      },
    ],
  },
  {
    version: 'v1.9.6',
    date: '2026-12-29',
    headline: '個人小島升級 2.5D 立體浮空島，主角、寵物與坐騎自由漫步',
    items: [
      {
        category: '美術',
        title: '個人小島升級 2.5D 立體浮空島，主角、寵物與坐騎在島上自由走動',
        details:
          '導入 3D 透視浮空島岩壁厚底與立體立牌景深效果，主角、出戰寵物與騎乘坐騎會自動避開已擺放的家具在草地上漫步、左右轉身並帶有輕快步伐與腳底陰影。',
      },
    ],
  },
  {
    version: 'v1.9.5',
    date: '2026-12-29',
    headline: '「主角捏臉造型室」與「裝備背包＆轉職」獨立分離',
    items: [
      {
        category: '優化',
        title: '將「穿裝備／轉職」與「捏臉造型」拆分為兩個獨立功能頁',
        details:
          '建立獨立的 EquipmentView（專注四大職業切換、即時戰力面板與武器／防具／衣服／飾品穿戴），AvatarStudio 精簡為純粹的臉型、髮型、五官與 256+ 連續調色造型室，導覽列與大廳各自擁有清楚入口。',
      },
    ],
  },
  {
    version: 'v1.9.4',
    date: '2026-12-29',
    headline: '修正戰鬥舞台寵物／坐騎 SVG 貼圖黑塊問題',
    items: [
      {
        category: '修正',
        title: '修正部分寵物與坐騎在戰鬥舞台顯示為黑塊的問題',
        details:
          '補齊 petBattleTexture.ts 與 mountBattleTexture.ts 之 SVG 明確 width／height 屬性，解決 WebGL 載入僅含 viewBox 之 SVG 貼圖時出現黑塊的瀏覽器相容性問題。',
      },
    ],
  },
  {
    version: 'v1.9.3',
    date: '2026-12-29',
    headline: '學生 6 位小寫英數混合密碼與教師後台個別／統一修改及隨機生成',
    items: [
      {
        category: '功能',
        title: '學生預設密碼升級為 6 位小寫英數混合，後台支援個別／統一修改與隨機生成',
        details:
          '產生學生帳密時預設使用避開混淆字元（0/o/1/l/i）的 6 位小寫英文＋數字混合密碼；教師後台新增單人隨機產生、全部隨機重設、全體統一套用密碼與 updateStudentPasswords 雲端覆寫 API（免重部署 GAS）。',
      },
    ],
  },
  {
    version: 'v1.9.2',
    date: '2026-12-29',
    headline: '公開專案全面移除題庫，100% 綁定教師私人 Google 試算表',
    items: [
      {
        category: '優化',
        title: '題庫全面改為專屬綁定教師私人 Google 試算表（公開網站零內建題庫）',
        details:
          '徹底移除公開 GitHub 專案與前端打包中的所有課本／考卷題庫檔案；戰鬥與弱點解析 100% 即時讀取教師私人 Google 試算表，教師後台支援一鍵上傳本機全三科 JSON 題庫包或單科 CSV 寫入試算表。',
      },
    ],
  },
  {
    version: 'v1.9.1',
    date: '2026-12-29',
    headline: '數學題目全面支援「上下分子分母」標準分數排版',
    items: [
      {
        category: '優化',
        title: '數學題目、選項與解析全面升級為課本標準上下分數排版',
        details:
          '建立 MathRichText 模組，自動將數學領域中的真分數、假分數（如 7/8、7/5）與帶分數（如 1又4/17、2又1/7）渲染為標準上下分子分母與水平分數線，並自動避開日期與速率單位。',
      },
    ],
  },
  {
    version: 'v1.9.0',
    date: '2026-12-29',
    headline: '個人小島家園、學生學習分析＆守護者每日巡邏、全班點亮真理之樹連線',
    items: [
      {
        category: '功能',
        title: '「個人小島家園」8×5 互動網格編輯器上線',
        details:
          '開放 3 座小島主題風景（isl_bg_meadow/beach/sky）與 12 件家具奇觀（isl_house_wood～isl_lighthouse）購買、擺放、旋轉與收回，舒適度每 20 點加乘主角 +1 幸運與 +6 最大血量並自動同步試算表。',
      },
      {
        category: '功能',
        title: '新增「學習分析＆守護者每日巡邏任務」專區',
        details:
          '提供國／數／社三科熟練度星等、弱點待解析統計、裝備／寵物／坐騎／小島圖鑑收集度，以及 4 項每日自動重置的守護者巡邏任務可領取星光碎片與智慧共鳴。',
      },
      {
        category: '功能',
        title: '全班「點亮真理之樹」共同進度連線啟動',
        details:
          '於 gas/core.js 新增 fetchClassTruthTree 班級共賞唯讀彙整 API（免重部署 GAS），大廳即時顯示全班守望者累積淨化關卡數與個人貢獻度。',
      },
    ],
  },
  {
    version: 'v1.8.3',
    date: '2026-12-29',
    headline: '更新紀錄頂部新增 AI 工具、Skills 與專案參考資訊區塊',
    items: [
      {
        category: '功能',
        title: '更新紀錄頂部新增「網站開發 AI 工具、Skills 與參考專案」區塊',
        details:
          '於教師端與學生端的更新紀錄視窗最上方公開列出本站使用的 AI 工具（Google Antigravity、Nano Banana）、Agent Skills（AI GameDev Skills、UI/UX Pro Max）及開源框架參考連結。',
      },
    ],
  },
  {
    version: 'v1.8.2',
    date: '2026-12-29',
    headline: '裝備掉寶率平衡調整（軟上限遞減曲線）',
    items: [
      {
        category: '優化',
        title: '調整戰鬥裝備掉寶率，讓高階神裝更具收集價值',
        details:
          '將一般三科戰鬥掉寶率由 22%–85% 調降為軟上限曲線 8%–35%（新手約 11%、中期約 19%、滿幸運上限 35%），魔界副本調整為中機率 28%–48%，並下修一般關卡高階裝備權重以維持商店購買與掉寶驚喜感。',
      },
    ],
  },
  {
    version: 'v1.8.1',
    date: '2026-12-29',
    headline: '多軌和聲奇幻音效升級、Lyria MP3 音訊管線與版本號快捷檢視',
    items: [
      {
        category: '優化',
        title: '升級多軌和聲奇幻 RPG 背景配樂與立體打擊音效',
        details:
          '將單音合成器升級為含大三和弦、低音貝斯、輕鼓點節奏與低通濾波的多軌奇幻配樂，並於 AssetManifest 新增 audio 音訊管線，未來放入 Google Lyria MP3 即可自動淡入播放。',
      },
      {
        category: '優化',
        title: '學生端點擊頂部版本號即可查看所有版本更新項目',
        details:
          '將學生端頂部列的版本號改為獨立互動按鈕，無論在大廳、商店、寵物小屋或戰鬥準備頁點擊版本號皆可立即開啟精簡版更新項目清單。',
      },
    ],
  },
  {
    version: 'v1.8.0',
    date: '2026-12-29',
    headline: '256+ 連續調色盤、寵物坐騎聯手出戰與更新紀錄系統',
    items: [
      {
        category: '功能',
        title: '新增版本更新紀錄專區',
        details:
          '建立連續性版本號管理模組（v1.0.0–v1.8.0）；教師端可查閱每版重點標題與技術／教學細節，學生端則以精簡重點標題呈現，不造成閱讀負擔。',
      },
      {
        category: '功能',
        title: '主角捏臉升級為 256+ 色連續光譜調色盤',
        details:
          '膚色、髮色、瞳孔顏色、服裝主色與披風配色全部支援 16×16（256 色）連續漸層色盤、360° HSL 連續拉桿與系統全彩取色器，並同步儲存至 Google 試算表。',
      },
      {
        category: '功能',
        title: '寵物與坐騎正式登場與主角並肩作戰',
        details:
          'Phaser 3 戰鬥舞台新增出戰寵物與騎乘坐騎渲染（優先讀取精繪透明 PNG），答對攻擊時坐騎會同步衝鋒、寵物會發射星光助戰飛彈。',
      },
    ],
  },
  {
    version: 'v1.7.0',
    date: '2026-12-29',
    headline: '手機／平板響應式體驗全面優化',
    items: [
      {
        category: '優化',
        title: '手機與平板專屬底部拇指導覽列上線',
        details:
          '於寬度 <1024px 裝置精簡頂部列並提供 6 格底部導覽列（含 iOS 安全區間距，進入戰鬥時自動隱藏以保留最大答題空間）。',
      },
      {
        category: '優化',
        title: '戰鬥舞台自適應縮放與 iOS 輸入防放大',
        details:
          '鎖定 Phaser 舞台 8:3 等比例響應式縮放、按鈕觸控熱區 ≥44px、加入 touch-action 消除連點延遲，並修正 iOS Safari 點擊輸入框自動放大的問題。',
      },
    ],
  },
  {
    version: 'v1.6.0',
    date: '2026-12-29',
    headline: '【遺忘之霧與真理之樹】世界觀與引路人「葉芽」登場',
    items: [
      {
        category: '功能',
        title: '引路人精靈「葉芽 (Leafy)」互動對話上線',
        details:
          '建立獨立敘事模組與毛玻璃打字機對話元件，隨初次見面、一般答對、3 連擊、連錯安慰、防線巡邏與情報撤退動態切換情緒與台詞。',
      },
      {
        category: '功能',
        title: '新增戰術道具「破霧放大鏡」與「大陸傳說檔案」',
        details:
          '每場戰鬥提供 1 次破霧放大鏡可排除選擇題 1 個錯誤選項；大廳新增真理之樹淨化進度條、4 階段稱號晉升（見習學者→真理守護者）與 6 份可解鎖傳說檔案。',
      },
      {
        category: '優化',
        title: '全面導入故事化名詞與學習痛點魔物命名',
        details:
          '經驗值改稱「智慧共鳴」、金幣改稱「星光碎片」、答錯改稱「迷霧反噬」、錯題本改稱「弱點解析」、戰敗改為正向「情報撤退」，並依樓層輪替無點史萊姆、漏算哥布林、混淆領主等趣味魔物。',
      },
    ],
  },
  {
    version: 'v1.5.0',
    date: '2026-12-29',
    headline: '模組化精繪美術管線與 Nano Banana 第一、二批素材上線',
    items: [
      {
        category: '美術',
        title: '4 大領域魔王與 4 座戰鬥舞台全面升級精繪插畫',
        details:
          '建立 AssetManifest 統一資源註冊表與洪泛去背腳本，自動載入文墨靈狐、幾何星核魔像、時光羅盤幼龍、混沌深淵魔王與四張 1280×420 寬銀幕場景，未繪製項目自動優雅降級回 SVG。',
      },
      {
        category: '美術',
        title: '星光柴犬與首批 3 款奇幻坐騎升級精繪立繪',
        details:
          '完成 pet_shiba、mnt_corgi、mnt_cloud、mnt_deer 之透明去背 PNG 並自動套用於大廳、寵物小屋、坐騎廄舍與戰鬥舞台。',
      },
    ],
  },
  {
    version: 'v1.4.0',
    date: '2026-12-29',
    headline: '遊戲音效／BGM、寵物養成換裝與坐騎收集系統',
    items: [
      {
        category: '功能',
        title: '新增遊戲背景音樂（BGM）與 11 種互動音效',
        details:
          '採用離線 Web Audio API 合成大廳／一般戰鬥／魔界三段式 BGM 與答對、暴擊、掉寶、購買、寵物升級等音效，頂部列提供獨立音樂開關與教室一鍵靜音。',
      },
      {
        category: '功能',
        title: '寵物小屋與寵物服裝配件系統上線',
        details:
          '開放 6 隻原創寵物領養、餵食點心提升親密度升級，以及 4 套寵物服裝與 4 款配件即時穿戴渲染，並直接加成主角戰力與掉寶幸運。',
      },
      {
        category: '功能',
        title: '奇幻坐騎廄舍系統上線',
        details:
          '開放 6 款一般～神話階級坐騎以星光碎片或徽章召喚騎乘，與出戰寵物同步整合進 RPG 戰力公式並自動雲端存檔。',
      },
    ],
  },
  {
    version: 'v1.3.0',
    date: '2026-12-29',
    headline: '雙站美術風格升級與數學題庫 29 題精校',
    items: [
      {
        category: '美術',
        title: '導入雙站差異化美術系統（學生立體黏土風／教師青綠儀表板）',
        details:
          '透過 ui-ux-pro-max 設計系統建立 Claymorphism 立體按鈕、7 階裝備稀有度發光卡片與教師端高密度 Flat Teal LMS 介面。',
      },
      {
        category: '題庫',
        title: '逐題校對並修正 29 題數學匯入題',
        details:
          '比對原始 PDF 修復表格壓扁錯位題（士緯存錢、父子年齡）、補回缺少大題長度條件（2400 公尺路燈、1080 公尺稻草人）、還原 8 題小數除法比大小截斷算式與 6 題分數／日期答案。',
      },
      {
        category: '修正',
        title: '跨裝置自動連線雲端試算表與魔界魔王血量調校',
        details:
          '將教師部署的 GAS 端點設為預設雲端連線使其他電腦免設定即可登入；魔界第 1 層起跳數值調升至 1200 HP／56 ATK／42 DEF，確保高於三科第 15 層魔王。',
      },
    ],
  },
  {
    version: 'v1.2.0',
    date: '2026-12-29',
    headline: '4 大職業、7 階裝備系統與隱藏副本「魔界」',
    items: [
      {
        category: '功能',
        title: '開放 4 大職業與一般～永恆 7 階裝備系統',
        details:
          '新增劍士、法師、弓箭手、盜賊四大職業與 49 件專屬武器／防具／衣服／飾品；建立攻擊、防禦、幸運值（影響掉寶率）戰鬥力公式。',
      },
      {
        category: '功能',
        title: '解鎖隱藏終極副本：魔界（全科混戰）',
        details:
          '國語、數學、社會三科皆通過第 15 關後開啟魔界，隨機混合三科題目並以中機率掉落限定【神話／永恆】裝備。',
      },
      {
        category: '優化',
        title: '過關規則升級與教師模擬學生畫面功能',
        details:
          '確立「擊敗怪物且至少答滿 8 題」過關條件與每層血量遞增機制；教師後台點選學生姓名即可開啟唯讀模擬畫面檢視學生當下進度。',
      },
    ],
  },
  {
    version: 'v1.1.0',
    date: '2026-12-29',
    headline: '雙站安全隔離、個人小通知單與中英雙語試算表',
    items: [
      {
        category: '功能',
        title: '教師管理後台與學生遊戲網站獨立分離',
        details:
          '拆分為 index.html（純學生端，無後台入口與自建帳號）與 teacher.html（教師專屬後台），支援批次建帳、A4 個人小通知單 QR Code 匯出與登入身分確認。',
      },
      {
        category: '優化',
        title: 'GAS 自動遠端抓取更新與試算表中英雙語欄位',
        details:
          '建立永久型 Code.gs 啟動器自動同步 GitHub 最新核心邏輯（無須重複手動部署），並支援一鍵將試算表分頁與欄位升級為「中文 (English)」格式。',
      },
    ],
  },
  {
    version: 'v1.0.0',
    date: '2026-12-29',
    headline: 'GBELearning 遊戲式學習平台正式啟動',
    items: [
      {
        category: '功能',
        title: '國語、數學、社會三大領域回合制戰鬥上線',
        details:
          '建立嚴格模組化前端架構、Phaser 3 回合制戰鬥、是非／選擇／簡答題庫引擎、臺灣標準直式注音、答錯強制解析與 Google 試算表自動雲端存檔。',
      },
    ],
  },
];

export const CURRENT_APP_VERSION = CHANGELOG_ENTRIES[0].version;
