import { FormScreenLayout } from '@/components/layout/FormScreenLayout';
import { useAuth } from '@/components/AuthProvider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';
import { signInWithEmail } from '@/lib/auth';
import { Link, Redirect, Stack } from 'expo-router';
import { useState } from 'react';
import { Alert, View } from 'react-native';

export default function LoginScreen() {
  const { session } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  if (session) {
    return <Redirect href="/(app)/(tabs)/nearby" />;
  }

  const handleSignIn = async () => {
    setLoading(true);

    try {
      await signInWithEmail(email, password);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Đăng nhập thất bại';
      Alert.alert('Không thể đăng nhập', message);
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
          headerBackVisible: false,
          headerShadowVisible: false,
        }}
      />
      <FormScreenLayout
        contentContainerClassName="py-8"
        actions={
          <>
            <Button size="lg" disabled={loading} onPress={handleSignIn}>
              <Text>{loading ? 'Vui lòng chờ...' : 'Đăng nhập'}</Text>
            </Button>

            <Link href="/(auth)/signup" asChild>
              <Button size="lg" variant="outline">
                <Text>Tạo tài khoản mới</Text>
              </Button>
            </Link>
          </>
        }>
        <View className="mx-auto w-full max-w-xl gap-6">
          <View className="gap-2">
            <Text className="text-3xl font-bold text-foreground">DateCom</Text>
            <Text className="text-muted-foreground">Đăng nhập để tiếp tục.</Text>
          </View>

          <View className="gap-4">
            <View className="gap-1">
              <Text className="text-foreground text-xl font-semibold">Đăng nhập</Text>
              <Text className="text-muted-foreground text-sm">Sử dụng email và mật khẩu của bạn.</Text>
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
          </View>
        </View>
      </FormScreenLayout>
    </>
  );
}
