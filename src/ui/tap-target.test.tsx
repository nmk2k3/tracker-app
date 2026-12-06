import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';

import { TapTarget } from './tap-target';
import { colors } from './theme';

function renderTarget(props: Partial<Parameters<typeof TapTarget>[0]> = {}) {
  return render(
    <TapTarget accessibilityRole="button" accessibilityLabel="Save" testID="target" {...props}>
      <Text>Save</Text>
    </TapTarget>,
  );
}

const style = () => StyleSheet.flatten(screen.getByTestId('target').props.style);

describe('TapTarget', () => {
  it('is at least 48 by 48 and exposes its role and label', async () => {
    await renderTarget({ style: { paddingHorizontal: 24 } });
    expect(style()).toMatchObject({ minHeight: 48, minWidth: 48, paddingHorizontal: 24 });
    expect(screen.getByRole('button', { name: 'Save' })).toBeTruthy();
  });

  it('keeps a larger minimum the caller asks for', async () => {
    await renderTarget({ style: [{ minHeight: 140 }, { minWidth: 56 }] });
    expect(style()).toMatchObject({ minHeight: 140, minWidth: 56 });
    await renderTarget({ style: { minHeight: 20 } });
    expect(style()).toMatchObject({ minHeight: 48, minWidth: 48 });
  });

  it('exposes state, including disabled, and does not press or take focus when disabled', async () => {
    const onPress = jest.fn();
    await renderTarget({ disabled: true, onPress, accessibilityState: { selected: true } });
    const target = screen.getByTestId('target');
    expect(target.props.accessibilityState).toEqual({ selected: true, disabled: true });
    expect(target.props.focusable).toBe(false);
    await fireEvent.press(target);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('keeps a disabled state the caller passes in accessibilityState', async () => {
    const onPress = jest.fn();
    await renderTarget({ onPress, accessibilityState: { disabled: true } });
    expect(screen.getByTestId('target').props.accessibilityState).toEqual({ disabled: true });
    await fireEvent.press(screen.getByTestId('target'));
    expect(onPress).not.toHaveBeenCalled();
  });

  it('keeps the 48 minimum when the caller style sets a smaller one', async () => {
    await renderTarget({ style: { minHeight: 20, minWidth: 20 } });
    expect(style()).toMatchObject({ minHeight: 48, minWidth: 48 });
  });

  it('dims while pressed', async () => {
    await renderTarget({ onPress: () => {} });
    expect(style().opacity).toBeUndefined();
    await screen.rerender(
      <TapTarget accessibilityRole="button" accessibilityLabel="Save" testID="target" testOnly_pressed>
        <Text>Save</Text>
      </TapTarget>,
    );
    expect(style().opacity).toBe(0.6);
  });

  it('reports enabled state and presses', async () => {
    const onPress = jest.fn();
    await renderTarget({ onPress });
    expect(screen.getByTestId('target').props.accessibilityState).toEqual({ disabled: false });
    await fireEvent.press(screen.getByTestId('target'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('shows a 2px focus-ring outline at 2px offset while focused, then removes it', async () => {
    const onFocus = jest.fn();
    const onBlur = jest.fn();
    await renderTarget({ onFocus, onBlur });
    expect(style().outlineWidth).toBeUndefined();

    await act(async () => fireEvent(screen.getByTestId('target'), 'focus', { nativeEvent: {} }));
    expect(style()).toMatchObject({
      outlineWidth: 2,
      outlineOffset: 2,
      outlineStyle: 'solid',
      outlineColor: colors.light.focusRing,
    });
    expect(onFocus).toHaveBeenCalledTimes(1);

    await act(async () => fireEvent(screen.getByTestId('target'), 'blur', { nativeEvent: {} }));
    expect(style().outlineWidth).toBeUndefined();
    expect(onBlur).toHaveBeenCalledTimes(1);
  });
});
