import type { HeroClass } from '@core/types';
import type { GearItem, GearSlot, ItemRarity } from '@data/catalogs/equipmentCatalog';
import { loadLocalStoryConfig } from './storyCatalog';

function getActiveStoryId(storyId?: string): string {
  return storyId ?? loadLocalStoryConfig().activeStoryId;
}

const STORY_CLASS_NAMES: Record<string, Record<HeroClass, string>> = {
  learning_realm: {
    swordsman: '劍士',
    mage: '法師',
    archer: '弓箭手',
    rogue: '盜賊',
  },
  job_life_island: {
    swordsman: '門市店長',
    mage: '精算會計師',
    archer: '極速外送員',
    rogue: '王牌業務員',
  },
  rhythm_planet: {
    swordsman: '搖滾吉他手',
    mage: '電音主唱',
    archer: '街舞領舞者',
    rogue: '炫音 DJ 師',
  },
};

const STORY_SLOT_NAMES: Record<string, Record<GearSlot, string>> = {
  learning_realm: {
    weapon: '武器',
    armor: '防具',
    outfit: '衣服',
    accessory: '飾品',
  },
  job_life_island: {
    weapon: '職人工具',
    armor: '工作護具',
    outfit: '職場制服',
    accessory: '職人配件',
  },
  rhythm_planet: {
    weapon: '樂器＆麥克風',
    armor: '監聽＆護具',
    outfit: '舞台打歌服',
    accessory: '音符飾品',
  },
};

export function getStoryClassLabel(cls: HeroClass | 'all', storyId?: string): string {
  if (cls === 'all') return '全職業通用';
  const active = getActiveStoryId(storyId);
  return STORY_CLASS_NAMES[active]?.[cls] ?? STORY_CLASS_NAMES.learning_realm[cls];
}

export function getStorySlotLabel(slot: GearSlot, storyId?: string): string {
  const active = getActiveStoryId(storyId);
  return STORY_SLOT_NAMES[active]?.[slot] ?? STORY_SLOT_NAMES.learning_realm[slot];
}

interface GearCopy {
  name: string;
  description: string;
}

const RHYTHM_WEAPONS: Record<HeroClass, Record<ItemRarity, GearCopy>> = {
  swordsman: {
    common: { name: '練習用木吉他', description: '練團室必備入門吉他，音色清脆穩定。' },
    uncommon: { name: '星光電吉他', description: '外型俐落的舞台電吉他，刷弦律動感大幅提升。' },
    rare: { name: '霓虹搖滾貝斯', description: '內建霓虹光條的稀有電貝斯，低音震撼全場！' },
    epic: { name: '極光雷霆電吉他', description: '巡演級史詩電吉他，每個和弦都迸發雷霆音浪。' },
    legendary: { name: '星系巨蛋傳說吉他', description: '傳說級巨蛋壓軸神琴，一曲征服萬人舞台！' },
    mythic: { name: '神話・超新星弦樂神琴', description: '僅於高難度與魔界掉落的神話級星際神琴。' },
    eternal: { name: '永恆・宇宙交響聖琴', description: '傳說中能與全宇宙星光共鳴的永恆電吉他。' },
  },
  mage: {
    common: { name: '練唱手持麥克風', description: '收音清晰的練唱麥克風，高音表現穩定。' },
    uncommon: { name: '璀璨舞台麥克風', description: '星光鍍銀的專業麥克風，讓歌聲更具穿透力。' },
    rare: { name: '星辰立架麥克風', description: '附帶星塵混響效果的稀有麥克風，唱功倍增！' },
    epic: { name: '極光音浪無線麥', description: '史詩級無線舞台麥克風，走位飆高音零延遲。' },
    legendary: { name: '王者巨蛋金麥克風', description: '傳說級純金麥克風，萬人合唱的最高榮耀！' },
    mythic: { name: '神話・天籟共鳴神麥', description: '歌聲化作星海光浪的神話級傳奇麥克風。' },
    eternal: { name: '永恆・銀河首席鑽石麥', description: '鑲嵌星辰鑽石的永恆神麥，響徹銀河系！' },
  },
  archer: {
    common: { name: '節奏訓練螢光棒', description: '輕巧好握的節拍光棒，幫助精準踩點。' },
    uncommon: { name: '炫彩應援手燈', description: '七彩變色舞台手燈，揮舞間帶動全場節奏。' },
    rare: { name: '脈衝雙節拍光棒', description: '隨音樂閃爍脈衝光束的稀有舞者雙棒。' },
    epic: { name: '星光雷射指揮棒', description: '史詩級雷射律動光棒，精準引爆全場高潮！' },
    legendary: { name: '傳說・極速舞步光環', description: '傳說級星際舞王裝備，每一步都閃耀流星！' },
    mythic: { name: '神話・音速流光雙棒', description: '超越音速節拍的神話級雙持光棒。' },
    eternal: { name: '永恆・超次元律動權杖', description: '掌控全場節拍與星光的永恆舞台權杖。' },
  },
  rogue: {
    common: { name: '入門節拍鼓機', description: '輕便型電子鼓機，隨時隨地打出俐落節奏。' },
    uncommon: { name: '街頭雙軌混音器', description: '街頭派對專用雙軌混音器，接歌順暢無縫。' },
    rare: { name: '霓虹光感 DJ 盤', description: '觸控霓虹發光唱盤，刷碟瞬間炒熱全場！' },
    epic: { name: '星夜全息唱盤組', description: '史詩級全息投影 DJ 混音組，音場張力滿點。' },
    legendary: { name: '傳說・銀河黑膠控制台', description: '傳說級星際電音控制台，掌握全場律動命脈！' },
    mythic: { name: '神話・超頻音波矩陣', description: '編織多維度星際電音的神話級混音矩陣。' },
    eternal: { name: '永恆・創世律動總控台', description: '譜寫宇宙最強節拍的永恆神級 DJ 總控台。' },
  },
};

const RHYTHM_OTHER: Record<'armor' | 'outfit' | 'accessory', Record<ItemRarity, GearCopy>> = {
  armor: {
    common: { name: '基礎抗噪耳罩', description: '阻隔雜音干擾，專心聽見每一拍節奏。' },
    uncommon: { name: '專業入耳監聽耳機', description: '高解析舞台監聽耳機，精準掌握和聲細節。' },
    rare: { name: '星光舞台護腕組', description: '兼具支撐與酷炫光條的稀有舞台防護裝備。' },
    epic: { name: '極光隔音音場護盾', description: '史詩級抗雜訊力場，隔絕一切走音干擾。' },
    legendary: { name: '傳說・巨蛋級監聽系統', description: '巨蛋首席偶像專用的頂級無損監聽裝備。' },
    mythic: { name: '神話・星雲共鳴護罩', description: '由星際音波凝結而成的神話級舞台護盾。' },
    eternal: { name: '永恆・無瑕聲場結界', description: '讓每一場演出完美零失誤的永恆音場結界。' },
  },
  outfit: {
    common: { name: '練習室運動服', description: '透氣好伸展的練習生必備排練服。' },
    uncommon: { name: '街頭潮流練習服', description: '帥氣街頭剪裁，練舞彩排自信加分！' },
    rare: { name: '霓虹閃耀打歌服', description: '在聚光燈下閃耀霓虹光彩的稀有演出服。' },
    epic: { name: '星系巡演華麗禮服', description: '跨星系巡迴演唱會專用的史詩級華麗舞台裝。' },
    legendary: { name: '傳說・巨蛋壓軸巨星裝', description: '萬人巨蛋安可曲專屬的傳說級星光禮服！' },
    mythic: { name: '神話・超新星舞台戰袍', description: '流轉星雲光芒的神話級頂級打歌戰袍。' },
    eternal: { name: '永恆・銀河偶像至尊禮服', description: '象徵律動星系最高榮耀的永恆巨星禮服。' },
  },
  accessory: {
    common: { name: '節拍練習胸章', description: '練習生專屬紀念徽章，提醒自己保持節奏。' },
    uncommon: { name: '閃亮高音譜號別針', description: '精緻銀質高音譜號胸針，帶來好運氣。' },
    rare: { name: '星光應援手環', description: '會隨拍點發亮的稀有星光手環，人氣暴漲！' },
    epic: { name: '極光音符耳環', description: '閃耀極光色澤的史詩級音符舞台飾品。' },
    legendary: { name: '傳說・金唱片榮譽勳章', description: '百萬銷量歌手才能擁有的傳說金唱片勳章！' },
    mythic: { name: '神話・星辰五線譜項鍊', description: '串起星光樂章的神話級閃耀項鍊。' },
    eternal: { name: '永恆・宇宙交響冠冕', description: '律動星系殿堂級巨星的永恆音樂冠冕！' },
  },
};

const JOB_WEAPONS: Record<HeroClass, Record<ItemRarity, GearCopy>> = {
  swordsman: {
    common: { name: '入門條碼掃描器', description: '結帳補貨必備工具，操作順手不出錯。' },
    uncommon: { name: '智慧 POS 收銀平板', description: '高速點單結帳平板，尖峰時段也能從容應對。' },
    rare: { name: '星級店長排班機', description: '統籌全店營運的稀有神器，效率大躍進！' },
    epic: { name: '極速全能營運終端', description: '史詩級智慧管理終端，精準掌握每筆業績。' },
    legendary: { name: '傳說・黃金總店長權杖', description: '連鎖百店王牌總店長的傳說級指揮裝備！' },
    mythic: { name: '神話・未來商業核心板', description: '預測市場趨勢的神話級智慧營運平板。' },
    eternal: { name: '永恆・夢想島總裁印章', description: '象徵最高職人精神的永恆黃金印章。' },
  },
  mage: {
    common: { name: '基礎商務計算機', description: '按鍵清脆的入門計算機，算帳零失誤。' },
    uncommon: { name: '雙螢幕精算計算機', description: '同時核對明細與總額，結算速度快一倍！' },
    rare: { name: '雲端財務分析平板', description: '即時繪製收支圖表的稀有精算利器。' },
    epic: { name: '極光精算師筆電', description: '史詩級高速財務筆電，秒解複雜報表難題。' },
    legendary: { name: '傳說・黃金算盤星辰機', description: '融合古今智慧的傳說級精算神器！' },
    mythic: { name: '神話・量子財經核心儀', description: '洞察百萬數據脈動的神話級分析儀。' },
    eternal: { name: '永恆・真理帳本智慧儀', description: '分毫不差的永恆級頂級精算聖物。' },
  },
  archer: {
    common: { name: '輕量保溫外送袋', description: '輕巧耐用的入門保溫袋，餐點準時送達。' },
    uncommon: { name: '極速導航外送箱', description: '內建智慧路線規劃，穿梭大街小巷超神速！' },
    rare: { name: '恆溫雙層快遞箱', description: '冷熱分離的稀有專業外送箱，五星好評不斷。' },
    epic: { name: '噴射輔助派送背包', description: '史詩級超輕量快遞神箱，翻倍送達效率！' },
    legendary: { name: '傳說・光速物流派送艙', description: '使命必達、從不遲到的傳說級王牌裝備！' },
    mythic: { name: '神話・浮空無人機派送組', description: '自動護航送件的神話級未來物流系統。' },
    eternal: { name: '永恆・跨島瞬移快遞箱', description: '夢想打工島最速傳奇的永恆快遞神器！' },
  },
  rogue: {
    common: { name: '簡約商務原子筆', description: '書寫滑順的入門簽約筆，誠意滿滿。' },
    uncommon: { name: '精裝商務名片夾', description: '質感滿分的名片夾，讓客戶第一眼就信任你！' },
    rare: { name: '雷射簡報提案筆', description: '提案簡報必備的稀有神器，說服力瞬間提升。' },
    epic: { name: '星曜鋼筆簽約組', description: '史詩級尊榮簽約鋼筆，無數大單一筆成交！' },
    legendary: { name: '傳說・金牌談判公事包', description: '裝滿創意企劃的傳說級王牌業務裝備！' },
    mythic: { name: '神話・全息商務簡報儀', description: '一鍵展現夢想藍圖的神話級提案神器。' },
    eternal: { name: '永恆・信賴之約金鋼筆', description: '締造無數雙贏合作的永恆級職人金筆。' },
  },
};

const JOB_OTHER: Record<'armor' | 'outfit' | 'accessory', Record<ItemRarity, GearCopy>> = {
  armor: {
    common: { name: '透氣防滑工作手套', description: '保護雙手又防滑，搬貨整理更安心。' },
    uncommon: { name: '反光安全工作背心', description: '醒目耐穿的專業工作背心，全天候守護安全。' },
    rare: { name: '人體工學護腰帶', description: '久站久走都輕鬆的稀有職人防護裝備。' },
    epic: { name: '智慧恆溫機能背心', description: '自動調節體感的史詩級高科技職場護具。' },
    legendary: { name: '傳說・五星職人防護甲', description: '風雨無阻、體力滿格的傳說級安全裝備！' },
    mythic: { name: '神話・星光微氣候背心', description: '隔絕疲勞與酷暑的神話級機能裝備。' },
    eternal: { name: '永恆・夢想守護機能袍', description: '陪伴職人達成所有目標的永恆防護裝備。' },
  },
  outfit: {
    common: { name: '實習生圍裙制服', description: '乾淨整潔的實習制服，展現滿滿元氣！' },
    uncommon: { name: '職人襯衫工作服', description: '俐落大方的專業襯衫，讓人耳目一新。' },
    rare: { name: '星級服務精英制服', description: '剪裁合身的稀有職人套裝，專業度滿分。' },
    epic: { name: '王牌主管訂製西裝', description: '史詩級質感訂製西裝，氣場沉穩可靠！' },
    legendary: { name: '傳說・百大職人榮譽裝', description: '夢想打工島年度模範職人的傳說級禮服！' },
    mythic: { name: '神話・未來創客禮賓裝', description: '閃耀智慧光澤的神話級職人正裝。' },
    eternal: { name: '永恆・夢想島榮耀大衣', description: '代表最高專業與熱忱的永恆職人正裝！' },
  },
  accessory: {
    common: { name: '實習生名牌夾', description: '寫著自己名字的識別證，開啟打工第一步！' },
    uncommon: { name: '微笑服務徽章', description: '親切笑容認證徽章，客人都喜歡找你幫忙。' },
    rare: { name: '五星好評紀念胸針', description: '累積無數好評的稀有榮耀胸針，好運連連！' },
    epic: { name: '極速職人計時腕錶', description: '精準掌握每分每秒的史詩級商務腕錶。' },
    legendary: { name: '傳說・金牌員工榮譽證', description: '全島公認最值得信賴的傳說級金牌識別證！' },
    mythic: { name: '神話・星辰指南懷錶', description: '指引人生夢想方向的神話級精緻懷錶。' },
    eternal: { name: '永恆・職人精神金徽章', description: '夢想打工島最高榮譽的永恆金色勳章！' },
  },
};

export function localizeGearItem(
  item: Pick<GearItem, 'id' | 'slot' | 'name' | 'description' | 'rarity' | 'classReq'>,
  storyId?: string,
): GearCopy {
  const active = getActiveStoryId(storyId);
  if (active === 'rhythm_planet') {
    if (item.id.startsWith('novice_')) {
      if (item.slot === 'weapon') return { name: '練習生入門麥克風', description: '初登律動星系舞台的練習生專用麥克風！' };
      if (item.slot === 'armor') return { name: '練習生輕便耳罩', description: '保護聽力又能聽清節拍的入門抗噪耳罩。' };
      if (item.slot === 'outfit') return { name: '練習生星光帽 T', description: '印有音符標誌的青春練習生連帽外套。' };
      return { name: '新人出道應援別針', description: '閃耀小小星光的練習生出道紀念別針。' };
    }
    if (item.slot === 'weapon') {
      const cls: HeroClass = item.classReq === 'all' ? 'mage' : item.classReq;
      return RHYTHM_WEAPONS[cls][item.rarity];
    }
    return RHYTHM_OTHER[item.slot][item.rarity];
  }

  if (active === 'job_life_island') {
    if (item.id.startsWith('novice_')) {
      if (item.slot === 'weapon') return { name: '打工新手筆記本', description: '記錄工作重點與秘訣的實習生必備筆記本！' };
      if (item.slot === 'armor') return { name: '新手防滑工作手套', description: '整理貨架與幫忙跑腿最實用的保護手套。' };
      if (item.slot === 'outfit') return { name: '實習生元氣圍裙', description: '穿上就能精神百倍迎接挑戰的實習圍裙！' };
      return { name: '打工新鮮人識別證', description: '印有「元氣實習生」的入門名牌吊飾。' };
    }
    if (item.slot === 'weapon') {
      const cls: HeroClass = item.classReq === 'all' ? 'swordsman' : item.classReq;
      return JOB_WEAPONS[cls][item.rarity];
    }
    return JOB_OTHER[item.slot][item.rarity];
  }

  return { name: item.name, description: item.description };
}

const RARITY_PALETTE: Record<string, { bg: string; primary: string; accent: string; stroke: string }> = {
  common: { bg: '#F1F5F9', primary: '#64748B', accent: '#CBD5E1', stroke: '#334155' },
  uncommon: { bg: '#ECFDF5', primary: '#10B981', accent: '#6EE7B7', stroke: '#065F46' },
  rare: { bg: '#EFF6FF', primary: '#3B82F6', accent: '#93C5FD', stroke: '#1E40AF' },
  epic: { bg: '#FAF5FF', primary: '#9333EA', accent: '#D8B4FE', stroke: '#581C87' },
  legendary: { bg: '#FFFBEB', primary: '#F59E0B', accent: '#FDE68A', stroke: '#92400E' },
  mythic: { bg: '#FFF1F2', primary: '#E11D48', accent: '#FDA4AF', stroke: '#881337' },
  eternal: { bg: '#ECFEFF', primary: '#06B6D4', accent: '#A5F3FC', stroke: '#155E75' },
};

function encodeSvgDataUrl(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.replace(/\s+/g, ' ').trim())}`;
}

/**
 * 為「律動星系（樂器／麥克風／DJ 盤／舞台裝）」與「夢想打工島（職人工具）」即時產生分階精繪 SVG 裝備圖示；
 * 預設奇幻故事（learning_realm）回傳 null 以沿用原本的 Nano Banana PNG 圖示。
 */
export function getStoryGearIconSvgDataUrl(
  item: { id: string; slot: GearSlot; classReq: HeroClass | 'all'; rarity: string },
  storyId?: string,
): string | null {
  const active = getActiveStoryId(storyId);
  if (active !== 'rhythm_planet' && active !== 'job_life_island') return null;

  const p = RARITY_PALETTE[item.rarity] ?? RARITY_PALETTE.common;
  const sparkle =
    item.rarity === 'epic' || item.rarity === 'legendary' || item.rarity === 'mythic' || item.rarity === 'eternal'
      ? `<circle cx="14" cy="14" r="2.2" fill="${p.accent}"/><circle cx="51" cy="15" r="2.8" fill="${p.primary}"/><circle cx="50" cy="49" r="2" fill="${p.accent}"/>`
      : '';

  let body = '';
  if (active === 'rhythm_planet') {
    if (item.slot === 'weapon') {
      if (item.id.startsWith('novice_') || item.classReq === 'mage') {
        // 璀璨舞台麥克風
        body = `
          <rect x="27" y="31" width="10" height="20" rx="4" fill="${p.stroke}" stroke="#0F172A" stroke-width="2"/>
          <rect x="29" y="35" width="6" height="4" rx="1.5" fill="${p.accent}"/>
          <circle cx="32" cy="21" r="10.5" fill="${p.primary}" stroke="#0F172A" stroke-width="2.2"/>
          <line x1="22" y1="21" x2="42" y2="21" stroke="${p.accent}" stroke-width="2.4"/>
          <path d="M26 16 Q32 12 38 16" fill="none" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round"/>
          <path d="M32 51 C32 56 39 56 43 53" fill="none" stroke="${p.stroke}" stroke-width="2.4" stroke-linecap="round"/>
        `;
      } else if (item.classReq === 'swordsman') {
        // 搖滾電吉他
        body = `
          <g transform="rotate(-38 32 32)">
            <rect x="29.5" y="7" width="5" height="25" rx="2" fill="${p.accent}" stroke="#0F172A" stroke-width="2"/>
            <rect x="27.5" y="5" width="9" height="6" rx="2" fill="${p.primary}" stroke="#0F172A" stroke-width="2"/>
            <path d="M21 31 C16 34 17 45 22 49 C26 53 38 53 42 49 C47 45 48 34 43 31 C40 29 36 33 32 33 C28 33 24 29 21 31 Z" fill="${p.primary}" stroke="#0F172A" stroke-width="2.2"/>
            <circle cx="32" cy="40" r="4" fill="#FFFFFF" stroke="#0F172A" stroke-width="1.8"/>
            <rect x="27" y="45" width="10" height="3" rx="1.2" fill="${p.stroke}"/>
          </g>
        `;
      } else if (item.classReq === 'archer') {
        // 雙發光節奏光棒
        body = `
          <g transform="rotate(-24 24 34)">
            <rect x="20" y="10" width="8" height="26" rx="4" fill="${p.primary}" stroke="#0F172A" stroke-width="2"/>
            <rect x="21" y="36" width="6" height="14" rx="2.5" fill="${p.stroke}" stroke="#0F172A" stroke-width="1.8"/>
            <line x1="24" y1="14" x2="24" y2="30" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>
          </g>
          <g transform="rotate(24 40 34)">
            <rect x="36" y="10" width="8" height="26" rx="4" fill="${p.accent}" stroke="#0F172A" stroke-width="2"/>
            <rect x="37" y="36" width="6" height="14" rx="2.5" fill="${p.stroke}" stroke="#0F172A" stroke-width="1.8"/>
            <line x1="40" y1="14" x2="40" y2="30" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>
          </g>
        `;
      } else {
        // 炫音 DJ 雙碟混音盤
        body = `
          <rect x="9" y="18" width="46" height="28" rx="6" fill="${p.stroke}" stroke="#0F172A" stroke-width="2.2"/>
          <circle cx="21" cy="32" r="8.5" fill="${p.primary}" stroke="#0F172A" stroke-width="2"/>
          <circle cx="21" cy="32" r="3" fill="${p.accent}"/>
          <circle cx="43" cy="32" r="8.5" fill="${p.primary}" stroke="#0F172A" stroke-width="2"/>
          <circle cx="43" cy="32" r="3" fill="${p.accent}"/>
          <rect x="30.5" y="24" width="3" height="16" rx="1.2" fill="#FFFFFF"/>
          <rect x="29" y="30" width="6" height="3.5" rx="1" fill="${p.accent}"/>
        `;
      }
    } else if (item.slot === 'armor') {
      // 監聽耳機
      body = `
        <path d="M15 34 C15 17 49 17 49 34" fill="none" stroke="${p.stroke}" stroke-width="5" stroke-linecap="round"/>
        <path d="M15 34 C15 19 49 19 49 34" fill="none" stroke="${p.accent}" stroke-width="2" stroke-linecap="round"/>
        <rect x="11" y="31" width="9" height="17" rx="4.5" fill="${p.primary}" stroke="#0F172A" stroke-width="2.2"/>
        <rect x="44" y="31" width="9" height="17" rx="4.5" fill="${p.primary}" stroke="#0F172A" stroke-width="2.2"/>
      `;
    } else if (item.slot === 'outfit') {
      // 舞台打歌夾克
      body = `
        <path d="M22 14 L32 20 L42 14 L52 22 L47 32 L43 29 L43 50 L21 50 L21 29 L17 32 L12 22 Z" fill="${p.primary}" stroke="#0F172A" stroke-width="2.2" stroke-linejoin="round"/>
        <line x1="32" y1="20" x2="32" y2="50" stroke="${p.accent}" stroke-width="2.5"/>
        <polygon points="32,27 34,31 38,31.5 35,34 36,38 32,36 28,38 29,34 26,31.5 30,31" fill="#FEF08A"/>
      `;
    } else {
      // 閃耀音符勳章
      body = `
        <circle cx="32" cy="32" r="18" fill="${p.accent}" stroke="${p.stroke}" stroke-width="2.4"/>
        <path d="M27 40 L27 22 L42 19 L42 36" fill="none" stroke="${p.stroke}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="24" cy="40" r="4.2" fill="${p.primary}" stroke="#0F172A" stroke-width="1.8"/>
        <circle cx="39" cy="36" r="4.2" fill="${p.primary}" stroke="#0F172A" stroke-width="1.8"/>
      `;
    }
  } else {
    // job_life_island 職人工具與配備
    if (item.slot === 'weapon') {
      if (item.classReq === 'mage') {
        // 精算計算機
        body = `
          <rect x="16" y="11" width="32" height="42" rx="6" fill="${p.primary}" stroke="#0F172A" stroke-width="2.2"/>
          <rect x="21" y="16" width="22" height="10" rx="2.5" fill="#ECFEFF" stroke="#0F172A" stroke-width="1.6"/>
          <rect x="21" y="30" width="6" height="5" rx="1.2" fill="${p.accent}"/>
          <rect x="29" y="30" width="6" height="5" rx="1.2" fill="${p.accent}"/>
          <rect x="37" y="30" width="6" height="5" rx="1.2" fill="#FEF08A"/>
          <rect x="21" y="38" width="6" height="5" rx="1.2" fill="${p.accent}"/>
          <rect x="29" y="38" width="6" height="5" rx="1.2" fill="${p.accent}"/>
          <rect x="37" y="38" width="6" height="11" rx="1.2" fill="${p.stroke}"/>
        `;
      } else if (item.classReq === 'archer') {
        // 極速保溫外送箱
        body = `
          <rect x="14" y="20" width="36" height="29" rx="6" fill="${p.primary}" stroke="#0F172A" stroke-width="2.2"/>
          <path d="M24 20 L24 14 C24 12 40 12 40 14 L40 20" fill="none" stroke="${p.stroke}" stroke-width="3"/>
          <rect x="14" y="27" width="36" height="5" fill="${p.accent}"/>
          <polygon points="33,34 28,42 32,42 31,47 37,39 33,39" fill="#FEF08A"/>
        `;
      } else if (item.classReq === 'rogue') {
        // 商務金鋼筆與名片
        body = `
          <rect x="13" y="24" width="34" height="23" rx="4" fill="#FFFFFF" stroke="${p.stroke}" stroke-width="2.2"/>
          <line x1="18" y1="32" x2="34" y2="32" stroke="${p.primary}" stroke-width="3" stroke-linecap="round"/>
          <line x1="18" y1="38" x2="29" y2="38" stroke="${p.accent}" stroke-width="2.5" stroke-linecap="round"/>
          <g transform="rotate(35 42 26)">
            <rect x="39" y="10" width="6" height="26" rx="2" fill="${p.primary}" stroke="#0F172A" stroke-width="1.8"/>
            <polygon points="39,36 45,36 42,43" fill="#FEF08A" stroke="#0F172A" stroke-width="1.5"/>
          </g>
        `;
      } else {
        // 門市智慧平板／POS
        body = `
          <rect x="13" y="15" width="38" height="32" rx="5" fill="${p.stroke}" stroke="#0F172A" stroke-width="2.2"/>
          <rect x="17" y="19" width="30" height="21" rx="2.5" fill="${p.accent}"/>
          <path d="M22 33 L28 27 L33 31 L42 22" fill="none" stroke="${p.primary}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="32" cy="43.5" r="1.8" fill="#FFFFFF"/>
        `;
      }
    } else if (item.slot === 'armor') {
      body = `
        <path d="M20 14 L26 20 L38 20 L44 14 L50 22 L46 50 L18 50 L14 22 Z" fill="${p.primary}" stroke="#0F172A" stroke-width="2.2" stroke-linejoin="round"/>
        <rect x="18" y="34" width="28" height="5" fill="#FEF08A"/>
      `;
    } else if (item.slot === 'outfit') {
      body = `
        <path d="M22 14 L32 22 L42 14 L51 22 L47 32 L43 29 L43 50 L21 50 L21 29 L17 32 L13 22 Z" fill="${p.stroke}" stroke="#0F172A" stroke-width="2.2" stroke-linejoin="round"/>
        <polygon points="32,22 35,34 32,42 29,34" fill="${p.primary}"/>
      `;
    } else {
      body = `
        <rect x="18" y="18" width="28" height="34" rx="5" fill="#FFFFFF" stroke="${p.stroke}" stroke-width="2.2"/>
        <rect x="26" y="11" width="12" height="8" rx="3" fill="${p.primary}" stroke="#0F172A" stroke-width="1.8"/>
        <circle cx="32" cy="30" r="5" fill="${p.primary}"/>
        <line x1="23" y1="41" x2="41" y2="41" stroke="${p.accent}" stroke-width="3" stroke-linecap="round"/>
      `;
    }
  }

  return encodeSvgDataUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="3" y="3" width="58" height="58" rx="14" fill="${p.bg}" stroke="${p.accent}" stroke-width="2.5"/>${sparkle}${body}</svg>`,
  );
}
