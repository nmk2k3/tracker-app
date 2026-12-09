// First-launch screens (UX-DR26, UX-DR33, surface brief revision 2): every control is a
// TapTarget with a role, label and `setup.*` testID; numpad keys are at least 48dp;
// nothing persists before completeSetup, which is mocked here (its own integration
// tests cover the database).
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { AccessibilityInfo, Animated, BackHandler, StyleSheet } from 'react-native';

// eslint-disable-next-line import/no-restricted-paths -- test-only: proves nothing reaches the database
import { setDatabase } from '../../../../platform/db/database';
// eslint-disable-next-line import/no-restricted-paths -- test-only: proves nothing reaches the database
import { createTestDatabase } from '../../../../platform/db/node';
import { CURRENCIES, configureFormat, NBSP } from '../../../../platform/format';
import { currentLanguage, initI18n, LANGUAGES, translate } from '../../../../platform/i18n';
import { colors } from '../../../../ui/theme';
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
const choose = (kind: 'language' | 'currency', value: string) => press(`setup.${kind}.${value}`);
const amount = () => screen.getByTestId('setup.amount').props.children;
const flat = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID).props.style);
// Every component asks the OS once; this answers all of them.
const reduceMotion = (value: boolean) => jest.mocked(AccessibilityInfo.isReduceMotionEnabled).mockResolvedValue(value);
type HostNode = { type: string; props: Record<string, unknown>; children: (HostNode | string)[] };
function hostNodes(node: HostNode | string): HostNode[] {
  return typeof node === 'string' ? [] : [node, ...node.children.flatMap(hostNodes)];
}
// The sketches are decorative (hidden from assistive tech), so walk the host tree directly.
const dashedPaths = () =>
  hostNodes(screen.root as unknown as HostNode).filter(
    (node) => node.type === 'RNSVGPath' && node.props.strokeDasharray !== undefined,
  );
const hidden = { includeHiddenElements: true } as const;

beforeEach(() => {
  initI18n('vi');
  reduceMotion(false);
});
afterEach(() => {
  configureFormat({ currency: 'VND' });
  jest.clearAllMocks();
  jest.restoreAllMocks();
});

// Lets the first frames be presented (requestAnimationFrame is a timeout in Jest), which
// is when the sketches start drawing in.
const presentFrames = () => act(() => new Promise((resolve) => setTimeout(resolve, 20)));

async function renderFlow(onDone = jest.fn()) {
  const view = await render(<SetupFlow onDone={onDone} />);
  await presentFrames();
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
  it('opens with progress dots, a friendly title, the device language ticked and VND picked', async () => {
    await renderFlow();
    expect(screen.getByTestId('setup.step1')).toBeTruthy();
    expect(screen.getByTestId('setup.stepCount').props.accessibilityLabel).toBe('Bước 1 trên 2');
    expect(screen.getByTestId('setup.stepCount.current')).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Chào bạn, bắt đầu thôi' })).toBeTruthy();
    expect(screen.getByText('Dùng cho mọi ví. Dữ liệu chỉ lưu trên điện thoại này.')).toBeTruthy();
    expect(screen.getByTestId('setup.language.vi').props.accessibilityState).toMatchObject({ checked: true });
    expect(screen.getByTestId('setup.language.en').props.accessibilityState).toMatchObject({ checked: false });
    expect(screen.getByTestId('setup.currency.VND').props.accessibilityState).toMatchObject({ checked: true });
    expect(screen.getByTestId('setup.currency.USD').props.accessibilityState).toMatchObject({ checked: false });
    // The old value cards and their sheets are gone; two languages need no "more" tile.
    expect(screen.queryByTestId('setup.language.glyph')).toBeNull();
    expect(screen.queryByTestId('setup.language.more')).toBeNull();
    expect(screen.queryByTestId('setup.languageSheet')).toBeNull();
  });

  it('draws one landmark tile per language, with the endonym under the sketch', async () => {
    await renderFlow();
    expect(screen.getByTestId('setup.language.grid').props.accessibilityRole).toBe('radiogroup');
    for (const code of LANGUAGES) {
      expect(screen.getByTestId(`setup.language.${code}.sketch`, hidden)).toBeTruthy();
      expect(screen.getByTestId(`setup.language.${code}.name`)).toHaveTextContent(
        translate('vi', `finance.setup.languageName.${code}`),
      );
      expect(flat(`setup.language.${code}`).minHeight).toBe(140);
      // Up to two lines, never shrunk.
      const name = screen.getByTestId(`setup.language.${code}.name`);
      expect(name.props.numberOfLines).toBe(2);
      expect(name.props.adjustsFontSizeToFit).toBeFalsy();
    }
    expect(screen.getByTestId('setup.language.vi').props.accessibilityLabel).toBe('Tiếng Việt');
    expect(screen.getByTestId('setup.language.en').props.accessibilityLabel).toBe('English');
  });

  it('the selected tile wears the accent ring and the check badge; the other a hairline', async () => {
    await renderFlow();
    expect(flat('setup.language.vi')).toMatchObject({ borderWidth: 2, borderColor: colors.light.accent });
    expect(flat('setup.language.en')).toMatchObject({ borderWidth: 2, borderColor: colors.light.borderHairline });
    expect(screen.getByTestId('setup.language.vi.check')).toBeTruthy();
    expect(screen.queryByTestId('setup.language.en.check')).toBeNull();
  });

  it('every control is a labelled TapTarget with a setup.* testID', async () => {
    await renderFlow();
    for (const code of LANGUAGES) expectTapTarget(`setup.language.${code}`, 'radio');
    for (const code of Object.keys(CURRENCIES)) expectTapTarget(`setup.currency.${code}`, 'radio');
    expect(screen.getByTestId('setup.currency.USD').props.accessibilityLabel).toBe('Đô la Mỹ, USD');
    expect(screen.getByTestId('setup.currency.VND').props.accessibilityLabel).toBe('Việt Nam đồng, VND');
    expectTapTarget('setup.next', 'button');
  });

  it('currency chips: a round flag and the code; the selected chip is filled ink with paper text', async () => {
    await renderFlow();
    expect(screen.getByTestId('setup.currencies').props.accessibilityRole).toBe('radiogroup');
    for (const code of Object.keys(CURRENCIES)) {
      expect(screen.getByTestId(`setup.currency.${code}.flag`, hidden)).toBeTruthy();
      expect(within(screen.getByTestId(`setup.currency.${code}`)).getByText(code)).toBeTruthy();
    }
    expect(flat('setup.currency.VND.chip')).toMatchObject({
      height: 40,
      borderRadius: 9999,
      backgroundColor: colors.light.inkPrimary,
    });
    expect(
      StyleSheet.flatten(within(screen.getByTestId('setup.currency.VND')).getByText('VND').props.style).color,
    ).toBe(colors.light.surfaceBase);
    expect(flat('setup.currency.USD.chip')).toMatchObject({
      backgroundColor: colors.light.surfaceRaised,
      borderColor: colors.light.borderHairline,
    });
    await choose('currency', 'USD');
    expect(screen.getByTestId('setup.currency.USD').props.accessibilityState).toMatchObject({ checked: true });
    expect(screen.getByTestId('setup.currency.VND').props.accessibilityState).toMatchObject({ checked: false });
    expect(flat('setup.currency.USD.chip').backgroundColor).toBe(colors.light.inkPrimary);
  });

  it('Next is a compact accent pill at the bottom right, not a full-width slab', async () => {
    await renderFlow();
    const next = flat('setup.next');
    expect(next).toMatchObject({ height: 48, borderRadius: 9999, backgroundColor: colors.light.accent });
    expect(next.alignSelf).toBeUndefined();
    expect(StyleSheet.flatten(screen.getByTestId('setup.next').parent?.props.style)).toMatchObject({
      justifyContent: 'flex-end',
    });
    expect(screen.getByTestId('setup.next')).toHaveTextContent('Tiếp');
  });

  it('holds the draw-in until step 1 has been on screen for a frame: the first frame has no ink', async () => {
    const timing = jest.spyOn(Animated, 'timing');
    // Frames under the test's control, so none can pass during the first render.
    const frames: (() => void)[] = [];
    jest.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((callback) => {
      frames.push(() => callback(0));
      return frames.length;
    });
    const present = () => act(async () => frames.splice(0).forEach((frame) => frame()));
    await render(<SetupFlow onDone={jest.fn()} />);
    // First commit: the heading is there, every stroke is dashed and fully offset (no ink), nothing runs yet.
    expect(screen.getByRole('header', { name: 'Chào bạn, bắt đầu thôi' })).toBeTruthy();
    const paths = dashedPaths();
    expect(paths.length).toBeGreaterThan(0);
    for (const path of paths) {
      const [dash] = path.props.strokeDasharray as number[];
      expect(path.props.strokeDashoffset).toBe(dash);
    }
    expect(timing).not.toHaveBeenCalled();
    await present();
    // The frame showing the screen has been drawn: still no ink, nothing started.
    expect(timing).not.toHaveBeenCalled();
    await present();
    expect(timing).toHaveBeenCalledTimes(2);
  });

  it('the whole grid draws in on ONE timeline: no per-tile delays, 60ms apart, within ~800ms', async () => {
    const timing = jest.spyOn(Animated, 'timing');
    const delay = jest.spyOn(Animated, 'delay');
    await renderFlow();
    expect(delay).not.toHaveBeenCalled();
    // One ink value (JS driver) and one wash value (native driver) for every tile.
    const total = (LANGUAGES.length - 1) * 60 + 550;
    expect(timing.mock.calls.map(([, config]) => [config.duration, config.useNativeDriver])).toEqual([
      [total, false],
      [total, true],
    ]);
    expect(total).toBeLessThanOrEqual(800);
    expect(dashedPaths().length).toBeGreaterThan(0);
  });

  it('starts the title and choices at the top, under the dots; Next stays docked at the bottom; scrollable', async () => {
    await renderFlow();
    expect(screen.queryByTestId('setup.step1.spacer')).toBeNull();
    const scroll = screen.getByTestId('setup.step1.scroll');
    const choices = screen.getByTestId('setup.step1.choices');
    // The choices block is the scroll content's first and only child: nothing pushes it down.
    expect(choices.parent?.children).toEqual([choices]);
    expect(scroll.props.contentContainerStyle).toBeDefined();
    const title = screen.getByRole('header', { name: 'Chào bạn, bắt đầu thôi' });
    expect(choices.children[0]).toBe(title);
    expect(title.props).toMatchObject({ textBreakStrategy: 'balanced', lineBreakStrategyIOS: 'standard' });
    // More space above the heading than below it.
    const { marginTop, marginBottom } = StyleSheet.flatten(title.props.style);
    expect(marginTop).toBeGreaterThan(marginBottom);
    // Next is outside the scroll view, docked below it.
    const step = screen.getByTestId('setup.step1');
    const docked = screen.getByTestId('setup.next').parent;
    expect(docked?.parent).toBe(step);
    expect(step.children.indexOf(docked as never)).toBeGreaterThan(step.children.indexOf(scroll as never));
  });

  it('a language pick re-renders without remounting: the badge pops and no sketch replays its draw-in', async () => {
    await renderFlow();
    const sketch = screen.getByTestId('setup.language.vi.sketch', hidden);
    const timing = jest.spyOn(Animated, 'timing');
    const spring = jest.spyOn(Animated, 'spring');
    await choose('language', 'en');
    expect(currentLanguage()).toBe('en');
    expect(screen.getByTestId('setup.language.vi.sketch', hidden)).toBe(sketch);
    expect(timing).not.toHaveBeenCalled();
    expect(spring).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('setup.language.en.check')).toBeTruthy();
  });

  it('with Reduce Motion on, the sketches show finished and nothing animates', async () => {
    reduceMotion(true);
    const timing = jest.spyOn(Animated, 'timing');
    const spring = jest.spyOn(Animated, 'spring');
    await renderFlow();
    expect(dashedPaths()).toHaveLength(0);
    for (const code of LANGUAGES)
      expect(
        StyleSheet.flatten(screen.getByTestId(`setup.language.${code}.sketch.wash`, hidden).props.style).opacity,
      ).toBe(1);
    await choose('language', 'en');
    expect(screen.getByTestId('setup.language.en.check')).toBeTruthy();
    expect(timing).not.toHaveBeenCalled();
    expect(spring).not.toHaveBeenCalled();
  });

  it('picking a tile pops its check badge with a spring', async () => {
    await renderFlow();
    const spring = jest.spyOn(Animated, 'spring');
    await choose('language', 'en');
    expect(screen.queryByTestId('setup.language.vi.check')).toBeNull();
    expect(screen.getByTestId('setup.language.en.check')).toBeTruthy();
    expect(spring).toHaveBeenCalledTimes(1);
    expect(spring.mock.calls[0][1]).toMatchObject({ toValue: 1, useNativeDriver: true });
  });

  it('every language and currency has a name in both locales', () => {
    for (const language of LANGUAGES) {
      for (const code of LANGUAGES)
        expect(translate(language, `finance.setup.languageName.${code}`)).not.toBe(
          `finance.setup.languageName.${code}`,
        );
      for (const code of Object.keys(CURRENCIES))
        expect(translate(language, `finance.setup.currencyName.${code}`)).not.toBe(
          `finance.setup.currencyName.${code}`,
        );
    }
  });

  it('on an English device, preselects en and saves en', async () => {
    initI18n('en');
    await renderFlow();
    expect(screen.getByTestId('setup.language.en').props.accessibilityState).toMatchObject({ checked: true });
    expect(screen.getByTestId('setup.language.vi').props.accessibilityState).toMatchObject({ checked: false });
    expect(screen.getByTestId('setup.stepCount').props.accessibilityLabel).toBe('Step 1 of 2');
    expect(screen.getByRole('header', { name: "Hi there, let's begin" })).toBeTruthy();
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
    expect(screen.getByRole('header', { name: "Hi there, let's begin" })).toBeTruthy();
    expect(screen.getByTestId('setup.language.en').props.accessibilityState).toMatchObject({ checked: true });
    expect(screen.getByTestId('setup.currency.USD').props.accessibilityLabel).toBe('US dollar, USD');
    expect(completeSetup).not.toHaveBeenCalled();
  });
});

describe('setup step 2', () => {
  it('shows the amount with its flag chip, the start text, the bare numpad, Skip top right and the round check', async () => {
    await renderFlow();
    await press('setup.next');
    expect(screen.getByTestId('setup.step2')).toBeTruthy();
    expect(screen.getByTestId('setup.stepCount').props.accessibilityLabel).toBe('Bước 2 trên 2');
    expect(screen.queryByText(/không bắt buộc/)).toBeNull();
    expect(screen.getByRole('header', { name: 'Trong ví đang có bao nhiêu tiền mặt?' })).toBeTruthy();
    expect(amount()).toBe(`0${NBSP}₫`);
    const amountStyle = flat('setup.amount');
    expect(amountStyle).toMatchObject({ fontSize: 34, fontVariant: ['tabular-nums'], textAlign: 'center' });
    expect(screen.getByTestId('setup.amount').props).toMatchObject({ numberOfLines: 1, adjustsFontSizeToFit: true });
    // Nothing hangs off the figure's line: the figure, its rule, then the currency line, in that order on one axis.
    const block = screen.getByTestId('setup.amount').parent;
    const order = (block?.children as { props: { testID?: string } }[]).map((child) => child.props.testID);
    expect(order).toEqual(['setup.amount', 'setup.amountRule', 'setup.amountCurrency']);
    expect(flat('setup.amountRule')).toMatchObject({ height: 1, backgroundColor: colors.light.borderHairline });
    const currencyLine = flat('setup.amountCurrency');
    expect(currencyLine).toMatchObject({ flexDirection: 'row', justifyContent: 'center' });
    expect(currencyLine.position).toBeUndefined();
    expect(screen.getByTestId('setup.amountCurrency.flag', hidden)).toBeTruthy();
    expect(screen.getByTestId('setup.amountCurrency')).toHaveTextContent('VND · Tính từ hôm nay');
    // The text can shrink and wrap, so the line stays inside the margin at large font sizes.
    expect(flat('setup.startDate')).toMatchObject({ flexShrink: 1, textAlign: 'center' });
    expect(screen.getByTestId('setup.startDate').props.numberOfLines).toBeUndefined();
    for (const key of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '000', 'backspace']) {
      const style = expectTapTarget(`setup.numpad.${key}`, 'button');
      expect(style.height).toBeGreaterThanOrEqual(48);
      // Borderless: digits only, no key fills.
      expect(style.backgroundColor).toBeUndefined();
    }
    expect(screen.queryByTestId('setup.numpad.decimal')).toBeNull();
    expectTapTarget('setup.done', 'button');
    expectTapTarget('setup.skip', 'button');
    expectTapTarget('setup.back', 'button');
    const startDate = screen.getByTestId('setup.startDate');
    expect(startDate.props.onPress).toBeUndefined();
    expect(startDate).toHaveTextContent('VND · Tính từ hôm nay');
    expect(StyleSheet.flatten(startDate.props.style)).toMatchObject({ fontSize: 12, color: colors.light.inkSecondary });
    // Backspace is a drawn icon, not a Unicode glyph.
    expect(within(screen.getByTestId('setup.numpad.backspace')).queryByText('⌫')).toBeNull();
  });

  it('Skip is a small ink text button in the top bar trailing slot; back is an icon on the leading side', async () => {
    await renderFlow();
    await press('setup.next');
    const trailing = screen.getByTestId('setup.topBar.trailing');
    expect(within(trailing).getByTestId('setup.skip')).toBeTruthy();
    expect(StyleSheet.flatten(trailing.props.style)).toMatchObject({ alignItems: 'flex-end' });
    expect(StyleSheet.flatten(within(screen.getByTestId('setup.skip')).getByText('Bỏ qua').props.style)).toMatchObject({
      color: colors.light.inkPrimary,
      fontSize: 14,
    });
    // Flush right, mirroring the back icon: the 48dp target keeps its size, its text sits on
    // the trailing edge, and bar inset 4 + trailing padding 12 put it on the 16dp margin.
    const skip = flat('setup.skip');
    expect(skip).toMatchObject({ alignItems: 'flex-end', paddingRight: 12, minHeight: 48 });
    expect(
      StyleSheet.flatten(screen.getByTestId('setup.topBar').props.style).paddingHorizontal + skip.paddingRight,
    ).toBe(16);
    // Equal-flex slots either side keep the dots centred on the screen.
    const [leading, , trailingSlot] = screen.getByTestId('setup.topBar').children as unknown as {
      props: { style: object };
    }[];
    expect(StyleSheet.flatten(leading.props.style)).toMatchObject({ flex: 1 });
    expect(StyleSheet.flatten(trailingSlot.props.style)).toMatchObject({ flex: 1 });
    expect(screen.getByTestId('setup.back').props.accessibilityLabel).toBe('Quay lại');
    expect(within(screen.getByTestId('setup.back')).queryByText('Quay lại')).toBeNull();
    expect(within(screen.getByTestId('setup.footer')).queryByTestId('setup.skip')).toBeNull();
  });

  it('Done is a 56dp round accent check labelled "Xong", centred under the numpad third column', async () => {
    await renderFlow();
    await press('setup.next');
    const done = flat('setup.done');
    expect(done).toMatchObject({ width: 56, height: 56, borderRadius: 9999, backgroundColor: colors.light.accent });
    expect(screen.getByTestId('setup.done').props.accessibilityLabel).toBe('Xong');
    const column = screen.getByTestId('setup.footer.thirdColumn');
    expect(screen.getByTestId('setup.done').parent).toBe(column);
    expect(StyleSheet.flatten(column.props.style)).toMatchObject({ flex: 1, alignItems: 'center' });
    // Footer columns 2 : 1 match the bare numpad's three equal, gapless columns.
    const [errorColumn] = screen.getByTestId('setup.footer').children as unknown as { props: { style: object } }[];
    expect(StyleSheet.flatten(errorColumn.props.style)).toMatchObject({ flex: 2 });
    expect(screen.getByTestId('setup.numpad').parent).toBe(screen.getByTestId('setup.footer').parent);
    expect(flat('setup.numpad.3')).toMatchObject({ flex: 1 });
    expect(StyleSheet.flatten(screen.getByTestId('setup.numpad.3').parent?.props.style).gap).toBe(0);
  });

  it('has no denomination suggestions', async () => {
    await renderFlow();
    await press('setup.next');
    expect(screen.queryByTestId('setup.denominations')).toBeNull();
    expect(screen.queryByText(/^\+/)).toBeNull();
    expect(screen.queryByText(/500k/)).toBeNull();
  });

  it('Done saves the typed VND amount, starting today, then calls onDone', async () => {
    const onDone = await renderFlow();
    await press('setup.next');
    await pressKeys('1', '5', '0', '0', '000');
    expect(amount()).toBe(`1.500.000${NBSP}₫`);
    expect(screen.getByTestId('setup.amount').props.accessibilityLabel).toBe('1.500.000 đồng');
    await press('setup.done');
    expect(completeSetup).toHaveBeenCalledWith({
      language: 'vi',
      currency: 'VND',
      cashOpeningBalance: 1500000,
      cashStartDate: '2026-12-03',
    });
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
    expect(screen.getByTestId('setup.startDate')).toHaveTextContent('USD · Counting from today');
    expect(screen.getByTestId('setup.skip')).toHaveTextContent('Skip');
    await pressKeys('1', '2', 'decimal', '5', '0', '9');
    expect(amount()).toBe('$12.50');
    await press('setup.done');
    expect(completeSetup).toHaveBeenCalledWith({
      language: 'en',
      currency: 'USD',
      cashOpeningBalance: 1250,
      cashStartDate: '2026-12-03',
    });
  });

  it('backspace removes a digit and long-press clears', async () => {
    await renderFlow();
    await press('setup.next');
    await pressKeys('1', '2', '3', 'backspace');
    expect(amount()).toBe(`12${NBSP}₫`);
    await act(async () => fireEvent(screen.getByTestId('setup.numpad.backspace'), 'longPress'));
    expect(amount()).toBe(`0${NBSP}₫`);
  });

  it('a failed save keeps the input, shows the error beside the check and allows a retry', async () => {
    completeSetup.mockReturnValueOnce({ ok: false, code: 'finance.setupFailed' });
    const onDone = await renderFlow();
    await press('setup.next');
    await pressKeys('5', '000');
    await press('setup.done');
    expect(onDone).not.toHaveBeenCalled();
    expect(within(screen.getByTestId('setup.footer')).getByTestId('setup.error')).toHaveTextContent(
      'Chưa lưu được. Thử lại.',
    );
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
    expect(flat('setup.done').backgroundColor).toBe(colors.light.surfaceSunken);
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

  it('back (on screen or the Android back button) returns to step 1 with the choices kept and no replayed draw-in', async () => {
    await renderFlow();
    await choose('currency', 'USD');
    await press('setup.next');
    const timing = jest.spyOn(Animated, 'timing');
    await press('setup.back');
    expect(screen.getByTestId('setup.step1')).toBeTruthy();
    expect(screen.getByTestId('setup.currency.USD').props.accessibilityState).toMatchObject({ checked: true });
    expect(dashedPaths()).toHaveLength(0);
    expect(timing).not.toHaveBeenCalled();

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
