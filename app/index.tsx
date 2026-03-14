import { useAuth } from '@/components/AuthProvider';
import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { configureReanimatedLogger, ReanimatedLogLevel } from 'react-native-reanimated';

export default function IndexScreen() {
  const { session, isLoading, isProfileLoading } = useAuth();

  configureReanimatedLogger({
    level: ReanimatedLogLevel.warn,
    strict: false // tắt strict mode
  })

  if (isLoading || (session && isProfileLoading)) {
    return (
      <View className="bg-background flex-1 items-center justify-center">
        <ActivityIndicator />
      </View>
    );
  }

  if (!session) {
    return <Redirect href="/(auth)/login" />;
  }

  return <Redirect href="/(app)/(tabs)/nearby" />;
}
