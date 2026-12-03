// First launch, step 2 (UX-DR26): the optional opening balance of the cash wallet on
// the shared numpad, starting today. "Xong" saves the amount (0 allowed), "Bỏ qua"
// saves 0, and back (on screen or the Android back button) returns to step 1.
import { useEffect } from 'react';
import { BackHandler, ScrollView, Text, View } from 'react-native';

import { bufferToDisplay, CURRENCIES, formatMoneyFor, parseMoney, type CurrencyCode, type NumpadBuffer, type NumpadKey } from '../../../../platform/format';
import { useT, type Language } from '../../../../platform/i18n';
import { PrimaryButton, TextButton } from '../../../../ui/buttons';
import { TapTarget } from '../../../../ui/tap-target';
import { useTheme } from '../../../../ui/theme';
import { Numpad } from '../numpad';
import { SetupHeading } from './setup-heading';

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
  const { colors, radius, spacing, typography } = useTheme();
  const { exponent } = CURRENCIES[currency];
  const context = { language, currency };
  const spoken = formatMoneyFor(parseMoney(buffer, exponent, { allowZero: true }) ?? 0, { variant: 'spoken' }, context);
  const back = t('finance.setup.back');

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => subscription.remove();
  }, [onBack]);

  return (
    <View style={{ flex: 1 }} testID="setup.step2">
      <ScrollView contentContainerStyle={{ padding: spacing.margin, paddingTop: spacing[2] }}>
        <TapTarget
          accessibilityRole="button"
          accessibilityLabel={back}
          onPress={onBack}
          testID="setup.back"
          style={{ alignSelf: 'flex-start', paddingHorizontal: spacing[2] }}
        >
          <Text style={[typography.label, { color: colors.accent }]}>{`‹ ${back}`}</Text>
        </TapTarget>
        <SetupHeading kicker={t('finance.setup.step2')} title={t('finance.setup.cashQuestion')} />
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
        <View
          testID="setup.startDate"
          style={{
            alignSelf: 'center',
            marginTop: spacing[3],
            paddingHorizontal: spacing[3],
            paddingVertical: spacing[1],
            borderWidth: 1,
            borderColor: colors.borderHairline,
            borderRadius: radius.full,
          }}
        >
          <Text style={[typography.label, { color: colors.inkPrimary }]}>{t('finance.setup.startToday')}</Text>
        </View>
      </ScrollView>
      <View style={{ padding: spacing.margin, paddingBottom: spacing[5], gap: spacing[3] }}>
        {error ? (
          <Text accessibilityLiveRegion="assertive" accessibilityRole="alert" style={[typography.label, { color: colors.danger, textAlign: 'center' }]} testID="setup.error">
            {t(error)}
          </Text>
        ) : null}
        <Numpad exponent={exponent} language={language} onKey={onKey} testIDPrefix="setup.numpad" />
        <PrimaryButton label={t('finance.setup.done')} onPress={onDone} disabled={saving} testID="setup.done" />
        <TextButton label={t('finance.setup.skip')} onPress={onSkip} disabled={saving} testID="setup.skip" />
      </View>
    </View>
  );
}
