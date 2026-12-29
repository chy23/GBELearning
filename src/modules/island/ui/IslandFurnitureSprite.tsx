import { getAssetUrl } from '@data/assets/assetManifest';
import { ISLAND_FURNITURE_BY_ID } from '@data/catalogs/islandCatalog';

interface IslandFurnitureSpriteProps {
  itemId: string;
  rotation?: 0 | 90 | 180 | 270;
  className?: string;
}

export function IslandFurnitureSprite({
  itemId,
  rotation = 0,
  className = 'w-11 h-11',
}: IslandFurnitureSpriteProps) {
  const item = ISLAND_FURNITURE_BY_ID[itemId];
  const pngUrl = getAssetUrl('island', itemId);
  const flipStyle = rotation === 90 || rotation === 180 ? { transform: 'scaleX(-1)' } : undefined;

  if (pngUrl) {
    return (
      <img
        src={pngUrl}
        alt={item?.name ?? itemId}
        className={`${className} object-contain select-none`}
        style={flipStyle}
        draggable={false}
      />
    );
  }

  const c = item?.color ?? '#38BDF8';
  const a = item?.accentColor ?? '#0F172A';

  return (
    <svg viewBox="0 0 64 64" className={className} style={flipStyle} role="img" aria-label={item?.name ?? itemId}>
      <ellipse cx="32" cy="56" rx="20" ry="5" fill="#0F172A" opacity="0.18" />
      {itemId === 'isl_house_wood' ? (
        <g>
          <rect x="14" y="28" width="36" height="26" rx="4" fill="#FEF3C7" stroke="#1E293B" strokeWidth="2.5" />
          <polygon points="8,30 32,10 56,30" fill={c} stroke="#1E293B" strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="26" y="38" width="12" height="16" rx="2" fill={a} stroke="#1E293B" strokeWidth="2" />
        </g>
      ) : itemId === 'isl_tree_sakura' ? (
        <g>
          <rect x="28" y="34" width="8" height="20" rx="3" fill="#92400E" stroke="#1E293B" strokeWidth="2.2" />
          <circle cx="32" cy="24" r="14" fill={c} stroke="#1E293B" strokeWidth="2.4" />
          <circle cx="20" cy="30" r="10" fill="#FBCFE8" stroke="#1E293B" strokeWidth="2.2" />
          <circle cx="44" cy="30" r="10" fill={c} stroke="#1E293B" strokeWidth="2.2" />
        </g>
      ) : itemId === 'isl_campfire' ? (
        <g>
          <line x1="16" y1="50" x2="48" y2="42" stroke="#78350F" strokeWidth="5" strokeLinecap="round" />
          <line x1="16" y1="42" x2="48" y2="50" stroke="#78350F" strokeWidth="5" strokeLinecap="round" />
          <path d="M32 16 Q44 30 38 44 Q32 48 26 44 Q20 30 32 16 Z" fill={c} stroke="#1E293B" strokeWidth="2.2" />
          <path d="M32 26 Q38 35 35 43 Q32 45 29 43 Q26 35 32 26 Z" fill={a} />
        </g>
      ) : itemId === 'isl_fountain' ? (
        <g>
          <ellipse cx="32" cy="48" rx="22" ry="8" fill="#E2E8F0" stroke="#1E293B" strokeWidth="2.4" />
          <ellipse cx="32" cy="46" rx="17" ry="5" fill={c} />
          <rect x="28" y="26" width="8" height="20" fill="#CBD5E1" stroke="#1E293B" strokeWidth="2.2" />
          <path d="M32 24 Q20 14 18 32 M32 24 Q44 14 46 32" fill="none" stroke={c} strokeWidth="3" strokeLinecap="round" />
        </g>
      ) : itemId === 'isl_lighthouse' ? (
        <g>
          <polygon points="22,54 26,18 38,18 42,54" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.4" />
          <rect x="24" y="34" width="16" height="8" fill={c} />
          <rect x="26" y="12" width="12" height="8" rx="2" fill={a} stroke="#1E293B" strokeWidth="2.2" />
          <polygon points="24,12 32,4 40,12" fill={c} stroke="#1E293B" strokeWidth="2.2" />
        </g>
      ) : (
        <g>
          <rect x="14" y="22" width="36" height="30" rx="8" fill={c} stroke="#1E293B" strokeWidth="2.5" />
          <rect x="20" y="28" width="24" height="10" rx="4" fill={a} />
          <circle cx="32" cy="44" r="4" fill="#FFFFFF" opacity="0.85" />
        </g>
      )}
    </svg>
  );
}
