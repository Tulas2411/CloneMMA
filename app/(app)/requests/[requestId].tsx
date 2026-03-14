import { FormScreenLayout } from '@/components/layout/FormScreenLayout';
import { useRequestEditor } from '@/components/requests/useRequestEditor';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';
import { Textarea } from '@/components/ui/textarea';
import { Stack, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { Check, X } from 'lucide-react-native';

export default function RequestEditorScreen() {
  const params = useLocalSearchParams<{ requestId?: string | string[], providerId?: string | string[] }>();
  const requestIdParam = Array.isArray(params.requestId) ? params.requestId[0] : params.requestId;
  const requestId = requestIdParam ?? 'new';
  const providerId = params.providerId as string;
  const {
    isEditing,
    loading,
    saving,
    title,
    setTitle,
    description,
    setDescription,
    requirements,
    setRequirements,
    locationLabel,
    setLocationLabel,
    price,
    setPrice,
    pricing,
    setPricing,
    aboutSelf,
    setAboutSelf,
    strengths,
    setStrengths,
    limits,
    setLimits,
    notes,
    setNotes,
    benefits,
    setBenefits,
    status,
    setStatus,
    startDate,
    setStartDate,
    startTime,
    setStartTime,
    endDate,
    setEndDate,
    endTime,
    setEndTime,
    latitude,
    longitude,
    locationLoading,
    locationError,
    captureLocation,
    save,
  } = useRequestEditor(requestId, providerId);

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: '',
          headerShadowVisible: false,
          headerBackButtonDisplayMode: 'minimal',
        }}
      />
      <FormScreenLayout
        actions={
          <Button size="lg" onPress={save} disabled={saving || loading}>
            <Text>{saving ? 'Đang lưu...' : isEditing ? 'Lưu yêu cầu' : 'Tạo yêu cầu'}</Text>
          </Button>
        }>
        {loading ? (
          <View className="flex-1 items-center justify-center py-10">
            <ActivityIndicator />
          </View>
        ) : (
          <>
            <View className="gap-1">
              <Text className="text-2xl font-bold text-foreground">
                {isEditing ? 'Chỉnh sửa yêu cầu' : 'Tạo yêu cầu mới'}
              </Text>
              <Text className="text-sm text-muted-foreground">
                {isEditing
                  ? 'Cập nhật nội dung, địa điểm và trạng thái của yêu cầu thuê.'
                  : 'Một số mục sẽ tự lấy từ phần Về tôi hiện tại của bạn, bạn có thể chỉnh riêng cho yêu cầu này.'}
              </Text>
            </View>

            {isEditing ? (
              <View className="gap-2">
                <Label>Trạng thái</Label>
                <View className="flex-row gap-2">
                  {[
                    { key: 'active', label: 'Đang mở' },
                    { key: 'closed', label: 'Đã đóng' },
                  ].map((item) => (
                    <Button
                      key={item.key}
                      className="flex-1"
                      variant={status === item.key ? 'default' : 'outline'}
                      onPress={() => setStatus(item.key as 'active' | 'closed')}>
                      <Text>{item.label}</Text>
                    </Button>
                  ))}
                </View>
              </View>
            ) : null}

            <View className="gap-4">
              <View className="gap-2">
                <Label>Tiêu đề yêu cầu</Label>
                <Input value={title} onChangeText={setTitle} placeholder="Ví dụ: Tìm bạn đồng hành đi study cafe" />
              </View>

              <View className="gap-2">
                <Label>Mô tả buổi hẹn</Label>
                <Textarea
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Bạn muốn buổi hẹn diễn ra như thế nào, vibe ra sao, cần chuẩn bị gì..."
                />
              </View>

              <View className="gap-2">
                <Label>Yêu cầu đối phương</Label>
                <Textarea
                  value={requirements}
                  onChangeText={setRequirements}
                  placeholder="Mô tả người đồng hành bạn đang tìm: vibe, chiều cao, phong cách, roleplay..."
                />
              </View>

              <View className="gap-2">
                <Label>Địa điểm hiển thị</Label>
                <Input
                  value={locationLabel}
                  onChangeText={setLocationLabel}
                  placeholder="Ví dụ: Hà Nội, Quận 1, khu vực thư viện..."
                />
                <Button
                  variant="outline"
                  className="justify-between rounded-2xl px-4"
                  onPress={captureLocation}
                  disabled={locationLoading}>
                  <Text>{locationLoading ? 'Đang cập nhật vị trí' : 'Dùng vị trí hiện tại'}</Text>
                </Button>
                <View className="flex-row items-center gap-2">
                  {latitude !== null && longitude !== null ? (
                    <>
                      <Check color="#16a34a" size={16} />
                      <Text className="text-sm text-green-600">Đã lưu vị trí cho yêu cầu</Text>
                    </>
                  ) : (
                    <>
                      <X color="#dc2626" size={16} />
                      <Text className="text-sm text-destructive">
                        {locationError || 'Chưa lưu vị trí cho yêu cầu'}
                      </Text>
                    </>
                  )}
                </View>
              </View>

              <View className="gap-3">
                <Label>Thời gian</Label>
                <View className="flex-row gap-2">
                  <View className="flex-1 gap-2">
                    <Label className="text-xs text-muted-foreground">Ngày bắt đầu</Label>
                    <Input value={startDate} onChangeText={setStartDate} placeholder="2026-03-14" />
                  </View>
                  <View className="flex-1 gap-2">
                    <Label className="text-xs text-muted-foreground">Giờ bắt đầu</Label>
                    <Input value={startTime} onChangeText={setStartTime} placeholder="18:30" />
                  </View>
                </View>
                <View className="flex-row gap-2">
                  <View className="flex-1 gap-2">
                    <Label className="text-xs text-muted-foreground">Ngày kết thúc</Label>
                    <Input value={endDate} onChangeText={setEndDate} placeholder="2026-03-14" />
                  </View>
                  <View className="flex-1 gap-2">
                    <Label className="text-xs text-muted-foreground">Giờ kết thúc</Label>
                    <Input value={endTime} onChangeText={setEndTime} placeholder="21:00" />
                  </View>
                </View>
              </View>

              <View className="flex-row gap-2">
                <View className="flex-1 gap-2">
                  <Label>Ngân sách dự kiến</Label>
                  <Input value={price} onChangeText={setPrice} keyboardType="numeric" placeholder="500000" />
                </View>
                <View className="flex-1 gap-2">
                  <Label>Ghi chú giá cả</Label>
                  <Input
                    value={pricing}
                    onChangeText={setPricing}
                    placeholder="Ví dụ: có thể tip thêm hoặc thương lượng"
                  />
                </View>
              </View>

              <View className="gap-2">
                <Label>Về bản thân</Label>
                <Textarea
                  value={aboutSelf}
                  onChangeText={setAboutSelf}
                  placeholder="Giới thiệu ngắn về bạn trong bối cảnh của yêu cầu này..."
                />
              </View>

              <View className="gap-2">
                <Label>Ưu điểm</Label>
                <Textarea
                  value={strengths}
                  onChangeText={setStrengths}
                  placeholder="Điểm mạnh hoặc điều khiến buổi hẹn với bạn dễ chịu hơn..."
                />
              </View>

              <View className="gap-2">
                <Label>Giới hạn</Label>
                <Textarea
                  value={limits}
                  onChangeText={setLimits}
                  placeholder="Các giới hạn bạn không thoải mái hoặc không chấp nhận..."
                />
              </View>

              <View className="gap-2">
                <Label>Lưu ý</Label>
                <Textarea
                  value={notes}
                  onChangeText={setNotes}
                  placeholder="Các lưu ý về lịch, di chuyển, tác phong, cọc hoặc roleplay..."
                />
              </View>

              <View className="gap-2">
                <Label>Quyền lợi</Label>
                <Textarea
                  value={benefits}
                  onChangeText={setBenefits}
                  placeholder="Những gì đối phương nhận được khi nhận yêu cầu của bạn..."
                />
              </View>
            </View>
          </>
        )}
      </FormScreenLayout>
    </>
  );
}
