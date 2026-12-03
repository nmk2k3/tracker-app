// App-wide settings applied at startup and after first launch (AD-5, AD-18): the stored
// currency drives platform/format, and whether setup is done drives routing.
import { useSyncExternalStore } from 'react';

import { configureFormat, isCurrencyCode } from '../../platform/format';
import { parseCurrencySetting } from '../domain/currency-setting';
import { getSetting } from './setting-commands';

/**
 * Applies the stored `core.currency` to platform/format. An absent, malformed or
 * unsupported value leaves the current (default VND) currency. Returns the code applied.
 */
export function applyStoredCurrency(): string | null {
  const stored = getSetting('core.currency');
  const currency = parseCurrencySetting(stored.ok ? stored.value : null);
  if (!currency || !isCurrencyCode(currency.code)) return null;
  configureFormat({ currency: currency.code });
  return currency.code;
}

let setupDone = false;
const listeners = new Set<() => void>();

/** Re-reads `core.setupDoneAt`; first launch shows iff it is absent (AD-18). */
export function refreshSetupStatus(): boolean {
  const stored = getSetting('core.setupDoneAt');
  const next = stored.ok && stored.value !== null;
  if (next !== setupDone) {
    setupDone = next;
    for (const listener of listeners) listener();
  }
  return setupDone;
}

/** Forgets the setup flag without notifying (tests), like `setClock(null)`. */
export function resetSetupStatus(): void {
  setupDone = false;
}

export function isSetupDone(): boolean {
  return setupDone;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Whether first launch has completed, as last read by `refreshSetupStatus`. */
export function useSetupDone(): boolean {
  return useSyncExternalStore(subscribe, isSetupDone, isSetupDone);
}
