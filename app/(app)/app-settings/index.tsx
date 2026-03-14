import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';
import { getStoredAppTheme, setStoredAppTheme, type AppThemeSetting } from '@/lib/app-settings';
import { Stack } from 'expo-router';
import { useColorScheme } from 'nativewind';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const THEME_OPTIONS: { key: AppThemeSetting; label: string }[] = [
  { key: 'light', label: 'Sáng' },
  { key: 'dark', label: 'Tối' },
  { key: 'system', label: 'Hệ thống' },
];

export default function AppSettingsScreen() {
  const { setColorScheme } = useColorScheme();
  const [themeSetting, setThemeSetting] = useState<AppThemeSetting>('system');

  useEffect(() => {
    let mounted = true;

    const loadTheme = async () => {
      const storedTheme = await getStoredAppTheme();

      if (!mounted) {
        return;
      }

      setThemeSetting(storedTheme ?? 'system');
    };

    void loadTheme();

    return () => {
      mounted = false;
    };
  }, []);

  const handleChangeTheme = async (nextTheme: AppThemeSetting) => {
    setThemeSetting(nextTheme);
    setColorScheme(nextTheme);
    await setStoredAppTheme(nextTheme);
  };

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: '',
          headerShadowVisible: false,
          headerTransparent: true,
          headerBackButtonDisplayMode: 'minimal',
        }}
      />
      <SafeAreaView className="flex-1 bg-background pt-28" edges={['bottom', 'left', 'right']}>
        <ScrollView className="flex-1" contentContainerClassName="gap-4 px-4 py-6 pb-10">
          <View className="gap-1">
            <Text className="text-2xl font-bold text-foreground">Cài đặt ứng dụng</Text>
            <Text className="text-sm text-muted-foreground">
              Chọn giao diện sáng hoặc tối cho toàn bộ ứng dụng.
            </Text>
          </View>

          <View className="gap-2">
            <Label>Giao diện</Label>
            <View className="flex-row gap-2">
              {THEME_OPTIONS.map((item) => (
                <Button
                  key={item.key}
                  className="flex-1"
                  variant={themeSetting === item.key ? 'default' : 'outline'}
                  onPress={() => handleChangeTheme(item.key)}>
                  <Text>{item.label}</Text>
                </Button>
              ))}
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </>
  );
}
