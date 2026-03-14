import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import {
  formatRequestPrice,
  formatRequestSchedule,
  getRequest,
  RentalRequest,
} from '@/lib/requests';

export default function RequestDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const [request, setRequest] = useState<RentalRequest | null>(null);

  useEffect(() => {
    async function load() {
      if (!id) return;

      const data = await getRequest(id);
      setRequest(data);
    }

    load();
  }, [id]);

  if (!request)
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>{request.title}</Text>

      <Text>{formatRequestPrice(request)}</Text>

      <Text>
        {formatRequestSchedule(
          request.time_start,
          request.time_end,
        )}
      </Text>

      <Text>{request.description}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});