import { create } from 'zustand';

import { tokenStorage } from '@/services/token-storage';

type SessionState = {
  /** False until the saved token has been read from the device. */
  isReady: boolean;
  token: string | null;
  restore: () => Promise<void>;
  start: (token: string) => Promise<void>;
  end: () => Promise<void>;
};

export const useSessionStore = create<SessionState>((set) => ({
  isReady: false,
  token: null,
  restore: async () => {
    // An unreadable token means logging in again, not an app that never opens.
    const token = await tokenStorage.get().catch(() => null);
    set({ token, isReady: true });
  },
  start: async (token) => {
    await tokenStorage.set(token);
    set({ token });
  },
  end: async () => {
    set({ token: null });
    await tokenStorage.remove();
  },
}));
