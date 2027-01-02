import type { AvatarConfig } from '@core/types';

export const DEFAULT_OUTFIT_PRIMARY = '#38BDF8';
export const DEFAULT_OUTFIT_SECONDARY = '#FBBF24';

/**
 * 檢查精繪奇幻立繪是否套用了專屬魔法光環。
 */
export function hasIllustratedColorOverride(avatar: AvatarConfig): boolean {
  if (avatar.renderMode === 'custom_svg') return false;
  const s = (avatar.outfitSecondaryColor || DEFAULT_OUTFIT_SECONDARY).toUpperCase();
  return s !== DEFAULT_OUTFIT_SECONDARY;
}

/**
 * 為「✨ 精繪奇幻立繪」計算即時 CSS filter：
 * - 絕不對整張原畫使用 hue-rotate（避免把主角臉部／膚色染成綠色或紫色）！
 * - 僅套用外圍專屬魔法光環（drop-shadow），保留 Nano Banana 原畫原本最自然的膚色與配色。
 */
export function getIllustratedHeroCssFilter(avatar: AvatarConfig): string | undefined {
  if (avatar.renderMode === 'custom_svg') return undefined;

  const secondary = (avatar.outfitSecondaryColor || DEFAULT_OUTFIT_SECONDARY).toUpperCase();
  if (secondary !== DEFAULT_OUTFIT_SECONDARY && /^#[0-9A-F]{6}$/i.test(secondary)) {
    return `drop-shadow(0 0 12px ${secondary})`;
  }
  return undefined;
}

/**
 * 將 CSS filter 烘焙至離屏 Canvas，供 Phaser 3 戰鬥舞台使用，
 * 確保學生選的魔法光環能 100% 同步到戰鬥畫面。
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
