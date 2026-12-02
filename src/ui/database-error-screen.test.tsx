import { fireEvent, render, screen } from '@testing-library/react-native';
import { getLocales } from 'expo-localization';

import en from '../../locales/en.json';
import vi from '../../locales/vi.json';
import { DatabaseErrorScreen } from './database-error-screen';

jest.mock('expo-localization', () => ({ getLocales: jest.fn() }));

const mockLocale = (languageTag: string) => (getLocales as jest.Mock).mockReturnValue([{ languageTag }]);

describe('DatabaseErrorScreen', () => {
  it.each([
    ['vi-VN', vi],
    ['en-US', en],
    ['fr-FR', en],
  ])('shows the %s device locale strings', async (tag, strings) => {
    mockLocale(tag);
    await render(<DatabaseErrorScreen onRetry={() => {}} />);
    expect(screen.getByText(strings.core.dbError.title)).toBeTruthy();
    expect(screen.getByText(strings.core.dbError.body)).toBeTruthy();
    expect(screen.getByRole('button', { name: strings.core.dbError.retry })).toBeTruthy();
  });

  it('calls onRetry when retry is pressed', async () => {
    mockLocale('en-US');
    const onRetry = jest.fn();
    await render(<DatabaseErrorScreen onRetry={onRetry} />);
    await fireEvent.press(screen.getByTestId('core.dbError.retry'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
