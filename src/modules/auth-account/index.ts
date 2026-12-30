export { AuthGate } from './ui/AuthGate';
export { IdentityConfirmModal } from './ui/IdentityConfirmModal';
export { SessionSafetyGuard } from './ui/SessionSafetyGuard';
export { buildQuickLoginUrl, parseQuickLoginFromSearch } from './logic/quickLoginLink';
export {
  EYE_CARE_LIMIT_MS,
  EYE_CARE_REMIND_MS,
  EYE_CARE_REST_MS,
  IDLE_TIMEOUT_MS,
  IDLE_WARNING_MS,
  clearLogoutNotice,
  formatCountdown,
  getEyeCareLockRemainingMs,
  getLogoutNotice,
  setLogoutNotice,
  startOrResumeEyeCareSession,
  tickEyeCareSession,
} from './logic/sessionGuard';
export type { EyeCareRecord, LogoutNotice } from './logic/sessionGuard';
