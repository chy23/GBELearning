import { getAssetUrl } from '@data/assets/assetManifest';
import { isFlyingPet, PET_COSMETIC_BY_ID, PET_SPECIES_BY_ID } from '@data/catalogs/petCatalog';

interface PetPreviewProps {
  speciesId: string;
  outfitId?: string | null;
  accessoryId?: string | null;
  className?: string;
  /** 啟用依物種分流的行動動畫（飛翔、奔跑、彈跳、搖擺、爬行） */
  animate?: boolean;
  /** 三階段進化視覺光環（幼體／成長體／覺醒體） */
  evolutionStage?: 'baby' | 'growth' | 'awakened';
}

function getPetLocomotionClass(speciesId: string): { body: string; shadow: string } {
  if (isFlyingPet(speciesId)) {
    return { body: 'anim-fly', shadow: 'anim-shadow-fly' };
  }
  if (speciesId === 'pet_slime' || speciesId === 'pet_rabbit' || speciesId === 'pet_hamster') {
    return { body: 'anim-hop', shadow: 'anim-shadow-step' };
  }
  if (speciesId === 'pet_penguin' || speciesId === 'pet_otter') {
    return { body: 'anim-waddle', shadow: 'anim-shadow-step' };
  }
  if (speciesId === 'pet_hedgehog') {
    return { body: 'anim-crawl', shadow: 'anim-shadow-step' };
  }
  return { body: 'anim-gallop', shadow: 'anim-shadow-step' };
}

export function PetPreview({
  speciesId,
  outfitId,
  accessoryId,
  className = 'w-24 h-24',
  animate = false,
  evolutionStage = 'baby',
}: PetPreviewProps) {
  const species = PET_SPECIES_BY_ID[speciesId] ?? PET_SPECIES_BY_ID.pet_shiba;
  const customUrl = getAssetUrl('pets', speciesId);
  const stageGlowClass =
    evolutionStage === 'awakened'
      ? 'drop-shadow-[0_0_12px_rgba(251,191,36,0.85)] scale-105'
      : evolutionStage === 'growth'
        ? 'drop-shadow-[0_0_8px_rgba(99,102,241,0.5)]'
        : '';

  if (customUrl) {
    if (!animate) {
      return (
        <div className={`${className} relative inline-flex items-center justify-center select-none`}>
          {evolutionStage === 'awakened' && (
            <span className="pointer-events-none absolute -top-1 text-sm animate-bounce z-20">👑</span>
          )}
          <img
            src={customUrl}
            alt={species.name}
            className={`w-full h-full object-contain select-none transition-transform ${stageGlowClass}`}
            draggable={false}
          />
        </div>
      );
    }
    const motion = getPetLocomotionClass(speciesId);
    return (
      <div className={`${className} relative flex flex-col items-center justify-center select-none`}>
        {evolutionStage === 'awakened' && (
          <>
            <span className="pointer-events-none absolute inset-1 rounded-full bg-amber-300/25 blur-md animate-pulse" />
            <span className="pointer-events-none absolute -top-1.5 text-base animate-bounce z-20">👑</span>
          </>
        )}
        {evolutionStage === 'growth' && (
          <span className="pointer-events-none absolute top-0 right-1 text-xs animate-pulse z-20">🌟</span>
        )}
        <img
          src={customUrl}
          alt={species.name}
          className={`w-full h-full object-contain relative z-10 ${motion.body} ${stageGlowClass}`}
          draggable={false}
        />
        <div
          className={`w-[58%] h-2 rounded-full bg-slate-900/25 blur-[2px] -mt-2 ${motion.shadow}`}
        />
      </div>
    );
  }
  const outfit = outfitId ? PET_COSMETIC_BY_ID[outfitId] : null;
  const acc = accessoryId ? PET_COSMETIC_BY_ID[accessoryId] : null;

  const p = species.primaryColor;
  const s = species.secondaryColor;
  const a = species.accentColor;

  return (
    <svg viewBox="0 0 120 120" className={className} role="img" aria-label={species.name}>
      {/* 地板柔影 */}
      <ellipse cx="60" cy="106" rx="34" ry="8" fill="#0F172A" opacity="0.12" />

      {/* 背後披風／斗篷類服裝 */}
      {outfit && (outfit.id === 'pet_outfit_cape' || outfit.id === 'pet_outfit_knight') && (
        <path
          d="M28 66 Q18 96 34 102 L86 102 Q102 96 92 66 Z"
          fill={outfit.color}
          stroke="#1E293B"
          strokeWidth="3"
          strokeLinejoin="round"
        />
      )}

      {/* 尾巴／翅膀（依物種區分） */}
      {speciesId === 'pet_shiba' && (
        <path d="M86 80 Q106 66 96 52 Q88 54 84 68 Z" fill={p} stroke="#1E293B" strokeWidth="3" />
      )}
      {speciesId === 'pet_fox' && (
        <path
          d="M84 82 Q112 64 102 44 Q92 48 86 64 Z"
          fill={p}
          stroke="#1E293B"
          strokeWidth="3"
        />
      )}
      {(speciesId === 'pet_owl' || speciesId === 'pet_phoenix') && (
        <>
          <path d="M26 70 Q10 62 18 86 Q28 88 34 78 Z" fill={a} stroke="#1E293B" strokeWidth="3" />
          <path d="M94 70 Q110 62 102 86 Q92 88 86 78 Z" fill={a} stroke="#1E293B" strokeWidth="3" />
        </>
      )}
      {speciesId === 'pet_dragon' && (
        <>
          <path d="M28 66 L10 50 L18 76 Z" fill={a} stroke="#1E293B" strokeWidth="3" strokeLinejoin="round" />
          <path d="M92 66 L110 50 L102 76 Z" fill={a} stroke="#1E293B" strokeWidth="3" strokeLinejoin="round" />
        </>
      )}

      {/* 身體與頭部 */}
      {speciesId === 'pet_slime' ? (
        <path
          d="M24 88 Q22 40 60 36 Q98 40 96 88 Q96 100 60 100 Q24 100 24 88 Z"
          fill={p}
          stroke="#1E293B"
          strokeWidth="3.2"
        />
      ) : (
        <>
          {/* 圓滾滾身體 */}
          <ellipse cx="60" cy="82" rx="28" ry="22" fill={p} stroke="#1E293B" strokeWidth="3.2" />
          <ellipse cx="60" cy="84" rx="16" ry="13" fill={s} />

          {/* 耳朵／角 */}
          {(speciesId === 'pet_shiba' || speciesId === 'pet_fox') && (
            <>
              <polygon points="32,48 26,22 48,36" fill={p} stroke="#1E293B" strokeWidth="3" strokeLinejoin="round" />
              <polygon points="88,48 94,22 72,36" fill={p} stroke="#1E293B" strokeWidth="3" strokeLinejoin="round" />
              <polygon points="34,43 31,29 43,37" fill={s} />
              <polygon points="86,43 89,29 77,37" fill={s} />
            </>
          )}
          {speciesId === 'pet_dragon' && (
            <>
              <path d="M40 34 L34 18 L48 28 Z" fill={a} stroke="#1E293B" strokeWidth="2.8" strokeLinejoin="round" />
              <path d="M80 34 L86 18 L72 28 Z" fill={a} stroke="#1E293B" strokeWidth="2.8" strokeLinejoin="round" />
            </>
          )}
          {speciesId === 'pet_phoenix' && (
            <path d="M52 30 L60 12 L68 30 L60 24 Z" fill={a} stroke="#1E293B" strokeWidth="2.6" strokeLinejoin="round" />
          )}

          {/* 頭部 */}
          <circle cx="60" cy="52" r="26" fill={p} stroke="#1E293B" strokeWidth="3.2" />
          <ellipse cx="60" cy="58" rx="18" ry="14" fill={s} />
        </>
      )}

      {/* 水晶史萊姆高光 */}
      {speciesId === 'pet_slime' && (
        <ellipse cx="44" cy="54" rx="7" ry="4" transform="rotate(-24 44 54)" fill="#FFFFFF" opacity="0.7" />
      )}

      {/* 眼睛與腮紅 */}
      <circle cx="48" cy={speciesId === 'pet_slime' ? 66 : 52} r="4.5" fill="#1E293B" />
      <circle cx="72" cy={speciesId === 'pet_slime' ? 66 : 52} r="4.5" fill="#1E293B" />
      <circle cx="49.5" cy={speciesId === 'pet_slime' ? 64.5 : 50.5} r="1.6" fill="#FFFFFF" />
      <circle cx="73.5" cy={speciesId === 'pet_slime' ? 64.5 : 50.5} r="1.6" fill="#FFFFFF" />
      <ellipse cx="40" cy={speciesId === 'pet_slime' ? 74 : 60} rx="4.5" ry="2.5" fill="#FB7185" opacity="0.55" />
      <ellipse cx="80" cy={speciesId === 'pet_slime' ? 74 : 60} rx="4.5" ry="2.5" fill="#FB7185" opacity="0.55" />

      {/* 嘴巴／鳥喙 */}
      {speciesId === 'pet_owl' || speciesId === 'pet_phoenix' ? (
        <polygon points="56,57 64,57 60,64" fill="#F59E0B" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
      ) : (
        <path
          d={speciesId === 'pet_slime' ? 'M54 74 Q60 80 66 74' : 'M55 60 Q60 65 65 60'}
          fill="none"
          stroke="#1E293B"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      )}

      {/* 前方服裝（紅領巾／學士袍） */}
      {outfit && outfit.id === 'pet_outfit_scarf' && (
        <g>
          <path d="M40 72 Q60 80 80 72 L78 80 Q60 88 42 80 Z" fill={outfit.color} stroke="#1E293B" strokeWidth="2.4" />
          <polygon points="56,78 68,78 65,93 58,90" fill={outfit.color} stroke="#1E293B" strokeWidth="2.2" />
        </g>
      )}
      {outfit && outfit.id === 'pet_outfit_scholar' && (
        <path
          d="M36 74 Q60 82 84 74 L86 96 Q60 102 34 96 Z"
          fill={outfit.color}
          stroke="#1E293B"
          strokeWidth="2.6"
        />
      )}

      {/* 寵物配件 */}
      {acc && acc.id === 'pet_acc_ribbon' && (
        <g transform="translate(60, 26)">
          <polygon points="0,0 -13,-7 -13,7" fill={acc.color} stroke="#1E293B" strokeWidth="2.2" />
          <polygon points="0,0 13,-7 13,7" fill={acc.color} stroke="#1E293B" strokeWidth="2.2" />
          <circle cx="0" cy="0" r="4" fill="#FDE047" stroke="#1E293B" strokeWidth="2" />
        </g>
      )}
      {acc && acc.id === 'pet_acc_glasses' && (
        <g transform={`translate(0, ${speciesId === 'pet_slime' ? 14 : 0})`}>
          <circle cx="48" cy="52" r="8" fill="#FFFFFF" fillOpacity="0.35" stroke={acc.color} strokeWidth="2.8" />
          <circle cx="72" cy="52" r="8" fill="#FFFFFF" fillOpacity="0.35" stroke={acc.color} strokeWidth="2.8" />
          <line x1="56" y1="52" x2="64" y2="52" stroke={acc.color} strokeWidth="2.8" />
        </g>
      )}
      {acc && acc.id === 'pet_acc_crown' && (
        <polygon
          points="44,30 48,14 55,23 60,11 65,23 72,14 76,30"
          fill={acc.color}
          stroke="#1E293B"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      )}
      {acc && acc.id === 'pet_acc_halo' && (
        <ellipse
          cx="60"
          cy="15"
          rx="18"
          ry="5"
          fill="none"
          stroke="#FDE047"
          strokeWidth="4"
        />
      )}
    </svg>
  );
}
