// The entry sheet on the real migrations (CAP-1, CAP-6; UX-DR8, DR9, DR13–15, DR24, DR33):
// the three-tap path writes one entry; the Chi/Thu toggle picks the side, colours the
// amount and filters the chips; the chips fill at most two rows and toggle; "Thêm" opens
// the rest in the numpad's place; "Mới" creates a category inline and selects it; Save
// waits for an amount (and, for income, a category); a failed write keeps the input; and
// every control is a ≥ 48dp tap target.
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { AccessibilityInfo, BackHandler, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

// eslint-disable-next-line import/no-restricted-paths -- test-only: pins today
import { setClock } from '../../../core/domain/calendar';
// eslint-disable-next-line import/no-restricted-paths -- test-only: a real database under the sheet
import { setDatabase } from '../../../platform/db/database';
// eslint-disable-next-line import/no-restricted-paths -- test-only: a real database under the sheet
import { createTestDatabase, type NodeDatabase } from '../../../platform/db/node';
// eslint-disable-next-line import/no-restricted-paths -- test-only: tell live queries a table changed
import { emitDatabaseChange } from '../../../platform/db/expo-sqlite-mock';
import { configureFormat, NBSP } from '../../../platform/format';
import { initI18n } from '../../../platform/i18n';
import { colors } from '../../../ui/theme';
import { completeSetup } from '../app/complete-setup';
import { seedFinance } from '../app/ensure-seeded';
import { visibleCategories, visibleSlots } from './category-chips';
import { iconOrder } from './category-creator';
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
const rows = (table: string) =>
  db.$client.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all() as Record<string, unknown>[];
const categoryId = (key: string) =>
  (db.$client.prepare('SELECT id FROM fin_category WHERE key = ?').get(key) as { id: string }).id;
const press = (testID: string) => act(async () => fireEvent.press(screen.getByTestId(testID)));
const pressKeys = async (...keys: string[]) => {
  for (const key of keys) await press(`entry.numpad.${key}`);
};
const amount = () => ([] as unknown[]).concat(screen.getByTestId('entry.amount').props.children).join('');
const flat = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID).props.style);
const saveDisabled = () => screen.getByTestId('entry.save').props.accessibilityState.disabled;
const userCategory = (label: string) =>
  db.$client.prepare('SELECT * FROM fin_category WHERE label = ?').get(label) as Record<string, string> | undefined;
const checked = (testID: string) => screen.getByTestId(testID).props.accessibilityState.checked;
const chipIDs = () => screen.getAllByTestId(/^entry\.category\.[a-z_]+$/).map((node) => node.props.testID);
const windowOf = (width: number, fontScale = 1) =>
  jest
    .spyOn(require('react-native'), 'useWindowDimensions')
    .mockReturnValue({ width, height: 900, scale: 3, fontScale });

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
  // A common Android phone at the default text size (Jest's own window is 750 at 2× text).
  windowOf(411);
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
  it('opens on the expense side and the amount, with screen-reader focus there, Save disabled and the chips in order', async () => {
    const focus = jest.spyOn(AccessibilityInfo, 'sendAccessibilityEvent');
    await renderSheet();
    // After the sheet's first frame has been presented.
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(amount()).toBe(`0${NBSP}₫`);
    expect(screen.getByTestId('entry.amount').props.accessibilityLabel).toBe('Khoản chi, số tiền 0 đồng');
    expect(focus).toHaveBeenCalledTimes(1);
    expect(focus).toHaveBeenCalledWith(expect.anything(), 'focus');
    expect(saveDisabled()).toBe(true);
    expect(screen.getByTestId('entry.save')).toHaveTextContent('Lưu');
    expect(checked('entry.kind.expense')).toBe(true);
    expect(checked('entry.kind.income')).toBe(false);

    // The top five expense categories by rank, then "Thêm"; Khác waits behind it.
    expect(chipIDs()).toEqual([
      'entry.category.food',
      'entry.category.transport',
      'entry.category.shopping',
      'entry.category.bills',
      'entry.category.entertainment',
    ]);
    expect(screen.getByTestId('entry.categories.more').props.accessibilityLabel).toBe('Thêm');
    expect(screen.getByTestId('entry.categories.more').props.accessibilityState).toMatchObject({ expanded: false });
    expect(screen.getByTestId('entry.category.food').props.accessibilityLabel).toBe('Ăn uống');
  });

  it('three taps: 25000, Ăn uống, Lưu writes one expense dated today, with haptics, the toast and close', async () => {
    const onSaved = await renderSheet();
    await pressKeys('2', '5', '000');
    expect(amount()).toBe(`25.000${NBSP}₫`);
    expect(flat('entry.amount').color).toBe(colors.light.expense);
    expect(screen.getByTestId('entry.amount').props.accessibilityLabel).toBe('Khoản chi, số tiền 25.000 đồng');
    expect(saveDisabled()).toBe(false);

    await press('entry.category.food');
    expect(checked('entry.category.food')).toBe(true);
    expect(lightImpact).toHaveBeenCalledTimes(1);

    await press('entry.save');
    expect(rows('entry')).toEqual([
      expect.objectContaining({
        value: 25000,
        kind: 'expense',
        occurred_on: TODAY,
        subject_key: categoryId('food'),
        deleted_at: null,
      }),
    ]);
    expect(rows('fin_entry')).toEqual([expect.objectContaining({ category_id: categoryId('food') })]);
    expect(lightImpact).toHaveBeenCalledTimes(2);
    expect(showToast).toHaveBeenCalledWith('Đã lưu');
    expect(onSaved).toHaveBeenCalledTimes(1);
  });

  it('tapping the selected chip again clears it, and the expense is filed under Khác', async () => {
    await renderSheet();
    await pressKeys('3', '0', '000');
    await press('entry.category.transport');
    await press('entry.category.transport');
    expect(checked('entry.category.transport')).toBe(false);
    // The tick is for picking, not clearing.
    expect(lightImpact).toHaveBeenCalledTimes(1);
    await press('entry.save');
    expect(logEntry).toHaveBeenCalledWith(expect.objectContaining({ amount: 30000, categoryId: null }));
    expect(rows('entry')).toEqual([
      expect.objectContaining({ value: 30000, kind: 'expense', subject_key: categoryId('other') }),
    ]);
  });

  it('Thu shows only income categories, turns the amount green, and saves an income', async () => {
    await renderSheet();
    await press('entry.category.food');
    await press('entry.kind.income');
    expect(checked('entry.kind.income')).toBe(true);
    // Few income categories, all on the sheet; "Thêm" stays, as on Chi, and holds "Mới".
    expect(chipIDs()).toEqual(['entry.category.salary', 'entry.category.other_income']);
    expect(screen.getByTestId('entry.categories.more').props.accessibilityLabel).toBe('Thêm');
    expect(screen.queryByTestId('entry.categories.new')).toBeNull();
    // No "+" on the chip: the side is the toggle's, and the colour says it too.
    expect(within(screen.getByTestId('entry.category.salary')).getByText('Lương / Thu nhập')).toBeTruthy();
    expect(screen.getByTestId('entry.category.salary').props.accessibilityLabel).toBe('Lương / Thu nhập');

    await pressKeys('5', '000', '000');
    expect(amount()).toBe(`5.000.000${NBSP}₫`);
    expect(flat('entry.amount').color).toBe(colors.light.income);
    expect(screen.getByTestId('entry.amount').props.accessibilityLabel).toBe('Khoản thu, số tiền 5.000.000 đồng');
    // Switching sides cleared Ăn uống, and an income with no category files under its own Khác.
    expect(saveDisabled()).toBe(false);

    await press('entry.category.salary');
    expect(flat('entry.category.salary.chip')).toMatchObject({ backgroundColor: colors.light.income });
    await press('entry.save');
    expect(rows('entry')).toEqual([
      expect.objectContaining({ value: 5_000_000, kind: 'income', subject_key: categoryId('salary') }),
    ]);
  });

  it('on Thu with nothing hidden, "Thêm" opens a panel holding only "Mới"', async () => {
    await renderSheet();
    await press('entry.kind.income');
    await press('entry.categories.more');
    expect(screen.queryAllByTestId(/^entry\.panel\.category\./)).toHaveLength(0);
    expect(screen.getByTestId('entry.panel.new')).toHaveTextContent('Mới');
  });

  it('the chips + numpad block keeps its closed height while the panel is open', async () => {
    await renderSheet();
    await act(async () => {
      fireEvent(screen.getByTestId('entry.block'), 'layout', {
        nativeEvent: { layout: { x: 0, y: 0, width: 411, height: 420 } },
      });
    });
    expect(flat('entry.block')?.height).toBeUndefined();
    await press('entry.categories.more');
    expect(flat('entry.block')).toMatchObject({ height: 420 });
    // A layout pass while open does not overwrite the held height.
    await act(async () => {
      fireEvent(screen.getByTestId('entry.block'), 'layout', {
        nativeEvent: { layout: { x: 0, y: 0, width: 411, height: 600 } },
      });
    });
    expect(flat('entry.block')).toMatchObject({ height: 420 });
  });

  it('"Thêm" reserves the width of "Thu gọn", so opening the panel never reflows the chips', async () => {
    await renderSheet();
    const reserve = () => screen.getByTestId('entry.categories.more.reserve', { includeHiddenElements: true });
    expect(reserve()).toHaveTextContent('Thu gọn');
    expect(StyleSheet.flatten(reserve().props.style)).toMatchObject({ height: 0, opacity: 0 });
    await press('entry.categories.more');
    expect(reserve()).toHaveTextContent('Thêm');
    // Only the visible label is read out.
    expect(screen.getByTestId('entry.categories.more').props.accessibilityLabel).toBe('Thu gọn');
  });

  it('switching sides closes the "Thêm" panel', async () => {
    await renderSheet();
    await press('entry.categories.more');
    expect(screen.getByTestId('entry.panel.new')).toBeTruthy();
    await press('entry.kind.income');
    expect(screen.queryByTestId('entry.panel.new')).toBeNull();
    expect(screen.getByTestId('entry.numpad.5')).toBeTruthy();
  });

  it('an income with no category is filed under the income Khác', async () => {
    await renderSheet();
    await press('entry.kind.income');
    await pressKeys('2', '000');
    await press('entry.save');
    expect(logEntry).toHaveBeenCalledWith(expect.objectContaining({ categoryId: null, kind: 'income' }));
    expect(rows('entry')).toEqual([
      expect.objectContaining({ value: 2000, kind: 'income', subject_key: categoryId('other_income') }),
    ]);
  });

  it('switching back to Chi clears an income category and shows the expense chips again', async () => {
    await renderSheet();
    await press('entry.kind.income');
    await press('entry.category.salary');
    await press('entry.kind.expense');
    expect(chipIDs()).toHaveLength(5);
    expect(screen.queryByTestId('entry.category.salary')).toBeNull();
    await pressKeys('9');
    await press('entry.save');
    expect(rows('entry')).toEqual([expect.objectContaining({ kind: 'expense', subject_key: categoryId('other') })]);
  });

  it('the toggle fills the active side with its own colour; the other stays quiet', async () => {
    await renderSheet();
    expect(flat('entry.kind.expense.fill')).toMatchObject({
      backgroundColor: colors.light.expense,
      borderRadius: 9999,
    });
    expect(flat('entry.kind.income.fill').backgroundColor).toBe('transparent');
    await press('entry.kind.income');
    expect(flat('entry.kind.income.fill').backgroundColor).toBe(colors.light.income);
    expect(flat('entry.kind.expense.fill').backgroundColor).toBe('transparent');
  });

  it('the selected chip fills with its side colour and on-accent text; the others raised with a hairline', async () => {
    await renderSheet();
    await press('entry.category.food');
    expect(flat('entry.category.food.chip')).toMatchObject({
      minHeight: 40,
      borderRadius: 9999,
      backgroundColor: colors.light.expense,
    });
    expect(flat('entry.category.bills.chip')).toMatchObject({
      backgroundColor: colors.light.surfaceRaised,
      borderColor: colors.light.borderHairline,
    });
    expect(
      StyleSheet.flatten(within(screen.getByTestId('entry.category.food')).getByText('Ăn uống').props.style).color,
    ).toBe(colors.light.onAccent);
  });

  it('"Thêm" opens the rest right under the chip rows, laid out like them, ending with "Mới"', async () => {
    await renderSheet();
    await press('entry.categories.more');
    expect(screen.getByTestId('entry.categories.more').props.accessibilityLabel).toBe('Thu gọn');
    expect(screen.getByTestId('entry.categories.more').props.accessibilityState).toMatchObject({ expanded: true });
    const panel = within(screen.getByTestId('entry.panel'));
    expect(panel.getAllByTestId(/^entry\.panel\.category\.[a-z]+$/).map((n) => n.props.testID)).toEqual([
      'entry.panel.category.other',
    ]);
    expect(panel.getByTestId('entry.panel.new')).toHaveTextContent('Mới');
    // Same flow as the rows above: chips share the row, and "Mới" is one more chip on it,
    // at most half wide when alone.
    expect(flat('entry.panel.category.other')).toMatchObject({ flexGrow: 1 });
    expect(flat('entry.panel.category.other').maxWidth).toBeUndefined();
    expect(flat('entry.panel.new')).toMatchObject({ flexGrow: 1, maxWidth: '50%' });
    // One flow: the rest and "Mới" sit in the same rows as "Thu gọn", no separate block.
    const rows = within(screen.getByTestId('entry.categories.rows'));
    expect(rows.getByTestId('entry.panel.new')).toBeTruthy();
    expect(rows.getByTestId('entry.panel.category.other')).toBeTruthy();
    // The numpad keeps its place (so the sheet keeps its height) but is out of reach.
    expect(screen.queryByTestId('entry.numpad.5')).toBeNull();
    expect(screen.getByTestId('entry.numpad.5', { includeHiddenElements: true })).toBeTruthy();

    await press('entry.categories.more');
    expect(screen.queryByTestId('entry.panel')).toBeNull();
    expect(screen.getByTestId('entry.numpad.5')).toBeTruthy();
  });

  it('a category picked from "Thêm" takes the last slot and closes the panel', async () => {
    await renderSheet();
    await press('entry.category.food');
    await press('entry.categories.more');
    await press('entry.panel.category.other');
    expect(screen.queryByTestId('entry.panel')).toBeNull();
    expect(chipIDs()).toEqual([
      'entry.category.food',
      'entry.category.transport',
      'entry.category.shopping',
      'entry.category.bills',
      'entry.category.other',
    ]);
    expect(lightImpact).toHaveBeenCalledTimes(2);
    expect(checked('entry.category.other')).toBe(true);
  });

  it('a chip on the sheet, or Android Back, closes the panel; Back then belongs to the sheet again', async () => {
    const listeners: (() => boolean)[] = [];
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, handler) => {
      listeners.push(handler as () => boolean);
      return { remove: () => listeners.splice(listeners.indexOf(handler as () => boolean), 1) };
    });
    await renderSheet();
    await press('entry.categories.more');
    await press('entry.category.bills');
    expect(screen.queryByTestId('entry.panel')).toBeNull();
    expect(listeners).toHaveLength(0);

    await press('entry.categories.more');
    expect(listeners).toHaveLength(1);
    let handled = false;
    await act(async () => {
      handled = listeners[0]();
    });
    expect(handled).toBe(true);
    expect(screen.queryByTestId('entry.panel')).toBeNull();
    expect(listeners).toHaveLength(0);
  });

  it('"Mới" creates an income category inline, selects it, and the entry is filed under it', async () => {
    await renderSheet();
    await press('entry.kind.income');
    await press('entry.categories.more');
    await press('entry.panel.new');
    expect(screen.getByTestId('entry.create')).toHaveTextContent('Danh mục thu mới', { exact: false });
    // Chips and numpad keep their place under the creator, out of reach.
    expect(screen.queryByTestId('entry.numpad.5')).toBeNull();
    expect(screen.queryByTestId('entry.categories')).toBeNull();
    expect(screen.getByTestId('entry.create.submit').props.accessibilityState.disabled).toBe(true);
    // "tag" is preselected and first; an income category's own glyphs follow it.
    expect(checked('entry.create.icon.tag')).toBe(true);

    await act(async () => fireEvent.changeText(screen.getByTestId('entry.create.name'), '  Thưởng  '));
    await press('entry.create.icon.gift');
    expect(checked('entry.create.icon.gift')).toBe(true);
    await press('entry.create.submit');
    const created = userCategory('Thưởng');
    expect(created).toMatchObject({ kind: 'income', icon: 'gift', key: null });
    await act(async () => emitDatabaseChange('fin_category'));
    expect(screen.queryByTestId('entry.create')).toBeNull();
    expect(checked(`entry.category.${created!.id}`)).toBe(true);
    expect(lightImpact).toHaveBeenCalledTimes(1);

    await pressKeys('2', '000', '000');
    await press('entry.save');
    expect(rows('entry')).toEqual([
      expect.objectContaining({ value: 2_000_000, kind: 'income', subject_key: created!.id }),
    ]);
  });

  it('a taken name is refused inline and the creator stays open with the name', async () => {
    await renderSheet();
    await press('entry.categories.more');
    await press('entry.panel.new');
    expect(screen.getByTestId('entry.create')).toHaveTextContent('Danh mục chi mới', { exact: false });
    await act(async () => fireEvent.changeText(screen.getByTestId('entry.create.name'), 'food'));
    await press('entry.create.submit');
    expect(screen.getByTestId('entry.create.error')).toHaveTextContent('Đã có danh mục tên này.');
    expect(screen.getByTestId('entry.create.name').props.value).toBe('food');
    // Typing again clears the message.
    await act(async () => fireEvent.changeText(screen.getByTestId('entry.create.name'), 'Học phí'));
    expect(screen.queryByTestId('entry.create.error')).toBeNull();
  });

  it('"Huỷ" and Android Back return to where the creator was opened from, creating nothing', async () => {
    const listeners: (() => boolean)[] = [];
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, handler) => {
      listeners.push(handler as () => boolean);
      return { remove: () => listeners.splice(listeners.indexOf(handler as () => boolean), 1) };
    });
    await renderSheet();
    await press('entry.categories.more');
    await press('entry.panel.new');
    await press('entry.create.cancel');
    expect(screen.getByTestId('entry.panel')).toBeTruthy();

    await press('entry.panel.new');
    await act(async () => {
      listeners[listeners.length - 1]();
    });
    expect(screen.queryByTestId('entry.create')).toBeNull();
    expect(screen.getByTestId('entry.panel')).toBeTruthy();
    expect(rows('fin_category').filter((row) => row.key === null)).toEqual([]);
  });

  it('every row is stretched edge to edge and the grid keeps two rows of height', async () => {
    await renderSheet();
    expect(flat('entry.categories')).toMatchObject({ minHeight: 96 });
    expect(flat('entry.categories.rows')).toMatchObject({ flexDirection: 'row', flexWrap: 'wrap' });
    for (const id of ['entry.category.food', 'entry.category.entertainment']) expect(flat(id).flexGrow).toBe(1);
    // "Thêm" keeps its own width, so alone on a row (Thu) it never becomes a slab.
    expect(flat('entry.categories.more').flexGrow).toBe(0);
  });

  it('on a 360dp phone, or with large text, three categories sit before "Thêm"', async () => {
    windowOf(360);
    await renderSheet();
    expect(chipIDs()).toEqual(['entry.category.food', 'entry.category.transport', 'entry.category.shopping']);
    expect(screen.getByTestId('entry.categories.more')).toBeTruthy();
  });

  it('with large text on a wide phone, three categories sit before "Thêm"', async () => {
    windowOf(411, 1.5);
    await renderSheet();
    expect(chipIDs()).toHaveLength(3);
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
    expect(StyleSheet.flatten(handle.props.style)).toMatchObject({
      width: 32,
      height: 4,
      backgroundColor: colors.light.borderHairline,
    });
    expect(handle.props.importantForAccessibility).toBe('no-hide-descendants');
  });

  it('every control is a labelled tap target of at least 48dp; numpad keys are 56dp', async () => {
    await renderSheet();
    const ids = [
      ...['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', 'backspace'].map((key) => `entry.numpad.${key}`),
      'entry.kind.expense',
      'entry.kind.income',
      'entry.category.food',
      'entry.categories.more',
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
    const { onStartShouldSetResponder } = screen.getByTestId('entry.save').props as {
      onStartShouldSetResponder: Responder;
    };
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

describe('visibleCategories', () => {
  const list = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((id) => ({ id }));
  const ids = (items: { id: string }[]) => items.map((item) => item.id).join('');

  it('keeps the top slots and hides the rest', () => {
    const { shown, hidden } = visibleCategories(list, 5, null);
    expect(ids(shown)).toBe('abcde');
    expect(ids(hidden)).toBe('fg');
  });

  it('shows everything when it fits in the slots, leaving room for "Mới"', () => {
    expect(visibleCategories(list.slice(0, 5), 5, null)).toEqual({ shown: list.slice(0, 5), hidden: [] });
    expect(ids(visibleCategories(list.slice(0, 6), 5, null).hidden)).toBe('f');
  });

  it('puts a selected hidden category in the last slot, and hides the one it displaced', () => {
    const { shown, hidden } = visibleCategories(list, 5, 'g');
    expect(ids(shown)).toBe('abcdg');
    expect(ids(hidden)).toBe('ef');
    expect(ids(visibleCategories(list, 5, 'b').shown)).toBe('abcde');
    // A selection the list does not hold yet (a category just created) changes nothing.
    expect(ids(visibleCategories(list, 5, 'z').shown)).toBe('abcde');
  });

  it('gives five slots on a roomy phone, three when narrow or the text is large', () => {
    expect(visibleSlots(411, 1)).toBe(5);
    expect(visibleSlots(411, 1.3)).toBe(5);
    expect(visibleSlots(361, 1)).toBe(5);
    expect(visibleSlots(360, 1)).toBe(3);
    expect(visibleSlots(411, 1.31)).toBe(3);
  });
});

describe('iconOrder', () => {
  it("puts the preselected glyph first, then the side's own, and keeps every glyph once", () => {
    const expense = iconOrder('expense');
    const income = iconOrder('income');
    expect(expense[0]).toBe('tag');
    expect(income.slice(0, 3)).toEqual(['tag', 'briefcase', 'hand-coins']);
    expect(new Set(income).size).toBe(income.length);
    expect([...income].sort()).toEqual([...expense].sort());
  });
});
