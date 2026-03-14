import { useAuth } from '@/components/AuthProvider';
import { Text } from '@/components/ui/text';
import { getNearbyProvider, type NearbyProvider } from '@/lib/providers';
import {
  formatRequestPrice,
  formatRequestSchedule,
  listNearbyRequests,
  type NearbyRentalRequest,
} from '@/lib/requests';
import { CalendarClock, MapPin, MessageCircleMore, Sparkles } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type ImageLoadEventData,
  type LayoutChangeEvent,
  type ListRenderItemInfo,
  type NativeSyntheticEvent,
} from 'react-native';
import Animated, { FadeInDown, FadeOutDown, LinearTransition } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

const SEARCH_RADIUS_KM = 10;
const PAGE_SIZE = 10;
const ESTIMATED_NATIVE_TAB_BAR_HEIGHT = Platform.select({
  ios: 84,
  android: 64,
  default: 0,
});

type ProviderBadgeKey = 'about_self' | 'strengths' | 'benefits' | 'limits' | 'notes';

type ProviderBadge = {
  key: ProviderBadgeKey;
  label: string;
  content: string;
};

type Dimensions = {
  width: number;
  height: number;
};

function formatPrice(price: string | null) {
  if (!price) {
    return 'Thương lượng';
  }

  const normalized = price.trim();

  if (/^\d+$/.test(normalized)) {
    return `${Number(normalized).toLocaleString('vi-VN')}đ`;
  }

  return normalized;
}

function formatGender(gender: string | null) {
  switch (gender) {
    case 'male':
      return 'Nam';
    case 'female':
      return 'Nữ';
    case 'other':
      return 'Khác';
    default:
      return 'Chưa rõ';
  }
}

function formatDistance(distanceKm: number) {
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)} m`;
  }

  return `${distanceKm.toFixed(distanceKm < 10 ? 1 : 0)} km`;
}

function buildProviderBadges(provider: NearbyProvider): ProviderBadge[] {
  const sections: ProviderBadge[] = [
    {
      key: 'about_self',
      label: 'Giới thiệu bản thân',
      content: provider.profile_details.about_self ?? '',
    },
    {
      key: 'strengths',
      label: 'Điểm mạnh',
      content: provider.profile_details.strengths ?? '',
    },
    {
      key: 'benefits',
      label: 'Quyền lợi',
      content: provider.profile_details.benefits ?? '',
    },
    {
      key: 'limits',
      label: 'Giới hạn',
      content: provider.profile_details.limits ?? '',
    },
    {
      key: 'notes',
      label: 'Lưu ý',
      content: provider.profile_details.notes ?? '',
    },
  ];

  return sections.filter((section) => section.content.trim().length > 0);
}

function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <View className="flex-1 items-center justify-center gap-3 px-6">
      <Text className="text-center text-2xl font-bold text-foreground">{title}</Text>
      <Text className="max-w-sm text-center leading-6 text-muted-foreground">{description}</Text>
      {action}
    </View>
  );
}

function CenteredCoverImage({
  uri,
  width,
  height,
}: {
  uri: string;
  width: number;
  height: number;
}) {
  const [sourceDimensions, setSourceDimensions] = useState<Dimensions | null>(null);

  const imageStyle = useMemo(() => {
    if (!sourceDimensions || width <= 0 || height <= 0) {
      return styles.coverImage;
    }

    const scale = Math.max(width / sourceDimensions.width, height / sourceDimensions.height);
    const scaledWidth = sourceDimensions.width * scale;
    const scaledHeight = sourceDimensions.height * scale;

    return {
      position: 'absolute' as const,
      width: scaledWidth,
      height: scaledHeight,
      left: (width - scaledWidth) / 2,
      top: (height - scaledHeight) / 2,
    };
  }, [height, sourceDimensions, width]);

  const handleLoad = useCallback((event: NativeSyntheticEvent<ImageLoadEventData>) => {
    const { width: sourceWidth, height: sourceHeight } = event.nativeEvent.source;

    if (sourceWidth > 0 && sourceHeight > 0) {
      setSourceDimensions((current) => {
        if (current?.width === sourceWidth && current.height === sourceHeight) {
          return current;
        }

        return {
          width: sourceWidth,
          height: sourceHeight,
        };
      });
    }
  }, []);

  return <Image source={{ uri }} style={imageStyle} resizeMode="cover" onLoad={handleLoad} />;
}

type ProviderFeedCardProps = {
  provider: NearbyProvider;
  width: number;
  height: number;
  bottomBarHeight: number;
  selectedBadgeKey: ProviderBadgeKey | null;
  onToggleBadge: (providerId: string, badgeKey: ProviderBadgeKey) => void;
};

function ProviderFeedCard({
  provider,
  width,
  height,
  bottomBarHeight,
  selectedBadgeKey,
  onToggleBadge,
}: ProviderFeedCardProps) {
  const insets = useSafeAreaInsets();
  const badges = useMemo(() => buildProviderBadges(provider), [provider]);
  const selectedBadge = badges.find((badge) => badge.key === selectedBadgeKey) ?? null;
  const infoLine = [formatGender(provider.gender), provider.age ? `${provider.age}` : null]
    .filter(Boolean)
    .join('  ');
  const availabilitySummary = provider.availability_summary;
  const bottomContentInset = Math.max(bottomBarHeight, insets.bottom) + 20;
  const imageHeight = Math.round(height * 0.52);
  const contentHeight = Math.max(height - imageHeight, 0);

  return (
    <View style={{ width, height }} className="overflow-hidden bg-black">
      <View style={{ height: imageHeight }} className="overflow-hidden bg-zinc-900">
        {provider.card_img_url ? (
          <CenteredCoverImage uri={provider.card_img_url} width={width} height={imageHeight} />
        ) : (
          <View style={styles.coverImage} className="bg-zinc-900" />
        )}
      </View>

      <View
        className="px-5"
        style={{
          minHeight: contentHeight,
          paddingTop: 18,
          paddingBottom: bottomContentInset,
          backgroundColor: '#050505',
        }}>
        <Animated.View layout={LinearTransition.duration(180)} className="gap-4">
          <View className="gap-1">
            <Text className="text-3xl font-bold tracking-tight text-white">{provider.display_name}</Text>
            <Text className="text-sm font-medium tracking-wide text-white/80">{infoLine}</Text>
          </View>

          {availabilitySummary.length > 0 ? (
            <View className="gap-1.5">
              <Text className="text-[10px] font-semibold uppercase tracking-[1.4px] text-white/55">
                Thời gian rảnh
              </Text>
              <View className="flex-row flex-wrap gap-1.5">
                {availabilitySummary.map((slot) => (
                  <View
                    key={`${provider.user_id}-${slot}`}
                    className="rounded-full border border-white/10 bg-black/35 px-2.5 py-1">
                    <Text className="text-xs text-white/85">{slot}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {badges.length > 0 ? (
            <View className="gap-3">
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerClassName="gap-2 pr-4">
                {badges.map((badge) => {
                  const isSelected = badge.key === selectedBadgeKey;

                  return (
                    <Pressable
                      key={badge.key}
                      className={[
                        'rounded-full border px-3 py-1.5',
                        isSelected
                          ? 'border-white bg-white'
                          : 'border-white/25 bg-black/35 active:bg-black/50',
                      ].join(' ')}
                      onPress={() => onToggleBadge(provider.user_id, badge.key)}>
                      <Text
                        className={[
                          'text-xs',
                          isSelected ? 'font-semibold text-black' : 'font-medium text-white',
                        ].join(' ')}>
                        {badge.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <Animated.View layout={LinearTransition.duration(180)}>
                {selectedBadge ? (
                  <Animated.View
                    key={`${provider.user_id}-${selectedBadge.key}`}
                    entering={FadeInDown.duration(180)}
                    exiting={FadeOutDown.duration(150)}
                    className="rounded-[22px] border border-white/10 bg-black/45 px-3 py-2.5">
                    <Text className="text-[10px] font-semibold uppercase tracking-[1.4px] text-white/60">
                      {selectedBadge.label}
                    </Text>
                    <Text className="mt-1.5 text-sm leading-5 text-white/90" numberOfLines={4}>
                      {selectedBadge.content}
                    </Text>
                  </Animated.View>
                ) : null}
              </Animated.View>
            </View>
          ) : null}

          <View className="flex-row items-end gap-2">
            <View className="min-w-0 flex-1 rounded-[28px] border border-white/10 bg-black/55 px-4 py-3">
              <Text className="text-xs font-semibold uppercase tracking-[1.6px] text-white/60">
                Giá đề xuất
              </Text>
              <Text
                className="mt-1 text-xl font-bold text-white"
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}>
                {formatPrice(provider.profile_details.pricing)}
              </Text>
            </View>

            <Pressable
              disabled
              className="h-14 w-28 shrink-0 flex-row items-center justify-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 opacity-80">
              <MessageCircleMore color="#ffffff" size={18} />
              <Text className="font-semibold text-white" numberOfLines={1}>
                Chat
              </Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </View>
  );
}

function NearbyRequestCard({ request }: { request: NearbyRentalRequest }) {
  return (
    <View className="overflow-hidden rounded-[28px] border border-border bg-background">
      <View className="gap-4 px-4 py-4">
        <View className="flex-row items-start gap-3">
          <View className="min-w-0 flex-1 gap-1">
            <Text className="text-lg font-semibold text-foreground">{request.title}</Text>
            <Text className="text-sm text-muted-foreground" numberOfLines={3}>
              {request.description}
            </Text>
          </View>
          <View className="rounded-full bg-primary/10 px-3 py-1">
            <Text className="text-xs font-semibold text-primary">{formatDistance(request.distance_km)}</Text>
          </View>
        </View>

        <View className="gap-2">
          <View className="flex-row items-center gap-2">
            <CalendarClock color="#6b7280" size={16} />
            <Text className="min-w-0 flex-1 text-sm text-muted-foreground">
              {formatRequestSchedule(request.time_start, request.time_end)}
            </Text>
          </View>
          <View className="flex-row items-center gap-2">
            <MapPin color="#6b7280" size={16} />
            <Text className="min-w-0 flex-1 text-sm text-muted-foreground">
              {request.location_label ?? 'Dùng vị trí đã lưu'}
            </Text>
          </View>
          <View className="flex-row items-center gap-2">
            <Sparkles color="#6b7280" size={16} />
            <Text className="min-w-0 flex-1 text-sm text-muted-foreground">{formatRequestPrice(request)}</Text>
          </View>
        </View>

        <View className="gap-1">
          <Text className="text-xs font-semibold uppercase tracking-[1.2px] text-muted-foreground">
            Yêu cầu đối phương
          </Text>
          <Text className="text-sm leading-6 text-foreground/90" numberOfLines={4}>
            {request.requirements}
          </Text>
        </View>

        {request.notes || request.benefits || request.about_self ? (
          <View className="gap-1">
            <Text className="text-xs font-semibold uppercase tracking-[1.2px] text-muted-foreground">
              Thông tin thêm
            </Text>
            <Text className="text-sm leading-6 text-muted-foreground" numberOfLines={3}>
              {request.notes ?? request.benefits ?? request.about_self}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

export default function NearbyScreen() {
  const { profile } = useAuth();
  const { height: windowHeight, width: windowWidth } = useWindowDimensions();
  const [providers, setProviders] = useState<NearbyProvider[]>([]);
  const [nearbyRequests, setNearbyRequests] = useState<NearbyRentalRequest[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [viewportWidth, setViewportWidth] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(0);
  const [selectedBadgeByProvider, setSelectedBadgeByProvider] = useState<
    Record<string, ProviderBadgeKey | null>
  >({});
  const isRenter = profile?.role === 'renter';

  const feedWidth = viewportWidth || Math.max(windowWidth, 1);
  const feedHeight = viewportHeight || Math.max(windowHeight, 1);

  const fetchProviders = useCallback(
    async (targetPage: number, mode: 'replace' | 'append') => {
      if (profile?.latitude == null || profile?.longitude == null) {
        setProviders([]);
        setHasMore(false);
        return;
      }

      if (mode === 'replace') {
        setRefreshing(true);
      } else {
        setLoadingMore(true);
      }

      try {
        const response = await getNearbyProvider(
          { latitude: profile.latitude, longitude: profile.longitude },
          SEARCH_RADIUS_KM,
          targetPage
        );

        setProviders((current) => (mode === 'append' ? [...current, ...response] : response));
        setPage(targetPage + 1);
        setHasMore(response.length >= PAGE_SIZE);
      } catch (error) {
        console.error(error);
      } finally {
        if (mode === 'replace') {
          setRefreshing(false);
        } else {
          setLoadingMore(false);
        }
      }
    },
    [profile?.latitude, profile?.longitude]
  );

  const fetchNearbyRequestFeed = useCallback(async () => {
    if (profile?.latitude == null || profile?.longitude == null) {
      setNearbyRequests([]);
      return;
    }

    setRefreshing(true);

    try {
      const response = await listNearbyRequests({
        latitude: profile.latitude,
        longitude: profile.longitude,
      });

      setNearbyRequests(response.requests);
    } catch (error) {
      console.error(error);
    } finally {
      setRefreshing(false);
    }
  }, [profile?.latitude, profile?.longitude]);

  useEffect(() => {
    if (isRenter) {
      void fetchProviders(1, 'replace');
    } else {
      void fetchNearbyRequestFeed();
    }
  }, [fetchNearbyRequestFeed, fetchProviders, isRenter]);

  const handleToggleBadge = useCallback((providerId: string, badgeKey: ProviderBadgeKey) => {
    setSelectedBadgeByProvider((current) => ({
      ...current,
      [providerId]: current[providerId] === badgeKey ? null : badgeKey,
    }));
  }, []);

  const handleLayout = useCallback((event: LayoutChangeEvent) => {
    const { width: nextWidth, height: nextHeight } = event.nativeEvent.layout;

    if (nextWidth > 0) {
      setViewportWidth(nextWidth);
    }

    if (nextHeight > 0) {
      setViewportHeight(nextHeight);
    }
  }, []);

  const handleRefresh = useCallback(() => {
    if (isRenter) {
      void fetchProviders(1, 'replace');
    } else {
      void fetchNearbyRequestFeed();
    }
  }, [fetchNearbyRequestFeed, fetchProviders, isRenter]);

  const handleEndReached = useCallback(() => {
    if (refreshing || loadingMore || !hasMore || !isRenter) {
      return;
    }

    void fetchProviders(page, 'append');
  }, [fetchProviders, hasMore, isRenter, loadingMore, page, refreshing]);

  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<NearbyProvider>) => (
      <ProviderFeedCard
        provider={item}
        width={feedWidth}
        height={feedHeight}
        bottomBarHeight={ESTIMATED_NATIVE_TAB_BAR_HEIGHT}
        selectedBadgeKey={selectedBadgeByProvider[item.user_id] ?? null}
        onToggleBadge={handleToggleBadge}
      />
    ),
    [feedHeight, feedWidth, handleToggleBadge, selectedBadgeByProvider]
  );

  if (profile?.latitude == null || profile?.longitude == null) {
    return (
      <SafeAreaView className="flex-1 bg-background" edges={['top']}>
        <EmptyState
          title="Thiếu vị trí"
          description={
            isRenter
              ? 'Cập nhật vị trí trong phần cài đặt để xem những người ở gần bạn.'
              : 'Cập nhật vị trí trong phần cài đặt để xem yêu cầu của người đi thuê ở gần bạn.'
          }
        />
      </SafeAreaView>
    );
  }

  if (!isRenter) {
    return (
      <SafeAreaView className="flex-1 bg-background" edges={['top']}>
        <FlatList
          data={nearbyRequests}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <NearbyRequestCard request={item} />}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          showsVerticalScrollIndicator={false}
          contentContainerClassName="gap-4 p-4 pb-12"
          ListHeaderComponent={
            <View className="gap-1">
              <Text className="text-2xl font-bold text-foreground">Yêu cầu gần bạn</Text>
              <Text className="text-sm text-muted-foreground">
                Danh sách yêu cầu đang mở từ người đi thuê trong phạm vi {SEARCH_RADIUS_KM} km.
              </Text>
            </View>
          }
          ListEmptyComponent={
            refreshing ? (
              <View className="items-center justify-center py-10">
                <ActivityIndicator />
              </View>
            ) : (
              <View className="gap-1 py-10">
                <Text className="text-lg font-semibold text-foreground">Chưa có yêu cầu nào</Text>
                <Text className="text-sm text-muted-foreground">
                  Khi có người đi thuê tạo yêu cầu gần vị trí của bạn, chúng sẽ xuất hiện ở đây.
                </Text>
              </View>
            )
          }
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-black" edges={['top']}>
      <View className="flex-1" onLayout={handleLayout}>
        <FlatList
          data={providers}
          keyExtractor={(item) => item.user_id}
          renderItem={renderItem}
          pagingEnabled
          refreshing={refreshing}
          onRefresh={handleRefresh}
          onEndReached={handleEndReached}
          onEndReachedThreshold={0.5}
          showsVerticalScrollIndicator={false}
          decelerationRate="fast"
          disableIntervalMomentum
          removeClippedSubviews={false}
          getItemLayout={(_, index) => ({
            length: feedHeight,
            offset: feedHeight * index,
            index,
          })}
          ListEmptyComponent={
            <View style={{ minHeight: feedHeight }} className="items-center justify-center px-6">
              {refreshing ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text className="text-center leading-6 text-white/75">
                  Chưa có người phù hợp trong phạm vi {SEARCH_RADIUS_KM} km.
                </Text>
              )}
            </View>
          }
          ListFooterComponent={
            loadingMore ? (
              <View className="items-center justify-center py-6">
                <ActivityIndicator color="#ffffff" />
              </View>
            ) : null
          }
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  coverImage: {
    ...StyleSheet.absoluteFillObject,
    height: '100%',
    width: '100%',
  },
});
