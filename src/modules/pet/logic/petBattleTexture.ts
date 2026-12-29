import type { PetState } from '@core/types';
import { getAssetUrl } from '@data/assets/assetManifest';
import { PET_SPECIES_BY_ID } from '@data/catalogs/petCatalog';

/**
 * 取得寵物於 Phaser 戰鬥舞台顯示的貼圖網址：
 * 優先使用 AssetManifest 的 Nano Banana 精繪透明 PNG；尚未有 PNG 時自動退回內建 SVG Data URL。
 */
export function getPetBattleTextureUrl(pet: PetState): string {
  const pngUrl = getAssetUrl('pets', pet.speciesId);
  if (pngUrl) return pngUrl;

  const sp = PET_SPECIES_BY_ID[pet.speciesId] ?? PET_SPECIES_BY_ID.pet_shiba;
  const p = sp.primaryColor;
  const s = sp.secondaryColor;
  const a = sp.accentColor;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
    <ellipse cx="60" cy="106" rx="30" ry="7" fill="#0F172A" opacity="0.2"/>
    <ellipse cx="60" cy="80" rx="26" ry="20" fill="${p}" stroke="#1E293B" stroke-width="3.2"/>
    <ellipse cx="60" cy="83" rx="15" ry="11" fill="${s}"/>
    <polygon points="34,46 28,22 48,36" fill="${a}" stroke="#1E293B" stroke-width="3" stroke-linejoin="round"/>
    <polygon points="86,46 92,22 72,36" fill="${a}" stroke="#1E293B" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="60" cy="52" r="24" fill="${p}" stroke="#1E293B" stroke-width="3.2"/>
    <ellipse cx="60" cy="58" rx="16" ry="12" fill="${s}"/>
    <circle cx="50" cy="51" r="4.2" fill="#1E293B"/>
    <circle cx="70" cy="51" r="4.2" fill="#1E293B"/>
    <circle cx="51.4" cy="49.6" r="1.5" fill="#FFFFFF"/>
    <circle cx="71.4" cy="49.6" r="1.5" fill="#FFFFFF"/>
    <path d="M55 60 Q60 65 65 60" fill="none" stroke="#1E293B" stroke-width="2.5" stroke-linecap="round"/>
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
