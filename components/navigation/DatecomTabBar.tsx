import { LiquidGlassTabShell } from '@/components/navigation/liquid-glass/LiquidGlassTabShell';
import { Text } from '@/components/ui/text';
import { THEME } from '@/lib/theme';
import { cn } from '@/lib/utils';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useColorScheme } from 'nativewind';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pressable, View } from 'react-native';

export function DatecomTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { colorScheme } = useColorScheme();
  const palette = THEME[colorScheme ?? 'light'];

  return (
    <View className="bg-background px-4 pt-2" style={{ paddingBottom: Math.max(insets.bottom, 12) }}>
      <LiquidGlassTabShell>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const isFocused = state.index === index;

          const label =
            typeof options.tabBarLabel === 'string'
              ? options.tabBarLabel
              : typeof options.title === 'string'
                ? options.title
                : route.name;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          const iconColor = isFocused ? palette.primaryForeground : palette.mutedForeground;
          const icon = options.tabBarIcon?.({
            focused: isFocused,
            color: iconColor,
            size: 18,
          });

          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityLabel={options.tabBarAccessibilityLabel}
              accessibilityState={isFocused ? { selected: true } : {}}
              testID={options.tabBarButtonTestID}
              className={cn(
                'flex-1 items-center justify-center gap-1 rounded-xl px-2 py-2',
                isFocused ? 'bg-primary/95' : 'bg-transparent'
              )}
              onLongPress={onLongPress}
              onPress={onPress}>
              {icon}
              <Text
                className={cn(
                  'text-xs font-semibold',
                  isFocused ? 'text-primary-foreground' : 'text-muted-foreground'
                )}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </LiquidGlassTabShell>
    </View>
  );
}
