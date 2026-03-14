import { useAuth } from '@/components/AuthProvider';
import { RequestListItem } from '@/components/requests/RequestListItem';
import ProviderTimeTable from '@/components/timetable/ProviderTimeTable';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { deleteRequest, listMyRequests, type RentalRequest } from '@/lib/requests';
import { useFocusEffect } from '@react-navigation/native';
import { router } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function HubScreen() {
  const { session, profile } = useAuth();
  const isProvider = profile?.role === 'provider';
  const [requests, setRequests] = useState<RentalRequest[]>([]);
  const [loading, setLoading] = useState(false);

  const loadRequests = useCallback(async () => {
    if (isProvider || !session?.user) {
      return;
    }

    setLoading(true);

    try {
      const response = await listMyRequests(session.user.id);
      setRequests(response.requests);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Không thể tải danh sách yêu cầu.';
      Alert.alert('Tải dữ liệu thất bại', message);
    } finally {
      setLoading(false);
    }
  }, [isProvider, session?.user]);

  useFocusEffect(
    useCallback(() => {
      void loadRequests();
    }, [loadRequests])
  );

  const handleDeleteRequest = useCallback(
    (requestId: string) => {
      Alert.alert('Xóa yêu cầu', 'Yêu cầu này sẽ bị xóa vĩnh viễn.', [
        {
          text: 'Hủy',
          style: 'cancel',
        },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              try {
                await deleteRequest(requestId);
                await loadRequests();
              } catch (error) {
                const message = error instanceof Error ? error.message : 'Không thể xóa yêu cầu.';
                Alert.alert('Xóa thất bại', message);
              }
            })();
          },
        },
      ]);
    },
    [loadRequests]
  );

  if (isProvider) {
    return (
      <SafeAreaView className="flex-1 bg-background" edges={['top']}>
        <ScrollView className="flex-1" contentContainerClassName="p-4 gap-3">
          <Text className="text-2xl font-bold text-foreground">Lịch của bạn</Text>
          <Text className="text-muted-foreground">
            Chỉnh sửa thủ công những ngày và khung giờ bạn có thể bắt đầu nhận date.
          </Text>

          <View className="gap-1 py-4">
            <ProviderTimeTable />
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <ScrollView className="flex-1" contentContainerClassName="gap-4 p-4 pb-32">
        <View className="flex-row items-center justify-between gap-3">
          <Text className="text-2xl font-bold text-foreground">Yêu cầu</Text>
          <Button size="sm" onPress={() => router.push('/(app)/requests/new')}>
            <Icon as={Plus} size={16} className="text-primary-foreground" />
            <Text>Thêm</Text>
          </Button>
        </View>

        {loading ? (
          <View className="items-center justify-center py-8">
            <ActivityIndicator />
          </View>
        ) : requests.length === 0 ? (
          <View className="py-6">
            <Text className="text-sm text-muted-foreground">Chưa có yêu cầu nào.</Text>
          </View>
        ) : (
          <View className="gap-3">
            {requests.map((request) => (
              <RequestListItem
                key={request.id}
                request={request}
                onEdit={() => router.push(`/(app)/requests/${request.id}`)}
                onDelete={() => handleDeleteRequest(request.id)}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
