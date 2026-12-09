// UX-DR33: the one pressable every interactive element is built on. At least 48×48,
// a required accessibility role and label, its state exposed to assistive tech, and a
// 2px focus-ring outline at 2px offset while it holds keyboard or switch-access focus.
// Focus order is the render order, so place tap targets in visual order.
import { useState, type ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  type AccessibilityRole,
  type NativeSyntheticEvent,
  type PressableProps,
  type StyleProp,
  type TargetedEvent,
  type ViewStyle,
} from 'react-native';

import { useTheme } from './theme';

export type TapTargetProps = Omit<PressableProps, 'style' | 'children' | 'accessibilityRole' | 'accessibilityLabel'> & {
  accessibilityRole: AccessibilityRole;
  accessibilityLabel: string;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
};

export function TapTarget({
  accessibilityRole,
  accessibilityLabel,
  accessibilityState,
  disabled,
  onFocus,
  onBlur,
  style,
  children,
  ...rest
}: TapTargetProps) {
  const { colors, spacing, focusRing, pressed } = useTheme();
  const [focused, setFocused] = useState(false);
  const isDisabled = !!disabled || !!accessibilityState?.disabled;
  // The floor never lowers a larger minimum the caller asked for.
  const own = StyleSheet.flatten(style) ?? {};
  const atLeast = (value: ViewStyle['minHeight'], floor: number) =>
    typeof value === 'number' ? Math.max(value, floor) : floor;

  const handleFocus = (event: NativeSyntheticEvent<TargetedEvent>) => {
    setFocused(true);
    onFocus?.(event);
  };
  const handleBlur = (event: NativeSyntheticEvent<TargetedEvent>) => {
    setFocused(false);
    onBlur?.(event);
  };

  return (
    <Pressable
      {...rest}
      accessible
      focusable={!isDisabled}
      disabled={isDisabled}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ ...accessibilityState, disabled: isDisabled }}
      onFocus={handleFocus}
      onBlur={handleBlur}
      style={({ pressed: isPressed }) => [
        { justifyContent: 'center', alignItems: 'center' },
        style,
        // After the caller's style, so nothing can shrink a target below 48×48.
        { minHeight: atLeast(own.minHeight, spacing.tapMin), minWidth: atLeast(own.minWidth, spacing.tapMin) },
        isPressed && { opacity: pressed.opacity },
        focused && {
          outlineColor: colors.focusRing,
          outlineStyle: 'solid',
          outlineWidth: focusRing.width,
          outlineOffset: focusRing.offset,
        },
      ]}
    >
      {children}
    </Pressable>
  );
}
