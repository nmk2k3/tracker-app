// Home's empty state (UX-DR26, DESIGN.md empty-state): centred on the paper, one line in
// `ink-secondary` and one accent text-button that opens the entry sheet. Home decides when
// it shows (no entry yet, from `useHomeData().hasEntries`); it reads nothing itself.
import { Text, View } from 'react-native';

import { useT } from '../../../platform/i18n';
import { TextButton } from '../../../ui/buttons';
import { useTheme } from '../../../ui/theme';

export function HomeEmptyState({ onAdd }: { onAdd: () => void }) {
  const t = useT();
  const { colors, spacing, typography } = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: spacing[2], marginTop: spacing[6] }} testID="home.empty">
      <Text style={[typography.body, { color: colors.inkSecondary, textAlign: 'center' }]} testID="home.empty.line">
        {t('finance.home.emptyLine')}
      </Text>
      <TextButton label={t('finance.home.empty')} onPress={onAdd} testID="home.empty.action" />
    </View>
  );
}
