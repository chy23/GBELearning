import type { BattleMode } from '@core/types';

/**
 * 重新設計的三大領域＋魔界終極魔王高質感奇幻 RPG SVG：
 * - 國語：文墨靈狐
 * - 數學：幾何星核魔像
 * - 社會：時光羅盤幼龍
 * - 魔界：混沌深淵魔王
 */
export function buildMonsterSvg(subject: BattleMode): string {
  if (subject === 'demon') {
    return `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220" width="220" height="220">
        <defs>
          <linearGradient id="demonBody" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#7E22CE"/>
            <stop offset="100%" stop-color="#1E1B4B"/>
          </linearGradient>
          <linearGradient id="demonWing" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#DC2626"/>
            <stop offset="100%" stop-color="#4C1D95"/>
          </linearGradient>
        </defs>
        <!-- 魔界深淵雙翼 -->
        <path d="M72 114 L8 42 L26 106 L12 146 L70 144 Z" fill="url(#demonWing)" stroke="#0F172A" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M148 114 L212 42 L194 106 L208 146 L150 144 Z" fill="url(#demonWing)" stroke="#0F172A" stroke-width="3.2" stroke-linejoin="round"/>
        <!-- 背後混沌魔環 -->
        <circle cx="110" cy="100" r="72" fill="none" stroke="#F59E0B" stroke-width="3" stroke-dasharray="12 6" opacity="0.8"/>
        <!-- 披風與魔鎧身體 -->
        <path d="M62 114 L158 114 L170 194 L50 194 Z" fill="url(#demonBody)" stroke="#0F172A" stroke-width="3.4" stroke-linejoin="round"/>
        <polygon points="110,124 132,148 110,174 88,148" fill="#EF4444" stroke="#FDE047" stroke-width="3"/>
        <circle cx="110" cy="148" r="8" fill="#FEF08A"/>
        <!-- 巨大魔王雙角 -->
        <path d="M76 58 C52 38 48 14 70 10 C68 28 78 40 92 48 Z" fill="#F59E0B" stroke="#0F172A" stroke-width="3" stroke-linejoin="round"/>
        <path d="M144 58 C168 38 172 14 150 10 C152 28 142 40 128 48 Z" fill="#F59E0B" stroke="#0F172A" stroke-width="3" stroke-linejoin="round"/>
        <!-- 魔王頭部 -->
        <path d="M64 84 C64 46 156 46 156 84 C156 116 134 128 110 128 C86 128 64 116 64 84 Z" fill="#312E81" stroke="#0F172A" stroke-width="3.4"/>
        <!-- 猩紅發光魔眼 -->
        <polygon points="74,80 100,88 94,98 76,94" fill="#EF4444" stroke="#FEF08A" stroke-width="2"/>
        <polygon points="146,80 120,88 126,98 144,94" fill="#EF4444" stroke="#FEF08A" stroke-width="2"/>
        <circle cx="88" cy="89" r="3.5" fill="#FEF08A"/>
        <circle cx="132" cy="89" r="3.5" fill="#FEF08A"/>
        <!-- 霸氣魔笑 -->
        <path d="M90 108 Q110 120 130 108" fill="none" stroke="#FDE047" stroke-width="3" stroke-linecap="round"/>
      </svg>
    `.trim();
  }
  if (subject === 'mandarin') {
    return `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220" width="220" height="220">
        <defs>
          <linearGradient id="foxFur" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#FB7185"/>
            <stop offset="100%" stop-color="#BE123C"/>
          </linearGradient>
          <linearGradient id="foxTail" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#F43F5E"/>
            <stop offset="70%" stop-color="#F59E0B"/>
            <stop offset="100%" stop-color="#FEF08A"/>
          </linearGradient>
        </defs>
        <!-- 背後赤金墨焰大尾 -->
        <path d="M135 162 C192 152 212 96 184 56 C170 76 164 84 148 92 C164 114 152 138 128 148 Z" fill="url(#foxTail)" stroke="#231F20" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M132 168 C178 184 206 146 196 112 C180 124 166 132 142 138 Z" fill="#FDA4AF" stroke="#231F20" stroke-width="3" stroke-linejoin="round"/>
        <!-- 懸浮古卷軸 -->
        <g transform="translate(26, 62) rotate(-14)">
          <rect x="0" y="0" width="22" height="58" rx="6" fill="#FEF3C7" stroke="#231F20" stroke-width="2.6"/>
          <rect x="-4" y="-4" width="30" height="8" rx="3" fill="#B45309" stroke="#231F20" stroke-width="2.2"/>
          <rect x="-4" y="54" width="30" height="8" rx="3" fill="#B45309" stroke="#231F20" stroke-width="2.2"/>
          <line x1="6" y1="14" x2="16" y2="14" stroke="#78350F" stroke-width="2.2"/>
          <line x1="6" y1="24" x2="16" y2="24" stroke="#78350F" stroke-width="2.2"/>
          <line x1="6" y1="34" x2="14" y2="34" stroke="#78350F" stroke-width="2.2"/>
        </g>
        <!-- 身體與胸毛 -->
        <ellipse cx="106" cy="154" rx="44" ry="38" fill="url(#foxFur)" stroke="#231F20" stroke-width="3.2"/>
        <path d="M80 132 Q106 168 132 132 L124 162 Q106 174 88 162 Z" fill="#FFF7ED" stroke="#231F20" stroke-width="2.4"/>
        <!-- 紅金流蘇頸環 -->
        <path d="M78 128 Q106 144 134 128" fill="none" stroke="#FBBF24" stroke-width="7" stroke-linecap="round"/>
        <circle cx="106" cy="139" r="7" fill="#FDE047" stroke="#231F20" stroke-width="2.2"/>
        <!-- 狐狸大耳朵 -->
        <polygon points="62,84 52,24 94,58" fill="url(#foxFur)" stroke="#231F20" stroke-width="3.2" stroke-linejoin="round"/>
        <polygon points="66,74 61,40 84,60" fill="#FEF08A"/>
        <polygon points="150,84 160,24 118,58" fill="url(#foxFur)" stroke="#231F20" stroke-width="3.2" stroke-linejoin="round"/>
        <polygon points="146,74 151,40 128,60" fill="#FEF08A"/>
        <!-- 頭部 -->
        <path d="M56 96 C56 54 156 54 156 96 C156 126 130 138 106 138 C82 138 56 126 56 96 Z" fill="url(#foxFur)" stroke="#231F20" stroke-width="3.2"/>
        <path d="M62 104 Q106 142 150 104 C146 128 128 138 106 138 C84 138 66 128 62 104 Z" fill="#FFF7ED"/>
        <!-- 額頭印記 -->
        <polygon points="106,64 112,75 106,86 100,75" fill="#FDE047" stroke="#231F20" stroke-width="2"/>
        <!-- 靈動雙眼 -->
        <path d="M72 92 L94 98 L90 108 L74 104 Z" fill="#FEF08A" stroke="#231F20" stroke-width="2.5"/>
        <circle cx="84" cy="100" r="4.5" fill="#7F1D1D"/>
        <circle cx="82" cy="98" r="1.8" fill="#FFFFFF"/>
        <path d="M140 92 L118 98 L122 108 L138 104 Z" fill="#FEF08A" stroke="#231F20" stroke-width="2.5"/>
        <circle cx="128" cy="100" r="4.5" fill="#7F1D1D"/>
        <circle cx="126" cy="98" r="1.8" fill="#FFFFFF"/>
        <!-- 狐鼻與自信笑 -->
        <polygon points="102,110 110,110 106,115" fill="#231F20"/>
        <path d="M96 118 Q106 125 116 118" fill="none" stroke="#231F20" stroke-width="2.8" stroke-linecap="round"/>
      </svg>
    `.trim();
  }

  if (subject === 'math') {
    return `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220" width="220" height="220">
        <defs>
          <linearGradient id="golemBody" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#38BDF8"/>
            <stop offset="100%" stop-color="#1D4ED8"/>
          </linearGradient>
          <linearGradient id="coreGlow" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#FEF08A"/>
            <stop offset="100%" stop-color="#F59E0B"/>
          </linearGradient>
        </defs>
        <!-- 背後懸浮幾何光環 -->
        <circle cx="110" cy="108" r="78" fill="none" stroke="#38BDF8" stroke-width="3" stroke-dasharray="10 6" opacity="0.7"/>
        <polygon points="110,22 184,148 36,148" fill="none" stroke="#818CF8" stroke-width="2.5" opacity="0.55"/>
        <!-- 懸浮左右能量拳頭 -->
        <g transform="translate(24, 118)">
          <polygon points="16,0 32,14 26,38 6,38 0,14" fill="#60A5FA" stroke="#1E293B" stroke-width="3"/>
          <circle cx="16" cy="20" r="6" fill="#FEF08A"/>
        </g>
        <g transform="translate(164, 118)">
          <polygon points="16,0 32,14 26,38 6,38 0,14" fill="#60A5FA" stroke="#1E293B" stroke-width="3"/>
          <circle cx="16" cy="20" r="6" fill="#FEF08A"/>
        </g>
        <!-- 魔像主體裝甲 -->
        <polygon points="66,94 154,94 142,174 110,192 78,174" fill="url(#golemBody)" stroke="#1E293B" stroke-width="3.4" stroke-linejoin="round"/>
        <!-- 胸口星核 -->
        <polygon points="110,114 130,136 110,158 90,136" fill="url(#coreGlow)" stroke="#1E293B" stroke-width="2.8"/>
        <polygon points="110,124 120,136 110,148 100,136" fill="#FFFFFF" opacity="0.85"/>
        <!-- 懸浮晶體頭部 -->
        <polygon points="110,32 148,58 140,96 80,96 72,58" fill="#1E3A8A" stroke="#1E293B" stroke-width="3.4" stroke-linejoin="round"/>
        <!-- 科幻發光護目鏡 -->
        <rect x="80" y="64" width="60" height="20" rx="10" fill="#0F172A" stroke="#38BDF8" stroke-width="2.5"/>
        <circle cx="96" cy="74" r="6" fill="#38BDF8"/>
        <circle cx="124" cy="74" r="6" fill="#38BDF8"/>
        <circle cx="94" cy="72" r="2.2" fill="#FFFFFF"/>
        <circle cx="122" cy="72" r="2.2" fill="#FFFFFF"/>
        <!-- 頭頂漂浮數學符號光晶 -->
        <polygon points="110,8 118,22 110,30 102,22" fill="#FDE047" stroke="#1E293B" stroke-width="2.2"/>
      </svg>
    `.trim();
  }

  // social: 時光羅盤幼龍
  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220" width="220" height="220">
      <defs>
        <linearGradient id="dragonScale" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#34D399"/>
          <stop offset="100%" stop-color="#047857"/>
        </linearGradient>
      </defs>
      <!-- 青銅星盤雙翼 -->
      <path d="M74 116 L16 68 L28 112 L18 134 L68 144 Z" fill="#F59E0B" stroke="#1E293B" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M146 116 L204 68 L192 112 L202 134 L152 144 Z" fill="#F59E0B" stroke="#1E293B" stroke-width="3.2" stroke-linejoin="round"/>
      <!-- 龍尾 -->
      <path d="M140 166 C182 174 202 148 192 126 C180 144 166 150 144 152 Z" fill="url(#dragonScale)" stroke="#1E293B" stroke-width="3"/>
      <!-- 身體與腹甲 -->
      <ellipse cx="110" cy="150" rx="44" ry="42" fill="url(#dragonScale)" stroke="#1E293B" stroke-width="3.2"/>
      <ellipse cx="110" cy="156" rx="26" ry="30" fill="#FEF3C7" stroke="#1E293B" stroke-width="2.4"/>
      <!-- 胸前金色時光沙漏徽章 -->
      <polygon points="100,142 120,142 110,156 120,170 100,170 110,156" fill="#FBBF24" stroke="#1E293B" stroke-width="2.2" stroke-linejoin="round"/>
      <!-- 龍角 -->
      <path d="M76 58 L58 24 L92 48 Z" fill="#FDE047" stroke="#1E293B" stroke-width="3" stroke-linejoin="round"/>
      <path d="M144 58 L162 24 L128 48 Z" fill="#FDE047" stroke="#1E293B" stroke-width="3" stroke-linejoin="round"/>
      <!-- 龍頭 -->
      <path d="M64 88 C64 48 156 48 156 88 C156 118 136 128 110 128 C84 128 64 118 64 88 Z" fill="url(#dragonScale)" stroke="#1E293B" stroke-width="3.2"/>
      <!-- 帥氣龍眼 -->
      <ellipse cx="88" cy="88" rx="9" ry="11" fill="#FEF08A" stroke="#1E293B" stroke-width="2.5"/>
      <ellipse cx="88" cy="88" rx="4" ry="8" fill="#064E3B"/>
      <circle cx="85" cy="84" r="2.2" fill="#FFFFFF"/>
      <ellipse cx="132" cy="88" rx="9" ry="11" fill="#FEF08A" stroke="#1E293B" stroke-width="2.5"/>
      <ellipse cx="132" cy="88" rx="4" ry="8" fill="#064E3B"/>
      <circle cx="129" cy="84" r="2.2" fill="#FFFFFF"/>
      <!-- 龍嘴與小虎牙 -->
      <path d="M94 108 Q110 118 126 108" fill="none" stroke="#1E293B" stroke-width="3" stroke-linecap="round"/>
      <polygon points="98,110 102,118 106,112" fill="#FFFFFF" stroke="#1E293B" stroke-width="1.5"/>
      <polygon points="122,110 118,118 114,112" fill="#FFFFFF" stroke="#1E293B" stroke-width="1.5"/>
    </svg>
  `.trim();
}

export function buildMonsterDataUrl(subject: BattleMode): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(buildMonsterSvg(subject))}`;
}
