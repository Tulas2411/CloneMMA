import { FormScreenLayout } from '@/components/layout/FormScreenLayout';
import { useAuth } from '@/components/AuthProvider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';
import { signUpWithEmail } from '@/lib/auth';
import { upsertProfile, type UserRole } from '@/lib/profile';
import { Redirect, Stack } from 'expo-router';
import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import { Alert, View } from 'react-native';

export default function SignupScreen() {
  const { session, refreshProfile } = useAuth();

  const [loading, setLoading] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | 'other'>('other');
  const [role, setRole] = useState<UserRole>('renter');

  useEffect(() => {
    void captureLocation();
  }, []);

  if (session) {
    return <Redirect href="/(app)/(tabs)/nearby" />;
  }

  const captureLocation = async () => {
    setLocationLoading(true);
    setLocationError('');

    try {
      const permission = await Location.requestForegroundPermissionsAsync();

      if (permission.status !== 'granted') {
        setLocationError('Bạn đã từ chối quyền truy cập vị trí.');
        setLatitude(null);
        setLongitude(null);
        return;
      }

      const current = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      setLatitude(current.coords.latitude);
      setLongitude(current.coords.longitude);
    } catch {
      setLocationError('Không thể lấy vị trí. Vui lòng thử lại.');
      setLatitude(null);
      setLongitude(null);
    } finally {
      setLocationLoading(false);
    }
  };

  const handleSignUp = async () => {
    const parsedAge = Number(age);

    if (!name.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập họ tên.');
      return;
    }

    if (!Number.isFinite(parsedAge) || parsedAge < 18) {
      Alert.alert('Tuổi không hợp lệ', 'Tuổi phải là số và từ 18 trở lên.');
      return;
    }

    if (latitude === null || longitude === null) {
      Alert.alert('Cần vị trí', 'Vui lòng cấp quyền vị trí để tiếp tục đăng ký.');
      return;
    }

    setLoading(true);

    try {
      const { user, session } = await signUpWithEmail({
        email,
        password,
        name,
        age: parsedAge,
        gender,
        role,
        latitude,
        longitude,
      });

      if (session && user) {
        await upsertProfile(user.id, {
          role,
          name,
          age: parsedAge,
          gender,
          latitude,
          longitude,
        });
        await refreshProfile();
      } else {
        Alert.alert(
          'Xác minh email',
          'Vui lòng kiểm tra hộp thư để xác nhận tài khoản trước khi đăng nhập.'
        );
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Đăng ký thất bại';
      Alert.alert('Không thể tạo tài khoản', message);
    } finally {
      setLoading(false);
    }
  };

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
        contentContainerClassName="py-8"
        actions={
          <Button size="lg" disabled={loading} onPress={handleSignUp}>
            <Text>{loading ? 'Vui lòng chờ...' : 'Tạo tài khoản'}</Text>
          </Button>
        }>
        <View className="mx-auto w-full max-w-xl gap-6">
          <View className="gap-2">
            <Text className="text-3xl font-bold text-foreground">Tạo tài khoản</Text>
            <Text className="text-muted-foreground">
              Nhập thông tin cơ bản trước, cập nhật chi tiết sau trong Cài đặt.
            </Text>
          </View>

          <View className="gap-4">
            <View className="gap-1">
              <Text className="text-xl font-semibold text-foreground">Đăng ký</Text>
              <Text className="text-sm text-muted-foreground">
                Vị trí sẽ được tự động lấy từ thiết bị của bạn.
              </Text>
            </View>

            <View className="gap-2">
              <Label>Email</Label>
              <Input
                autoCapitalize="none"
                keyboardType="email-address"
                placeholder="email@diachi.com"
                value={email}
                onChangeText={setEmail}
              />
            </View>

            <View className="gap-2">
              <Label>Mật khẩu</Label>
              <Input
                autoCapitalize="none"
                secureTextEntry
                placeholder="Mật khẩu"
                value={password}
                onChangeText={setPassword}
              />
            </View>

            <View className="gap-2">
              <Label>Họ tên</Label>
              <Input placeholder="Họ và tên" value={name} onChangeText={setName} />
            </View>

            <View className="gap-2">
              <Label>Tuổi</Label>
              <Input keyboardType="numeric" placeholder="18" value={age} onChangeText={setAge} />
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
                    onPress={() => setGender(item.key as 'male' | 'female' | 'other')}>
                    <Text>{item.label}</Text>
                  </Button>
                ))}
              </View>
            </View>

            <View className="gap-2">
              <Label>Vai trò</Label>
              <View className="flex-row gap-2">
                <Button
                  className="flex-1"
                  variant={role === 'renter' ? 'default' : 'outline'}
                  onPress={() => setRole('renter')}>
                  <Text>Người thuê</Text>
                </Button>
                <Button
                  className="flex-1"
                  variant={role === 'provider' ? 'default' : 'outline'}
                  onPress={() => setRole('provider')}>
                  <Text>Người cung cấp</Text>
                </Button>
              </View>
            </View>

            <View className="gap-2 rounded-2xl border border-border bg-muted/30 p-3">
              <Text className="text-sm font-medium text-foreground">Trạng thái vị trí</Text>
              <Text className="text-sm text-muted-foreground">
                {locationLoading
                  ? 'Đang lấy vị trí hiện tại...'
                  : latitude !== null && longitude !== null
                    ? 'Đã lưu vị trí'
                    : locationError || 'Chưa có vị trí.'}
              </Text>
              <Button
                size="sm"
                variant="outline"
                onPress={captureLocation}
                disabled={locationLoading}>
                <Text>{locationLoading ? 'Đang lấy...' : 'Thử lại'}</Text>
              </Button>
            </View>
          </View>
        </View>
      </FormScreenLayout>
    </>
  );
}
