import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, Modal } from 'react-native';

import { LockScreen } from '@/features/lock/components/lock-screen';
import { appLock } from '@/services/app-lock';

/** Long enough to take a photo of a bill or save a backup without unlocking again. */
const AWAY_MS = 60_000;

type LockGateProps = {
  children: ReactNode;
  /** Runs once it is known whether the app starts locked. */
  onReady: () => void;
};

/** Hides the app until it is unlocked, when it starts and after a minute in the background. */
export function LockGate({ children, onReady }: LockGateProps) {
  const [state, setState] = useState<'checking' | 'locked' | 'open'>('checking');
  const [hasOpened, setHasOpened] = useState(false);
  const leftAt = useRef<number | null>(null);

  const open = useCallback(() => {
    setHasOpened(true);
    setState('open');
  }, []);

  const check = useCallback(async () => {
    setState('checking');
    // If the phone cannot say, ask: a lock that fails must not fail open.
    if (await appLock.isNeeded().catch(() => true)) setState('locked');
    else open();
  }, [open]);

  useEffect(() => {
    void check().finally(onReady);
  }, [check, onReady]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'background') leftAt.current ??= Date.now();
      if (next !== 'active' || leftAt.current === null) return;
      const away = Date.now() - leftAt.current;
      leftAt.current = null;
      // The fingerprint prompt itself can also send the app to the background for a moment.
      if (state === 'open' && away > AWAY_MS) void check();
    });
    return () => subscription.remove();
  }, [state, check]);

  if (!hasOpened) return state === 'locked' ? <LockScreen onUnlocked={open} /> : null;
  return (
    <>
      {children}
      {/* A modal, because it has to cover any sheet that was left open. The page stays as it was. */}
      <Modal visible={state !== 'open'} animationType="none" onRequestClose={() => undefined}>
        <LockScreen key={state} isChecking={state === 'checking'} onUnlocked={open} />
      </Modal>
    </>
  );
}
