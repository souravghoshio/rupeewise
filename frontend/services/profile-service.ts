import { getDb, write } from '@/database/connection';
import { settingsRepository } from '@/repositories/settings-repository';

export type Profile = { full_name: string };

export const profileService = {
  /** null until the user has set up the app on this phone. */
  async get(): Promise<Profile | null> {
    const full_name = await settingsRepository.get(await getDb(), 'full_name');
    return full_name ? { full_name } : null;
  },

  save: (profile: Profile) =>
    write(async (db) => {
      await settingsRepository.set(db, 'full_name', profile.full_name);
      return profile;
    }),
};
