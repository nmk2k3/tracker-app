// Home's widgets (CAP-7, AD-21; DESIGN.md headline-figure, day-group-header, entry-row):
// the figures on one shrinking line with spoken labels, and the feed's day headers and
// rows with their testIDs, signs, colours and spoken amounts.
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Dimensions, StyleSheet } from 'react-native';

import { configureFormat, MINUS, NBSP, PLUS } from '../../../platform/format';
import { initI18n, setLanguage } from '../../../platform/i18n';
import { colors } from '../../../ui/theme';
import type { FeedDay, HomeFeedRow } from '../app/queries';
import { HomeFeed } from './home-feed';
import { figuresStack, HomeFigures } from './home-figures';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'vi-VN' }] }));
jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({ __esModule: true, default: () => 'light' }));

const TODAY = '2026-12-12';
const cash = { labelKey: 'finance.wallet.cash', label: null };
const bank = { labelKey: null, label: 'Vietcombank' };

const entry = (patch: Partial<Extract<HomeFeedRow, { type: 'entry' }>>): HomeFeedRow => ({
  type: 'entry',
  id: 'e1',
  occurredOn: TODAY,
  createdAt: '2026-12-12T08:00:00.000Z',
  kind: 'expense',
  value: 35_000,
  note: null,
  walletId: 'cash',
  categoryId: 'food',
  icon: 'fork-knife',
  category: { labelKey: 'finance.category.food', label: null },
  wallet: cash,
  ...patch,
});

const days: FeedDay<HomeFeedRow>[] = [
  {
    date: TODAY,
    total: 35_000,
    rows: [
      entry({}),
      entry({ id: 'e2', kind: 'income', value: 9_000_000, icon: 'briefcase', note: 'Lương tháng 12', wallet: bank }),
      {
        type: 'transfer',
        id: 't1',
        occurredOn: TODAY,
        createdAt: '2026-12-12T07:00:00.000Z',
        amount: 2_000_000,
        fromWalletId: 'bank',
        toWalletId: 'cash',
        from: bank,
        to: cash,
      },
    ],
  },
  { date: '2026-12-11', total: 0, rows: [entry({ id: 'e3', kind: 'income', value: 1_000, occurredOn: '2026-12-11' })] },
  { date: '2026-12-08', total: 20_000, rows: [entry({ id: 'e4', occurredOn: '2026-12-08', icon: 'not-a-glyph' })] },
  { date: '2025-12-31', total: 5_000, rows: [entry({ id: 'e5', occurredOn: '2025-12-31' })] },
];

const text = (testID: string) => ([] as unknown[]).concat(screen.getByTestId(testID).props.children).join('');
const color = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID).props.style).color;

beforeAll(() => {
  initI18n('vi');
  configureFormat({ currency: 'VND' });
});
afterEach(() => setLanguage('vi'));

describe('HomeFigures', () => {
  it('shows both figures on one shrinking line, with spoken labels carrying sign and currency', async () => {
    await render(<HomeFigures moneyLeft={-30_000} spentThisMonth={80_000} />);
    expect(screen.getByTestId('home.figures')).toBeTruthy();
    expect(text('home.figure.left.amount')).toBe(`${MINUS}30.000${NBSP}₫`);
    expect(text('home.figure.spent.amount')).toBe(`80.000${NBSP}₫`);
    const amount = screen.getByTestId('home.figure.left.amount').props;
    expect(amount).toMatchObject({ numberOfLines: 1, adjustsFontSizeToFit: true });
    expect(StyleSheet.flatten(amount.style)).toMatchObject({ fontSize: 34, color: colors.light.inkPrimary });
    expect(screen.getByTestId('home.figure.left').props.accessibilityLabel).toBe('Còn lại: âm 30.000 đồng');
    expect(screen.getByTestId('home.figure.spent').props.accessibilityLabel).toBe('Đã chi tháng này: 80.000 đồng');
    expect(screen.getByText('Còn lại')).toBeTruthy();
  });

  it('shows 0 before any entry, and every digit of a large amount', async () => {
    await render(<HomeFigures moneyLeft={999_999_999_999} spentThisMonth={0} />);
    expect(text('home.figure.left.amount')).toBe(`999.999.999.999${NBSP}₫`);
    expect(text('home.figure.spent.amount')).toBe(`0${NBSP}₫`);
  });
});

describe('figuresStack', () => {
  it.each([
    ['both fit their half', [150, 120], 360, 16, 1, false],
    ['a little over half shrinks in place', [180, 120], 360, 16, 1, false],
    ['below 0.8 of full size stacks', [220, 120], 360, 16, 1, true],
    ['a larger font may shrink back to the unscaled size', [220, 150], 360, 16, 1.3, false],
    ['a huge figure stacks at any font', [400, 120], 360, 16, 1.3, true],
    ['not measured yet', [500, 500], 0, 16, 1, false],
    ['nothing measured', [0, 0], 360, 16, 1, false],
  ] as const)('%s', (_, natural, width, gap, fontScale, expected) => {
    expect(figuresStack(natural, width, gap, fontScale)).toBe(expected);
  });
});

describe('HomeFigures layout', () => {
  const layout = (testID: string, width: number) =>
    act(() =>
      fireEvent(screen.getByTestId(testID, { includeHiddenElements: true }), 'layout', {
        nativeEvent: { layout: { width, height: 40 } },
      }),
    );
  const direction = () => StyleSheet.flatten(screen.getByTestId('home.figures').props.style).flexDirection;

  it('sits side by side while both fit, and stacks when one would not fit its half', async () => {
    await render(<HomeFigures moneyLeft={999_999_999_999} spentThisMonth={689_000} />);
    expect(direction()).toBe('row');
    await layout('home.figures', 328);
    await layout('home.figures.measure.0', 140);
    await layout('home.figures.measure.1', 130);
    expect(direction()).toBe('row');
    // Jest's window has a font scale of 2, so a figure stacks once fitting it would draw it below 0.8 × 34px.
    await layout('home.figures.measure.0', 500);
    expect(direction()).toBe('column');
    expect(StyleSheet.flatten(screen.getByTestId('home.figure.left').props.style)).toBeUndefined();
  });
});

describe('HomeFeed', () => {
  it('renders nothing with no days', async () => {
    await render(<HomeFeed days={[]} today={TODAY} />);
    expect(screen.queryByTestId('home.feed')).toBeNull();
  });

  it('heads each day with its relative word or weekday and its spending, newest first', async () => {
    await render(<HomeFeed days={days} today={TODAY} />);
    expect(screen.getByTestId('home.feed')).toBeTruthy();
    const header = screen.getByTestId(`home.feed.day.${TODAY}`);
    expect(header.props.accessibilityRole).toBe('header');
    expect(header.props.accessibilityLabel).toBe('Hôm nay, 12/12, đã chi 35.000 đồng');
    expect(text(`home.feed.day.${TODAY}.total`)).toBe(`${MINUS}35.000${NBSP}₫`);
    // A day with no expense shows no total.
    expect(screen.getByTestId('home.feed.day.2026-12-11').props.accessibilityLabel).toBe('Hôm qua, 11/12');
    expect(screen.queryByTestId('home.feed.day.2026-12-11.total')).toBeNull();
    expect(screen.getByTestId('home.feed.day.2026-12-08').props.accessibilityLabel).toBe(
      'Thứ Ba, 8/12, đã chi 20.000 đồng',
    );
    expect(screen.getByTestId('home.feed.day.2025-12-31').props.accessibilityLabel).toContain('31/12/2025');
  });

  it('draws an expense row: category, wallet, a minus in expense ink, a 56px minimum that can grow', async () => {
    await render(<HomeFeed days={days} today={TODAY} />);
    const row = screen.getByTestId('home.feed.row.e1');
    expect(StyleSheet.flatten(row.props.style)).toMatchObject({ minHeight: 56 });
    expect(StyleSheet.flatten(row.props.style).height).toBeUndefined();
    expect(text('home.feed.row.e1.label')).toBe('Ăn uống');
    expect(text('home.feed.row.e1.meta')).toBe('Tiền mặt');
    // Jest's window has a font scale of 2: the label wraps and the row grows.
    expect(screen.getByTestId('home.feed.row.e1.label').props.numberOfLines).toBeUndefined();
    expect(text('home.feed.row.e1.amount')).toBe(`${MINUS}35.000${NBSP}₫`);
    expect(color('home.feed.row.e1.amount')).toBe(colors.light.expense);
    expect(row.props.accessibilityLabel).toBe('Ăn uống, Tiền mặt, chi 35.000 đồng');
  });

  it('keeps the label on one line at the default font, wraps it when the font is larger, and shrinks the amount', async () => {
    const window = Dimensions.get('window');
    try {
      Dimensions.set({ window: { ...window, fontScale: 1 } });
      await render(<HomeFeed days={days} today={TODAY} />);
      expect(screen.getByTestId('home.feed.row.e1.label').props.numberOfLines).toBe(1);
      const amount = screen.getByTestId('home.feed.row.e1.amount').props;
      expect(amount).toMatchObject({ numberOfLines: 1, adjustsFontSizeToFit: true });
      expect(StyleSheet.flatten(amount.style).maxWidth).toBe('55%');
    } finally {
      Dimensions.set({ window });
    }
  });

  it('an income row shows its note, the user-named wallet and a plus in income ink', async () => {
    await render(<HomeFeed days={days} today={TODAY} />);
    expect(text('home.feed.row.e2.label')).toBe('Lương tháng 12');
    expect(text('home.feed.row.e2.meta')).toBe('Vietcombank');
    expect(text('home.feed.row.e2.amount')).toBe(`${PLUS}9.000.000${NBSP}₫`);
    expect(color('home.feed.row.e2.amount')).toBe(colors.light.income);
    expect(screen.getByTestId('home.feed.row.e2').props.accessibilityLabel).toBe(
      'Lương tháng 12, Vietcombank, thu 9.000.000 đồng',
    );
  });

  it('a transfer row reads from → to, unsigned, in transfer ink', async () => {
    await render(<HomeFeed days={days} today={TODAY} />);
    expect(text('home.feed.row.t1.label')).toBe('Vietcombank → Tiền mặt');
    expect(text('home.feed.row.t1.meta')).toBe('Chuyển tiền');
    expect(text('home.feed.row.t1.amount')).toBe(`2.000.000${NBSP}₫`);
    expect(color('home.feed.row.t1.amount')).toBe(colors.light.transfer);
    expect(screen.getByTestId('home.feed.row.t1').props.accessibilityLabel).toBe(
      'Chuyển 2.000.000 đồng từ Vietcombank sang Tiền mặt',
    );
  });

  it('follows the language', async () => {
    setLanguage('en');
    await render(<HomeFeed days={days} today={TODAY} />);
    expect(screen.getByTestId(`home.feed.day.${TODAY}`).props.accessibilityLabel).toBe(
      'Today, Dec 12, spent 35,000 dong',
    );
    expect(screen.getByTestId('home.feed.row.t1').props.accessibilityLabel).toBe(
      'Transfer of 2,000,000 dong from Vietcombank to Cash',
    );
  });
});
