import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { Link, Stack } from 'expo-router';
import { ScrollView, View } from 'react-native';

export default function EditProfileScreen() {
  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: 'Chỉnh sửa hồ sơ' }} />
      <ScrollView className="flex-1 bg-background" contentContainerClassName="gap-4 p-4 pb-12">
        <View className="gap-1">
          <Text className="text-2xl font-bold text-foreground">Chỉnh sửa hồ sơ</Text>
          <Text className="text-sm text-muted-foreground">
            Tách riêng phần thông tin cơ bản và phần giới thiệu để chỉnh sửa dễ hơn.
          </Text>
        </View>

        <View className="gap-3">
          <Link href="/(app)/edit-profile/basic" asChild>
            <Button
              variant="outline"
              className="h-auto items-start justify-start gap-1 rounded-2xl px-4 py-4">
              <Text className="text-base font-semibold">Thông tin cơ bản</Text>
              <Text className="text-sm text-muted-foreground">
                Họ tên, tuổi, giới tính, số điện thoại, ẩn danh và vị trí hiện tại.
              </Text>
            </Button>
          </Link>

          <Link href="/(app)/edit-profile/about-me" asChild>
            <Button
              variant="outline"
              className="h-auto items-start justify-start gap-1 rounded-2xl px-4 py-4">
              <Text className="text-base font-semibold">Hồ sơ của bạn</Text>
              <Text className="text-sm text-muted-foreground">
                Ảnh Nearby, ngoại hình, giới thiệu, ưu điểm, giới hạn và giá cả theo vai trò.
              </Text>
            </Button>
          </Link>
        </View>
      </ScrollView>
    </>
  );
}
