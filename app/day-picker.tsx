import { useRouter } from 'expo-router';

import { DayPickerSheet } from '@/trackers/finance/ui/day-picker-sheet';

// The Home day switcher's month picker (CAP-2), presented as a form sheet by the root
// stack. A pick closes it; opened with nothing to go back to, it replaces itself with Home.
export default function DayPickerRoute() {
  const router = useRouter();
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return <DayPickerSheet onDone={close} />;
}
