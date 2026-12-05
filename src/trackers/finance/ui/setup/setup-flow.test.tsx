// First-launch screens (UX-DR26, UX-DR33): every control is a TapTarget with a role,
// label and `setup.*` testID; numpad keys are at least 48dp; nothing persists before
// completeSetup, which is mocked here (its own integration tests cover the database).
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { AccessibilityInfo, Animated, BackHandler, Platform, StatusBar, StyleSheet } from 'react-native';

// eslint-disable-next-line import/no-restricted-paths -- test-only: proves nothing reaches the database
import { setDatabase } from '../../../../platform/db/database';
// eslint-disable-next-line import/no-restricted-paths -- test-only: proves nothing reaches the database
import { createTestDatabase } from '../../../../platform/db/node';
import { CURRENCIES, configureFormat, NBSP } from '../../../../platform/format';
import { colors } from '../../../../ui/theme';
import { currentLanguage, initI18n, LANGUAGES, translate } from '../../../../platform/i18n';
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
const choose = async (kind: 'language' | 'currency', value: string) => {
  await press(`setup.${kind}`);
  await press(`setup.${kind}.${value}`);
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
  it('preselects the device language and VND as value cards, in Vietnamese copy', async () => {
    await renderFlow();
    expect(screen.getByTestId('setup.step1')).toBeTruthy();
    expect(screen.getByTestId('setup.stepCount')).toHaveTextContent('1/2');
    expect(screen.getByTestId('setup.stepCount').props.accessibilityLabel).toBe('Bước 1 trên 2');
    expect(screen.getByRole('header', { name: 'Chào mừng đến với Trabit' })).toBeTruthy();
    expect(screen.getByText('Dùng cho mọi ví. Dữ liệu chỉ lưu trên điện thoại này.')).toBeTruthy();
    expect(screen.getByTestId('setup.language.glyph')).toHaveTextContent('VI');
    expect(screen.getByTestId('setup.language.name')).toHaveTextContent('Tiếng Việt');
    expect(screen.getByTestId('setup.language').props.accessibilityLabel).toBe('Ngôn ngữ: Tiếng Việt');
    expect(screen.getByTestId('setup.currency.glyph')).toHaveTextContent('₫');
    expect(screen.getByTestId('setup.currency.name')).toHaveTextContent('Việt Nam đồng · VND');
    expect(screen.getByTestId('setup.currency').props.accessibilityLabel).toBe('Tiền tệ: Việt Nam đồng, VND');
    // The pickers are closed until a card is tapped.
    expect(screen.queryByTestId('setup.languageSheet')).toBeNull();
    expect(screen.queryByTestId('setup.currencySheet')).toBeNull();
  });

  it('the symbol is its own single-line element that never shrinks, so it cannot wrap away from the name', async () => {
    await renderFlow();
    const glyph = screen.getByTestId('setup.currency.glyph');
    expect(glyph.props.numberOfLines).toBe(1);
    expect(glyph.props.adjustsFontSizeToFit).toBe(true);
    expect(StyleSheet.flatten(glyph.props.style)).toMatchObject({ flexShrink: 0, fontSize: 34 });
    expect(screen.getByTestId('setup.currency.name').props.numberOfLines).toBe(2);
  });

  it('both glyphs are centred in one shared fixed-width column', async () => {
    await renderFlow();
    const language = StyleSheet.flatten(screen.getByTestId('setup.language.glyph').props.style);
    const currency = StyleSheet.flatten(screen.getByTestId('setup.currency.glyph').props.style);
    expect(language).toMatchObject({ width: 72, textAlign: 'center' });
    expect(currency.width).toBe(language.width);
    expect(currency.textAlign).toBe('center');
  });

  it('every control is a labelled TapTarget with a setup.* testID', async () => {
    await renderFlow();
    for (const id of ['setup.language', 'setup.currency']) {
      expectTapTarget(id, 'button');
      expect(screen.getByTestId(id).props.accessibilityHint).toBe('Mở danh sách để chọn');
    }
    expectTapTarget('setup.next', 'button');
    await press('setup.language');
    for (const id of ['setup.language.vi', 'setup.language.en', 'setup.languageSheet.cancel']) {
      expectTapTarget(id, id.endsWith('cancel') ? 'button' : 'radio');
    }
    await press('setup.languageSheet.cancel');
    await press('setup.currency');
    for (const id of ['setup.currency.VND', 'setup.currency.USD']) expectTapTarget(id, 'radio');
    expect(screen.getByTestId('setup.currency.USD').props.accessibilityLabel).toBe('Đô la Mỹ, USD');
  });

  it('the language sheet lists every language from data, checks the current one, and Cancel closes it', async () => {
    await renderFlow();
    await press('setup.language');
    expect(screen.getByTestId('setup.languageSheet')).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Ngôn ngữ' })).toBeTruthy();
    for (const code of LANGUAGES) expect(screen.getByTestId(`setup.language.${code}`)).toBeTruthy();
    expect(screen.getByTestId('setup.language.vi').props.accessibilityState).toMatchObject({ checked: true });
    expect(screen.getByTestId('setup.language.en').props.accessibilityState).toMatchObject({ checked: false });
    expect(screen.getByTestId('setup.language.vi.check')).toBeTruthy();
    expect(screen.queryByTestId('setup.language.en.check')).toBeNull();
    const cancel = screen.getByTestId('setup.languageSheet.cancel');
    expect(cancel).toHaveTextContent('Hủy');
    await press('setup.languageSheet.cancel');
    expect(screen.queryByTestId('setup.languageSheet')).toBeNull();
    expect(currentLanguage()).toBe('vi');
  });

  it('the sheet is drawn as ruled lines: bare glyph column, hairline under each row, dismiss leading and in ink', async () => {
    await renderFlow();
    await press('setup.currency');
    const glyph = screen.getByTestId('setup.currency.VND.glyph');
    expect(glyph).toHaveTextContent('₫');
    const glyphStyle = StyleSheet.flatten(glyph.props.style);
    expect(glyphStyle).toMatchObject({ width: 56, textAlign: 'center', color: colors.light.inkPrimary });
    expect(glyphStyle.backgroundColor).toBeUndefined();
    for (const code of Object.keys(CURRENCIES)) {
      expect(StyleSheet.flatten(screen.getByTestId(`setup.currency.${code}`).props.style)).toMatchObject({
        borderBottomWidth: 1,
        borderBottomColor: colors.light.borderHairline,
        marginHorizontal: 16,
      });
    }
    // Leading: the dismiss renders before the title, and it is ink, not accent.
    const cancel = screen.getByTestId('setup.currencySheet.cancel');
    const header = screen.getByRole('header', { name: 'Tiền tệ' });
    expect(cancel.parent?.children.indexOf(cancel)).toBeLessThan(header.parent?.children.indexOf(header) ?? -1);
    expect(StyleSheet.flatten(within(cancel).getByText('Hủy').props.style).color).toBe(colors.light.inkPrimary);
  });

  it('on Android the sheet dismiss is a leading close icon button labelled for screen readers', async () => {
    const os = jest.replaceProperty(Platform, 'OS', 'android');
    try {
      await renderFlow();
      await press('setup.language');
      expectTapTarget('setup.languageSheet.cancel', 'button');
      expect(screen.getByTestId('setup.languageSheet.cancel').props.accessibilityLabel).toBe('Đóng');
      expect(within(screen.getByTestId('setup.languageSheet.cancel')).queryByText('Hủy')).toBeNull();
      await press('setup.languageSheet.cancel');
      expect(screen.queryByTestId('setup.languageSheet')).toBeNull();
    } finally {
      os.restore();
    }
  });

  it('the sheet sets dark status bar content on paper', async () => {
    await renderFlow();
    await press('setup.language');
    // React Native keeps the mounted <StatusBar> props on a stack; the top entry is applied.
    const stack = (StatusBar as unknown as { _propsStack: { barStyle: { value: string } }[] })._propsStack;
    expect(stack[stack.length - 1].barStyle.value).toBe('dark-content');
  });

  it('the currency sheet lists every currency from CURRENCIES with its symbol and code; Android back closes it', async () => {
    await renderFlow();
    await press('setup.currency');
    const sheet = screen.getByTestId('setup.currencySheet');
    for (const code of Object.keys(CURRENCIES)) {
      expect(screen.getByTestId(`setup.currency.${code}`)).toBeTruthy();
      expect(within(screen.getByTestId(`setup.currency.${code}`)).getByText(code)).toBeTruthy();
    }
    expect(within(screen.getByTestId('setup.currency.VND')).getByText('₫')).toBeTruthy();
    expect(within(screen.getByTestId('setup.currency.USD')).getByText('US$')).toBeTruthy();
    expect(screen.getByTestId('setup.currency.VND').props.accessibilityState).toMatchObject({ checked: true });
    await act(async () => fireEvent(sheet, 'requestClose'));
    expect(screen.queryByTestId('setup.currencySheet')).toBeNull();
  });

  it('the sheets are native page sheets that slide in and allow swipe-to-dismiss', async () => {
    await renderFlow();
    await press('setup.currency');
    let modal = screen.getByTestId('setup.currencySheet').parent;
    while (modal && modal.type !== 'Modal') modal = modal.parent;
    expect(modal?.props).toMatchObject({ visible: true, presentationStyle: 'pageSheet', animationType: 'slide', allowSwipeDismissal: true });
    expect(typeof modal?.props.onRequestClose).toBe('function');
  });

  it('picking a currency in the sheet selects it, closes the sheet and updates the card', async () => {
    await renderFlow();
    await choose('currency', 'USD');
    expect(screen.queryByTestId('setup.currencySheet')).toBeNull();
    expect(screen.getByTestId('setup.currency.glyph')).toHaveTextContent('US$');
    expect(screen.getByTestId('setup.currency.name')).toHaveTextContent('Đô la Mỹ · USD');
    await press('setup.currency');
    expect(screen.getByTestId('setup.currency.USD').props.accessibilityState).toMatchObject({ checked: true });
    expect(screen.getByTestId('setup.currency.VND').props.accessibilityState).toMatchObject({ checked: false });
  });

  it('every language and currency has a name in both locales', () => {
    for (const language of LANGUAGES) {
      for (const code of LANGUAGES) expect(translate(language, `finance.setup.languageName.${code}`)).not.toBe(`finance.setup.languageName.${code}`);
      for (const code of Object.keys(CURRENCIES)) expect(translate(language, `finance.setup.currencyName.${code}`)).not.toBe(`finance.setup.currencyName.${code}`);
    }
  });

  it('on an English device, preselects en and saves en', async () => {
    initI18n('en');
    await renderFlow();
    expect(screen.getByTestId('setup.language.glyph')).toHaveTextContent('EN');
    expect(screen.getByTestId('setup.currency.glyph')).toHaveTextContent('₫');
    expect(screen.getByTestId('setup.stepCount').props.accessibilityLabel).toBe('Step 1 of 2');
    await press('setup.language');
    expect(screen.getByTestId('setup.language.en').props.accessibilityState).toMatchObject({ checked: true });
    expect(screen.getByTestId('setup.language.vi').props.accessibilityState).toMatchObject({ checked: false });
    await press('setup.languageSheet.cancel');
    await press('setup.next');
    await press('setup.done');
    expect(completeSetup).toHaveBeenCalledWith(expect.objectContaining({ language: 'en' }));
  });

  it('switching the language and leaving without finishing writes no setting', async () => {
    const db = createTestDatabase();
    try {
      const view = await renderFlow();
      await choose('language', 'en');
      await choose('currency', 'USD');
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
    await choose('language', 'en');
    expect(currentLanguage()).toBe('en');
    expect(screen.queryByTestId('setup.languageSheet')).toBeNull();
    expect(screen.getByRole('header', { name: 'Welcome to Trabit' })).toBeTruthy();
    expect(screen.getByTestId('setup.language.glyph')).toHaveTextContent('EN');
    expect(screen.getByTestId('setup.language.name')).toHaveTextContent('English');
    expect(screen.getByTestId('setup.currency.name')).toHaveTextContent('Vietnamese dong · VND');
    // The symbol follows the UI language: US$ in Vietnamese, $ in English.
    await choose('currency', 'USD');
    expect(screen.getByTestId('setup.currency.glyph')).toHaveTextContent('$');
    await press('setup.language');
    expect(screen.getByTestId('setup.language.en').props.accessibilityState).toMatchObject({ checked: true });
    expect(completeSetup).not.toHaveBeenCalled();
  });
});

describe('setup step 2', () => {
  it('shows the numpad, amount, today chip and actions; keys are TapTargets at least 48dp', async () => {
    await renderFlow();
    await press('setup.next');
    expect(screen.getByTestId('setup.step2')).toBeTruthy();
    expect(screen.getByTestId('setup.stepCount')).toHaveTextContent('2/2');
    expect(screen.getByTestId('setup.stepCount').props.accessibilityLabel).toBe('Bước 2 trên 2');
    expect(screen.queryByText(/không bắt buộc/)).toBeNull();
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
    // The start date is plain text, not a chip: not interactive until the date picker (Story 1.6).
    const startDate = screen.getByTestId('setup.startDate');
    expect(startDate.props.onPress).toBeUndefined();
    expect(startDate).toHaveTextContent('Tính từ: Hôm nay');
    expect(StyleSheet.flatten(startDate.props.style)).toMatchObject({ fontSize: 12, color: colors.light.inkSecondary });
    expect(StyleSheet.flatten(startDate.props.style).borderWidth).toBeUndefined();
    // Accent marks only the primary action: Skip is ink.
    expect(StyleSheet.flatten(within(screen.getByTestId('setup.skip')).getByText('Bỏ qua').props.style).color).toBe(colors.light.inkPrimary);
    // Backspace is a drawn icon, not a Unicode glyph.
    expect(within(screen.getByTestId('setup.numpad.backspace')).queryByText('⌫')).toBeNull();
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
    await choose('language', 'en');
    await choose('currency', 'USD');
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
    await choose('currency', 'USD');
    await press('setup.next');
    await press('setup.back');
    expect(screen.getByTestId('setup.step1')).toBeTruthy();
    expect(screen.getByTestId('setup.currency.name')).toHaveTextContent('Đô la Mỹ · USD');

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
    await choose('currency', 'USD');
    await press('setup.next');
    expect(amount()).toBe(`0${NBSP}US$`);
  });
});

describe('setup step 2: denomination chips', () => {
  const chip = (minor: number) => `setup.denomination.${minor}`;

  it('shows the VND notes largest first, compact labels, each a labelled TapTarget', async () => {
    await renderFlow();
    await press('setup.next');
    const row = screen.getByTestId('setup.denominations');
    expect(row.props.horizontal).toBe(true);
    const ids = within(row)
      .getAllByRole('button')
      .map((node) => node.props.testID);
    expect(ids).toEqual([500000, 200000, 100000, 50000, 20000, 10000].map(chip));
    expect(screen.getByTestId(chip(500000))).toHaveTextContent('+500k');
    expect(screen.getByTestId(chip(10000))).toHaveTextContent('+10k');
    for (const id of ids) expectTapTarget(id, 'button');
    expect(screen.getByTestId(chip(500000)).props.accessibilityLabel).toBe('Thêm 500.000 đồng');
    expect(screen.getByTestId(chip(20000)).props.accessibilityLabel).toBe('Thêm 20.000 đồng');
  });

  it('VND: chips add to the amount, and the numpad keeps editing the total', async () => {
    await renderFlow();
    await press('setup.next');
    await press(chip(500000));
    await press(chip(200000));
    await press(chip(200000));
    await press(chip(50000));
    expect(amount()).toBe(`950.000${NBSP}₫`);
    expect(screen.getByTestId('setup.amount').props.accessibilityLabel).toBe('950.000 đồng');
    await pressKeys('backspace');
    expect(amount()).toBe(`95.000${NBSP}₫`);
    await press(chip(10000));
    expect(amount()).toBe(`105.000${NBSP}₫`);
    await press('setup.done');
    expect(completeSetup).toHaveBeenCalledWith(expect.objectContaining({ currency: 'VND', cashOpeningBalance: 105000 }));
  });

  it('USD in English: $ notes add whole dollars and keep a typed fraction', async () => {
    await renderFlow();
    await choose('language', 'en');
    await choose('currency', 'USD');
    await press('setup.next');
    const ids = within(screen.getByTestId('setup.denominations'))
      .getAllByRole('button')
      .map((node) => node.props.testID);
    expect(ids).toEqual([10000, 5000, 2000, 1000, 500, 100].map(chip));
    expect(screen.getByTestId(chip(10000))).toHaveTextContent('+100');
    expect(screen.getByTestId(chip(100))).toHaveTextContent('+1');
    expect(screen.getByTestId(chip(2000)).props.accessibilityLabel).toBe('Add 20.00 US dollars');
    await press(chip(10000));
    await press(chip(2000));
    expect(amount()).toBe('$120');
    await pressKeys('decimal', '5');
    await press(chip(500));
    expect(amount()).toBe('$125.50');
    await press('setup.done');
    expect(completeSetup).toHaveBeenCalledWith(expect.objectContaining({ currency: 'USD', cashOpeningBalance: 12550 }));
  });

  it('ignores a chip that would pass the 12-digit cap', async () => {
    await renderFlow();
    await press('setup.next');
    await pressKeys('9', '9', '9', '9', '9', '9', '9', '9', '000', '0');
    expect(amount()).toBe(`999.999.990.000${NBSP}₫`);
    await press(chip(500000));
    await press(chip(10000));
    expect(amount()).toBe(`999.999.990.000${NBSP}₫`);
    await press('setup.done');
    expect(completeSetup).toHaveBeenCalledWith(expect.objectContaining({ cashOpeningBalance: 999999990000 }));
  });

  // The OS answer is read once, when step 2 mounts.
  const reduceMotion = (value: boolean) => jest.mocked(AccessibilityInfo.isReduceMotionEnabled).mockResolvedValueOnce(value);

  it('ticks the amount when a chip makes it grow, but not at the cap', async () => {
    reduceMotion(false);
    const timing = jest.spyOn(Animated, 'timing');
    try {
      await renderFlow();
      await press('setup.next');
      await pressKeys('9', '9', '9', '9', '9', '9', '9', '9', '000', '0');
      await press(chip(500000));
      expect(timing).not.toHaveBeenCalled();
      await act(async () => fireEvent(screen.getByTestId('setup.numpad.backspace'), 'longPress'));
      await press(chip(100000));
      expect(amount()).toBe(`100.000${NBSP}₫`);
      expect(timing).toHaveBeenCalledTimes(1);
      expect(timing.mock.calls[0][1]).toMatchObject({ toValue: 1, useNativeDriver: true });
    } finally {
      timing.mockRestore();
    }
  });

  it('with Reduce Motion on, chips add without any animation', async () => {
    reduceMotion(true);
    const timing = jest.spyOn(Animated, 'timing');
    try {
      await renderFlow();
      await press('setup.next');
      await press(chip(100000));
      expect(amount()).toBe(`100.000${NBSP}₫`);
      expect(timing).not.toHaveBeenCalled();
    } finally {
      timing.mockRestore();
    }
  });

  it('drops the "optional" wording in both languages; Skip says it', async () => {
    await renderFlow();
    await press('setup.next');
    expect(screen.queryByText(/không bắt buộc/i)).toBeNull();
    expect(screen.getByTestId('setup.skip')).toHaveTextContent('Bỏ qua');
    await press('setup.back');
    await choose('language', 'en');
    await press('setup.next');
    expect(screen.queryByText(/optional/i)).toBeNull();
    expect(screen.getByTestId('setup.skip')).toHaveTextContent('Skip');
  });
});
