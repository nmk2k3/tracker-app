// Haptic feedback (UX-DR33): a light tap on save and on a category pick. expo-haptics is
// loaded lazily and guarded, because a development build made before it was installed has
// no native module: there, and wherever the OS refuses, this is a silent no-op.
type HapticsModule = typeof import('expo-haptics');

let haptics: HapticsModule | null | undefined;

function load(): HapticsModule | null {
  if (haptics === undefined) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports -- lazy, so a missing native module cannot break startup
      haptics = require('expo-haptics') as HapticsModule;
    } catch {
      haptics = null;
    }
  }
  return haptics;
}

/** A light impact. Never throws and never rejects. */
export function lightImpact(): void {
  const module = load();
  if (!module) return;
  try {
    module.impactAsync(module.ImpactFeedbackStyle.Light).catch(() => {});
  } catch {
    // The native module is missing or refused synchronously: feedback is optional.
  }
}

/** Forgets the loaded module (tests). */
export function resetHaptics(): void {
  haptics = undefined;
}
