import { useMemo } from 'react';
import type { AvatarConfig, EquipmentSlots, HeroClass } from '@core/types';
import { getHeroSpriteUrl } from '@data/assets/assetManifest';
import { buildAvatarDataUrl } from '../logic/avatarSvgBuilder';

interface AvatarPreviewProps {
  avatar: AvatarConfig;
  equipment?: EquipmentSlots;
  heroClass?: HeroClass;
  className?: string;
}

export function AvatarPreview({ avatar, equipment, heroClass, className = 'w-44 h-48' }: AvatarPreviewProps) {
  const illustratedUrl = useMemo(() => {
    if (avatar.renderMode === 'custom_svg') return null;
    return getHeroSpriteUrl(equipment, avatar.outfitId, heroClass);
  }, [avatar.renderMode, avatar.outfitId, equipment, heroClass]);

  const dataUrl = useMemo(
    () => (illustratedUrl ? illustratedUrl : buildAvatarDataUrl(avatar, equipment)),
    [illustratedUrl, avatar, equipment],
  );

  return (
    <img
      src={dataUrl}
      alt="主角外觀預覽"
      className={`object-contain select-none drop-shadow-md ${className}`}
    />
  );
}
