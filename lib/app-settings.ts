import AsyncStorage from '@react-native-async-storage/async-storage';

export type AppThemeSetting = 'light' | 'dark' | 'system';

const APP_THEME_STORAGE_KEY = 'datecom:theme';

export async function getStoredAppTheme(): Promise<AppThemeSetting | null> {
  const value = await AsyncStorage.getItem(APP_THEME_STORAGE_KEY);

  if (value === 'light' || value === 'dark' || value === 'system') {
    return value;
  }

  return null;
}

export async function setStoredAppTheme(theme: AppThemeSetting) {
  await AsyncStorage.setItem(APP_THEME_STORAGE_KEY, theme);
}
