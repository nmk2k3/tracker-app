// The settings-row radio (DESIGN.md settings-row): a labelled radio TapTarget with its
// checked state, an accent indicator when selected, and a divider except on the last row.
import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { RadioGroup, RadioRow } from './radio-row';

jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({ __esModule: true, default: () => 'light' }));

it('renders a labelled radio group whose rows expose their checked state', async () => {
  const onPress = jest.fn();
  await render(
    <RadioGroup label="Theme" testID="group">
      <RadioRow label="Light" detail="default" selected onPress={onPress} testID="row.light" />
      <RadioRow label="Dark" selected={false} onPress={onPress} last testID="row.dark" />
    </RadioGroup>,
  );
  expect(screen.getByTestId('group').props).toMatchObject({
    accessibilityRole: 'radiogroup',
    accessibilityLabel: 'Theme',
  });
  const light = screen.getByTestId('row.light');
  expect(light.props).toMatchObject({ accessibilityRole: 'radio', accessibilityLabel: 'Light, default' });
  expect(light.props.accessibilityState).toMatchObject({ checked: true });
  expect(screen.getByTestId('row.dark').props.accessibilityLabel).toBe('Dark');
  expect(screen.getByTestId('row.dark').props.accessibilityState).toMatchObject({ checked: false });
  expect(StyleSheet.flatten(light.props.style)).toMatchObject({ borderBottomWidth: 1, minHeight: 48 });
  expect(StyleSheet.flatten(screen.getByTestId('row.dark').props.style)).toMatchObject({ borderBottomWidth: 0 });
  expect(StyleSheet.flatten(screen.getByTestId('row.light.indicator').props.style)).toMatchObject({
    borderWidth: 6,
    borderColor: '#2F5D8A',
  });
  fireEvent.press(screen.getByTestId('row.dark'));
  expect(onPress).toHaveBeenCalledTimes(1);
});
