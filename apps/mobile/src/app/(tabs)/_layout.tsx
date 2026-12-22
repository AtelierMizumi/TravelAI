import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenBoundary } from '@/components/route-error';
import { TabIcon } from '@/components/tab-icon';
import { useCompactNavigation } from '@/hooks/use-compact-navigation';
import { useTheme } from '@/context/theme';
import { primaryTabs } from '@/navigation/tabs';

export default function TabsLayout() {
  const compact = useCompactNavigation();
  const insets = useSafeAreaInsets();
  const { tokens } = useTheme();
  return <Tabs backBehavior="history" screenLayout={({ children }) => <ScreenBoundary>{children}</ScreenBoundary>} safeAreaInsets={{ top: 0, bottom: compact ? insets.bottom : 0 }} screenOptions={{
    headerShown: false, lazy: true, popToTopOnBlur: false, animation: 'none',
    tabBarHideOnKeyboard: true,
    tabBarActiveTintColor: tokens.accent, tabBarInactiveTintColor: tokens.muted,
    tabBarActiveBackgroundColor: tokens.surfaceAlt,
    tabBarItemStyle: { borderRadius: 14, marginHorizontal: 2, marginVertical: 4 },
    // Margin and max width take back the item's own padding, so wide system fonts still fit at 360 px.
    tabBarLabelStyle: { fontSize: 10, lineHeight: 15, fontWeight: '600', marginHorizontal: -5, maxWidth: '115%' },
    tabBarStyle: compact ? { height: 64 + insets.bottom, paddingTop: 2, paddingBottom: insets.bottom, backgroundColor: tokens.surface, borderTopColor: tokens.border, borderTopWidth: 1, elevation: 3, shadowColor: tokens.night, shadowOpacity: 0.08, shadowRadius: 8 } : { display: 'none' },
    sceneStyle: { backgroundColor: 'transparent' },
  }}>
    {primaryTabs.map(tab => <Tabs.Screen key={tab.id} name={tab.screen} options={{
      title: tab.label, tabBarAccessibilityLabel: tab.label,
      tabBarIcon: ({ focused, color }) => <TabIcon icon={tab.icon} morph={'morph' in tab ? tab.morph : undefined} focused={focused} color={typeof color === 'string' ? color : tokens.accent} />,
    }} />)}
  </Tabs>;
}
