import type { AvatarConfig, EquipmentSlots } from '@core/types';
import { EQUIPMENT_BY_ID } from '@data/catalogs/equipmentCatalog';

function escapeXml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** 將 HEX 顏色依比例調暗（factor < 1）或調亮（factor > 1）以產生日系賽璐珞漸層陰影 */
function shadeHex(hex: string, factor: number): string {
  const cleaned = hex.trim().replace(/^#/, '');
  const full = cleaned.length === 3 ? cleaned.split('').map((c) => c + c).join('') : cleaned;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return hex;
  const r = Math.min(255, Math.max(0, Math.round(parseInt(full.slice(0, 2), 16) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(parseInt(full.slice(2, 4), 16) * factor)));
  const b = Math.min(255, Math.max(0, Math.round(parseInt(full.slice(4, 6), 16) * factor)));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

const OUTLINE = '#2D2438';

function renderBackHair(style: string, hairGrad: string, hairDark: string): string {
  switch (style) {
    case 'twin_tails':
      return `
        <path d="M56 76 C22 80 14 122 28 156 C38 170 54 156 56 130 Z" fill="url(#${hairGrad})" stroke="${OUTLINE}" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M144 76 C178 80 186 122 172 156 C162 170 146 156 144 130 Z" fill="url(#${hairGrad})" stroke="${OUTLINE}" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M36 122 Q42 138 48 148" fill="none" stroke="${hairDark}" stroke-width="2" stroke-opacity="0.45" stroke-linecap="round"/>
        <path d="M164 122 Q158 138 152 148" fill="none" stroke="${hairDark}" stroke-width="2" stroke-opacity="0.45" stroke-linecap="round"/>
        <circle cx="52" cy="77" r="7" fill="#FB7185" stroke="${OUTLINE}" stroke-width="2.2"/>
        <circle cx="50" cy="75" r="2" fill="#FFFFFF" fill-opacity="0.8"/>
        <circle cx="148" cy="77" r="7" fill="#FB7185" stroke="${OUTLINE}" stroke-width="2.2"/>
        <circle cx="146" cy="75" r="2" fill="#FFFFFF" fill-opacity="0.8"/>
        <ellipse cx="100" cy="75" rx="49" ry="44" fill="url(#${hairGrad})" stroke="${OUTLINE}" stroke-width="2.8"/>
      `;
    case 'long_flowing':
      return `
        <path d="M48 74 C38 118 40 162 54 184 Q78 190 100 186 Q122 190 146 184 C160 162 162 118 152 74 C146 30 54 30 48 74 Z" fill="url(#${hairGrad})" stroke="${OUTLINE}" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M58 146 Q62 168 68 182" fill="none" stroke="${hairDark}" stroke-width="2.2" stroke-opacity="0.4" stroke-linecap="round"/>
        <path d="M142 146 Q138 168 132 182" fill="none" stroke="${hairDark}" stroke-width="2.2" stroke-opacity="0.4" stroke-linecap="round"/>
      `;
    case 'high_ponytail':
      return `
        <path d="M124 34 C164 20 180 68 164 118 C154 132 138 122 142 96 C144 74 134 52 120 46 Z" fill="url(#${hairGrad})" stroke="${OUTLINE}" stroke-width="2.8" stroke-linejoin="round"/>
        <circle cx="128" cy="39" r="7.5" fill="#FBBF24" stroke="${OUTLINE}" stroke-width="2.2"/>
        <circle cx="126" cy="37" r="2" fill="#FFFFFF" fill-opacity="0.85"/>
        <ellipse cx="100" cy="74" rx="48" ry="44" fill="url(#${hairGrad})" stroke="${OUTLINE}" stroke-width="2.8"/>
      `;
    case 'bob_curl':
      return `
        <path d="M47 78 C42 112 52 138 66 138 L134 138 C148 138 158 112 153 78 C148 32 52 32 47 78 Z" fill="url(#${hairGrad})" stroke="${OUTLINE}" stroke-width="2.8"/>
      `;
    case 'spiky_hero':
      return `
        <path d="M46 84 L34 58 L54 50 L58 26 L80 37 L100 16 L120 37 L142 26 L146 50 L166 58 L154 84 Z" fill="url(#${hairGrad})" stroke="${OUTLINE}" stroke-width="2.8" stroke-linejoin="round"/>
      `;
    default: // fluffy_short
      return `
        <ellipse cx="100" cy="75" rx="50" ry="44" fill="url(#${hairGrad})" stroke="${OUTLINE}" stroke-width="2.8"/>
      `;
  }
}

function renderFrontBangs(style: string, hairGrad: string): string {
  // 日系動漫天使光環髮絲高光
  const haloHighlight = `
    <path d="M66 54 Q82 44 96 50" fill="none" stroke="#FFFFFF" stroke-opacity="0.48" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M106 49 Q120 44 134 54" fill="none" stroke="#FFFFFF" stroke-opacity="0.42" stroke-width="4" stroke-linecap="round"/>
  `;
  switch (style) {
    case 'spiky_hero':
      return `
        <path d="M51 77 C51 32 149 32 149 77 L137 61 L124 81 L111 56 L99 83 L86 56 L72 80 L61 61 Z" fill="url(#${hairGrad})" stroke="${OUTLINE}" stroke-width="2.6" stroke-linejoin="round"/>
        ${haloHighlight}
      `;
    case 'long_flowing':
    case 'twin_tails':
      return `
        <path d="M51 82 C51 30 149 30 149 82 C139 66 129 60 123 79 C115 60 107 58 100 77 C93 58 85 60 77 79 C71 60 61 66 51 82 Z" fill="url(#${hairGrad})" stroke="${OUTLINE}" stroke-width="2.6" stroke-linejoin="round"/>
        ${haloHighlight}
      `;
    default:
      return `
        <path d="M51 79 C53 31 147 31 149 79 C137 67 125 63 115 76 C104 61 96 61 85 76 C75 63 63 67 51 79 Z" fill="url(#${hairGrad})" stroke="${OUTLINE}" stroke-width="2.6" stroke-linejoin="round"/>
        ${haloHighlight}
      `;
  }
}

function renderEyes(style: string, eyeColor: string): string {
  const eyeLight = shadeHex(eyeColor, 1.38);
  const eyeDark = shadeHex(eyeColor, 0.55);
  switch (style) {
    case 'happy_arc':
      return `
        <path d="M68 95 Q79 82 90 95" fill="none" stroke="${OUTLINE}" stroke-width="3.8" stroke-linecap="round"/>
        <path d="M110 95 Q121 82 132 95" fill="none" stroke="${OUTLINE}" stroke-width="3.8" stroke-linecap="round"/>
      `;
    case 'sharp_cool':
      return `
        <g>
          <path d="M67 87 L91 91 L88 102 L69 100 Z" fill="#FFFFFF" stroke="${OUTLINE}" stroke-width="2.3"/>
          <ellipse cx="80" cy="95" rx="6.5" ry="5.5" fill="${eyeColor}"/>
          <ellipse cx="80" cy="97" rx="4.5" ry="3" fill="${eyeLight}" fill-opacity="0.7"/>
          <circle cx="80" cy="94.5" r="2.8" fill="#0F172A"/>
          <circle cx="77" cy="91.5" r="2.2" fill="#FFFFFF"/>
          <path d="M65 83 L91 87" stroke="${OUTLINE}" stroke-width="3" stroke-linecap="round"/>
        </g>
        <g>
          <path d="M133 87 L109 91 L112 102 L131 100 Z" fill="#FFFFFF" stroke="${OUTLINE}" stroke-width="2.3"/>
          <ellipse cx="120" cy="95" rx="6.5" ry="5.5" fill="${eyeColor}"/>
          <ellipse cx="120" cy="97" rx="4.5" ry="3" fill="${eyeLight}" fill-opacity="0.7"/>
          <circle cx="120" cy="94.5" r="2.8" fill="#0F172A"/>
          <circle cx="117" cy="91.5" r="2.2" fill="#FFFFFF"/>
          <path d="M135 83 L109 87" stroke="${OUTLINE}" stroke-width="3" stroke-linecap="round"/>
        </g>
      `;
    case 'star_eyes':
      return `
        <g>
          <ellipse cx="79" cy="94" rx="9.5" ry="11.5" fill="#FFFFFF" stroke="${OUTLINE}" stroke-width="2.2"/>
          <ellipse cx="79" cy="95" rx="7.8" ry="9.5" fill="${eyeDark}"/>
          <ellipse cx="79" cy="96.5" rx="6.5" ry="7.2" fill="${eyeColor}"/>
          <polygon points="79,88.5 81,93.5 86.5,93.5 82,96.8 83.5,102 79,98.8 74.5,102 76,96.8 71.5,93.5 77,93.5" fill="#FEF08A"/>
          <circle cx="74.5" cy="89" r="2.8" fill="#FFFFFF"/>
          <path d="M68 85 Q79 79 90 86" fill="none" stroke="${OUTLINE}" stroke-width="3" stroke-linecap="round"/>
        </g>
        <g>
          <ellipse cx="121" cy="94" rx="9.5" ry="11.5" fill="#FFFFFF" stroke="${OUTLINE}" stroke-width="2.2"/>
          <ellipse cx="121" cy="95" rx="7.8" ry="9.5" fill="${eyeDark}"/>
          <ellipse cx="121" cy="96.5" rx="6.5" ry="7.2" fill="${eyeColor}"/>
          <polygon points="121,88.5 123,93.5 128.5,93.5 124,96.8 125.5,102 121,98.8 116.5,102 118,96.8 113.5,93.5 119,93.5" fill="#FEF08A"/>
          <circle cx="116.5" cy="89" r="2.8" fill="#FFFFFF"/>
          <path d="M132 85 Q121 79 110 86" fill="none" stroke="${OUTLINE}" stroke-width="3" stroke-linecap="round"/>
        </g>
      `;
    case 'gentle':
      return `
        <g>
          <ellipse cx="79" cy="95" rx="9" ry="10" fill="#FFFFFF" stroke="${OUTLINE}" stroke-width="2.2"/>
          <ellipse cx="79" cy="96" rx="7.2" ry="8" fill="${eyeDark}"/>
          <ellipse cx="79" cy="98" rx="6" ry="5.5" fill="${eyeColor}"/>
          <ellipse cx="79" cy="100.5" rx="4.2" ry="2.5" fill="${eyeLight}" fill-opacity="0.75"/>
          <circle cx="75.5" cy="91" r="3" fill="#FFFFFF"/>
          <circle cx="82.5" cy="99" r="1.6" fill="#FFFFFF"/>
          <path d="M67 86 Q79 81 90 88" fill="none" stroke="${OUTLINE}" stroke-width="2.8" stroke-linecap="round"/>
        </g>
        <g>
          <ellipse cx="121" cy="95" rx="9" ry="10" fill="#FFFFFF" stroke="${OUTLINE}" stroke-width="2.2"/>
          <ellipse cx="121" cy="96" rx="7.2" ry="8" fill="${eyeDark}"/>
          <ellipse cx="121" cy="98" rx="6" ry="5.5" fill="${eyeColor}"/>
          <ellipse cx="121" cy="100.5" rx="4.2" ry="2.5" fill="${eyeLight}" fill-opacity="0.75"/>
          <circle cx="117.5" cy="91" r="3" fill="#FFFFFF"/>
          <circle cx="124.5" cy="99" r="1.6" fill="#FFFFFF"/>
          <path d="M133 86 Q121 81 110 88" fill="none" stroke="${OUTLINE}" stroke-width="2.8" stroke-linecap="round"/>
        </g>
      `;
    default: // sparkle
      return `
        <g>
          <ellipse cx="79" cy="94" rx="9.5" ry="11.5" fill="#FFFFFF" stroke="${OUTLINE}" stroke-width="2.2"/>
          <ellipse cx="79" cy="95" rx="7.8" ry="9.5" fill="${eyeDark}"/>
          <ellipse cx="79" cy="97" rx="6.5" ry="7" fill="${eyeColor}"/>
          <ellipse cx="79" cy="100.5" rx="4.5" ry="2.6" fill="${eyeLight}" fill-opacity="0.8"/>
          <circle cx="79" cy="94.5" r="3.2" fill="#0F172A"/>
          <circle cx="74.8" cy="89.5" r="3.2" fill="#FFFFFF"/>
          <circle cx="83" cy="99" r="1.8" fill="#FFFFFF"/>
          <path d="M68 84 Q79 78 90 85" fill="none" stroke="${OUTLINE}" stroke-width="3" stroke-linecap="round"/>
        </g>
        <g>
          <ellipse cx="121" cy="94" rx="9.5" ry="11.5" fill="#FFFFFF" stroke="${OUTLINE}" stroke-width="2.2"/>
          <ellipse cx="121" cy="95" rx="7.8" ry="9.5" fill="${eyeDark}"/>
          <ellipse cx="121" cy="97" rx="6.5" ry="7" fill="${eyeColor}"/>
          <ellipse cx="121" cy="100.5" rx="4.5" ry="2.6" fill="${eyeLight}" fill-opacity="0.8"/>
          <circle cx="121" cy="94.5" r="3.2" fill="#0F172A"/>
          <circle cx="116.8" cy="89.5" r="3.2" fill="#FFFFFF"/>
          <circle cx="125" cy="99" r="1.8" fill="#FFFFFF"/>
          <path d="M132 84 Q121 78 110 85" fill="none" stroke="${OUTLINE}" stroke-width="3" stroke-linecap="round"/>
        </g>
      `;
  }
}

function renderMouth(style: string): string {
  switch (style) {
    case 'big_grin':
      return `
        <path d="M89 110 Q100 124 111 110 Z" fill="#FB7185" stroke="${OUTLINE}" stroke-width="2.3" stroke-linejoin="round"/>
        <path d="M93 111 L107 111 Q100 115 93 111 Z" fill="#FFFFFF"/>
      `;
    case 'cat':
      return `<path d="M89 112 Q94 118 100 112 Q106 118 111 112" fill="none" stroke="${OUTLINE}" stroke-width="2.6" stroke-linecap="round"/>`;
    case 'smirk':
      return `<path d="M92 114 Q103 114 111 109" fill="none" stroke="${OUTLINE}" stroke-width="2.6" stroke-linecap="round"/>`;
    case 'oh':
      return `<ellipse cx="100" cy="113" rx="4.5" ry="5.5" fill="#FB7185" stroke="${OUTLINE}" stroke-width="2.2"/>`;
    default: // smile
      return `<path d="M91 111 Q100 119 109 111" fill="none" stroke="${OUTLINE}" stroke-width="2.6" stroke-linecap="round"/>`;
  }
}

function renderOutfitPattern(pattern: AvatarConfig['outfitPattern'], secondary: string): string {
  if (pattern === 'stripes') {
    return `
      <line x1="74" y1="154" x2="126" y2="154" stroke="${secondary}" stroke-width="4" stroke-opacity="0.72"/>
      <line x1="72" y1="168" x2="128" y2="168" stroke="${secondary}" stroke-width="4" stroke-opacity="0.72"/>
    `;
  }
  if (pattern === 'dots') {
    return `
      <circle cx="84" cy="154" r="3.5" fill="${secondary}" fill-opacity="0.88"/>
      <circle cx="100" cy="162" r="3.5" fill="${secondary}" fill-opacity="0.88"/>
      <circle cx="116" cy="154" r="3.5" fill="${secondary}" fill-opacity="0.88"/>
      <circle cx="88" cy="172" r="3.5" fill="${secondary}" fill-opacity="0.88"/>
      <circle cx="112" cy="172" r="3.5" fill="${secondary}" fill-opacity="0.88"/>
    `;
  }
  if (pattern === 'stars') {
    return `
      <text x="100" y="166" text-anchor="middle" font-size="16" fill="${secondary}">✦</text>
      <text x="82" y="156" text-anchor="middle" font-size="10" fill="${secondary}">★</text>
      <text x="118" y="172" text-anchor="middle" font-size="10" fill="${secondary}">★</text>
    `;
  }
  return '';
}

/** 依目前穿戴的防具（armorId）在胸甲與雙肩繪製對應稀有度護甲與寶石 */
function renderArmorOverlay(armorId: string | null | undefined): string {
  if (!armorId) return '';
  const item = EQUIPMENT_BY_ID[armorId];
  if (!item) return '';

  const rarityPalette: Record<string, { plate: string; trim: string; gem: string }> = {
    common: { plate: '#CBD5E1', trim: '#94A3B8', gem: '#38BDF8' },
    uncommon: { plate: '#86EFAC', trim: '#22C55E', gem: '#FEF08A' },
    rare: { plate: '#93C5FD', trim: '#3B82F6', gem: '#E0F2FE' },
    epic: { plate: '#D8B4FE', trim: '#A855F7', gem: '#F0ABFC' },
    legendary: { plate: '#FDE68A', trim: '#F59E0B', gem: '#EF4444' },
    mythic: { plate: '#FDA4AF', trim: '#E11D48', gem: '#FDE047' },
    eternal: { plate: '#A5F3FC', trim: '#06B6D4', gem: '#FDE047' },
  };
  const pal = rarityPalette[item.rarity] ?? rarityPalette.common;
  const isHighTier = ['epic', 'legendary', 'mythic', 'eternal'].includes(item.rarity);

  return `
    <!-- 雙肩護甲 -->
    <path d="M62 135 Q72 126 83 136 L78 148 Q67 146 62 135 Z" fill="${pal.plate}" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M138 135 Q128 126 117 136 L122 148 Q133 146 138 135 Z" fill="${pal.plate}" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
    <!-- 胸甲護心鏡 -->
    <path d="M84 144 L116 144 L112 162 L100 168 L88 162 Z" fill="${pal.plate}" fill-opacity="0.92" stroke="${pal.trim}" stroke-width="2.2" stroke-linejoin="round"/>
    <polygon points="100,148 106,155 100,162 94,155" fill="${pal.gem}" stroke="${OUTLINE}" stroke-width="1.6"/>
    ${isHighTier ? `<circle cx="100" cy="155" r="9" fill="${pal.gem}" fill-opacity="0.22"/>` : ''}
  `;
}

function renderOutfit(avatar: AvatarConfig, outfitGrad: string): string {
  const p = escapeXml(avatar.outfitPrimaryColor || '#38BDF8');
  const s = escapeXml(avatar.outfitSecondaryColor || '#FBBF24');
  const sDark = shadeHex(s, 0.78);
  const patternSvg = renderOutfitPattern(avatar.outfitPattern, s);

  const outfitVisual = EQUIPMENT_BY_ID[avatar.outfitId]?.visualId || avatar.outfitId;
  const capeBack =
    outfitVisual === 'adventurer_cape' || outfitVisual === 'magic_robe'
      ? `<path d="M62 134 L42 188 Q100 198 158 188 L138 134 Z" fill="${sDark}" stroke="${OUTLINE}" stroke-width="2.6" stroke-linejoin="round"/>`
      : '';

  const torso =
    outfitVisual === 'magic_robe'
      ? `<path d="M74 132 L126 132 L140 190 Q100 196 60 190 Z" fill="url(#${outfitGrad})" stroke="${OUTLINE}" stroke-width="2.8" stroke-linejoin="round"/>`
      : `<path d="M74 132 L126 132 L133 184 Q100 189 67 184 Z" fill="url(#${outfitGrad})" stroke="${OUTLINE}" stroke-width="2.8" stroke-linejoin="round"/>`;

  const collar =
    outfitVisual === 'festival_haori'
      ? `<path d="M84 132 L100 158 L116 132" fill="none" stroke="${s}" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>`
      : `<path d="M78 132 Q100 147 122 132 L116 146 Q100 154 84 146 Z" fill="${s}" stroke="${OUTLINE}" stroke-width="2.4" stroke-linejoin="round"/>`;

  return `
    ${capeBack}
    <!-- 雙腿與冒險靴 -->
    <rect x="78" y="178" width="16" height="22" rx="7" fill="#334155" stroke="${OUTLINE}" stroke-width="2.5"/>
    <rect x="106" y="178" width="16" height="22" rx="7" fill="#334155" stroke="${OUTLINE}" stroke-width="2.5"/>
    <ellipse cx="86" cy="200" rx="12" ry="6.5" fill="${s}" stroke="${OUTLINE}" stroke-width="2.5"/>
    <ellipse cx="114" cy="200" rx="12" ry="6.5" fill="${s}" stroke="${OUTLINE}" stroke-width="2.5"/>
    <ellipse cx="84" cy="198" rx="4" ry="1.8" fill="#FFFFFF" fill-opacity="0.4"/>
    <ellipse cx="112" cy="198" rx="4" ry="1.8" fill="#FFFFFF" fill-opacity="0.4"/>
    <!-- 雙臂與手部 -->
    <path d="M74 138 C58 144 54 162 62 170" fill="none" stroke="${p}" stroke-width="14" stroke-linecap="round"/>
    <path d="M74 138 C58 144 54 162 62 170" fill="none" stroke="${OUTLINE}" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="62" cy="170" r="7" fill="${escapeXml(avatar.skinColor)}" stroke="${OUTLINE}" stroke-width="2.4"/>
    <path d="M126 138 C142 144 146 162 138 170" fill="none" stroke="${p}" stroke-width="14" stroke-linecap="round"/>
    <path d="M126 138 C142 144 146 162 138 170" fill="none" stroke="${OUTLINE}" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="138" cy="170" r="7" fill="${escapeXml(avatar.skinColor)}" stroke="${OUTLINE}" stroke-width="2.4"/>
    <!-- 主體服裝 -->
    ${torso}
    ${patternSvg}
    <!-- 腰帶與金扣 -->
    <rect x="70" y="168" width="60" height="7" rx="3" fill="${sDark}" stroke="${OUTLINE}" stroke-width="2"/>
    <rect x="94" y="166.5" width="12" height="10" rx="2.5" fill="#FDE047" stroke="${OUTLINE}" stroke-width="2"/>
    ${collar}
  `;
}

function renderWeapon(weaponId: string | null): string {
  const item = weaponId ? EQUIPMENT_BY_ID[weaponId] : undefined;
  const visual = item?.visualId || weaponId;
  const isRareGlow = item && ['epic', 'legendary', 'mythic', 'eternal'].includes(item.rarity);
  const aura = isRareGlow
    ? `<circle cx="152" cy="126" r="24" fill="${item.rarity === 'eternal' ? '#38BDF8' : item.rarity === 'mythic' ? '#F43F5E' : '#FDE047'}" fill-opacity="0.22"/>`
    : '';

  let body = '';
  switch (visual) {
    case 'elf_bow':
      body = `
        <g transform="translate(154, 130) rotate(12)">
          <path d="M-4 -38 C18 -18 18 18 -4 38" fill="none" stroke="#92400E" stroke-width="5.5" stroke-linecap="round"/>
          <line x1="-4" y1="-36" x2="-4" y2="36" stroke="#E2E8F0" stroke-width="1.8"/>
          <line x1="-14" y1="0" x2="20" y2="0" stroke="#FBBF24" stroke-width="3" stroke-linecap="round"/>
          <polygon points="20,-5.5 29,0 20,5.5" fill="#38BDF8" stroke="${OUTLINE}" stroke-width="1.8"/>
        </g>
      `;
      break;
    case 'shadow_dagger':
      body = `
        <g transform="translate(152, 144) rotate(24)">
          <rect x="-3" y="10" width="6" height="14" rx="2" fill="#334155" stroke="${OUTLINE}" stroke-width="2"/>
          <polygon points="-5.5,10 0,-26 5.5,10" fill="#A855F7" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
          <polygon points="-2,6 0,-16 2,6" fill="#F5D0FE"/>
        </g>
      `;
      break;
    case 'starter_wand':
      body = `
        <g transform="translate(152, 134) rotate(15)">
          <rect x="-3.5" y="-6" width="7" height="54" rx="3.5" fill="#A16207" stroke="${OUTLINE}" stroke-width="2.2"/>
          <circle cx="0" cy="-13" r="9" fill="#86EFAC" stroke="${OUTLINE}" stroke-width="2.2"/>
          <circle cx="-2.5" cy="-15.5" r="2.8" fill="#FFFFFF"/>
        </g>
      `;
      break;
    case 'hero_sword':
      body = `
        <g transform="translate(150, 126) rotate(18)">
          <rect x="-4" y="28" width="8" height="22" rx="3" fill="#78350F" stroke="${OUTLINE}" stroke-width="2.2"/>
          <rect x="-15" y="22" width="30" height="7.5" rx="3" fill="#FBBF24" stroke="${OUTLINE}" stroke-width="2.2"/>
          <polygon points="-7.5,22 -5.5,-32 0,-45 5.5,-32 7.5,22" fill="#E0F2FE" stroke="${OUTLINE}" stroke-width="2.4" stroke-linejoin="round"/>
          <line x1="0" y1="-34" x2="0" y2="18" stroke="#38BDF8" stroke-width="2.6"/>
        </g>
      `;
      break;
    case 'ink_brush':
      body = `
        <g transform="translate(152, 130) rotate(16)">
          <rect x="-4" y="-12" width="8" height="58" rx="3" fill="#B45309" stroke="${OUTLINE}" stroke-width="2.2"/>
          <path d="M-8.5 -12 C-10 -28 -4 -42 0 -48 C4 -42 10 -28 8.5 -12 Z" fill="#1E293B" stroke="${OUTLINE}" stroke-width="2.2"/>
          <path d="M-2 -34 C0 -40 3 -36 2 -24" fill="none" stroke="#F43F5E" stroke-width="2.4" stroke-linecap="round"/>
        </g>
      `;
      break;
    case 'geo_staff':
      body = `
        <g transform="translate(152, 132) rotate(15)">
          <rect x="-4" y="-10" width="8" height="56" rx="3" fill="#475569" stroke="${OUTLINE}" stroke-width="2.2"/>
          <polygon points="0,-44 16,-24 0,-4 -16,-24" fill="#38BDF8" stroke="${OUTLINE}" stroke-width="2.4"/>
          <polygon points="0,-35 8.5,-24 0,-13 -8.5,-24" fill="#E0F2FE"/>
        </g>
      `;
      break;
    case 'star_wand':
    default:
      body = `
        <g transform="translate(152, 132) rotate(15)">
          <rect x="-4" y="-8" width="8" height="54" rx="4" fill="#92400E" stroke="${OUTLINE}" stroke-width="2.2"/>
          <polygon points="0,-40 5.5,-24 20,-24 8.5,-15 12.5,-1 0,-10 -12.5,-1 -8.5,-15 -20,-24 -5.5,-24" fill="#FDE047" stroke="${OUTLINE}" stroke-width="2.3" stroke-linejoin="round"/>
          <circle cx="0" cy="-19" r="4" fill="#FFFFFF"/>
        </g>
      `;
  }
  return `${aura}${body}`;
}

function renderAccessory(accessoryId: string | null): string {
  const visual = (accessoryId && EQUIPMENT_BY_ID[accessoryId]?.visualId) || accessoryId;
  switch (visual) {
    case 'glasses':
      return `
        <g stroke="#334155" stroke-width="2.8" fill="#FFFFFF" fill-opacity="0.22">
          <circle cx="79" cy="95" r="13"/>
          <circle cx="121" cy="95" r="13"/>
          <line x1="92" y1="95" x2="108" y2="95"/>
        </g>
      `;
    case 'goggles':
      return `
        <g>
          <rect x="58" y="48" width="84" height="10" rx="5" fill="#78350F" stroke="${OUTLINE}" stroke-width="2.2"/>
          <circle cx="80" cy="53" r="12" fill="#38BDF8" stroke="#FBBF24" stroke-width="4"/>
          <circle cx="120" cy="53" r="12" fill="#38BDF8" stroke="#FBBF24" stroke-width="4"/>
          <circle cx="76" cy="49" r="3" fill="#FFFFFF"/>
          <circle cx="116" cy="49" r="3" fill="#FFFFFF"/>
        </g>
      `;
    case 'cat_ears':
      return `
        <g>
          <polygon points="56,56 64,20 86,42" fill="#334155" stroke="${OUTLINE}" stroke-width="2.6" stroke-linejoin="round"/>
          <polygon points="64,48 68,30 79,42" fill="#FDA4AF"/>
          <polygon points="144,56 136,20 114,42" fill="#334155" stroke="${OUTLINE}" stroke-width="2.6" stroke-linejoin="round"/>
          <polygon points="136,48 132,30 121,42" fill="#FDA4AF"/>
        </g>
      `;
    case 'halo':
      return `
        <ellipse cx="100" cy="18" rx="30" ry="7.5" fill="none" stroke="#FDE047" stroke-width="5.5"/>
        <ellipse cx="100" cy="18" rx="30" ry="7.5" fill="none" stroke="#F59E0B" stroke-width="1.6"/>
      `;
    default:
      return '';
  }
}

/**
 * 動漫賽璐珞紙娃娃 v2：
 * 完整支援膚色、髮型、髮色、五官、服裝配色／花紋，並即時穿戴顯示武器、防具護甲與飾品！
 */
export function buildAvatarSvg(avatar: AvatarConfig, equipment?: EquipmentSlots): string {
  const skin = escapeXml(avatar.skinColor || '#FFE0C4');
  const skinShade = shadeHex(skin, 0.91);
  const hair = escapeXml(avatar.hairColor || '#3B2C35');
  const hairLight = shadeHex(hair, 1.24);
  const hairDark = shadeHex(hair, 0.72);
  const eyeColor = escapeXml(avatar.eyeColor || '#2563EB');
  const outfitP = escapeXml(avatar.outfitPrimaryColor || '#38BDF8');
  const outfitPDark = shadeHex(outfitP, 0.8);

  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 220" width="200" height="220">
      <defs>
        <linearGradient id="hairGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${hairLight}"/>
          <stop offset="55%" stop-color="${hair}"/>
          <stop offset="100%" stop-color="${hairDark}"/>
        </linearGradient>
        <radialGradient id="skinGrad" cx="50%" cy="38%" r="65%">
          <stop offset="0%" stop-color="${skin}"/>
          <stop offset="82%" stop-color="${skin}"/>
          <stop offset="100%" stop-color="${skinShade}"/>
        </radialGradient>
        <linearGradient id="outfitGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${outfitP}"/>
          <stop offset="100%" stop-color="${outfitPDark}"/>
        </linearGradient>
      </defs>
      <!-- 腳底柔光陰影 -->
      <ellipse cx="100" cy="206" rx="42" ry="7" fill="#1E293B" fill-opacity="0.14"/>
      <!-- 後層頭髮 -->
      ${renderBackHair(avatar.hairStyle, 'hairGrad', hairDark)}
      <!-- 武器（右手，含稀有度光暈） -->
      ${renderWeapon(equipment?.weaponId ?? 'star_wand')}
      <!-- 身體與服裝 -->
      ${renderOutfit(avatar, 'outfitGrad')}
      <!-- 防具護甲層（隨裝備稀有度即時變化） -->
      ${renderArmorOverlay(equipment?.armorId)}
      <!-- 脖子與臉部 -->
      <rect x="92" y="122" width="16" height="14" rx="5" fill="${skinShade}" stroke="${OUTLINE}" stroke-width="2.3"/>
      <ellipse cx="56" cy="96" rx="8" ry="10" fill="${skin}" stroke="${OUTLINE}" stroke-width="2.4"/>
      <ellipse cx="144" cy="96" rx="8" ry="10" fill="${skin}" stroke="${OUTLINE}" stroke-width="2.4"/>
      <path d="M58 84 C58 49 142 49 142 84 C142 115 124 129 100 129 C76 129 58 115 58 84 Z" fill="url(#skinGrad)" stroke="${OUTLINE}" stroke-width="2.8"/>
      <!-- 腮紅 -->
      <ellipse cx="69" cy="107" rx="8" ry="4.5" fill="#FB7185" fill-opacity="0.34"/>
      <ellipse cx="131" cy="107" rx="8" ry="4.5" fill="#FB7185" fill-opacity="0.34"/>
      <!-- 五官 -->
      ${renderEyes(avatar.eyeStyle, eyeColor)}
      ${renderMouth(avatar.mouthStyle)}
      <!-- 前層瀏海 -->
      ${renderFrontBangs(avatar.hairStyle, 'hairGrad')}
      <!-- 飾品 -->
      ${renderAccessory(equipment?.accessoryId ?? null)}
    </svg>
  `.trim();
}

export function buildAvatarDataUrl(avatar: AvatarConfig, equipment?: EquipmentSlots): string {
  const svg = buildAvatarSvg(avatar, equipment);
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
