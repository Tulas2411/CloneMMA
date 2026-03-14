import { useAuth } from '@/components/AuthProvider';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Tabs } from 'expo-router';
import { Icon, Label, NativeTabs, VectorIcon } from 'expo-router/unstable-native-tabs';
import { CalendarDays, MessageCircleMore, Search, Settings, SquarePen } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import { Platform } from 'react-native';

export default function AppTabsLayout() {
  const { profile } = useAuth();
  const { colorScheme } = useColorScheme();
  const isProvider = profile?.role === 'provider';
  const isIOS = Platform.OS === 'ios';
  const isNativeTabs = Platform.OS === 'ios' || Platform.OS === 'android';

  if (isNativeTabs) {
    return (
      <NativeTabs
        {...(isIOS
          ? {
              backgroundColor: null,
              blurEffect: colorScheme === 'dark' ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight',
              disableTransparentOnScrollEdge: true,
              shadowColor: 'transparent' as const,
            }
          : {
              backgroundColor: colorScheme === 'dark' ? '#0a0a0a' : '#ffffff',
            })}
        iconColor={{
          default: colorScheme === 'dark' ? '#9ca3af' : '#6b7280',
          selected: colorScheme === 'dark' ? '#f9fafb' : '#111827',
        }}
        labelStyle={{
          default: {
            color: colorScheme === 'dark' ? '#9ca3af' : '#6b7280',
            fontSize: 11,
            fontWeight: '600',
          },
          selected: {
            color: colorScheme === 'dark' ? '#f9fafb' : '#111827',
            fontSize: 11,
            fontWeight: '600',
          },
        }}>
        <NativeTabs.Trigger name="nearby">
          <Label>{isProvider ? 'Yêu cầu' : 'Gần bạn'}</Label>
          <Icon
            sf={
              isProvider
                ? { default: 'doc.text', selected: 'doc.text.fill' }
                : { default: 'map', selected: 'map.fill' }
            }
            androidSrc={
              <VectorIcon family={MaterialIcons} name={isProvider ? 'description' : 'map'} />
            }
          />
        </NativeTabs.Trigger>

        <NativeTabs.Trigger name="hub">
          <Label>{isProvider ? 'Lịch' : 'Yêu cầu'}</Label>
          <Icon
            sf={
              isProvider
                ? { default: 'calendar', selected: 'calendar.circle.fill' }
                : { default: 'square.and.pencil', selected: 'square.and.pencil' }
            }
            androidSrc={
              <VectorIcon family={MaterialIcons} name={isProvider ? 'event' : 'edit'} />
            }
          />
        </NativeTabs.Trigger>

        <NativeTabs.Trigger name="chat">
          <Label>Trò chuyện</Label>
          <Icon
            sf={{ default: 'message', selected: 'message.fill' }}
            androidSrc={<VectorIcon family={MaterialIcons} name="chat" />}
          />
        </NativeTabs.Trigger>

        <NativeTabs.Trigger name="settings">
          <Label>Cài đặt</Label>
          <Icon
            sf={{ default: 'gearshape', selected: 'gearshape.fill' }}
            androidSrc={<VectorIcon family={MaterialIcons} name="settings" />}
          />
        </NativeTabs.Trigger>
      </NativeTabs>
    );
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
      }}>
      <Tabs.Screen
        name="nearby"
        options={{
          title: isProvider ? 'Yêu cầu gần đây' : 'Gần bạn',
          tabBarLabel: isProvider ? 'Yêu cầu' : 'Gần bạn',
          tabBarIcon: ({ color, size }) => <Search color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="hub"
        options={{
          title: isProvider ? 'Lịch của bạn' : 'Yêu cầu của bạn',
          tabBarLabel: isProvider ? 'Lịch' : 'Yêu cầu',
          tabBarIcon: ({ color, size }) =>
            isProvider ? <CalendarDays color={color} size={size} /> : <SquarePen color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="chat"
        options={{
          title: 'Trò chuyện',
          tabBarLabel: 'Trò chuyện',
          tabBarIcon: ({ color, size }) => <MessageCircleMore color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Cài đặt',
          tabBarLabel: 'Cài đặt',
          tabBarIcon: ({ color, size }) => <Settings color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}
