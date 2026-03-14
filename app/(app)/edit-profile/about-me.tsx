import { FormScreenLayout } from '@/components/layout/FormScreenLayout';
import { useProfileEditor } from '@/components/profile/useProfileEditor';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';
import { Textarea } from '@/components/ui/textarea';
import { Stack } from 'expo-router';
import { Camera } from 'lucide-react-native';
import { ActivityIndicator, Image, View } from 'react-native';

function EditorCard({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <View className="rounded-[28px] border border-border bg-muted/25 p-4">
      <View className="gap-1">
        <Text className="text-base font-semibold text-foreground">{title}</Text>
        {description ? <Text className="text-sm text-muted-foreground">{description}</Text> : null}
      </View>
      <View className="mt-4 gap-4">{children}</View>
    </View>
  );
}

export default function EditProfileAboutMeScreen() {
  const {
    profile,
    saving,
    height,
    setHeight,
    weight,
    setWeight,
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
    pricing,
    setPricing,
    cardImageUrl,
    cardImageUploading,
    pickCardImage,
    saveAboutMe,
  } = useProfileEditor();
  const isProvider = profile?.role === 'provider';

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
      <FormScreenLayout
        actions={
          <Button size="lg" onPress={saveAboutMe} disabled={saving}>
            <Text>{saving ? 'Đang lưu...' : 'Lưu hồ sơ của bạn'}</Text>
          </Button>
        }>
        <View className="gap-1 pt-24">
          <Text className="text-2xl font-bold text-foreground">Hồ sơ của bạn</Text>
          <Text className="text-sm text-muted-foreground">
            {isProvider
              ? 'Quản lý ảnh Nearby, ngoại hình và toàn bộ nội dung hồ sơ hiển thị cho người đi thuê.'
              : 'Hoàn thiện phần giới thiệu, ngoại hình và những điều bạn muốn hiển thị trong hồ sơ.'}
          </Text>
        </View>

        <View className="gap-4">
          {isProvider ? (
            <EditorCard
              title="Ảnh Nearby"
              description="Ảnh này sẽ được dùng làm ảnh chính dạng dọc 9:16 trong feed Nearby, giống bố cục video dọc.">
              <View className="overflow-hidden rounded-[28px] border border-border bg-background/70">
                <View style={{ aspectRatio: 9 / 16 }}>
                  {cardImageUrl ? (
                    <Image
                      source={{ uri: cardImageUrl }}
                      className="h-full w-full"
                      style={{ objectFit: 'cover' }}
                    />
                  ) : (
                    <View className="h-full items-center justify-center bg-muted/40 px-6">
                      <Text className="text-center text-sm leading-6 text-muted-foreground">
                        Chưa có ảnh Nearby. Hãy chọn một ảnh dọc rõ mặt, đúng vibe và đủ khoảng trống để crop kiểu TikTok.
                      </Text>
                    </View>
                  )}
                </View>
              </View>

              <Button size="lg" variant="outline" onPress={pickCardImage} disabled={cardImageUploading}>
                {cardImageUploading ? <ActivityIndicator size="small" /> : <Camera color="#6b7280" size={18} />}
                <Text>{cardImageUploading ? 'Đang tải ảnh lên...' : 'Cập nhật ảnh Nearby 9:16'}</Text>
              </Button>
            </EditorCard>
          ) : null}

          <EditorCard
            title="Ngoại hình"
            description="Những thông tin này được chuyển sang phần hồ sơ để dễ chỉnh cùng với ảnh và nội dung giới thiệu.">
            <View className="flex-row gap-3">
              <View className="flex-1 gap-2">
                <Label>Chiều cao (cm)</Label>
                <Input
                  value={height}
                  onChangeText={setHeight}
                  keyboardType="numeric"
                  placeholder="170"
                />
              </View>
              <View className="flex-1 gap-2">
                <Label>Cân nặng (kg)</Label>
                <Input
                  value={weight}
                  onChangeText={setWeight}
                  keyboardType="numeric"
                  placeholder="60"
                />
              </View>
            </View>
          </EditorCard>

          <EditorCard
            title="Nội dung hồ sơ"
            description={
              isProvider
                ? 'Các phần này sẽ tạo badge và nội dung hiển thị trong Nearby cũng như trang chi tiết hồ sơ.'
                : 'Các phần này mô tả bản thân và kỳ vọng của bạn cho buổi hẹn.'
            }>
            <View className="gap-2">
              <Label>Về bản thân</Label>
              <Textarea
                value={aboutSelf}
                onChangeText={setAboutSelf}
                placeholder={
                  isProvider
                    ? 'Giới thiệu về bạn, phong cách đi date, vibe hoặc kinh nghiệm...'
                    : 'Giới thiệu về bạn và kiểu buổi hẹn bạn mong muốn...'
                }
              />
            </View>

            <View className="gap-2">
              <Label>Ưu điểm</Label>
              <Textarea
                value={strengths}
                onChangeText={setStrengths}
                placeholder="Những điểm mạnh, điều bạn làm tốt hoặc điều khiến buổi hẹn thú vị hơn..."
              />
            </View>

            <View className="gap-2">
              <Label>Giới hạn</Label>
              <Textarea
                value={limits}
                onChangeText={setLimits}
                placeholder="Các giới hạn bạn không thoải mái, điều không chấp nhận trong buổi hẹn..."
              />
            </View>

            <View className="gap-2">
              <Label>Lưu ý</Label>
              <Textarea
                value={notes}
                onChangeText={setNotes}
                placeholder="Những điều cần báo trước, điều kiện thời gian, di chuyển, tác phong..."
              />
            </View>

            <View className="gap-2">
              <Label>Quyền lợi</Label>
              <Textarea
                value={benefits}
                onChangeText={setBenefits}
                placeholder="Những gì đối phương sẽ nhận được khi đi date cùng bạn..."
              />
            </View>

            {isProvider ? (
              <View className="gap-2">
                <Label>Giá cả</Label>
                <Textarea
                  value={pricing}
                  onChangeText={setPricing}
                  placeholder="Ví dụ: tuỳ char, tuỳ thời lượng, chưa gồm phí di chuyển..."
                />
              </View>
            ) : null}
          </EditorCard>
        </View>
      </FormScreenLayout>
    </>
  );
}
