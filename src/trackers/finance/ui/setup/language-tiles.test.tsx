// The language grid's overflow path, on a stubbed list longer than MAX_TILES: three
// tiles (always including the selected one) plus a "more" tile opening the picker sheet.
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';

import { initI18n } from '../../../../platform/i18n';
import { LanguageTiles, MAX_TILES, visibleTiles, type LanguageTileOption } from './language-tiles';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'vi-VN' }] }));
// The first picker sheet (a Modal) render can pass 5 s under a full parallel run.
jest.setTimeout(30_000);

type Stub = 'aa' | 'bb' | 'cc' | 'dd' | 'ee' | 'ff';
const STUBS: LanguageTileOption<Stub>[] = (['aa', 'bb', 'cc', 'dd', 'ee', 'ff'] as const).map((value, index) => ({
  value,
  name: `Lang ${value}`,
  glyph: value.toUpperCase(),
  landmark: index % 2 ? 'big-ben' : 'one-pillar-pagoda',
}));

const press = (testID: string) => act(async () => fireEvent.press(screen.getByTestId(testID)));
const shown = () => ['aa', 'bb', 'cc', 'dd', 'ee', 'ff'].filter((value) => screen.queryByTestId(`lang.${value}`));

function Harness({ options, initial }: { options: LanguageTileOption<Stub>[]; initial: Stub }) {
  const [selected, setSelected] = useState(initial);
  return (
    <LanguageTiles
      options={options}
      selected={selected}
      onSelect={setSelected}
      label="Ngôn ngữ"
      moreLabel="Ngôn ngữ khác"
      cancelLabel="Hủy"
      closeLabel="Đóng"
      drawIn={false}
      testIDPrefix="lang"
    />
  );
}

beforeEach(() => initI18n('vi'));

describe('visibleTiles', () => {
  it('shows every option up to MAX_TILES', () => {
    expect(visibleTiles(STUBS.slice(0, MAX_TILES), 'dd')).toEqual({
      tiles: STUBS.slice(0, MAX_TILES),
      overflow: false,
    });
  });

  it('beyond MAX_TILES, shows MAX_TILES − 1 and keeps the selected one visible', () => {
    expect(visibleTiles(STUBS, 'bb').tiles.map((o) => o.value)).toEqual(['aa', 'bb', 'cc']);
    expect(visibleTiles(STUBS, 'ff').tiles.map((o) => o.value)).toEqual(['aa', 'bb', 'ff']);
    expect(visibleTiles(STUBS, 'ff').overflow).toBe(true);
  });
});

describe('LanguageTiles overflow', () => {
  it('with four languages there is no "more" tile and no sheet', async () => {
    await render(<Harness options={STUBS.slice(0, 4)} initial="aa" />);
    expect(shown()).toEqual(['aa', 'bb', 'cc', 'dd']);
    expect(screen.queryByTestId('lang.more')).toBeNull();
    expect(screen.queryByTestId('langSheet')).toBeNull();
  });

  it('with six, shows three tiles and a "more" tile that opens the full list in the picker sheet', async () => {
    await render(<Harness options={STUBS} initial="aa" />);
    expect(shown()).toEqual(['aa', 'bb', 'cc']);
    const more = screen.getByTestId('lang.more');
    expect(more.props.accessibilityRole).toBe('button');
    expect(more.props.accessibilityLabel).toBe('Ngôn ngữ khác');
    expect(more).toHaveTextContent('Ngôn ngữ khác');

    await press('lang.more');
    expect(screen.getByTestId('langSheet')).toBeTruthy();
    for (const option of STUBS) expect(screen.getByTestId(`langSheet.${option.value}`)).toBeTruthy();
    expect(screen.getByTestId('langSheet.aa').props.accessibilityState).toMatchObject({ checked: true });

    // Picking from the sheet selects it, closes the sheet, and brings it into the grid with its badge.
    await press('langSheet.ee');
    expect(screen.queryByTestId('langSheet')).toBeNull();
    expect(shown()).toEqual(['aa', 'bb', 'ee']);
    expect(screen.getByTestId('lang.ee').props.accessibilityState).toMatchObject({ checked: true });
    expect(screen.getByTestId('lang.ee.check')).toBeTruthy();
  });

  it('the sheet closes on Cancel without changing the choice', async () => {
    await render(<Harness options={STUBS} initial="bb" />);
    await press('lang.more');
    await press('langSheet.cancel');
    expect(screen.queryByTestId('langSheet')).toBeNull();
    expect(screen.getByTestId('lang.bb.check')).toBeTruthy();
  });

  it('an odd count leaves the last row half empty rather than stretching a tile', async () => {
    await render(<Harness options={STUBS.slice(0, 3)} initial="aa" />);
    const rows = screen.getByTestId('lang.grid').children;
    expect(rows).toHaveLength(2);
  });
});
