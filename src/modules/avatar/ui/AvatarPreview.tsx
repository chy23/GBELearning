import { useMemo } from 'react';
import type { AvatarConfig, EquipmentSlots, HeroClass } from '@core/types';
import { getHeroSpriteUrl } from '@data/assets/assetManifest';
import { buildAvatarDataUrl } from '../logic/avatarSvgBuilder';
import { getIllustratedHeroCssFilter } from '../logic/heroColorFilter';

interface AvatarPreviewProps {
  avatar: AvatarConfig;
  equipment?: EquipmentSlots;
  transmog?: {
    weaponSkinId?: string | null;
    armorSkinId?: string | null;
    outfitSkinId?: string | null;
  };
  heroClass?: HeroClass;
  isNovice?: boolean;
  className?: string;
}

export function AvatarPreview({
  avatar,
  equipment,
  transmog,
  heroClass,
  isNovice = false,
  className = 'w-44 h-48',
}: AvatarPreviewProps) {
  const visualEquipment = useMemo<EquipmentSlots | undefined>(() => {
    if (!equipment && !transmog) return equipment;
    return {
      weaponId: transmog?.weaponSkinId || equipment?.weaponId || null,
      armorId: transmog?.armorSkinId || equipment?.armorId || null,
      accessoryId: equipment?.accessoryId || null,
    };
  }, [equipment, transmog]);

  const visualOutfitId = transmog?.outfitSkinId || avatar.outfitId;

  // 全面統一使用高畫質 Nano Banana 精繪立繪（支援玩家自選精繪角色外型皮膚 heroSkinId）
  const illustratedUrl = useMemo(() => {
    return getHeroSpriteUrl(
      visualEquipment,
      visualOutfitId,
      heroClass,
      isNovice,
      avatar.heroSkinId,
    );
  }, [visualOutfitId, visualEquipment, heroClass, isNovice, avatar.heroSkinId]);

  const cssFilter = useMemo(
    () => (illustratedUrl ? getIllustratedHeroCssFilter(avatar) : undefined),
    [illustratedUrl, avatar],
  );

  const dataUrl = useMemo(
    () =>
      illustratedUrl
        ? illustratedUrl
        : buildAvatarDataUrl({ ...avatar, outfitId: visualOutfitId }, visualEquipment),
    [illustratedUrl, avatar, visualOutfitId, visualEquipment],
  );

  return (
    <img
      src={dataUrl}
      alt="主角精繪外觀預覽"
      style={cssFilter ? { filter: cssFilter } : undefined}
      className={`object-contain select-none drop-shadow-md transition-[filter] duration-200 ${className}`}
    />
  );
}
