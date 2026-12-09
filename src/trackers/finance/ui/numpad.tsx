// DESIGN.md numpad-key grid (AD-5): 3×4 keys, 56px high. `keys` draws each key on
// `surface-sunken`; `bare` (first-launch setup) draws only the digits, with no fills and
// no gaps, press feedback coming from the tap target alone. The bottom row is `000` · 0 · backspace for zero-decimal currencies, or the locale decimal
// separator · 0 · backspace otherwise. Long-press on backspace clears; screen-reader
// users get the same as a "clear" accessibility action on that key. Key presses go
// to the shared reducer in platform/format; this component holds no amount state.
import { Text, View } from 'react-native';

import { decimalSeparator, type NumpadKey } from '../../../platform/format';
import { useT, type Language } from '../../../platform/i18n';
import { Icon } from '../../../ui/icons';
import { TapTarget } from '../../../ui/tap-target';
import { useTheme } from '../../../ui/theme';

export const KEY_HEIGHT = 56;

type PadKey = Exclude<NumpadKey, 'clear'>;
export type NumpadAppearance = 'keys' | 'bare';

export function Numpad({
  exponent,
  language,
  onKey,
  appearance = 'keys',
  testIDPrefix,
}: {
  exponent: number;
  language: Language;
  onKey: (key: NumpadKey) => void;
  appearance?: NumpadAppearance;
  /** Key testIDs are `<prefix>.<key>`, e.g. `setup.numpad.000`. */
  testIDPrefix: string;
}) {
  const t = useT();
  const { colors, radius, spacing, typography } = useTheme();
  const bare = appearance === 'bare';
  const gap = bare ? 0 : spacing[2];
  const rows: PadKey[][] = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
    [exponent === 0 ? '000' : 'decimal', '0', 'backspace'],
  ];
  const glyph = (key: Exclude<PadKey, 'backspace'>) => (key === 'decimal' ? decimalSeparator(language) : key);
  const label = (key: PadKey) =>
    key === 'backspace'
      ? t('finance.numpad.backspace')
      : key === 'decimal'
        ? t('finance.numpad.decimal')
        : key === '000'
          ? t('finance.numpad.thousand')
          : key;

  return (
    <View style={{ gap }} testID={`${testIDPrefix}`}>
      {rows.map((row) => (
        <View key={row.join()} style={{ flexDirection: 'row', gap }}>
          {row.map((key) => (
            <TapTarget
              key={key}
              accessibilityRole="button"
              accessibilityLabel={label(key)}
              onPress={() => onKey(key)}
              onLongPress={key === 'backspace' ? () => onKey('clear') : undefined}
              accessibilityActions={
                key === 'backspace' ? [{ name: 'clear', label: t('finance.numpad.clear') }] : undefined
              }
              onAccessibilityAction={
                key === 'backspace'
                  ? (event) => {
                      if (event.nativeEvent.actionName === 'clear') onKey('clear');
                    }
                  : undefined
              }
              testID={`${testIDPrefix}.${key}`}
              style={{
                flex: 1,
                height: KEY_HEIGHT,
                borderRadius: radius.md,
                backgroundColor: bare ? undefined : colors.surfaceSunken,
              }}
            >
              {key === 'backspace' ? (
                <Icon name="backspace" color={colors.inkPrimary} size={26} />
              ) : (
                <Text style={[typography.numpad, { color: colors.inkPrimary }]}>{glyph(key)}</Text>
              )}
            </TapTarget>
          ))}
        </View>
      ))}
    </View>
  );
}
