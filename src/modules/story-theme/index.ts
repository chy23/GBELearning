export const STORY_THEME_MODULE_ID = 'story-theme' as const;

export {
  ALL_STORY_SWITCHED_MODULES,
  DEFAULT_STORY_CONFIG,
  STORY_CONFIG_KEY,
  STORY_PACKS,
  STORY_PROFILE_KEY,
  getStoryPackById,
  loadLocalStoryConfig,
  parseStoryConfig,
  resolveStoryName,
  resolveStorySwitchPlan,
  saveLocalStoryConfig,
} from './logic/storyCatalog';
export type {
  StoryConfigState,
  StoryPackManifest,
  StorySwitchedModuleId,
} from './logic/storyCatalog';
export { STORY_WORLDS_DATA, getStoryWorldRuntime } from './logic/storyWorldsData';
export {
  getStoryClassLabel,
  getStoryGearIconSvgDataUrl,
  getStorySlotLabel,
  localizeGearItem,
} from './logic/storyGearLocalization';
export { getProgressiveUnlockState } from './logic/progressiveUnlock';
export type { ProgressiveUnlockMilestone, ProgressiveUnlockState } from './logic/progressiveUnlock';
export type {
  StoryChapterSpec,
  StoryDialogueLine,
  StoryEventKey,
  StoryMood,
  StoryWorldRuntime,
} from './logic/storyWorldsData';
