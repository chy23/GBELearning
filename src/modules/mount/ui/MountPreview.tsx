import { getAssetUrl } from '@data/assets/assetManifest';
import { isFlyingMount, MOUNT_BY_ID } from '@data/catalogs/mountCatalog';

interface MountPreviewProps {
  mountId: string;
  className?: string;
  /** 啟用依坐騎特性分流的行動動畫（飛翔、疾走、滑行、搖擺、慢爬） */
  animate?: boolean;
}

function getMountLocomotionClass(mountId: string): { body: string; shadow: string } {
  if (isFlyingMount(mountId)) {
    return { body: 'anim-fly', shadow: 'anim-shadow-fly' };
  }
  if (mountId === 'mnt_turtle') {
    return { body: 'anim-crawl', shadow: 'anim-shadow-step' };
  }
  if (mountId === 'mnt_duck') {
    return { body: 'anim-waddle', shadow: 'anim-shadow-step' };
  }
  if (mountId === 'mnt_scooter') {
    return { body: 'anim-glide', shadow: 'anim-shadow-step' };
  }
  return { body: 'anim-gallop', shadow: 'anim-shadow-step' };
}

export function MountPreview({ mountId, className = 'w-28 h-24', animate = false }: MountPreviewProps) {
  const spec = MOUNT_BY_ID[mountId] ?? MOUNT_BY_ID.mnt_corgi;
  const customUrl = getAssetUrl('mounts', mountId);
  if (customUrl) {
    if (!animate) {
      return (
        <img
          src={customUrl}
          alt={spec.name}
          className={`${className} object-contain select-none`}
          draggable={false}
        />
      );
    }
    const motion = getMountLocomotionClass(mountId);
    return (
      <div className={`${className} relative flex flex-col items-center justify-center select-none`}>
        <img
          src={customUrl}
          alt={spec.name}
          className={`w-full h-full object-contain relative z-10 ${motion.body}`}
          draggable={false}
        />
        <div
          className={`w-[62%] h-2.5 rounded-full bg-slate-900/25 blur-[2px] -mt-2 ${motion.shadow}`}
        />
      </div>
    );
  }
  const p = spec.primaryColor;
  const s = spec.secondaryColor;
  const a = spec.accentColor;

  return (
    <svg viewBox="0 0 140 110" className={className} role="img" aria-label={spec.name}>
      <ellipse cx="70" cy="98" rx="46" ry="8" fill="#0F172A" opacity="0.12" />

      {mountId === 'mnt_cloud' ? (
        <g>
          {/* 觔斗雲 */}
          <path
            d="M32 76 Q18 76 18 62 Q18 48 34 48 Q40 30 62 30 Q84 26 94 42 Q114 40 118 58 Q122 76 104 76 Z"
            fill={s}
            stroke={a}
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <path d="M44 64 Q70 72 96 64" fill="none" stroke={p} strokeWidth="3" strokeLinecap="round" />
          <circle cx="56" cy="54" r="3.5" fill="#1E293B" />
          <circle cx="78" cy="54" r="3.5" fill="#1E293B" />
          <path d="M63 60 Q67 64 71 60" fill="none" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      ) : (
        <g>
          {/* 翅膀（獅鷲／天馬／魔龍） */}
          {(mountId === 'mnt_griffin' || mountId === 'mnt_pegasus' || mountId === 'mnt_mechadragon') && (
            <path
              d="M54 54 L20 20 L38 46 L26 42 L48 64 Z"
              fill={a}
              stroke="#1E293B"
              strokeWidth="3"
              strokeLinejoin="round"
            />
          )}

          {/* 尾巴 */}
          <path
            d="M34 62 Q14 54 20 38 Q28 46 38 56 Z"
            fill={a}
            stroke="#1E293B"
            strokeWidth="3"
            strokeLinejoin="round"
          />

          {/* 四隻腿 */}
          <rect x="40" y="74" width="12" height="20" rx="6" fill={p} stroke="#1E293B" strokeWidth="3" />
          <rect x="56" y="76" width="12" height="18" rx="6" fill={p} stroke="#1E293B" strokeWidth="3" />
          <rect x="82" y="76" width="12" height="18" rx="6" fill={p} stroke="#1E293B" strokeWidth="3" />
          <rect x="96" y="74" width="12" height="20" rx="6" fill={p} stroke="#1E293B" strokeWidth="3" />

          {/* 身體 */}
          <ellipse cx="70" cy="64" rx="36" ry="20" fill={p} stroke="#1E293B" strokeWidth="3.2" />
          <ellipse cx="70" cy="70" rx="24" ry="10" fill={s} />

          {/* 坐騎馬鞍 */}
          <path
            d="M52 46 Q70 54 86 46 L84 58 Q70 64 54 58 Z"
            fill={a}
            stroke="#1E293B"
            strokeWidth="2.6"
          />

          {/* 頭部與角／耳 */}
          {mountId === 'mnt_deer' && (
            <>
              <path d="M98 30 L92 14 M95 22 L87 20" stroke={a} strokeWidth="3.2" strokeLinecap="round" />
              <path d="M108 30 L114 14 M111 22 L119 20" stroke={a} strokeWidth="3.2" strokeLinecap="round" />
            </>
          )}
          {mountId === 'mnt_pegasus' && (
            <polygon points="104,26 116,10 112,30" fill="#FDE047" stroke="#1E293B" strokeWidth="2.2" />
          )}
          {mountId === 'mnt_mechadragon' && (
            <>
              <polygon points="94,30 88,12 104,26" fill={a} stroke="#1E293B" strokeWidth="2.4" />
              <polygon points="108,30 118,12 114,32" fill={a} stroke="#1E293B" strokeWidth="2.4" />
            </>
          )}
          {mountId === 'mnt_corgi' && (
            <>
              <polygon points="90,34 86,16 100,28" fill={p} stroke="#1E293B" strokeWidth="2.8" />
              <polygon points="108,34 116,16 114,32" fill={p} stroke="#1E293B" strokeWidth="2.8" />
            </>
          )}

          <circle cx="104" cy="44" r="18" fill={p} stroke="#1E293B" strokeWidth="3.2" />
          <ellipse cx="110" cy="49" rx="10" ry="7" fill={s} />
          <circle cx="104" cy="41" r="3.5" fill="#1E293B" />
          <circle cx="105.2" cy="39.8" r="1.2" fill="#FFFFFF" />
          <path d="M108 50 Q112 53 116 50" fill="none" stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}
