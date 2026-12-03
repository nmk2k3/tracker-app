// First-launch screens (UX-DR26, UX-DR33): every control is a TapTarget with a role,
// label and `setup.*` testID; numpad keys are at least 48dp; nothing persists before
// completeSetup, which is mocked here (its own integration tests cover the database).
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { BackHandler, StyleSheet } from 'react-native';

// eslint-disable-next-line import/no-restricted-paths -- test-only: proves nothing reaches the database
import { setDatabase } from '../../../../platform/db/database';
// eslint-disable-next-line import/no-restricted-paths -- test-only: proves nothing reaches the database
import { createTestDatabase } from '../../../../platform/db/node';
import { configureFormat, NBSP } from '../../../../platform/format';
import { currentLanguage, initI18n } from '../../../../platform/i18n';
import { SetupFlow } from './setup-flow';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'vi-VN' }] }));
jest.mock('../../app/complete-setup', () => ({
  completeSetup: jest.fn(() => ({ ok: true, value: {} })),
  SETUP_ALREADY_DONE: 'core.setupAlreadyDone',
}));
jest.mock('../../app/calendar', () => ({ today: () => '2026-12-03' }));
const { completeSetup } = jest.requireMock('../../app/complete-setup') as { completeSetup: jest.Mock };

const press = (testID: string) => act(async () => fireEvent.press(screen.getByTestId(testID)));
const pressKeys = async (...keys: string[]) => {
  for (const key of keys) await press(`setup.numpad.${key}`);
};
const amount = () => screen.getByTestId('setup.amount').props.children;

beforeEach(() => initI18n('vi'));
afterEach(() => {
  configureFormat({ currency: 'VND' });
  jest.clearAllMocks();
});

async function renderFlow(onDone = jest.fn()) {
  const view = await render(<SetupFlow onDone={onDone} />);
  return Object.assign(onDone, { unmount: view.unmount });
}

function expectTapTarget(testID: string, role: string) {
  const node = screen.getByTestId(testID);
  expect(node.props.accessibilityRole).toBe(role);
  expect(typeof node.props.accessibilityLabel).toBe('string');
  expect(node.props.accessibilityLabel.length).toBeGreaterThan(0);
  const style = StyleSheet.flatten(node.props.style);
  expect(style.minHeight).toBeGreaterThanOrEqual(48);
  expect(style.minWidth).toBeGreaterThanOrEqual(48);
  return style;
}

describe('setup step 1', () => {
  it('preselects the device language and VND, in Vietnamese copy', async () => {
    await renderFlow();
    expect(screen.getByTestId('setup.step1')).toBeTruthy();
    expect(screen.getByText('Bước 1/2')).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Chào mừng đến với Trabit' })).toBeTruthy();
    expect(screen.getByText('Dùng cho mọi ví. Dữ liệu chỉ lưu trên điện thoại này.')).toBeTruthy();
    expect(screen.getByTestId('setup.language.vi').props.accessibilityState).toMatchObject({ checked: true });
    expect(screen.getByTestId('setup.language.en').props.accessibilityState).toMatchObject({ checked: false });
    expect(screen.getByTestId('setup.currency.VND').props.accessibilityState).toMatchObject({ checked: true });
    expect(screen.getByTestId('setup.currency.USD').props.accessibilityState).toMatchObject({ checked: false });
  });

  it('every control is a labelled TapTarget with a setup.* testID', async () => {
    await renderFlow();
    for (const id of ['setup.language.vi', 'setup.language.en', 'setup.currency.VND', 'setup.currency.USD']) {
      expectTapTarget(id, 'radio');
    }
    expectTapTarget('setup.next', 'button');
  });

  it('on an English device, preselects en and saves en', async () => {
    initI18n('en');
    await renderFlow();
    expect(screen.getByTestId('setup.language.en').props.accessibilityState).toMatchObject({ checked: true });
    expect(screen.getByTestId('setup.language.vi').props.accessibilityState).toMatchObject({ checked: false });
    await press('setup.next');
    await press('setup.done');
    expect(completeSetup).toHaveBeenCalledWith(expect.objectContaining({ language: 'en' }));
  });

  it('switching the language and leaving without finishing writes no setting', async () => {
    const db = createTestDatabase();
    try {
      const view = await renderFlow();
      await press('setup.language.en');
      await press('setup.currency.USD');
      await press('setup.next');
      await act(async () => view.unmount());
      expect(db.$client.prepare('SELECT count(*) AS n FROM setting').get()).toEqual({ n: 0 });
      expect(completeSetup).not.toHaveBeenCalled();
    } finally {
      db.$client.close();
      setDatabase(null);
    }
  });

  it('switching the language changes the UI at once without persisting', async () => {
    await renderFlow();
    await press('setup.language.en');
    expect(currentLanguage()).toBe('en');
    expect(screen.getByRole('header', { name: 'Welcome to Trabit' })).toBeTruthy();
    expect(screen.getByTestId('setup.language.en').props.accessibilityState).toMatchObject({ checked: true });
    expect(completeSetup).not.toHaveBeenCalled();
  });
});

describe('setup step 2', () => {
  it('shows the numpad, amount, today chip and actions; keys are TapTargets at least 48dp', async () => {
    await renderFlow();
    await press('setup.next');
    expect(screen.getByTestId('setup.step2')).toBeTruthy();
    expect(screen.getByText('Bước 2/2 · không bắt buộc')).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Ví tiền mặt có bao nhiêu?' })).toBeTruthy();
    expect(screen.getByText('Tính từ: Hôm nay')).toBeTruthy();
    expect(amount()).toBe(`0${NBSP}₫`);
    for (const key of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '000', 'backspace']) {
      const style = expectTapTarget(`setup.numpad.${key}`, 'button');
      expect(style.height).toBeGreaterThanOrEqual(48);
    }
    expect(screen.queryByTestId('setup.numpad.decimal')).toBeNull();
    expectTapTarget('setup.done', 'button');
    expectTapTarget('setup.skip', 'button');
    expectTapTarget('setup.back', 'button');
    // The start-date chip is not interactive until the date picker (Story 1.6).
    expect(screen.getByTestId('setup.startDate').props.onPress).toBeUndefined();
  });

  it('Done saves the typed VND amount, starting today, then calls onDone', async () => {
    const onDone = await renderFlow();
    await press('setup.next');
    await pressKeys('1', '5', '0', '0', '000');
    expect(amount()).toBe(`1.500.000${NBSP}₫`);
    expect(screen.getByTestId('setup.amount').props.accessibilityLabel).toBe('1.500.000 đồng');
    await press('setup.done');
    expect(completeSetup).toHaveBeenCalledWith({ language: 'vi', currency: 'VND', cashOpeningBalance: 1500000, cashStartDate: '2026-12-03' });
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('Skip saves an opening balance of 0', async () => {
    const onDone = await renderFlow();
    await press('setup.next');
    await pressKeys('9', '9');
    await press('setup.skip');
    expect(completeSetup).toHaveBeenCalledWith(expect.objectContaining({ cashOpeningBalance: 0 }));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('Done with nothing typed saves 0', async () => {
    await renderFlow();
    await press('setup.next');
    await press('setup.done');
    expect(completeSetup).toHaveBeenCalledWith(expect.objectContaining({ cashOpeningBalance: 0 }));
  });

  it('USD in English: decimal key labelled with the locale separator, third decimal ignored', async () => {
    await renderFlow();
    await press('setup.language.en');
    await press('setup.currency.USD');
    await press('setup.next');
    expect(screen.queryByTestId('setup.numpad.000')).toBeNull();
    expect(screen.getByTestId('setup.numpad.decimal')).toHaveTextContent('.');
    await pressKeys('1', '2', 'decimal', '5', '0', '9');
    expect(amount()).toBe('$12.50');
    await press('setup.done');
    expect(completeSetup).toHaveBeenCalledWith({ language: 'en', currency: 'USD', cashOpeningBalance: 1250, cashStartDate: '2026-12-03' });
  });

  it('backspace removes a digit and long-press clears', async () => {
    await renderFlow();
    await press('setup.next');
    await pressKeys('1', '2', '3', 'backspace');
    expect(amount()).toBe(`12${NBSP}₫`);
    await act(async () => fireEvent(screen.getByTestId('setup.numpad.backspace'), 'longPress'));
    expect(amount()).toBe(`0${NBSP}₫`);
  });

  it('a failed save keeps the input, shows the error and allows a retry', async () => {
    completeSetup.mockReturnValueOnce({ ok: false, code: 'finance.setupFailed' });
    const onDone = await renderFlow();
    await press('setup.next');
    await pressKeys('5', '000');
    await press('setup.done');
    expect(onDone).not.toHaveBeenCalled();
    expect(screen.getByTestId('setup.error')).toHaveTextContent('Chưa lưu được. Thử lại.');
    expect(amount()).toBe(`5.000${NBSP}₫`);
    await press('setup.done');
    expect(completeSetup).toHaveBeenCalledTimes(2);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('a double press on Done calls completeSetup once and disables Done and Skip', async () => {
    const onDone = await renderFlow();
    await press('setup.next');
    await act(async () => {
      fireEvent.press(screen.getByTestId('setup.done'));
      fireEvent.press(screen.getByTestId('setup.done'));
      fireEvent.press(screen.getByTestId('setup.skip'));
    });
    expect(completeSetup).toHaveBeenCalledTimes(1);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('setup.done').props.accessibilityState).toMatchObject({ disabled: true });
    expect(screen.getByTestId('setup.skip').props.accessibilityState).toMatchObject({ disabled: true });
  });

  it('treats core.setupAlreadyDone as finished', async () => {
    completeSetup.mockReturnValueOnce({ ok: false, code: 'core.setupAlreadyDone' });
    const onDone = await renderFlow();
    await press('setup.next');
    await press('setup.skip');
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('setup.error')).toBeNull();
  });

  it('the backspace key offers a "clear" accessibility action', async () => {
    await renderFlow();
    await press('setup.next');
    await pressKeys('4', '2');
    const key = screen.getByTestId('setup.numpad.backspace');
    expect(key.props.accessibilityActions).toEqual([{ name: 'clear', label: 'Xóa hết' }]);
    await act(async () => fireEvent(key, 'accessibilityAction', { nativeEvent: { actionName: 'activate' } }));
    expect(amount()).toBe(`42${NBSP}₫`);
    await act(async () => fireEvent(key, 'accessibilityAction', { nativeEvent: { actionName: 'clear' } }));
    expect(amount()).toBe(`0${NBSP}₫`);
  });

  it('back (on screen or the Android back button) returns to step 1 with the choices kept', async () => {
    await renderFlow();
    await press('setup.currency.USD');
    await press('setup.next');
    await press('setup.back');
    expect(screen.getByTestId('setup.step1')).toBeTruthy();
    expect(screen.getByTestId('setup.currency.USD').props.accessibilityState).toMatchObject({ checked: true });

    const addListener = jest.spyOn(BackHandler, 'addEventListener');
    await press('setup.next');
    const [event, listener] = addListener.mock.calls[addListener.mock.calls.length - 1];
    const handler = listener as () => boolean | null | undefined;
    expect(event).toBe('hardwareBackPress');
    let handled: boolean | null | undefined;
    await act(async () => {
      handled = handler();
    });
    expect(handled).toBe(true);
    expect(screen.getByTestId('setup.step1')).toBeTruthy();
    addListener.mockRestore();
  });

  it('changing the currency resets the typed amount', async () => {
    await renderFlow();
    await press('setup.next');
    await pressKeys('7');
    await press('setup.back');
    await press('setup.currency.USD');
    await press('setup.next');
    expect(amount()).toBe(`0${NBSP}US$`);
  });
});
