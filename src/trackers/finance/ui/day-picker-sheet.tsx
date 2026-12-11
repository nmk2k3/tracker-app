// The month picker the Home day switcher opens (CAP-2, AD-7): a form sheet, one level
// deep (UX-DR34), with a short question and the same month grid as the entry sheet's
// "Lịch". It opens on the sticky date's month; any past day can be picked (AD-6), the
// future cannot (AD-7). A pick writes the sticky date and closes the sheet.
import { Platform, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '../../../platform/i18n';
import { useTheme } from '../../../ui/theme';
import { today } from '../app/calendar';
import { DatePickerInline } from './date-picker-inline';
import { useStickyDate } from './sticky-date';

export function DayPickerSheet({ onDone }: { onDone: () => void }) {
  const t = useT();
  const { colors, radius, spacing, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const date = useStickyDate((state) => state.date);
  const select = useStickyDate((state) => state.select);
  return (
    <View
      style={{
        paddingTop: Platform.OS === 'android' ? spacing[2] : spacing[5],
        paddingBottom: insets.bottom + spacing[4],
        gap: spacing[3],
      }}
      testID="day.sheet"
    >
      {/* Android's form sheet has no grabber: the same decorative handle as the entry sheet. */}
      {Platform.OS === 'android' ? (
        <View
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          style={{
            alignSelf: 'center',
            width: 32,
            height: 4,
            borderRadius: radius.full,
            backgroundColor: colors.borderHairline,
          }}
        />
      ) : null}
      <Text
        accessibilityRole="header"
        style={[typography.title, { color: colors.inkPrimary, paddingHorizontal: spacing.margin }]}
      >
        {t('finance.home.day.pickTitle')}
      </Text>
      <DatePickerInline
        selected={date}
        today={today()}
        scroll={false}
        onPick={(day) => {
          select(day);
          onDone();
        }}
      />
    </View>
  );
}
