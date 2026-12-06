// Home's empty state (UX-DR26): shown until the first entry exists. Text only until the
// entry sheet arrives (Story 1.5).
import { Text } from 'react-native';

import { useT } from '../../../platform/i18n';
import { useTheme } from '../../../ui/theme';

export function HomeEmptyState() {
  const t = useT();
  const { colors, spacing, typography } = useTheme();
  return (
    <Text style={[typography.body, { color: colors.inkSecondary, textAlign: 'center', marginTop: spacing[6] }]} testID="home.empty">
      {t('finance.home.empty')}
    </Text>
  );
}
