// lightImpact (UX-DR33): a light impact when expo-haptics works, a silent no-op when the
// native module is missing (an older development build) or the OS refuses.
import { lightImpact, resetHaptics } from './haptics';

const mockImpact = jest.fn();
jest.mock('expo-haptics', () => ({
  impactAsync: (...args: unknown[]) => mockImpact(...args),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
}));

afterEach(() => {
  resetHaptics();
  mockImpact.mockReset();
});

describe('lightImpact', () => {
  it('fires a light impact', () => {
    mockImpact.mockResolvedValue(undefined);
    lightImpact();
    expect(mockImpact).toHaveBeenCalledWith('light');
  });

  it('swallows an asynchronous refusal (no native module)', async () => {
    mockImpact.mockRejectedValue(new Error('UnavailabilityError'));
    expect(() => lightImpact()).not.toThrow();
    await Promise.resolve();
  });

  it('swallows a synchronous throw', () => {
    mockImpact.mockImplementation(() => {
      throw new Error('boom');
    });
    expect(() => lightImpact()).not.toThrow();
  });

  it('is a no-op when expo-haptics cannot be loaded', () => {
    jest.resetModules();
    jest.doMock('expo-haptics', () => {
      throw new Error('Cannot find native module ExpoHaptics');
    });
    const fresh = jest.requireActual<typeof import('./haptics')>('./haptics');
    expect(() => fresh.lightImpact()).not.toThrow();
    expect(() => fresh.lightImpact()).not.toThrow();
    expect(mockImpact).not.toHaveBeenCalled();
  });

  it('degrades to a no-op on the real module without its native side', async () => {
    jest.resetModules();
    jest.doMock('expo-haptics', () => jest.requireActual('expo-haptics'));
    const fresh = jest.requireActual<typeof import('./haptics')>('./haptics');
    expect(() => fresh.lightImpact()).not.toThrow();
    // The rejected UnavailabilityError is swallowed, so nothing is left unhandled.
    await new Promise((resolve) => setImmediate(resolve));
  });
});
