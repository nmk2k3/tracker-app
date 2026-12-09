import { useRouter } from 'expo-router';

import { EntrySheet } from '@/trackers/finance/ui/entry-sheet';

// The entry sheet (CAP-1, UX-DR34), presented as a form sheet by the root stack. Saving
// closes it; swiping it down or Android back dismisses it without saving. Opened by a deep
// link or on a cold start there is nothing to go back to, so saving replaces it with Home.
export default function EntryRoute() {
  const router = useRouter();
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return <EntrySheet onSaved={close} />;
}
