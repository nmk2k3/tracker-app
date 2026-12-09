// First launch, step 1 (UX-DR26, surface brief revision 2): the first page of a friend's
// notebook. The device language is already ticked among doodled landmark tiles and VND
// among flag chips; a compact Next pill sits bottom right. Everything comes from data
// (LANGUAGES with LANGUAGE_LANDMARKS, CURRENCIES with their flags). The title and the
// choices start at the top, under the progress dots; Next stays docked at the bottom
// and the free height falls between them. At large font sizes the page scrolls. Picking a language switches
// the UI at once; nothing persists until setup completes (AD-18).
import { ScrollView, Text, View } from 'react-native';

import type { CurrencyCode } from '../../../../platform/format';
import { LANGUAGE_LANDMARKS, LANGUAGES, useT, type Language } from '../../../../platform/i18n';
import { PillButton } from '../../../../ui/buttons';
import { useTheme } from '../../../../ui/theme';
import { CurrencyChips } from './currency-chips';
import { LanguageTiles, type LanguageTileOption } from './language-tiles';
import { SetupTitle, SetupTopBar } from './setup-heading';

export function LanguageCurrencyStep({
  language,
  currency,
  onLanguage,
  onCurrency,
  onNext,
  drawIn,
}: {
  language: Language;
  currency: CurrencyCode;
  onLanguage: (language: Language) => void;
  onCurrency: (currency: CurrencyCode) => void;
  onNext: () => void;
  /** True the first time step 1 shows: the landmark sketches draw themselves in. */
  drawIn: boolean;
}) {
  const t = useT();
  const { colors, spacing, typography } = useTheme();

  // Language names are endonyms, the same in every UI language.
  const languageOptions: LanguageTileOption<Language>[] = LANGUAGES.map((code) => ({
    value: code,
    name: t(`finance.setup.languageName.${code}`),
    glyph: code.toUpperCase(),
    landmark: LANGUAGE_LANDMARKS[code],
  }));
  const sectionLabel = [typography.label, { color: colors.inkSecondary, marginBottom: spacing[2] }];

  return (
    <View style={{ flex: 1 }} testID="setup.step1">
      <SetupTopBar step={1} />
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: spacing.margin,
          paddingBottom: spacing[4],
        }}
        testID="setup.step1.scroll"
      >
        {/* The block starts under the top bar; leftover height falls below the helper line, above the docked Next row. */}
        <View testID="setup.step1.choices">
          <SetupTitle>{t('finance.setup.welcome')}</SetupTitle>
          <Text style={sectionLabel}>{t('finance.setup.language')}</Text>
          <LanguageTiles
            options={languageOptions}
            selected={language}
            onSelect={onLanguage}
            label={t('finance.setup.language')}
            moreLabel={t('finance.setup.moreLanguages')}
            cancelLabel={t('finance.setup.cancel')}
            closeLabel={t('finance.setup.close')}
            drawIn={drawIn}
            testIDPrefix="setup.language"
          />
          <Text style={[sectionLabel, { marginTop: spacing[5] }]}>{t('finance.setup.currency')}</Text>
          <CurrencyChips
            selected={currency}
            onSelect={onCurrency}
            label={t('finance.setup.currency')}
            spokenName={(code) =>
              t('finance.setup.currencyOptionSpoken', {
                name: t(`finance.setup.currencyName.${code}`),
                code,
              })
            }
          />
          <Text style={[typography.meta, { color: colors.inkSecondary, marginTop: spacing[2] }]}>
            {t('finance.setup.currencyHelp')}
          </Text>
        </View>
      </ScrollView>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'flex-end',
          paddingHorizontal: spacing.margin,
          paddingTop: spacing[2],
          paddingBottom: spacing[4],
        }}
      >
        <PillButton label={t('finance.setup.next')} icon="arrow-right" onPress={onNext} testID="setup.next" />
      </View>
    </View>
  );
}
