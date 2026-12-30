import { authenticateAsync, getEnrolledLevelAsync, SecurityLevel } from 'expo-local-authentication';

import { profileService } from '@/services/profile-service';
import { secretStorage } from '@/services/secret-storage';

export type AppLockStatus = {
  /** Whether the phone itself has a screen lock, which this lock uses. */
  is_available: boolean;
  is_enabled: boolean;
};

/**
 * Uses the phone's own fingerprint, face, PIN or pattern, so there is no extra PIN to forget and
 * nothing secret for the app to keep. The lock is on unless the user has turned it off.
 */
export const appLock = {
  async status(): Promise<AppLockStatus> {
    const setting = await secretStorage.get('app_lock').catch(() => null);
    return {
      is_available: (await getEnrolledLevelAsync()) !== SecurityLevel.NONE,
      is_enabled: setting !== 'off',
    };
  },

  /**
   * Whether to ask before showing anything. A phone without a screen lock is let in: removing
   * that lock takes its PIN, and otherwise the user could never open the app again.
   */
  async isNeeded(): Promise<boolean> {
    const { is_available, is_enabled } = await appLock.status();
    return is_available && is_enabled && (await profileService.get()) !== null;
  },

  /** Asks for the fingerprint, or the phone's PIN instead. */
  async unlock(): Promise<boolean> {
    const result = await authenticateAsync({
      promptMessage: 'Unlock RupeeWise',
      requireConfirmation: false,
    }).catch(() => null);
    return result?.success ?? false;
  },

  /** Changes the setting once the user has proved who they are. */
  async setEnabled(enabled: boolean): Promise<void> {
    if (await appLock.unlock()) await secretStorage.set('app_lock', enabled ? 'on' : 'off');
  },
};
