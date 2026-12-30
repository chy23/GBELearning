export const NARRATIVE_MODULE_ID = 'narrative' as const;
export {
  computeTruthTreeProgress,
  CONTINENT_LORE_CARDS,
  getCurrentStoryChapter,
  getNpcLine,
  getScholarTitle,
  getStageIntroLine,
  getStoryChapters,
  getThemedMonsterName,
  LEAFY_NPC,
  STORY_CHAPTERS,
} from './data/loreData';
export type { LeafyDialogueLine, LeafyEventKey, LeafyMood } from './data/loreData';
export { LeafyNpcBubble } from './ui/LeafyNpcBubble';
export { LoreArchiveModal } from './ui/LoreArchiveModal';
