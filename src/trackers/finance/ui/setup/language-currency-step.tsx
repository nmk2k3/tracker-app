// First launch, step 1 (UX-DR26): language and currency radios. Picking a language
// switches the UI immediately; nothing persists until setup completes (AD-18).
import { ScrollView, Text, View } from 'react-native';

import { CURRENCIES, type CurrencyCode } from '../../../../platform/format';
import { useT, type Language } from '../../../../platform/i18n';
import { PrimaryButton } from '../../../../ui/buttons';
import { RadioGroup, RadioRow } from '../../../../ui/radio-row';
import { useTheme } from '../../../../ui/theme';
import { SetupHeading } from './setup-heading';

export function LanguageCurrencyStep({
  language,
  currency,
  onLanguage,
  onCurrency,
  onNext,
}: {
  language: Language;
  currency: CurrencyCode;
  onLanguage: (language: Language) => void;
  onCurrency: (currency: CurrencyCode) => void;
  onNext: () => void;
}) {
  const t = useT();
  const { colors, spacing, typography } = useTheme();
  const languages: { value: Language; label: string }[] = [
    { value: 'vi', label: t('finance.setup.languageName.vi') },
    { value: 'en', label: t('finance.setup.languageName.en') },
  ];
  const currencies: { value: CurrencyCode; label: string }[] = [
    { value: 'VND', label: t('finance.setup.currencyName.VND') },
    { value: 'USD', label: t('finance.setup.currencyName.USD') },
  ];
  const groupLabel = [typography.label, { color: colors.inkSecondary, marginBottom: spacing[2] }];

  return (
    <View style={{ flex: 1 }} testID="setup.step1">
      <ScrollView contentContainerStyle={{ padding: spacing.margin, paddingTop: spacing[5] }}>
        <SetupHeading kicker={t('finance.setup.step1')} title={t('finance.setup.welcome')} />
        <Text style={groupLabel}>{t('finance.setup.language')}</Text>
        <RadioGroup label={t('finance.setup.language')}>
          {languages.map((option, i) => (
            <RadioRow
              key={option.value}
              label={option.label}
              selected={language === option.value}
              onPress={() => onLanguage(option.value)}
              last={i === languages.length - 1}
              testID={`setup.language.${option.value}`}
            />
          ))}
        </RadioGroup>
        <Text style={[groupLabel, { marginTop: spacing[4] }]}>{t('finance.setup.currency')}</Text>
        <RadioGroup label={t('finance.setup.currency')}>
          {currencies.map((option, i) => (
            <RadioRow
              key={option.value}
              label={option.label}
              detail={`${option.value} ${CURRENCIES[option.value].display[language].symbol}`}
              selected={currency === option.value}
              onPress={() => onCurrency(option.value)}
              last={i === currencies.length - 1}
              testID={`setup.currency.${option.value}`}
            />
          ))}
        </RadioGroup>
        <Text style={[typography.meta, { color: colors.inkSecondary, marginTop: spacing[2] }]}>{t('finance.setup.currencyHelp')}</Text>
      </ScrollView>
      <View style={{ padding: spacing.margin, paddingBottom: spacing[5] }}>
        <PrimaryButton label={t('finance.setup.next')} onPress={onNext} testID="setup.next" />
      </View>
    </View>
  );
}
