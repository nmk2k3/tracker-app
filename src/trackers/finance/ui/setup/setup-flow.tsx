// First launch (UX-DR26, AD-18): two steps held in component state only. Nothing is
// persisted until "Xong" or "Bỏ qua" runs `completeSetup`, so a restart mid-setup
// starts again at step 1 with nothing stored.
import { useCallback, useRef, useState } from 'react';

import {
  CURRENCIES,
  DEFAULT_CURRENCY,
  EMPTY_BUFFER,
  parseMoney,
  pressNumpadKey,
  type CurrencyCode,
  type NumpadKey,
} from '../../../../platform/format';
import { currentLanguage, setLanguage, type Language } from '../../../../platform/i18n';
import { today } from '../../app/calendar';
import { completeSetup, SETUP_ALREADY_DONE } from '../../app/complete-setup';
import { LanguageCurrencyStep } from './language-currency-step';
import { OpeningBalanceStep } from './opening-balance-step';

export function SetupFlow({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState<1 | 2>(1);
  // Preselected: the device language (applied at startup, nothing stored yet) and VND.
  const [language, setLanguageChoice] = useState<Language>(currentLanguage);
  const [currency, setCurrency] = useState<CurrencyCode>(DEFAULT_CURRENCY);
  const [buffer, setBuffer] = useState(EMPTY_BUFFER);
  const [error, setError] = useState<string | null>(null);
  // A ref, not state, so a second tap in the same frame is ignored too.
  const inFlight = useRef(false);
  const [saving, setSaving] = useState(false);
  // The landmark sketches draw themselves in on the first visit to step 1 only.
  const [drawIn, setDrawIn] = useState(true);
  const { exponent } = CURRENCIES[currency];

  const chooseLanguage = (next: Language) => {
    setLanguageChoice(next);
    // Switches the UI now; `core.language` is written only by completeSetup.
    setLanguage(next);
  };

  const chooseCurrency = (next: CurrencyCode) => {
    if (next === currency) return;
    setCurrency(next);
    // The buffer's shape depends on the exponent.
    setBuffer(EMPTY_BUFFER);
  };

  const finish = (cashOpeningBalance: number) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setSaving(true);
    const result = completeSetup({ language, currency, cashOpeningBalance, cashStartDate: today() });
    // Already done means the setup this screen asks for exists: move on, don't strand the user.
    if (result.ok || result.code === SETUP_ALREADY_DONE) {
      onDone();
      return;
    }
    inFlight.current = false;
    setSaving(false);
    setError(result.code);
  };

  const back = useCallback(() => {
    setError(null);
    setStep(1);
  }, []);

  const press = (key: NumpadKey) => {
    setError(null);
    setBuffer((current) => pressNumpadKey(current, key, exponent));
  };

  if (step === 1) {
    return (
      <LanguageCurrencyStep
        language={language}
        currency={currency}
        onLanguage={chooseLanguage}
        onCurrency={chooseCurrency}
        onNext={() => {
          setDrawIn(false);
          setStep(2);
        }}
        drawIn={drawIn}
      />
    );
  }
  return (
    <OpeningBalanceStep
      language={language}
      currency={currency}
      buffer={buffer}
      error={error}
      saving={saving}
      onKey={press}
      onBack={back}
      // The numpad cannot exceed the limit; NaN would only reach completeSetup's own
      // `finance.openingBalanceInvalid` check, which owns that rule.
      onDone={() => finish(parseMoney(buffer, exponent, { allowZero: true }) ?? Number.NaN)}
      onSkip={() => finish(0)}
    />
  );
}
