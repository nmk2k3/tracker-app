// First launch, step 1 (UX-DR26, surface brief): the device language and VND already
// chosen, each shown as a value card that opens a native picker sheet listing every
// option from data (LANGUAGES, CURRENCIES). Picking a language switches the UI at
// once; nothing persists until setup completes (AD-18).
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { CURRENCIES, type CurrencyCode } from '../../../../platform/format';
import { LANGUAGES, useT, type Language } from '../../../../platform/i18n';
import { PrimaryButton } from '../../../../ui/buttons';
import { PickerSheet, type PickerOption } from '../../../../ui/picker-sheet';
import { useTheme } from '../../../../ui/theme';
import { SetupTitle, SetupTopBar } from './setup-heading';
import { ValueCard } from './value-card';

const CURRENCY_CODES = Object.keys(CURRENCIES) as CurrencyCode[];

type Sheet = 'language' | 'currency' | null;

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
  const [sheet, setSheet] = useState<Sheet>(null);
  const close = () => setSheet(null);

  // Language names are endonyms, the same in every UI language.
  const languageName = (code: Language) => t(`finance.setup.languageName.${code}`);
  const currencyName = (code: CurrencyCode) => t(`finance.setup.currencyName.${code}`);
  const symbol = (code: CurrencyCode) => CURRENCIES[code].display[language].symbol;

  const languageOptions: PickerOption<Language>[] = LANGUAGES.map((code) => ({
    value: code,
    glyph: code.toUpperCase(),
    name: languageName(code),
    accessibilityLabel: languageName(code),
  }));
  const currencyOptions: PickerOption<CurrencyCode>[] = CURRENCY_CODES.map((code) => ({
    value: code,
    glyph: symbol(code),
    name: currencyName(code),
    detail: code,
    accessibilityLabel: t('finance.setup.currencyOptionSpoken', { name: currencyName(code), code }),
  }));

  return (
    <View style={{ flex: 1 }} testID="setup.step1">
      <SetupTopBar step={1} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.margin, paddingBottom: spacing[5] }}>
        <SetupTitle>{t('finance.setup.welcome')}</SetupTitle>
        <View style={{ gap: spacing[3] }}>
          <ValueCard
            label={t('finance.setup.language')}
            glyph={language.toUpperCase()}
            name={languageName(language)}
            accessibilityLabel={t('finance.setup.languageCard', { name: languageName(language) })}
            onPress={() => setSheet('language')}
            testID="setup.language"
          />
          <ValueCard
            label={t('finance.setup.currency')}
            glyph={symbol(currency)}
            name={t('finance.setup.currencyOption', { name: currencyName(currency), code: currency })}
            accessibilityLabel={t('finance.setup.currencyCard', { name: currencyName(currency), code: currency })}
            onPress={() => setSheet('currency')}
            testID="setup.currency"
          />
        </View>
        <Text style={[typography.meta, { color: colors.inkSecondary, marginTop: spacing[3] }]}>{t('finance.setup.currencyHelp')}</Text>
      </ScrollView>
      <View style={{ paddingHorizontal: spacing.margin, paddingTop: spacing[3], paddingBottom: spacing[4] }}>
        <PrimaryButton label={t('finance.setup.next')} onPress={onNext} testID="setup.next" />
      </View>
      <PickerSheet
        visible={sheet === 'language'}
        title={t('finance.setup.language')}
        cancelLabel={t('finance.setup.cancel')}
        closeLabel={t('finance.setup.close')}
        options={languageOptions}
        selected={language}
        onSelect={onLanguage}
        onClose={close}
        testID="setup.languageSheet"
        rowTestIDPrefix="setup.language"
      />
      <PickerSheet
        visible={sheet === 'currency'}
        title={t('finance.setup.currency')}
        cancelLabel={t('finance.setup.cancel')}
        closeLabel={t('finance.setup.close')}
        options={currencyOptions}
        selected={currency}
        onSelect={onCurrency}
        onClose={close}
        testID="setup.currencySheet"
        rowTestIDPrefix="setup.currency"
      />
    </View>
  );
}
