export const LEARNING_ANALYTICS_MODULE_ID = 'learning-analytics' as const;
export {
  claimDailyPatrolQuest,
  computeCollectionStats,
  computeSubjectMastery,
  getDailyPatrolQuests,
  getTodayKey,
} from './logic/analyticsEngine';
export { LearningAnalyticsView } from './ui/LearningAnalyticsView';
