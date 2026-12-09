// The entry sheet's side switch (CAP-1, AD-3): "Khoản chi | Khoản thu", a compact pill
// track at the top of the sheet. The active side fills with its own colour (expense red,
// income green) and says its name, so colour is never the only signal. The category chips
// below show only that side's categories, so an entry's kind and category always agree.
import { Text, View } from 'react-native';

import { useT } from '../../../platform/i18n';
import { TapTarget } from '../../../ui/tap-target';
import { useTheme } from '../../../ui/theme';
import type { CategoryKind } from '../app/create-category';

const SIDES: readonly CategoryKind[] = ['expense', 'income'];
const SEGMENT_HEIGHT = 40;

export function KindToggle({ kind, onChange }: { kind: CategoryKind; onChange: (kind: CategoryKind) => void }) {
  const t = useT();
  const { colors, radius, spacing, typography } = useTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={t('finance.entry.side')}
      style={{
        flexDirection: 'row',
        alignSelf: 'center',
        borderRadius: radius.full,
        backgroundColor: colors.surfaceSunken,
        paddingHorizontal: spacing[1],
      }}
      testID="entry.kind"
    >
      {SIDES.map((side) => {
        const active = side === kind;
        const label = t(`finance.entry.${side}`);
        return (
          <TapTarget
            key={side}
            accessibilityRole="radio"
            accessibilityLabel={label}
            accessibilityState={{ checked: active }}
            onPress={() => onChange(side)}
            testID={`entry.kind.${side}`}
          >
            <View
              style={{
                height: SEGMENT_HEIGHT,
                justifyContent: 'center',
                paddingHorizontal: spacing[5],
                borderRadius: radius.full,
                backgroundColor: active ? colors[side] : 'transparent',
              }}
              testID={`entry.kind.${side}.fill`}
            >
              <Text style={[typography.label, { color: active ? colors.onAccent : colors.inkSecondary }]}>{label}</Text>
            </View>
          </TapTarget>
        );
      })}
    </View>
  );
}
