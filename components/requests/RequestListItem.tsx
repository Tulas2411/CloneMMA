import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Text } from '@/components/ui/text';
import { formatRequestPrice, formatRequestSchedule, type RentalRequest } from '@/lib/requests';
import { CalendarClock, MapPin, Sparkles, Trash2, UserRoundPen, Users } from 'lucide-react-native';
import { View } from 'react-native';

type RequestListItemProps = {
  request: RentalRequest;
  onEdit: () => void;
  onDelete: () => void;
};

function getStatusLabel(status: RentalRequest['status']) {
  if (status === 'closed') {
    return 'Đã đóng';
  }

  if (status === 'expired') {
    return 'Hết hạn';
  }

  return 'Đang mở';
}

function getStatusTone(status: RentalRequest['status']) {
  if (status === 'closed') {
    return 'bg-muted text-muted-foreground';
  }

  if (status === 'expired') {
    return 'bg-destructive/10 text-destructive';
  }

  return 'bg-primary/10 text-primary';
}

export function RequestListItem({ request, onEdit, onDelete }: RequestListItemProps) {
  return (
    <View className="overflow-hidden rounded-2xl border border-border bg-background">
      <View className="gap-3 px-4 py-4">
        <View className="flex-row items-start gap-3">
          <View className="flex-1 gap-1">
            <Text className="text-base font-semibold text-foreground">{request.title}</Text>
            <Text className="text-sm text-muted-foreground" numberOfLines={2}>
              {request.description}
            </Text>
          </View>
          <View className={`rounded-full px-3 py-1 ${getStatusTone(request.status)}`}>
            <Text className="text-xs font-semibold">{getStatusLabel(request.status)}</Text>
          </View>
        </View>

        <View className="gap-2">
          <View className="flex-row items-center gap-2">
            <CalendarClock color="#6b7280" size={16} />
            <Text className="flex-1 text-sm text-muted-foreground">
              {formatRequestSchedule(request.time_start, request.time_end)}
            </Text>
          </View>
          <View className="flex-row items-center gap-2">
            <MapPin color="#6b7280" size={16} />
            <Text className="flex-1 text-sm text-muted-foreground">
              {request.location_label ?? 'Dùng vị trí đã lưu'}
            </Text>
          </View>
          <View className="flex-row items-center gap-2">
            <Sparkles color="#6b7280" size={16} />
            <Text className="flex-1 text-sm text-muted-foreground">{formatRequestPrice(request)}</Text>
          </View>
          <View className="flex-row items-center gap-2">
            <Users color="#6b7280" size={16} />
            <Text className="flex-1 text-sm text-muted-foreground">
              {request.application_count} ứng viên • {request.benefits ?? request.requirements}
            </Text>
          </View>
        </View>
      </View>

      <Separator />

      <View className="flex-row gap-3 px-4 py-3">
        <Button variant="outline" className="flex-1 rounded-2xl" onPress={onEdit}>
          <UserRoundPen color="#111827" size={16} />
          <Text>Sửa</Text>
        </Button>
        <Button variant="outline" className="flex-1 rounded-2xl border-destructive/40" onPress={onDelete}>
          <Trash2 color="#dc2626" size={16} />
          <Text className="text-destructive">Xóa</Text>
        </Button>
      </View>
    </View>
  );
}
