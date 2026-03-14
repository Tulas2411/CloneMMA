import { useAuth } from '@/components/AuthProvider';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Text } from '@/components/ui/text';
import { signOut } from '@/lib/auth';
import { getAvatarPublicUrl, uploadAvatarImage } from '@/lib/profile';
import { Link } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Camera, ChevronRight, FileText, LogOut, Palette, UserRound } from 'lucide-react-native';
import { useMemo, useState, type ReactNode } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

function getInitials(name: string) {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

type SectionLinkRowProps = {
  href: React.ComponentProps<typeof Link>['href'];
  icon: ReactNode;
  label: string;
  description: string;
};

function SectionContainer({ children }: { children: ReactNode }) {
  return (
    <View className="overflow-hidden rounded-2xl border border-border bg-background">
      {children}
    </View>
  );
}

function SectionLinkRow({ href, icon, label, description }: SectionLinkRowProps) {
  return (
    <Link href={href} asChild>
      <Pressable className="flex-row items-center gap-3 px-4 py-4 active:bg-accent">
        <View className="items-center justify-center text-muted-foreground">{icon}</View>
        <View className="flex-1 gap-1">
          <Text className="text-base font-medium text-foreground">{label}</Text>
          <Text className="text-sm text-muted-foreground">{description}</Text>
        </View>
        <ChevronRight color="#9ca3af" size={18} />
      </Pressable>
    </Link>
  );
}

function SectionActionRow({
  icon,
  label,
  onPress,
}: {
  icon: ReactNode;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      className="flex-row items-center gap-3 px-4 py-4 active:bg-destructive/10"
      onPress={onPress}>
      <View className="items-center justify-center">{icon}</View>
      <Text className="flex-1 text-base font-medium text-destructive">{label}</Text>
    </Pressable>
  );
}

export default function SettingsScreen() {
  const { session, profile, refreshProfile } = useAuth();
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const avatarUrl = useMemo(() => getAvatarPublicUrl(profile?.avatar_path), [profile?.avatar_path]);

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Không thể đăng xuất';
      Alert.alert('Đăng xuất thất bại', message);
    }
  };

  const handlePickAvatar = async () => {
    if (!session?.user || isUploadingAvatar) {
      return;
    }

    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Thiếu quyền truy cập',
          'Vui lòng cấp quyền thư viện ảnh để cập nhật ảnh đại diện.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (result.canceled || !result.assets?.[0]) {
        return;
      }

      setIsUploadingAvatar(true);
      await uploadAvatarImage(session.user.id, result.assets[0], profile?.avatar_path ?? null);
      await refreshProfile();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Không thể cập nhật ảnh đại diện';
      Alert.alert('Tải ảnh thất bại', message);
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <ScrollView className="flex-1" contentContainerClassName="p-4 gap-4 pb-10">
        <Text className="text-2xl font-bold text-foreground">Cài đặt</Text>

        <View className="overflow-hidden rounded-[28px] border border-border bg-muted/30 px-4 py-4">
          <View className="flex-row items-center gap-3">
            <Pressable
              className="relative"
              onPress={handlePickAvatar}
              disabled={isUploadingAvatar}
              accessibilityRole="button"
              accessibilityLabel="Đổi ảnh đại diện">
              <Avatar className="size-16" alt={profile?.name ?? 'Người dùng DateCom'}>
                {avatarUrl ? <AvatarImage source={{ uri: avatarUrl }} /> : null}
                <AvatarFallback>
                  <Text className="text-sm font-bold">
                    {getInitials(profile?.name ?? 'Người dùng')}
                  </Text>
                </AvatarFallback>
              </Avatar>
              <View className="absolute -bottom-1 -right-1 items-center justify-center rounded-full border border-border bg-background p-1.5">
                {isUploadingAvatar ? (
                  <ActivityIndicator size="small" />
                ) : (
                  <Camera color="#6b7280" size={14} />
                )}
              </View>
            </Pressable>
            <View className="flex-1 gap-1">
              <Text className="text-lg font-semibold text-foreground">
                {profile?.name ?? 'Người dùng DateCom'}
              </Text>
              <Text className="text-sm text-muted-foreground">{session?.user.email}</Text>
              <Text className="text-xs text-muted-foreground">
                {isUploadingAvatar ? 'Đang tải ảnh lên...' : 'Nhấn vào ảnh để đổi ảnh đại diện'}
              </Text>
            </View>
          </View>
        </View>

        <SectionContainer>
          <SectionLinkRow
            href="/(app)/edit-profile/basic"
            icon={<UserRound color="#6b7280" size={20} />}
            label="Thông tin cơ bản"
            description="Họ tên, tuổi, giới tính và vị trí hiện tại."
          />
          <Separator />
          <SectionLinkRow
            href="/(app)/edit-profile/about-me"
            icon={<FileText color="#6b7280" size={20} />}
            label="Hồ sơ của bạn"
            description="Ảnh Nearby, ngoại hình và nội dung hồ sơ hiển thị."
          />
          <Separator />
          <SectionLinkRow
            href="/(app)/app-settings"
            icon={<Palette color="#6b7280" size={20} />}
            label="Cài đặt ứng dụng"
            description="Chuyển đổi giao diện sáng hoặc tối."
          />
        </SectionContainer>

        <SectionContainer>
          <SectionActionRow
            icon={<LogOut color="#ef4444" size={20} />}
            label="Đăng xuất"
            onPress={handleSignOut}
          />
        </SectionContainer>
      </ScrollView>
    </SafeAreaView>
  );
}
