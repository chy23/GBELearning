export const AVATAR_MODULE_ID = 'avatar' as const;

export { buildAvatarDataUrl, buildAvatarSvg } from './logic/avatarSvgBuilder';
export {
  DEFAULT_OUTFIT_PRIMARY,
  DEFAULT_OUTFIT_SECONDARY,
  bakeFilteredImageCanvas,
  getIllustratedHeroCssFilter,
  hasIllustratedColorOverride,
} from './logic/heroColorFilter';
export { AvatarPreview } from './ui/AvatarPreview';
export { AvatarStudio } from './ui/AvatarStudio';
export { EquipmentView } from './ui/EquipmentView';
