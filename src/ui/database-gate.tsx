// AD-19 startup gate: renders nothing while the database starts and `init` (module
// seeding, AD-18) runs, a blocking error screen with retry if either fails, and
// `children` (the route stack) only once both have succeeded.
import type { ReactNode } from 'react';

import type { AppDatabase } from '../platform/db';
import { useDatabaseStartup } from '../platform/db/use-database-startup';
import { DatabaseErrorScreen } from './database-error-screen';

export function DatabaseGate({
  children,
  start,
  init,
}: {
  children: ReactNode;
  start?: () => Promise<AppDatabase>;
  init?: () => void | Promise<void>;
}) {
  const startup = useDatabaseStartup(start, init);
  if (startup.status === 'loading') return null;
  if (startup.status === 'error') return <DatabaseErrorScreen onRetry={startup.retry} />;
  return children;
}
