// Stored currency applied to platform/format and the first-launch flag (AD-5, AD-18).
import { act, renderHook } from '@testing-library/react-native';

import { setDatabase } from '../../platform/db/database';
import { createTestDatabase, type NodeDatabase } from '../../platform/db/node';
import { appCurrencyCode, configureFormat } from '../../platform/format';
import { upsertSetting } from '../infra/setting-repository';
import { applyStoredCurrency, isSetupDone, refreshSetupStatus, resetSetupStatus, useSetupDone } from './app-settings';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'vi-VN' }] }));

describe('app settings', () => {
  let db: NodeDatabase;
  const store = (key: string, value: string) => db.transaction((tx) => upsertSetting(tx, key, value));

  beforeEach(() => {
    db = createTestDatabase();
  });

  afterEach(() => {
    resetSetupStatus();
    configureFormat({ currency: 'VND' });
    db.$client.close();
    setDatabase(null);
  });

  it('applies a stored supported currency', () => {
    store('core.currency', '{"code":"USD","exponent":2}');
    expect(applyStoredCurrency()).toBe('USD');
    expect(appCurrencyCode()).toBe('USD');
  });

  it.each([null, 'garbage', '{"code":"EUR","exponent":2}'])('keeps the current currency for %p', (value) => {
    if (value) store('core.currency', value);
    expect(applyStoredCurrency()).toBeNull();
    expect(appCurrencyCode()).toBe('VND');
  });

  it('tracks core.setupDoneAt and notifies subscribers', async () => {
    expect(refreshSetupStatus()).toBe(false);
    const { result } = await renderHook(() => useSetupDone());
    expect(result.current).toBe(false);
    store('core.setupDoneAt', '2026-12-03T00:00:00.000Z');
    await act(async () => {
      refreshSetupStatus();
    });
    expect(result.current).toBe(true);
    expect(isSetupDone()).toBe(true);
  });

  it('resetSetupStatus forgets the flag', () => {
    store('core.setupDoneAt', '2026-12-03T00:00:00.000Z');
    expect(refreshSetupStatus()).toBe(true);
    resetSetupStatus();
    expect(isSetupDone()).toBe(false);
  });
});
