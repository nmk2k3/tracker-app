// AD-19 startup gate: renders nothing while the database starts, a blocking error screen
// with retry if it fails, and `children` (the route stack) only once it is ready.
import type { ReactNode } from 'react';

import type { AppDatabase } from '../platform/db';
import { useDatabaseStartup } from '../platform/db/use-database-startup';
import { DatabaseErrorScreen } from './database-error-screen';

export function DatabaseGate({ children, start }: { children: ReactNode; start?: () => Promise<AppDatabase> }) {
  const startup = useDatabaseStartup(start);
  if (startup.status === 'loading') return null;
  if (startup.status === 'error') return <DatabaseErrorScreen onRetry={startup.retry} />;
  return children;
}
