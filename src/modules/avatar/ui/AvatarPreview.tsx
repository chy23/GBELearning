import { useMemo } from 'react';
import type { AvatarConfig, EquipmentSlots } from '@core/types';
import { buildAvatarDataUrl } from '../logic/avatarSvgBuilder';

interface AvatarPreviewProps {
  avatar: AvatarConfig;
  equipment?: EquipmentSlots;
  className?: string;
}

export function AvatarPreview({ avatar, equipment, className = 'w-44 h-48' }: AvatarPreviewProps) {
  const dataUrl = useMemo(() => buildAvatarDataUrl(avatar, equipment), [avatar, equipment]);
  return (
    <img
      src={dataUrl}
      alt="主角外觀預覽"
      className={`object-contain select-none drop-shadow-md ${className}`}
    />
  );
}
