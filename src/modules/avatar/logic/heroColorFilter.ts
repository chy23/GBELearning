import type { AvatarConfig } from '@core/types';

export const DEFAULT_OUTFIT_PRIMARY = '#38BDF8';
export const DEFAULT_OUTFIT_SECONDARY = '#FBBF24';

interface HslColor {
  h: number; // 0..360
  s: number; // 0..1
  l: number; // 0..1
}

function hexToHsl(hex: string): HslColor | null {
  const cleaned = hex.trim().replace(/^#/, '');
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((c) => c + c)
          .join('')
      : cleaned;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;

  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;

  if (d === 0) return { h: 0, s: 0, l };

  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
  else if (max === g) h = ((b - r) / d + 2) * 60;
  else h = ((r - g) / d + 4) * 60;

  return { h, s, l };
}

/**
 * 檢查精繪奇幻立繪是否套用了自訂染色或光環。
 */
export function hasIllustratedColorOverride(avatar: AvatarConfig): boolean {
  if (avatar.renderMode === 'custom_svg') return false;
  const p = (avatar.outfitPrimaryColor || DEFAULT_OUTFIT_PRIMARY).toUpperCase();
  const s = (avatar.outfitSecondaryColor || DEFAULT_OUTFIT_SECONDARY).toUpperCase();
  return p !== DEFAULT_OUTFIT_PRIMARY || s !== DEFAULT_OUTFIT_SECONDARY;
}

/**
 * 為「✨ 精繪奇幻立繪」計算即時 CSS filter：
 * - 服裝主色（outfitPrimaryColor）：透過 HSL 色相旋轉＋飽和／明度調整，支援 256+ 連續色盤與純白銀甲／暗影黑甲效果。
 * - 披風／領巾配色（outfitSecondaryColor）：為角色加上對應色系的魔法光環（drop-shadow）。
 * - 若維持預設值，回傳 undefined 保留 Nano Banana 3 原畫色調。
 */
export function getIllustratedHeroCssFilter(avatar: AvatarConfig): string | undefined {
  if (avatar.renderMode === 'custom_svg') return undefined;

  const parts: string[] = [];
  const primary = (avatar.outfitPrimaryColor || DEFAULT_OUTFIT_PRIMARY).toUpperCase();
  const secondary = (avatar.outfitSecondaryColor || DEFAULT_OUTFIT_SECONDARY).toUpperCase();

  if (primary !== DEFAULT_OUTFIT_PRIMARY) {
    const hsl = hexToHsl(primary);
    if (hsl) {
      if (hsl.s < 0.14) {
        // 無彩色系（純白銀甲、灰銀、暗影黑）
        if (hsl.l >= 0.72) {
          parts.push('saturate(22%) brightness(118%) contrast(104%)');
        } else if (hsl.l <= 0.28) {
          parts.push('saturate(28%) brightness(64%) contrast(120%)');
        } else {
          const bri = Math.round(78 + hsl.l * 42);
          parts.push(`saturate(30%) brightness(${bri}%)`);
        }
      } else {
        // 有彩色系：以立繪基準暖金／藍灰約 42° 為起點做色相映射
        const hueShift = Math.round(((hsl.h - 42) % 360 + 360) % 360);
        const sat = Math.round(90 + hsl.s * 50);
        const bri = Math.round(80 + hsl.l * 38);
        parts.push(`hue-rotate(${hueShift}deg) saturate(${sat}%) brightness(${bri}%)`);
      }
    }
  }

  if (secondary !== DEFAULT_OUTFIT_SECONDARY && /^#[0-9A-F]{6}$/i.test(secondary)) {
    parts.push(`drop-shadow(0 0 10px ${secondary})`);
  }

  return parts.length > 0 ? parts.join(' ') : undefined;
}

/**
 * 將 CSS filter 烘焙至離屏 Canvas，供 Phaser 3 戰鬥舞台使用，
 * 確保學生在捏臉室調出的精繪染色與光環能 100% 同步到戰鬥畫面。
 */
export function bakeFilteredImageCanvas(
  img: HTMLImageElement,
  cssFilter?: string,
): HTMLCanvasElement | null {
  if (!cssFilter || typeof document === 'undefined') return null;
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  if (!srcW || !srcH) return null;

  const pad = cssFilter.includes('drop-shadow') ? 24 : 0;
  const canvas = document.createElement('canvas');
  canvas.width = srcW + pad * 2;
  canvas.height = srcH + pad * 2;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.filter = cssFilter;
  ctx.drawImage(img, pad, pad, srcW, srcH);
  return canvas;
}
