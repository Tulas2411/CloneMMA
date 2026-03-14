import { Text } from '@/components/ui/text';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function ChatScreen() {
  return (
    <SafeAreaView className="bg-background flex-1" edges={['top']}>
      <ScrollView className="flex-1" contentContainerClassName="p-4 gap-3">
        <Text className="text-2xl font-bold text-foreground">Trò chuyện</Text>
        <Text className="text-muted-foreground">Các cuộc hội thoại được đồng bộ theo thời gian thực bằng Supabase.</Text>

        <View className="gap-1 py-4">
          <Text className="text-foreground text-lg font-semibold">Chưa có cuộc trò chuyện</Text>
          <Text className="text-muted-foreground text-sm">Danh sách trò chuyện của bạn sẽ hiển thị tại đây.</Text>
          <Text className="text-muted-foreground text-sm">Màn hình đã sẵn sàng để tích hợp API thật.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
