export interface SwatchOption {
  id: string;
  label: string;
  value: string;
}

export interface StyleOption {
  id: string;
  label: string;
}

export const SKIN_COLORS: SwatchOption[] = [
  { id: 'porcelain', label: '白皙', value: '#FFF0E2' },
  { id: 'peach', label: '自然粉', value: '#FFE0C4' },
  { id: 'warm', label: '暖米色', value: '#F5CBA7' },
  { id: 'honey', label: '健康蜜糖', value: '#E5B285' },
  { id: 'tan', label: '陽光小麥', value: '#C68B59' },
  { id: 'cocoa', label: '可可棕', value: '#8D5524' },
];

export const HAIR_STYLES: StyleOption[] = [
  { id: 'fluffy_short', label: '陽光蓬鬆短髮' },
  { id: 'twin_tails', label: '元氣雙馬尾' },
  { id: 'long_flowing', label: '飄逸長直髮' },
  { id: 'spiky_hero', label: '熱血勇者短髮' },
  { id: 'high_ponytail', label: '俐落高馬尾' },
  { id: 'bob_curl', label: '可愛內彎鮑伯' },
];

export const HAIR_COLORS: SwatchOption[] = [
  { id: 'espresso', label: '深棕黑', value: '#3B2C35' },
  { id: 'midnight', label: '星空藍黑', value: '#1E293B' },
  { id: 'chestnut', label: '栗子棕', value: '#7C4A2D' },
  { id: 'gold', label: '陽光金', value: '#EAB308' },
  { id: 'sakura', label: '櫻花粉', value: '#F472B6' },
  { id: 'sky', label: '冰晶藍', value: '#38BDF8' },
  { id: 'lavender', label: '夢幻紫', value: '#A855F7' },
  { id: 'crimson', label: '火焰紅', value: '#EF4444' },
];

export const EYE_STYLES: StyleOption[] = [
  { id: 'sparkle', label: '亮晶晶大眼' },
  { id: 'happy_arc', label: '元氣彎月眼' },
  { id: 'sharp_cool', label: '帥氣銳利眼' },
  { id: 'star_eyes', label: '夢想星星眼' },
  { id: 'gentle', label: '溫柔垂眼' },
];

export const EYE_COLORS: SwatchOption[] = [
  { id: 'ocean', label: '深海藍', value: '#2563EB' },
  { id: 'amber', label: '琥珀金', value: '#D97706' },
  { id: 'emerald', label: '翡翠綠', value: '#059669' },
  { id: 'ruby', label: '紅寶石', value: '#E11D48' },
  { id: 'violet', label: '星辰紫', value: '#7C3AED' },
  { id: 'charcoal', label: '曜石黑', value: '#1E293B' },
];

export const MOUTH_STYLES: StyleOption[] = [
  { id: 'smile', label: '開朗微笑' },
  { id: 'big_grin', label: '元氣大笑' },
  { id: 'cat', label: '可愛貓咪嘴' },
  { id: 'smirk', label: '自信酷笑' },
  { id: 'oh', label: '驚訝小嘴' },
];

export const OUTFIT_STYLES: StyleOption[] = [
  { id: 'adventurer_cape', label: '勇者披風裝' },
  { id: 'magic_robe', label: '星辰魔法袍' },
  { id: 'cyber_jacket', label: '未來探險夾克' },
  { id: 'festival_haori', label: '學院羽織服' },
];

export const OUTFIT_COLORS: SwatchOption[] = [
  { id: 'sky', label: '晴空藍', value: '#38BDF8' },
  { id: 'rose', label: '珊瑚粉', value: '#F43F5E' },
  { id: 'amber', label: '向日葵黃', value: '#FBBF24' },
  { id: 'emerald', label: '森林綠', value: '#10B981' },
  { id: 'violet', label: '魔法紫', value: '#8B5CF6' },
  { id: 'navy', label: '深海藍', value: '#1E3A8A' },
  { id: 'coral', label: '夕陽橘', value: '#F97316' },
  { id: 'cream', label: '奶油白', value: '#F8FAFC' },
];

export const OUTFIT_PATTERNS: Array<{ id: 'none' | 'stripes' | 'dots' | 'stars'; label: string }> = [
  { id: 'none', label: '純色簡約' },
  { id: 'stripes', label: '活力條紋' },
  { id: 'dots', label: '可愛圓點' },
  { id: 'stars', label: '星光印花' },
];

export const WEAPON_OPTIONS: StyleOption[] = [
  { id: 'star_wand', label: '星光魔杖' },
  { id: 'hero_sword', label: '勇者聖劍' },
  { id: 'ink_brush', label: '神筆文墨杖' },
  { id: 'geo_staff', label: '幾何水晶杖' },
];

export const ACCESSORY_OPTIONS: StyleOption[] = [
  { id: 'none', label: '無飾品' },
  { id: 'glasses', label: '學院圓眼鏡' },
  { id: 'goggles', label: '探險護目鏡' },
  { id: 'cat_ears', label: '俏皮貓耳箍' },
  { id: 'halo', label: '星辰光環' },
];
