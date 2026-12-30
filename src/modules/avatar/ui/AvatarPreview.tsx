import { useMemo } from 'react';
import type { AvatarConfig, EquipmentSlots, HeroClass } from '@core/types';
import { getHeroSpriteUrl } from '@data/assets/assetManifest';
import { buildAvatarDataUrl } from '../logic/avatarSvgBuilder';
import { getIllustratedHeroCssFilter } from '../logic/heroColorFilter';

interface AvatarPreviewProps {
  avatar: AvatarConfig;
  equipment?: EquipmentSlots;
  heroClass?: HeroClass;
  isNovice?: boolean;
  className?: string;
}

export function AvatarPreview({
  avatar,
  equipment,
  heroClass,
  isNovice = false,
  className = 'w-44 h-48',
}: AvatarPreviewProps) {
  const illustratedUrl = useMemo(() => {
    if (avatar.renderMode === 'custom_svg') return null;
    return getHeroSpriteUrl(equipment, avatar.outfitId, heroClass, isNovice);
  }, [avatar.renderMode, avatar.outfitId, equipment, heroClass, isNovice]);

  const cssFilter = useMemo(
    () => (illustratedUrl ? getIllustratedHeroCssFilter(avatar) : undefined),
    [illustratedUrl, avatar],
  );

  const dataUrl = useMemo(
    () => (illustratedUrl ? illustratedUrl : buildAvatarDataUrl(avatar, equipment)),
    [illustratedUrl, avatar, equipment],
  );

  return (
    <img
      src={dataUrl}
      alt="主角外觀預覽"
      style={cssFilter ? { filter: cssFilter } : undefined}
      className={`object-contain select-none drop-shadow-md transition-[filter] duration-200 ${className}`}
    />
  );
}
