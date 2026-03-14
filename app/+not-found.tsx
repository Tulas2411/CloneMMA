import { Link, Stack } from 'expo-router';
import { View } from 'react-native';
import { Text } from '@/components/ui/text';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Không tìm thấy' }} />
      <View>
        <Text>Màn hình này không tồn tại.</Text>

        <Link href="/">
          <Text>Quay về trang chủ!</Text>
        </Link>
      </View>
    </>
  );
}
