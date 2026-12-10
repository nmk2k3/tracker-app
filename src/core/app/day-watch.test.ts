import { renderHook } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';

import { checkDayChange, fixedOffset, onDayChange, setClock, setTimeZone } from '../domain/calendar';
import { useDayWatch } from './day-watch';

describe('useDayWatch (AD-7)', () => {
  let now: Date;
  let handler: ((state: AppStateStatus) => void) | undefined;
  const remove = jest.fn();

  beforeEach(() => {
    setTimeZone(fixedOffset(420));
    now = new Date('2026-12-10T10:00:00Z');
    setClock(() => now);
    checkDayChange();
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
      handler = listener as (state: AppStateStatus) => void;
      return { remove } as unknown as ReturnType<typeof AppState.addEventListener>;
    });
  });

  afterEach(() => {
    setClock(null);
    setTimeZone(null);
    jest.restoreAllMocks();
    remove.mockClear();
  });

  it('fires onDayChange once on a foreground return on a new day, never on the same day', async () => {
    const listener = jest.fn();
    const stop = onDayChange(listener);
    const { unmount } = await renderHook(() => useDayWatch());
    expect(AppState.addEventListener).toHaveBeenCalledWith('change', expect.any(Function));

    handler?.('active');
    expect(listener).not.toHaveBeenCalled();

    handler?.('background');
    now = new Date('2026-12-11T01:00:00Z');
    // Going to the background does not check.
    expect(listener).not.toHaveBeenCalled();
    handler?.('active');
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith('2026-12-11');
    handler?.('active');
    expect(listener).toHaveBeenCalledTimes(1);

    await unmount();
    expect(remove).toHaveBeenCalledTimes(1);
    stop();
  });
});
