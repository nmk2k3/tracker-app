// Reduce Motion is assumed on until the OS answers, then follows the OS setting live.
import { act, renderHook } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { useReduceMotion, useReduceMotionSetting } from './use-reduce-motion';

const isEnabled = jest.mocked(AccessibilityInfo.isReduceMotionEnabled);
const addListener = jest.mocked(AccessibilityInfo.addEventListener);

it('takes the OS answer, follows changes and unsubscribes on unmount', async () => {
  isEnabled.mockResolvedValueOnce(false);
  const remove = jest.fn();
  let listener: ((value: boolean) => void) | undefined;
  addListener.mockImplementationOnce((event, handler) => {
    expect(event).toBe('reduceMotionChanged');
    listener = handler as (value: boolean) => void;
    return { remove } as unknown as ReturnType<typeof AccessibilityInfo.addEventListener>;
  });
  const { result, unmount } = await renderHook(() => useReduceMotion());
  expect(result.current).toBe(false);
  await act(async () => listener?.(true));
  expect(result.current).toBe(true);
  await act(async () => unmount());
  expect(remove).toHaveBeenCalledTimes(1);
});

it('stays reduced when the OS query fails', async () => {
  isEnabled.mockRejectedValueOnce(new Error('unavailable'));
  const { result } = await renderHook(() => useReduceMotion());
  expect(result.current).toBe(true);
});

it('the raw setting is null until the OS answers, and true when the query fails', async () => {
  let answer: (value: boolean) => void = () => {};
  isEnabled.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
  const { result } = await renderHook(() => useReduceMotionSetting());
  expect(result.current).toBeNull();
  await act(async () => answer(false));
  expect(result.current).toBe(false);

  isEnabled.mockRejectedValueOnce(new Error('unavailable'));
  const failed = await renderHook(() => useReduceMotionSetting());
  expect(failed.result.current).toBe(true);
});
