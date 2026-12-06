// The on-screen gate: false through the first presented frame, true from the next.
import { act, renderHook } from '@testing-library/react-native';

import { useAfterFirstFrame } from './use-after-first-frame';

it('turns true only after two animation frames, and cancels on unmount', async () => {
  const frames: (() => void)[] = [];
  const raf = jest.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((callback) => {
    frames.push(() => callback(0));
    return frames.length;
  });
  const cancel = jest.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(() => {});
  try {
    const { result, unmount } = await renderHook(() => useAfterFirstFrame());
    expect(result.current).toBe(false);
    await act(async () => frames[0]());
    expect(result.current).toBe(false);
    await act(async () => frames[1]());
    expect(result.current).toBe(true);
    await act(async () => unmount());
    expect(cancel).toHaveBeenCalledWith(1);
    expect(cancel).toHaveBeenCalledWith(2);
  } finally {
    raf.mockRestore();
    cancel.mockRestore();
  }
});
