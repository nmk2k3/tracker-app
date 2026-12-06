import { NativeTabs } from 'expo-router/native-tabs';

import { useT } from '@/platform/i18n';
import { useTheme } from '@/ui/theme';

// Platform-native tab bar (UX-DR31). Icons are Phosphor glyphs prerendered by
// tools/generate-tab-icons.mjs: a template PNG on iOS, a vector drawable on Android
// (copied into res/drawable by plugins/with-tab-icons.js).
export default function TabsLayout() {
  const t = useT();
  const { colors, typography } = useTheme();
  const label = typography.tabLabel;

  return (
    <NativeTabs
      backgroundColor={colors.surfaceBase}
      shadowColor={colors.borderHairline}
      tintColor={colors.inkPrimary}
      indicatorColor={colors.surfaceSunken}
      rippleColor={colors.surfaceSunken}
      iconColor={{ default: colors.inkSecondary, selected: colors.inkPrimary }}
      labelStyle={{
        default: { ...label, color: colors.inkSecondary },
        selected: { ...label, color: colors.inkPrimary },
      }}
    >
      <NativeTabs.Trigger name="index" testID="tab.home">
        <NativeTabs.Trigger.Icon
          src={require('../../assets/tab-icons/ios/tab-home.png')}
          drawable="tab_home"
          renderingMode="template"
        />
        <NativeTabs.Trigger.Label>{t('core.nav.home')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
