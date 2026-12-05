// First launch, step 2 (UX-DR26, surface brief): how much cash is in the wallet, counted
// note by note with denomination chips and finished on the shared numpad, starting
// today. "Xong" saves the amount (0 allowed), "Bỏ qua" saves 0, and back (on screen or
// the Android back button) returns to step 1.
import { useEffect, useState } from 'react';
import { Animated, BackHandler, Easing, ScrollView, Text, View } from 'react-native';

import { bufferToDisplay, CURRENCIES, formatMoneyFor, parseMoney, type CurrencyCode, type NumpadBuffer, type NumpadKey } from '../../../../platform/format';
import { useT, type Language } from '../../../../platform/i18n';
import { PrimaryButton, TextButton } from '../../../../ui/buttons';
import { useTheme } from '../../../../ui/theme';
import { useReduceMotion } from '../../../../ui/use-reduce-motion';
import { Numpad } from '../numpad';
import { DenominationChips } from './denomination-chips';
import { SetupTitle, SetupTopBar } from './setup-heading';

// The tick: the amount steps up 4 % and settles back with an exponential ease-out.
const TICK_SCALE = 1.04;
const TICK_MS = 180;

export function OpeningBalanceStep({
  language,
  currency,
  buffer,
  error,
  saving,
  onKey,
  onAdd,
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
  /** Adds a denomination; returns whether the amount grew (false at the 12-digit cap). */
  onAdd: (minor: number) => boolean;
  onBack: () => void;
  onDone: () => void;
  onSkip: () => void;
}) {
  const t = useT();
  const { colors, spacing, typography } = useTheme();
  const { exponent } = CURRENCIES[currency];
  const context = { language, currency };
  const spoken = formatMoneyFor(parseMoney(buffer, exponent, { allowZero: true }) ?? 0, { variant: 'spoken' }, context);
  const reduceMotion = useReduceMotion();
  const [scale] = useState(() => new Animated.Value(1));

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => subscription.remove();
  }, [onBack]);

  const add = (minor: number) => {
    if (!onAdd(minor) || reduceMotion) return;
    scale.setValue(TICK_SCALE);
    Animated.timing(scale, { toValue: 1, duration: TICK_MS, easing: Easing.out(Easing.exp), useNativeDriver: true }).start();
  };

  return (
    <View style={{ flex: 1 }} testID="setup.step2">
      <SetupTopBar step={2} onBack={onBack} />
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: spacing.margin }}>
        <SetupTitle>{t('finance.setup.cashQuestion')}</SetupTitle>
        <View style={{ flex: 1, justifyContent: 'center', paddingBottom: spacing[4] }}>
          <Animated.View style={{ transform: [{ scale }] }} testID="setup.amountTick">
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
          </Animated.View>
          {/* Plain text, not a chip: the start date is not editable here until the date picker (Story 1.6). */}
          <Text style={[typography.meta, { marginTop: spacing[2], color: colors.inkSecondary, textAlign: 'center' }]} testID="setup.startDate">
            {t('finance.setup.startToday')}
          </Text>
        </View>
      </ScrollView>
      <View style={{ paddingHorizontal: spacing.margin, paddingBottom: spacing[4], gap: spacing[3] }}>
        {error ? (
          <Text accessibilityLiveRegion="assertive" accessibilityRole="alert" style={[typography.label, { color: colors.danger, textAlign: 'center' }]} testID="setup.error">
            {t(error)}
          </Text>
        ) : null}
        <DenominationChips language={language} currency={currency} onAdd={add} disabled={saving} />
        <Numpad exponent={exponent} language={language} onKey={onKey} testIDPrefix="setup.numpad" />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2] }}>
          <TextButton label={t('finance.setup.skip')} onPress={onSkip} disabled={saving} tone="ink" testID="setup.skip" />
          <View style={{ flex: 1 }}>
            <PrimaryButton label={t('finance.setup.done')} onPress={onDone} disabled={saving} testID="setup.done" />
          </View>
        </View>
      </View>
    </View>
  );
}
