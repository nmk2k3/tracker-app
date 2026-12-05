import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { PrimaryButton, TextButton } from './buttons';
import { RadioGroup, RadioRow } from './radio-row';
import { colors } from './theme';

describe('PrimaryButton and TextButton', () => {
  it.each([PrimaryButton, TextButton])('%p presses when enabled, not when disabled', async (Button) => {
    const onPress = jest.fn();
    const view = await render(<Button label="Xong" onPress={onPress} testID="b" />);
    expect(screen.getByRole('button', { name: 'Xong' })).toBeTruthy();
    await fireEvent.press(screen.getByTestId('b'));
    expect(onPress).toHaveBeenCalledTimes(1);
    await view.rerender(<Button label="Xong" onPress={onPress} disabled testID="b" />);
    await fireEvent.press(screen.getByTestId('b'));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('b').props.accessibilityState).toMatchObject({ disabled: true });
  });

  it('a text button is accent by default and ink with tone="ink"', async () => {
    const view = await render(<TextButton label="Bỏ qua" onPress={() => {}} />);
    const color = () => StyleSheet.flatten(screen.getByText('Bỏ qua').props.style).color;
    expect(color()).toBe(colors.light.accent);
    await view.rerender(<TextButton label="Bỏ qua" onPress={() => {}} tone="ink" />);
    expect(color()).toBe(colors.light.inkPrimary);
    await view.rerender(<TextButton label="Bỏ qua" onPress={() => {}} tone="ink" disabled />);
    expect(color()).toBe(colors.light.inkDisabled);
  });

  it('the primary button is 48 high on accent, sunken when disabled', async () => {
    const view = await render(<PrimaryButton label="Lưu" onPress={() => {}} testID="b" />);
    expect(StyleSheet.flatten(screen.getByTestId('b').props.style)).toMatchObject({ height: 48, backgroundColor: colors.light.accent });
    await view.rerender(<PrimaryButton label="Lưu" onPress={() => {}} disabled testID="b" />);
    expect(StyleSheet.flatten(screen.getByTestId('b').props.style)).toMatchObject({ backgroundColor: colors.light.surfaceSunken });
  });
});

describe('RadioRow', () => {
  it('is a 56px radio exposing its checked state and detail', async () => {
    const onPress = jest.fn();
    await render(
      <RadioGroup label="Tiền tệ" testID="g">
        <RadioRow label="Việt Nam đồng" detail="VND ₫" selected onPress={onPress} testID="r1" />
        <RadioRow label="Đô la Mỹ" selected={false} onPress={onPress} last testID="r2" />
      </RadioGroup>,
    );
    expect(screen.getByTestId('g').props.accessibilityRole).toBe('radiogroup');
    const first = screen.getByTestId('r1');
    expect(first.props.accessibilityRole).toBe('radio');
    expect(first.props.accessibilityLabel).toBe('Việt Nam đồng, VND ₫');
    expect(first.props.accessibilityState).toMatchObject({ checked: true });
    expect(StyleSheet.flatten(first.props.style)).toMatchObject({ height: 56, borderBottomWidth: 1 });
    expect(StyleSheet.flatten(screen.getByTestId('r2').props.style)).toMatchObject({ borderBottomWidth: 0 });
    expect(screen.getByTestId('r2').props.accessibilityState).toMatchObject({ checked: false });
    await fireEvent.press(screen.getByTestId('r2'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
