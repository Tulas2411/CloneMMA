import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';

import {
  formatRequestPrice,
  formatRequestSchedule,
  listNearbyRequests,
  NearbyRentalRequest,
} from '@/lib/requests';

export default function NearbyRequestsScreen() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [requests, setRequests] = useState<NearbyRentalRequest[]>([]);

  useEffect(() => {
    async function load() {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') return;

      const pos = await Location.getCurrentPositionAsync({});

      const nearby = await listNearbyRequests({
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
      });

      setRequests(nearby.requests);
      setLoading(false);
    }

    load();
  }, []);

  if (loading)
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );

  return (
    <FlatList
      data={requests}
      keyExtractor={(i) => i.id}
      renderItem={({ item }) => (
        <Pressable
          style={styles.card}
          onPress={() =>
            router.push({
              pathname: '/requests/[id]',
              params: { id: item.id },
            })
          }
        >
          <Text style={styles.title}>{item.title}</Text>

          <Text>{item.distance_km.toFixed(1)} km</Text>

          <Text>{formatRequestPrice(item)}</Text>

          <Text>
            {formatRequestSchedule(item.time_start, item.time_end)}
          </Text>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 16,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
