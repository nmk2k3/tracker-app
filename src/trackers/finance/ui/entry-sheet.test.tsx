// The entry sheet on the real migrations (CAP-1; UX-DR8, DR9, DR13–15, DR33): the three-tap
// path writes one entry, the chips are ordered and toggle, Save is disabled until there is
// an amount, a failed write keeps the input, and every control is a ≥ 48dp tap target.
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { AccessibilityInfo, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

// eslint-disable-next-line import/no-restricted-paths -- test-only: pins today
import { setClock } from '../../../core/domain/calendar';
// eslint-disable-next-line import/no-restricted-paths -- test-only: a real database under the sheet
import { setDatabase } from '../../../platform/db/database';
// eslint-disable-next-line import/no-restricted-paths -- test-only: a real database under the sheet
import { createTestDatabase, type NodeDatabase } from '../../../platform/db/node';
import { configureFormat, NBSP } from '../../../platform/format';
import { initI18n } from '../../../platform/i18n';
import { colors } from '../../../ui/theme';
import { completeSetup } from '../app/complete-setup';
import { seedFinance } from '../app/ensure-seeded';
import { EntrySheet } from './entry-sheet';
import { KEY_HEIGHT } from './numpad';

jest.mock('expo-sqlite', () => jest.requireActual('../../../platform/db/expo-sqlite-mock'));
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'vi-VN' }] }));
jest.mock('../../../ui/haptics', () => ({ lightImpact: jest.fn() }));
jest.mock('../../../ui/toast', () => ({ showToast: jest.fn() }));
jest.mock('../app/log-entry', () => {
  const actual = jest.requireActual('../app/log-entry');
  return { ...actual, logEntry: jest.fn(actual.logEntry) };
});
const { lightImpact } = jest.requireMock('../../../ui/haptics') as { lightImpact: jest.Mock };
const { showToast } = jest.requireMock('../../../ui/toast') as { showToast: jest.Mock };
const { logEntry } = jest.requireMock('../app/log-entry') as { logEntry: jest.Mock };

const METRICS = { frame: { x: 0, y: 0, width: 360, height: 760 }, insets: { top: 24, left: 0, right: 0, bottom: 20 } };
const TODAY = '2026-12-06';

let db: NodeDatabase;
const rows = (table: string) => db.$client.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all() as Record<string, unknown>[];
const categoryId = (key: string) => (db.$client.prepare('SELECT id FROM fin_category WHERE key = ?').get(key) as { id: string }).id;
const press = (testID: string) => act(async () => fireEvent.press(screen.getByTestId(testID)));
const pressKeys = async (...keys: string[]) => {
  for (const key of keys) await press(`entry.numpad.${key}`);
};
const amount = () => screen.getByTestId('entry.amount').props.children;
const flat = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID).props.style);
const saveDisabled = () => screen.getByTestId('entry.save').props.accessibilityState.disabled;

async function renderSheet(onSaved = jest.fn()) {
  await render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <EntrySheet onSaved={onSaved} />
    </SafeAreaProvider>,
  );
  // Let the live queries land and the two animation frames behind the amount's focus
  // (useAfterFirstFrame) fire inside act, so they never overlap a later key press's act.
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
  return onSaved;
}

beforeEach(() => {
  initI18n('vi');
  db = createTestDatabase();
  setClock(() => new Date(2026, 11, 6, 19, 30));
  seedFinance();
  const setup = completeSetup({ language: 'vi', currency: 'VND', cashOpeningBalance: 0, cashStartDate: '2026-12-01' });
  if (!setup.ok) throw new Error(setup.code);
});

afterEach(() => {
  setClock(null);
  configureFormat({ currency: 'VND' });
  db.$client.close();
  setDatabase(null);
  jest.clearAllMocks();
  jest.restoreAllMocks();
  logEntry.mockImplementation(jest.requireActual('../app/log-entry').logEntry);
});

describe('entry sheet', () => {
  it('opens on the amount, with screen-reader focus there, Save disabled and the chips in order', async () => {
    const focus = jest.spyOn(AccessibilityInfo, 'sendAccessibilityEvent');
    await renderSheet();
    // After the sheet's first frame has been presented.
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(amount()).toBe(`0${NBSP}₫`);
    expect(screen.getByTestId('entry.amount').props.accessibilityLabel).toBe('Số tiền, 0 đồng');
    expect(focus).toHaveBeenCalledTimes(1);
    expect(focus).toHaveBeenCalledWith(expect.anything(), 'focus');
    expect(saveDisabled()).toBe(true);
    expect(screen.getByTestId('entry.save')).toHaveTextContent('Lưu');

    const order = screen.getAllByTestId(/^entry\.category\.[a-z]+$/).map((node) => node.props.testID);
    expect(order).toEqual([
      'entry.category.food',
      'entry.category.transport',
      'entry.category.shopping',
      'entry.category.bills',
      'entry.category.entertainment',
      'entry.category.salary',
      'entry.category.other',
    ]);
    expect(screen.getByTestId('entry.category.food').props.accessibilityLabel).toBe('Ăn uống');
    expect(screen.getByTestId('entry.category.other').props.accessibilityLabel).toBe('Khác');
  });

  it('three taps: 25000, Ăn uống, Lưu writes one expense dated today, with haptics, the toast and close', async () => {
    const onSaved = await renderSheet();
    await pressKeys('2', '5', '000');
    expect(amount()).toBe(`25.000${NBSP}₫`);
    expect(screen.getByTestId('entry.amount').props.accessibilityLabel).toBe('Số tiền, 25.000 đồng');
    expect(saveDisabled()).toBe(false);

    await press('entry.category.food');
    expect(screen.getByTestId('entry.category.food').props.accessibilityState).toMatchObject({ checked: true });
    expect(lightImpact).toHaveBeenCalledTimes(1);

    await press('entry.save');
    expect(rows('entry')).toEqual([
      expect.objectContaining({ value: 25000, kind: 'expense', occurred_on: TODAY, subject_key: categoryId('food'), deleted_at: null }),
    ]);
    expect(rows('fin_entry')).toEqual([expect.objectContaining({ category_id: categoryId('food') })]);
    expect(lightImpact).toHaveBeenCalledTimes(2);
    expect(showToast).toHaveBeenCalledWith('Đã lưu');
    expect(onSaved).toHaveBeenCalledTimes(1);
  });

  it('tapping the selected chip again clears it, and the entry is filed under Khác', async () => {
    await renderSheet();
    await pressKeys('3', '0', '000');
    await press('entry.category.transport');
    await press('entry.category.transport');
    expect(screen.getByTestId('entry.category.transport').props.accessibilityState).toMatchObject({ checked: false });
    // The tick is for picking, not clearing.
    expect(lightImpact).toHaveBeenCalledTimes(1);
    await press('entry.save');
    expect(logEntry).toHaveBeenCalledWith(expect.objectContaining({ amount: 30000, categoryId: null }));
    expect(rows('entry')).toEqual([expect.objectContaining({ value: 30000, kind: 'expense', subject_key: categoryId('other') })]);
  });

  it('selecting another chip moves the selection; an income chip carries "+" and says so', async () => {
    await renderSheet();
    await press('entry.category.food');
    await press('entry.category.salary');
    expect(screen.getByTestId('entry.category.food').props.accessibilityState).toMatchObject({ checked: false });
    expect(screen.getByTestId('entry.category.salary').props.accessibilityState).toMatchObject({ checked: true });
    expect(screen.getByTestId('entry.category.salary').props.accessibilityLabel).toBe('Lương / Thu nhập, khoản thu');
    expect(within(screen.getByTestId('entry.category.salary')).getByText(`+${NBSP}Lương / Thu nhập`)).toBeTruthy();
    await pressKeys('5', '000', '000');
    await press('entry.save');
    expect(rows('entry')).toEqual([expect.objectContaining({ value: 5_000_000, kind: 'income' })]);
  });

  it('the selected chip is accent with on-accent text; the others raised with a hairline', async () => {
    await renderSheet();
    await press('entry.category.food');
    expect(flat('entry.category.food.chip')).toMatchObject({ minHeight: 40, borderRadius: 9999, backgroundColor: colors.light.accent });
    expect(flat('entry.category.bills.chip')).toMatchObject({ backgroundColor: colors.light.surfaceRaised, borderColor: colors.light.borderHairline });
    expect(StyleSheet.flatten(within(screen.getByTestId('entry.category.food')).getByText('Ăn uống').props.style).color).toBe(colors.light.onAccent);
  });

  it('on a 360dp phone the chips sit in two sideways-scrolling rows, dealt by rank', async () => {
    jest.spyOn(require('react-native'), 'useWindowDimensions').mockReturnValue({ width: 360, height: 760, scale: 3, fontScale: 1 });
    await renderSheet();
    const scroller = screen.getByTestId('entry.categories');
    expect(scroller.props.horizontal).toBe(true);
    const row1 = within(screen.getByTestId('entry.categories.row1')).getAllByTestId(/^entry\.category\.[a-z]+$/);
    const row2 = within(screen.getByTestId('entry.categories.row2')).getAllByTestId(/^entry\.category\.[a-z]+$/);
    // Ranks 1, 3, 5, 7 on row 1 and 2, 4, 6 on row 2, so the most used are on screen first.
    expect(row1.map((n) => n.props.testID)).toEqual(['entry.category.food', 'entry.category.shopping', 'entry.category.entertainment', 'entry.category.other']);
    expect(row2.map((n) => n.props.testID)).toEqual(['entry.category.transport', 'entry.category.bills', 'entry.category.salary']);
  });

  it('on a wider phone the chips wrap in rank order, with no sideways scroll', async () => {
    jest.spyOn(require('react-native'), 'useWindowDimensions').mockReturnValue({ width: 411, height: 914, scale: 2.625, fontScale: 1 });
    await renderSheet();
    const grid = screen.getByTestId('entry.categories');
    expect(grid.props.horizontal).toBeUndefined();
    expect(flat('entry.categories')).toMatchObject({ flexDirection: 'row', flexWrap: 'wrap' });
    expect(screen.queryByTestId('entry.categories.row1')).toBeNull();
    expect(screen.getAllByTestId(/^entry\.category\.[a-z]+$/).map((n) => n.props.testID)).toEqual([
      'entry.category.food',
      'entry.category.transport',
      'entry.category.shopping',
      'entry.category.bills',
      'entry.category.entertainment',
      'entry.category.salary',
      'entry.category.other',
    ]);
  });

  it('has no drawn handle on iOS, where the native grabber shows', async () => {
    await renderSheet();
    expect(screen.queryByTestId('entry.handle', { includeHiddenElements: true })).toBeNull();
  });

  it('draws its own decorative handle on Android, whose form sheet has no grabber', async () => {
    jest.replaceProperty(require('react-native').Platform, 'OS', 'android');
    await renderSheet();
    // Hidden from assistive tech, so it is found only among hidden elements.
    const handle = screen.getByTestId('entry.handle', { includeHiddenElements: true });
    expect(StyleSheet.flatten(handle.props.style)).toMatchObject({ width: 32, height: 4, backgroundColor: colors.light.borderHairline });
    expect(handle.props.importantForAccessibility).toBe('no-hide-descendants');
  });

  it('every control is a labelled tap target of at least 48dp; numpad keys are 56dp', async () => {
    await renderSheet();
    const ids = [
      ...['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', 'backspace'].map((key) => `entry.numpad.${key}`),
      'entry.category.food',
      'entry.category.salary',
      'entry.save',
    ];
    for (const id of ids) {
      const node = screen.getByTestId(id);
      expect(node.props.accessibilityLabel.length).toBeGreaterThan(0);
      const style = flat(id);
      expect(style.minHeight).toBeGreaterThanOrEqual(48);
      expect(style.minWidth).toBeGreaterThanOrEqual(48);
    }
    expect(KEY_HEIGHT).toBeGreaterThanOrEqual(48);
    expect(flat('entry.numpad.5').height).toBe(56);
    expect(flat('entry.numpad.5').backgroundColor).toBe(colors.light.surfaceSunken);
  });

  it('Save is a compact pill at the end of the footer row, not a full-width slab', async () => {
    await renderSheet();
    const save = flat('entry.save');
    expect(save).toMatchObject({ height: 48, borderRadius: 9999 });
    expect(save.alignSelf).toBeUndefined();
    expect(save.flex).toBeUndefined();
  });

  it('backspace and long-press clear edit the amount; Save follows it', async () => {
    await renderSheet();
    await pressKeys('7');
    expect(saveDisabled()).toBe(false);
    await press('entry.numpad.backspace');
    expect(amount()).toBe(`0${NBSP}₫`);
    expect(saveDisabled()).toBe(true);
    await pressKeys('0');
    expect(saveDisabled()).toBe(true);
    await pressKeys('9', '9');
    await act(async () => fireEvent(screen.getByTestId('entry.numpad.backspace'), 'longPress'));
    expect(amount()).toBe(`0${NBSP}₫`);
  });

  it('a failed write keeps the sheet open with the input and an inline message; retry saves', async () => {
    logEntry.mockReturnValueOnce({ ok: false, code: 'finance.saveFailed' });
    const onSaved = await renderSheet();
    await pressKeys('4', '5', '000');
    await press('entry.category.food');
    await press('entry.save');
    expect(screen.getByTestId('entry.error')).toHaveTextContent('Chưa lưu được. Thử lại.');
    expect(amount()).toBe(`45.000${NBSP}₫`);
    expect(screen.getByTestId('entry.category.food').props.accessibilityState).toMatchObject({ checked: true });
    expect(onSaved).not.toHaveBeenCalled();
    expect(showToast).not.toHaveBeenCalled();
    expect(rows('entry')).toEqual([]);

    await press('entry.save');
    expect(onSaved).toHaveBeenCalledTimes(1);
    expect(rows('entry')).toHaveLength(1);
  });

  it('the inline message clears on the next key press', async () => {
    logEntry.mockReturnValueOnce({ ok: false, code: 'finance.saveFailed' });
    await renderSheet();
    await pressKeys('1');
    await press('entry.save');
    expect(screen.getByTestId('entry.error')).toBeTruthy();
    await pressKeys('2');
    expect(screen.queryByTestId('entry.error')).toBeNull();
  });

  it('a double tap on Save logs once', async () => {
    let calls = 0;
    logEntry.mockImplementation((input) => {
      calls += 1;
      return jest.requireActual('../app/log-entry').logEntry(input);
    });
    await renderSheet();
    await pressKeys('1', '000');
    // Two presses in the same frame, before React re-renders: call the Pressable's onPress
    // twice in one act, through the config React Native exposes to tests (two un-awaited
    // fireEvent calls would overlap their own act scopes and leak into later tests).
    type Responder = { testOnly_pressabilityConfig: () => { onPress: () => void } };
    const { onStartShouldSetResponder } = screen.getByTestId('entry.save').props as { onStartShouldSetResponder: Responder };
    const { onPress } = onStartShouldSetResponder.testOnly_pressabilityConfig();
    await act(async () => {
      onPress();
      onPress();
    });
    expect(calls).toBe(1);
    expect(rows('entry')).toHaveLength(1);
  });

  it('in a currency with minor units, the decimal key replaces 000', async () => {
    configureFormat({ currency: 'USD' });
    await renderSheet();
    expect(screen.queryByTestId('entry.numpad.000')).toBeNull();
    await pressKeys('1', '2', 'decimal', '5');
    expect(amount()).toBe(`12,5${NBSP}US$`);
    await press('entry.save');
    expect(rows('entry')).toEqual([expect.objectContaining({ value: 1250 })]);
  });
});
