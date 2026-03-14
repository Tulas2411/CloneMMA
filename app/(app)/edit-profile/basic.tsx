import { FormScreenLayout } from '@/components/layout/FormScreenLayout';
import { useProfileEditor } from '@/components/profile/useProfileEditor';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Text } from '@/components/ui/text';
import { Stack } from 'expo-router';
import { Check, X } from 'lucide-react-native';
import { View } from 'react-native';

export default function EditProfileBasicScreen() {
  const {
    profile,
    saving,
    name,
    setName,
    age,
    setAge,
    gender,
    setGender,
    phoneNumber,
    setPhoneNumber,
    isAnonymous,
    setIsAnonymous,
    latitude,
    longitude,
    locationLoading,
    locationError,
    captureLocation,
    saveBasicInformation,
  } = useProfileEditor();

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
          <Button size="lg" onPress={saveBasicInformation} disabled={saving}>
            <Text>{saving ? 'Đang lưu...' : 'Lưu thông tin cơ bản'}</Text>
          </Button>
        }>
        <View className="gap-1 pt-24">
          <Text className="text-2xl font-bold text-foreground">Thông tin cơ bản</Text>
          <Text className="text-sm text-muted-foreground">
            Cập nhật thông tin hiển thị, liên hệ và vị trí của bạn.
          </Text>
        </View>

        <View className="gap-4">
          <View className="gap-2">
            <Label>Vai trò</Label>
            <View className="rounded-2xl border border-border bg-muted/30 p-3">
              <Text className="text-sm font-medium text-foreground">
                {profile?.role === 'provider' ? 'Người cung cấp' : 'Người thuê'}
              </Text>
              <Text className="text-xs text-muted-foreground">
                Vai trò được khóa sau khi đăng ký.
              </Text>
            </View>
          </View>

          <View className="gap-2">
            <Label>Họ tên</Label>
            <Input value={name} onChangeText={setName} placeholder="Họ và tên" />
          </View>

          <View className="gap-2">
            <Label>Tuổi</Label>
            <Input value={age} onChangeText={setAge} keyboardType="numeric" placeholder="18" />
          </View>

          <View className="gap-2">
            <Label>Giới tính</Label>
            <View className="flex-row gap-2">
              {[
                { key: 'male', label: 'Nam' },
                { key: 'female', label: 'Nữ' },
                { key: 'other', label: 'Khác' },
              ].map((item) => (
                <Button
                  key={item.key}
                  className="flex-1"
                  variant={gender === item.key ? 'default' : 'outline'}
                  onPress={() => setGender(item.key)}>
                  <Text>{item.label}</Text>
                </Button>
              ))}
            </View>
          </View>

          <View className="gap-2">
            <Label>Số điện thoại</Label>
            <Input
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              keyboardType="phone-pad"
              placeholder="0987 654 321"
            />
          </View>

          <View className="gap-2">
            <Label>Ẩn danh</Label>
            <View className="flex-row items-center justify-between rounded-2xl border border-border bg-muted/30 p-3">
              <View className="flex-1 gap-1 pr-4">
                <Text className="text-sm font-medium text-foreground">
                  Ẩn tên khi hiển thị công khai
                </Text>
                <Text className="text-xs text-muted-foreground">
                  Bật nếu bạn muốn hồ sơ hiển thị theo chế độ ẩn danh ở các màn công khai.
                </Text>
              </View>
              <Switch checked={isAnonymous} onCheckedChange={setIsAnonymous} />
            </View>
          </View>

          <View className="gap-2">
            <Label>Vị trí</Label>
            <Button
              variant="outline"
              className="justify-between rounded-2xl px-4"
              onPress={captureLocation}
              disabled={locationLoading}>
              <Text>{locationLoading ? 'Đang cập nhật vị trí' : 'Cập nhật vị trí'}</Text>
            </Button>
            <View className="flex-row items-center gap-2">
              {latitude !== null && longitude !== null ? (
                <>
                  <Check color="#16a34a" size={16} />
                  <Text className="text-sm text-green-600">Đã lưu vị trí</Text>
                </>
              ) : (
                <>
                  <X color="#dc2626" size={16} />
                  <Text className="text-sm text-destructive">
                    {locationError || 'Chưa lưu vị trí'}
                  </Text>
                </>
              )}
            </View>
          </View>
        </View>
      </FormScreenLayout>
    </>
  );
}
