import { useCallback, useEffect, useState } from 'react';

import { ensureDatabase } from './database';
import { startAppDatabase } from './expo';
import type { AppDatabase } from './types';

export type DatabaseStartupState =
  | { status: 'loading'; retry: () => void }
  | { status: 'ready'; retry: () => void }
  | { status: 'error'; error: unknown; retry: () => void };

/**
 * Runs the startup routine, then `init` (module seeding), once per attempt and reports
 * `loading | ready | error` (AD-19). Either failing reports `error`; `retry` re-runs
 * whatever has not yet succeeded.
 */
export function useDatabaseStartup(
  start: () => Promise<AppDatabase> = startAppDatabase,
  init?: () => void | Promise<void>,
): DatabaseStartupState {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{ status: 'loading' | 'ready' } | { status: 'error'; error: unknown }>({
    status: 'loading',
  });
  const retry = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    let active = true;
    ensureDatabase(start, init).then(
      () => {
        if (active) setState({ status: 'ready' });
      },
      (error: unknown) => {
        // Surface the cause in development; production has no console output.
        if (__DEV__) console.error('Database startup failed', error);
        if (active) setState({ status: 'error', error });
      },
    );
    return () => {
      active = false;
    };
  }, [attempt, start, init]);

  return { ...state, retry };
}
