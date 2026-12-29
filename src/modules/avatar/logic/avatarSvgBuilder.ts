import type { AvatarConfig, EquipmentSlots } from '@core/types';
import { EQUIPMENT_BY_ID } from '@data/catalogs/equipmentCatalog';

function escapeXml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function renderBackHair(style: string, color: string): string {
  switch (style) {
    case 'twin_tails':
      return `
        <path d="M58 76 C26 78 18 118 28 150 C36 164 52 152 54 128 Z" fill="${color}" stroke="#231F20" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M142 76 C174 78 182 118 172 150 C164 164 148 152 146 128 Z" fill="${color}" stroke="#231F20" stroke-width="3.2" stroke-linejoin="round"/>
        <circle cx="52" cy="78" r="7" fill="#F43F5E" stroke="#231F20" stroke-width="2.5"/>
        <circle cx="148" cy="78" r="7" fill="#F43F5E" stroke="#231F20" stroke-width="2.5"/>
        <ellipse cx="100" cy="76" rx="48" ry="44" fill="${color}" stroke="#231F20" stroke-width="3.2"/>
      `;
    case 'long_flowing':
      return `
        <path d="M48 74 C40 116 42 156 54 176 L146 176 C158 156 160 116 152 74 C146 32 54 32 48 74 Z" fill="${color}" stroke="#231F20" stroke-width="3.2" stroke-linejoin="round"/>
      `;
    case 'high_ponytail':
      return `
        <path d="M126 36 C162 24 176 66 164 114 C156 128 140 120 142 96 C144 74 134 54 122 48 Z" fill="${color}" stroke="#231F20" stroke-width="3.2" stroke-linejoin="round"/>
        <circle cx="128" cy="40" r="7" fill="#FBBF24" stroke="#231F20" stroke-width="2.5"/>
        <ellipse cx="100" cy="74" rx="48" ry="44" fill="${color}" stroke="#231F20" stroke-width="3.2"/>
      `;
    case 'bob_curl':
      return `
        <path d="M48 78 C44 110 52 134 64 136 L136 136 C148 134 156 110 152 78 C148 34 52 34 48 78 Z" fill="${color}" stroke="#231F20" stroke-width="3.2"/>
      `;
    case 'spiky_hero':
      return `
        <path d="M46 84 L36 60 L54 52 L58 28 L80 38 L100 18 L120 38 L142 28 L146 52 L164 60 L154 84 Z" fill="${color}" stroke="#231F20" stroke-width="3.2" stroke-linejoin="round"/>
      `;
    default: // fluffy_short
      return `
        <ellipse cx="100" cy="76" rx="50" ry="44" fill="${color}" stroke="#231F20" stroke-width="3.2"/>
      `;
  }
}

function renderFrontBangs(style: string, color: string): string {
  const highlight = `<path d="M70 50 Q100 40 130 50" fill="none" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="5" stroke-linecap="round"/>`;
  switch (style) {
    case 'spiky_hero':
      return `
        <path d="M52 76 C52 34 148 34 148 76 L136 62 L124 80 L110 58 L98 82 L84 58 L70 80 L60 62 Z" fill="${color}" stroke="#231F20" stroke-width="3" stroke-linejoin="round"/>
        ${highlight}
      `;
    case 'long_flowing':
    case 'twin_tails':
      return `
        <path d="M52 80 C52 32 148 32 148 80 C138 66 128 60 122 78 C114 60 106 58 100 76 C94 58 86 60 78 78 C72 60 62 66 52 80 Z" fill="${color}" stroke="#231F20" stroke-width="3" stroke-linejoin="round"/>
        ${highlight}
      `;
    default:
      return `
        <path d="M52 78 C54 32 146 32 148 78 C136 68 124 64 114 76 C104 62 94 62 84 76 C74 64 62 68 52 78 Z" fill="${color}" stroke="#231F20" stroke-width="3" stroke-linejoin="round"/>
        ${highlight}
      `;
  }
}

function renderEyes(style: string, eyeColor: string): string {
  switch (style) {
    case 'happy_arc':
      return `
        <path d="M70 96 Q79 84 88 96" fill="none" stroke="#231F20" stroke-width="4" stroke-linecap="round"/>
        <path d="M112 96 Q121 84 130 96" fill="none" stroke="#231F20" stroke-width="4" stroke-linecap="round"/>
      `;
    case 'sharp_cool':
      return `
        <g>
          <path d="M68 88 L90 92 L87 102 L70 100 Z" fill="#FFFFFF" stroke="#231F20" stroke-width="2.5"/>
          <circle cx="80" cy="95" r="6" fill="${eyeColor}"/>
          <circle cx="80" cy="95" r="3" fill="#0F172A"/>
          <circle cx="77" cy="92" r="2.2" fill="#FFFFFF"/>
          <path d="M66 84 L90 88" stroke="#231F20" stroke-width="3.2" stroke-linecap="round"/>
        </g>
        <g>
          <path d="M132 88 L110 92 L113 102 L130 100 Z" fill="#FFFFFF" stroke="#231F20" stroke-width="2.5"/>
          <circle cx="120" cy="95" r="6" fill="${eyeColor}"/>
          <circle cx="120" cy="95" r="3" fill="#0F172A"/>
          <circle cx="117" cy="92" r="2.2" fill="#FFFFFF"/>
          <path d="M134 84 L110 88" stroke="#231F20" stroke-width="3.2" stroke-linecap="round"/>
        </g>
      `;
    case 'star_eyes':
      return `
        <g>
          <ellipse cx="79" cy="94" rx="9" ry="11" fill="#1E293B"/>
          <ellipse cx="79" cy="96" rx="7" ry="8" fill="${eyeColor}"/>
          <polygon points="79,88 81,93 86,93 82,96 83,101 79,98 75,101 76,96 72,93 77,93" fill="#FEF08A"/>
          <circle cx="75" cy="89" r="2.5" fill="#FFFFFF"/>
        </g>
        <g>
          <ellipse cx="121" cy="94" rx="9" ry="11" fill="#1E293B"/>
          <ellipse cx="121" cy="96" rx="7" ry="8" fill="${eyeColor}"/>
          <polygon points="121,88 123,93 128,93 124,96 125,101 121,98 117,101 118,96 114,93 119,93" fill="#FEF08A"/>
          <circle cx="117" cy="89" r="2.5" fill="#FFFFFF"/>
        </g>
      `;
    case 'gentle':
      return `
        <g>
          <ellipse cx="79" cy="95" rx="8.5" ry="9.5" fill="#1E293B"/>
          <ellipse cx="79" cy="97" rx="6.5" ry="7" fill="${eyeColor}"/>
          <circle cx="76" cy="91" r="3" fill="#FFFFFF"/>
          <circle cx="82" cy="99" r="1.6" fill="#FFFFFF"/>
          <path d="M68 85 Q79 81 89 87" fill="none" stroke="#231F20" stroke-width="2.5" stroke-linecap="round"/>
        </g>
        <g>
          <ellipse cx="121" cy="95" rx="8.5" ry="9.5" fill="#1E293B"/>
          <ellipse cx="121" cy="97" rx="6.5" ry="7" fill="${eyeColor}"/>
          <circle cx="118" cy="91" r="3" fill="#FFFFFF"/>
          <circle cx="124" cy="99" r="1.6" fill="#FFFFFF"/>
          <path d="M132 85 Q121 81 111 87" fill="none" stroke="#231F20" stroke-width="2.5" stroke-linecap="round"/>
        </g>
      `;
    default: // sparkle
      return `
        <g>
          <ellipse cx="79" cy="94" rx="9" ry="11" fill="#1E293B"/>
          <ellipse cx="79" cy="96" rx="7" ry="8" fill="${eyeColor}"/>
          <circle cx="79" cy="95" r="3.5" fill="#0F172A"/>
          <circle cx="75" cy="90" r="3.2" fill="#FFFFFF"/>
          <circle cx="83" cy="99" r="1.8" fill="#FFFFFF"/>
        </g>
        <g>
          <ellipse cx="121" cy="94" rx="9" ry="11" fill="#1E293B"/>
          <ellipse cx="121" cy="96" rx="7" ry="8" fill="${eyeColor}"/>
          <circle cx="121" cy="95" r="3.5" fill="#0F172A"/>
          <circle cx="117" cy="90" r="3.2" fill="#FFFFFF"/>
          <circle cx="125" cy="99" r="1.8" fill="#FFFFFF"/>
        </g>
      `;
  }
}

function renderMouth(style: string): string {
  switch (style) {
    case 'big_grin':
      return `<path d="M89 110 Q100 124 111 110 Z" fill="#FB7185" stroke="#231F20" stroke-width="2.5" stroke-linejoin="round"/>`;
    case 'cat':
      return `<path d="M89 112 Q94 118 100 112 Q106 118 111 112" fill="none" stroke="#231F20" stroke-width="2.8" stroke-linecap="round"/>`;
    case 'smirk':
      return `<path d="M92 114 Q103 114 111 109" fill="none" stroke="#231F20" stroke-width="2.8" stroke-linecap="round"/>`;
    case 'oh':
      return `<ellipse cx="100" cy="113" rx="4.5" ry="5.5" fill="#FB7185" stroke="#231F20" stroke-width="2.4"/>`;
    default: // smile
      return `<path d="M91 111 Q100 119 109 111" fill="none" stroke="#231F20" stroke-width="2.8" stroke-linecap="round"/>`;
  }
}

function renderOutfitPattern(pattern: AvatarConfig['outfitPattern'], secondary: string): string {
  if (pattern === 'stripes') {
    return `
      <line x1="74" y1="154" x2="126" y2="154" stroke="${secondary}" stroke-width="4" stroke-opacity="0.7"/>
      <line x1="72" y1="168" x2="128" y2="168" stroke="${secondary}" stroke-width="4" stroke-opacity="0.7"/>
    `;
  }
  if (pattern === 'dots') {
    return `
      <circle cx="84" cy="154" r="3.5" fill="${secondary}" fill-opacity="0.85"/>
      <circle cx="100" cy="162" r="3.5" fill="${secondary}" fill-opacity="0.85"/>
      <circle cx="116" cy="154" r="3.5" fill="${secondary}" fill-opacity="0.85"/>
      <circle cx="88" cy="172" r="3.5" fill="${secondary}" fill-opacity="0.85"/>
      <circle cx="112" cy="172" r="3.5" fill="${secondary}" fill-opacity="0.85"/>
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

function renderOutfit(avatar: AvatarConfig): string {
  const p = escapeXml(avatar.outfitPrimaryColor);
  const s = escapeXml(avatar.outfitSecondaryColor);
  const patternSvg = renderOutfitPattern(avatar.outfitPattern, s);

  const outfitVisual = EQUIPMENT_BY_ID[avatar.outfitId]?.visualId || avatar.outfitId;
  const capeBack =
    outfitVisual === 'adventurer_cape'
      ? `<path d="M64 134 L46 184 L154 184 L136 134 Z" fill="${s}" stroke="#231F20" stroke-width="3" stroke-linejoin="round"/>`
      : '';

  const torso =
    outfitVisual === 'magic_robe'
      ? `<path d="M74 132 L126 132 L138 190 L62 190 Z" fill="${p}" stroke="#231F20" stroke-width="3.2" stroke-linejoin="round"/>`
      : `<path d="M74 132 L126 132 L132 184 L68 184 Z" fill="${p}" stroke="#231F20" stroke-width="3.2" stroke-linejoin="round"/>`;

  const collar =
    outfitVisual === 'festival_haori'
      ? `<path d="M84 132 L100 156 L116 132" fill="none" stroke="${s}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`
      : `<path d="M78 132 Q100 146 122 132 L116 146 Q100 154 84 146 Z" fill="${s}" stroke="#231F20" stroke-width="2.6" stroke-linejoin="round"/>`;

  return `
    ${capeBack}
    <!-- 雙腿與靴子 -->
    <rect x="78" y="178" width="16" height="22" rx="7" fill="#334155" stroke="#231F20" stroke-width="2.8"/>
    <rect x="106" y="178" width="16" height="22" rx="7" fill="#334155" stroke="#231F20" stroke-width="2.8"/>
    <ellipse cx="86" cy="200" rx="11" ry="6" fill="${s}" stroke="#231F20" stroke-width="2.8"/>
    <ellipse cx="114" cy="200" rx="11" ry="6" fill="${s}" stroke="#231F20" stroke-width="2.8"/>
    <!-- 手臂 -->
    <path d="M74 138 C58 144 54 162 62 170" fill="none" stroke="${p}" stroke-width="14" stroke-linecap="round"/>
    <path d="M74 138 C58 144 54 162 62 170" fill="none" stroke="#231F20" stroke-width="3" stroke-linecap="round"/>
    <circle cx="62" cy="170" r="7" fill="${escapeXml(avatar.skinColor)}" stroke="#231F20" stroke-width="2.6"/>
    <path d="M126 138 C142 144 146 162 138 170" fill="none" stroke="${p}" stroke-width="14" stroke-linecap="round"/>
    <path d="M126 138 C142 144 146 162 138 170" fill="none" stroke="#231F20" stroke-width="3" stroke-linecap="round"/>
    <circle cx="138" cy="170" r="7" fill="${escapeXml(avatar.skinColor)}" stroke="#231F20" stroke-width="2.6"/>
    <!-- 主體服裝 -->
    ${torso}
    ${patternSvg}
    ${collar}
  `;
}

function renderWeapon(weaponId: string | null): string {
  const visual = (weaponId && EQUIPMENT_BY_ID[weaponId]?.visualId) || weaponId;
  switch (visual) {
    case 'elf_bow':
      return `
        <g transform="translate(152, 130) rotate(12)">
          <path d="M-4 -36 C16 -18 16 18 -4 36" fill="none" stroke="#92400E" stroke-width="5" stroke-linecap="round"/>
          <line x1="-4" y1="-34" x2="-4" y2="34" stroke="#E2E8F0" stroke-width="1.8"/>
          <line x1="-14" y1="0" x2="18" y2="0" stroke="#FBBF24" stroke-width="3" stroke-linecap="round"/>
          <polygon points="18,-5 27,0 18,5" fill="#38BDF8" stroke="#231F20" stroke-width="1.8"/>
        </g>
      `;
    case 'shadow_dagger':
      return `
        <g transform="translate(150, 144) rotate(24)">
          <rect x="-3" y="10" width="6" height="14" rx="2" fill="#334155" stroke="#231F20" stroke-width="2"/>
          <polygon points="-5,10 0,-22 5,10" fill="#A855F7" stroke="#231F20" stroke-width="2.2" stroke-linejoin="round"/>
          <polygon points="-2,6 0,-14 2,6" fill="#F5D0FE"/>
        </g>
      `;
    case 'starter_wand':
      return `
        <g transform="translate(150, 134) rotate(15)">
          <rect x="-3.5" y="-6" width="7" height="52" rx="3.5" fill="#A16207" stroke="#231F20" stroke-width="2.4"/>
          <circle cx="0" cy="-12" r="8" fill="#86EFAC" stroke="#231F20" stroke-width="2.4"/>
          <circle cx="-2" cy="-14" r="2.5" fill="#FFFFFF"/>
        </g>
      `;
    case 'hero_sword':
      return `
        <g transform="translate(148, 126) rotate(18)">
          <rect x="-4" y="28" width="8" height="22" rx="3" fill="#78350F" stroke="#231F20" stroke-width="2.4"/>
          <rect x="-14" y="22" width="28" height="7" rx="3" fill="#FBBF24" stroke="#231F20" stroke-width="2.4"/>
          <polygon points="-7,22 -5,-30 0,-42 5,-30 7,22" fill="#E0F2FE" stroke="#231F20" stroke-width="2.6" stroke-linejoin="round"/>
          <line x1="0" y1="-32" x2="0" y2="18" stroke="#38BDF8" stroke-width="2.5"/>
        </g>
      `;
    case 'ink_brush':
      return `
        <g transform="translate(150, 130) rotate(16)">
          <rect x="-4" y="-12" width="8" height="58" rx="3" fill="#B45309" stroke="#231F20" stroke-width="2.4"/>
          <path d="M-8 -12 C-10 -28 -4 -40 0 -46 C4 -40 10 -28 8 -12 Z" fill="#1E293B" stroke="#231F20" stroke-width="2.4"/>
          <path d="M-2 -34 C0 -40 3 -36 2 -24" fill="none" stroke="#F43F5E" stroke-width="2.4" stroke-linecap="round"/>
        </g>
      `;
    case 'geo_staff':
      return `
        <g transform="translate(150, 132) rotate(15)">
          <rect x="-4" y="-10" width="8" height="56" rx="3" fill="#475569" stroke="#231F20" stroke-width="2.4"/>
          <polygon points="0,-42 15,-24 0,-6 -15,-24" fill="#38BDF8" stroke="#231F20" stroke-width="2.6"/>
          <polygon points="0,-34 8,-24 0,-14 -8,-24" fill="#E0F2FE"/>
        </g>
      `;
    case 'star_wand':
    default:
      return `
        <g transform="translate(150, 132) rotate(15)">
          <rect x="-4" y="-8" width="8" height="54" rx="4" fill="#92400E" stroke="#231F20" stroke-width="2.4"/>
          <polygon points="0,-38 5,-24 19,-24 8,-15 12,-2 0,-10 -12,-2 -8,-15 -19,-24 -5,-24" fill="#FDE047" stroke="#231F20" stroke-width="2.5" stroke-linejoin="round"/>
          <circle cx="0" cy="-19" r="4" fill="#FFFFFF"/>
        </g>
      `;
  }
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
          <rect x="58" y="48" width="84" height="10" rx="5" fill="#78350F" stroke="#231F20" stroke-width="2.4"/>
          <circle cx="80" cy="53" r="12" fill="#38BDF8" stroke="#FBBF24" stroke-width="4"/>
          <circle cx="120" cy="53" r="12" fill="#38BDF8" stroke="#FBBF24" stroke-width="4"/>
          <circle cx="76" cy="49" r="3" fill="#FFFFFF"/>
          <circle cx="116" cy="49" r="3" fill="#FFFFFF"/>
        </g>
      `;
    case 'cat_ears':
      return `
        <g>
          <polygon points="56,56 64,22 86,42" fill="#334155" stroke="#231F20" stroke-width="2.8" stroke-linejoin="round"/>
          <polygon points="64,48 68,31 79,42" fill="#FDA4AF"/>
          <polygon points="144,56 136,22 114,42" fill="#334155" stroke="#231F20" stroke-width="2.8" stroke-linejoin="round"/>
          <polygon points="136,48 132,31 121,42" fill="#FDA4AF"/>
        </g>
      `;
    case 'halo':
      return `
        <ellipse cx="100" cy="20" rx="28" ry="7" fill="none" stroke="#FDE047" stroke-width="5"/>
        <ellipse cx="100" cy="20" rx="28" ry="7" fill="none" stroke="#F59E0B" stroke-width="1.5"/>
      `;
    default:
      return '';
  }
}

/**
 * 將主角的 AvatarConfig + EquipmentSlots 繪製成高精度 2D Q 版動漫 SVG 字串。
 * 可直接用於 React 介面預覽，也可轉成 Data URL 載入 Phaser 3 戰鬥與小島場景！
 */
export function buildAvatarSvg(avatar: AvatarConfig, equipment?: EquipmentSlots): string {
  const skin = escapeXml(avatar.skinColor || '#FFE0C4');
  const hair = escapeXml(avatar.hairColor || '#3B2C35');
  const eyeColor = escapeXml(avatar.eyeColor || '#2563EB');

  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 220" width="200" height="220">
      <!-- 後層頭髮 -->
      ${renderBackHair(avatar.hairStyle, hair)}
      <!-- 武器（右手） -->
      ${renderWeapon(equipment?.weaponId ?? 'star_wand')}
      <!-- 身體與服裝 -->
      ${renderOutfit(avatar)}
      <!-- 脖子與臉部 -->
      <rect x="92" y="122" width="16" height="14" rx="5" fill="${skin}" stroke="#231F20" stroke-width="2.5"/>
      <ellipse cx="56" cy="96" rx="8" ry="10" fill="${skin}" stroke="#231F20" stroke-width="2.8"/>
      <ellipse cx="144" cy="96" rx="8" ry="10" fill="${skin}" stroke="#231F20" stroke-width="2.8"/>
      <path d="M58 84 C58 50 142 50 142 84 C142 114 124 128 100 128 C76 128 58 114 58 84 Z" fill="${skin}" stroke="#231F20" stroke-width="3.2"/>
      <!-- 腮紅 -->
      <ellipse cx="69" cy="106" rx="7" ry="4" fill="#FB7185" fill-opacity="0.38"/>
      <ellipse cx="131" cy="106" rx="7" ry="4" fill="#FB7185" fill-opacity="0.38"/>
      <!-- 五官 -->
      ${renderEyes(avatar.eyeStyle, eyeColor)}
      ${renderMouth(avatar.mouthStyle)}
      <!-- 前層瀏海 -->
      ${renderFrontBangs(avatar.hairStyle, hair)}
      <!-- 飾品 -->
      ${renderAccessory(equipment?.accessoryId ?? null)}
    </svg>
  `.trim();
}

export function buildAvatarDataUrl(avatar: AvatarConfig, equipment?: EquipmentSlots): string {
  const svg = buildAvatarSvg(avatar, equipment);
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
