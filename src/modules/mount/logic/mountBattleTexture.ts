import { getAssetUrl } from '@data/assets/assetManifest';
import { MOUNT_BY_ID } from '@data/catalogs/mountCatalog';

/**
 * 取得坐騎於 Phaser 戰鬥舞台顯示的貼圖網址：
 * 優先使用 AssetManifest 的 Nano Banana 精繪透明 PNG；尚未有 PNG 時自動退回內建 SVG Data URL。
 */
export function getMountBattleTextureUrl(mountId: string): string {
  const pngUrl = getAssetUrl('mounts', mountId);
  if (pngUrl) return pngUrl;

  const spec = MOUNT_BY_ID[mountId] ?? MOUNT_BY_ID.mnt_corgi;
  const p = spec.primaryColor;
  const s = spec.secondaryColor;
  const a = spec.accentColor;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="140" height="110" viewBox="0 0 140 110">
    <ellipse cx="70" cy="96" rx="44" ry="8" fill="#0F172A" opacity="0.2"/>
    <path d="M52 54 L20 22 L38 46 L26 42 L48 64 Z" fill="${a}" stroke="#1E293B" stroke-width="3" stroke-linejoin="round"/>
    <rect x="42" y="72" width="12" height="20" rx="6" fill="${p}" stroke="#1E293B" stroke-width="3"/>
    <rect x="86" y="72" width="12" height="20" rx="6" fill="${p}" stroke="#1E293B" stroke-width="3"/>
    <ellipse cx="70" cy="64" rx="35" ry="19" fill="${p}" stroke="#1E293B" stroke-width="3.2"/>
    <ellipse cx="70" cy="69" rx="22" ry="9" fill="${s}"/>
    <path d="M52 46 Q70 54 86 46 L84 58 Q70 64 54 58 Z" fill="${a}" stroke="#1E293B" stroke-width="2.6"/>
    <circle cx="104" cy="44" r="17" fill="${p}" stroke="#1E293B" stroke-width="3.2"/>
    <circle cx="106" cy="41" r="3.4" fill="#1E293B"/>
    <circle cx="107.2" cy="39.8" r="1.2" fill="#FFFFFF"/>
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
