// First launch, step 2 (UX-DR26, surface brief revision 2): one number. The amount at
// display scale, centred, a hairline rule under it, and on the same axis below the
// currency's flag with "VND · Tính từ hôm nay"; a light borderless
// numpad, and a round accent check under the numpad's third column. "Xong"
// saves the amount (0 allowed), "Bỏ qua" (top right) saves 0, and back (top left or
// the Android back button) returns to step 1.
import { useEffect } from 'react';
import { BackHandler, ScrollView, Text, View } from 'react-native';

import {
  bufferToDisplay,
  CURRENCIES,
  formatMoneyFor,
  parseMoney,
  type CurrencyCode,
  type NumpadBuffer,
  type NumpadKey,
} from '../../../../platform/format';
import { useT, type Language } from '../../../../platform/i18n';
import { RoundButton } from '../../../../ui/buttons';
import { Flag } from '../../../../ui/flag';
import { useTheme } from '../../../../ui/theme';
import { Numpad } from '../numpad';
import { SetupTitle, SetupTopBar } from './setup-heading';

export function OpeningBalanceStep({
  language,
  currency,
  buffer,
  error,
  saving,
  onKey,
  onBack,
  onDone,
  onSkip,
}: {
  language: Language;
  currency: CurrencyCode;
  buffer: NumpadBuffer;
  /** An i18n error code from the last attempt, shown until the next one. */
  error: string | null;
  /** While true, Done and Skip are disabled. */
  saving: boolean;
  onKey: (key: NumpadKey) => void;
  onBack: () => void;
  onDone: () => void;
  onSkip: () => void;
}) {
  const t = useT();
  const { colors, spacing, typography } = useTheme();
  const { exponent, flag } = CURRENCIES[currency];
  const context = { language, currency };
  const spoken = formatMoneyFor(parseMoney(buffer, exponent, { allowZero: true }) ?? 0, { variant: 'spoken' }, context);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => subscription.remove();
  }, [onBack]);

  return (
    <View style={{ flex: 1 }} testID="setup.step2">
      <SetupTopBar
        step={2}
        onBack={onBack}
        skip={{ label: t('finance.setup.skip'), onPress: onSkip, disabled: saving }}
      />
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: spacing.margin }}>
        <SetupTitle>{t('finance.setup.cashQuestion')}</SetupTitle>
        <View style={{ flex: 1, justifyContent: 'center', paddingBottom: spacing[4] }}>
          {/* The figure alone on the page axis, shrinking to fit the full width. */}
          <Text
            accessibilityLabel={spoken}
            accessibilityLiveRegion="polite"
            adjustsFontSizeToFit
            numberOfLines={1}
            style={[typography.amountDisplay, { color: colors.inkPrimary, textAlign: 'center' }]}
            testID="setup.amount"
          >
            {bufferToDisplay(buffer, context)}
          </Text>
          {/* The notebook's ruled line under the figure, like an entry row's hairline. */}
          <View
            style={{ height: 1, marginTop: spacing[1], backgroundColor: colors.borderHairline }}
            testID="setup.amountRule"
          />
          {/* On the same axis below: the currency's flag and "VND · Tính từ hôm nay". Plain
              text, not a chip: neither is editable here (the start date waits for the date
              picker, Story 1.6). The row wraps inside the margin at any font size. */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: spacing[2],
              marginTop: spacing[2],
            }}
            testID="setup.amountCurrency"
          >
            <Flag id={flag} size={16} testID="setup.amountCurrency.flag" />
            <Text
              style={[typography.meta, { flexShrink: 1, color: colors.inkSecondary, textAlign: 'center' }]}
              testID="setup.startDate"
            >
              {t('finance.setup.currencyFromToday', { code: currency })}
            </Text>
          </View>
        </View>
      </ScrollView>
      <View style={{ paddingHorizontal: spacing.margin, paddingBottom: spacing[4] }}>
        <Numpad exponent={exponent} language={language} onKey={onKey} appearance="bare" testIDPrefix="setup.numpad" />
        {/* The numpad's three columns again: the error spans the first two, and the round
            check is centred on the third, under the 3 · 6 · 9 · backspace column. */}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: spacing[2] }} testID="setup.footer">
          <View style={{ flex: 2, paddingRight: spacing[2] }}>
            {error ? (
              <Text
                accessibilityLiveRegion="assertive"
                accessibilityRole="alert"
                style={[typography.label, { color: colors.danger }]}
                testID="setup.error"
              >
                {t(error)}
              </Text>
            ) : null}
          </View>
          <View style={{ flex: 1, alignItems: 'center' }} testID="setup.footer.thirdColumn">
            <RoundButton
              label={t('finance.setup.done')}
              icon="check"
              onPress={onDone}
              disabled={saving}
              testID="setup.done"
            />
          </View>
        </View>
      </View>
    </View>
  );
}
