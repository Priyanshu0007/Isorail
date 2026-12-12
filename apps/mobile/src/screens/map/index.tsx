import type { RouteMode } from '@isorail/shared';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MetroMap2D } from '@/components/metro-map-2d';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { DEFAULT_NETWORK_ID } from '@/constants/config';
import { BottomTabInset, MaxContentWidth, Spacing, WebTopInset } from '@/constants/theme';
import { useRequest } from '@/hooks/use-request';
import { api } from '@/lib/api';

import { RoutePanel } from './route-panel';

export function MapScreen({ networkId = DEFAULT_NETWORK_ID }: { networkId?: string }) {
  const map = useRequest(networkId, (signal) => api.getMap(networkId, signal));

  const [fromId, setFromId] = useState<string | null>(null);
  const [toId, setToId] = useState<string | null>(null);
  const [mode, setMode] = useState<RouteMode>('fastest');

  const route = useRequest(fromId && toId ? `${networkId}:${fromId}:${toId}:${mode}` : null, (signal) =>
    api.getRoute(networkId, fromId!, toId!, mode, signal),
  );

  // First tap picks the start, second the destination, a third starts over.
  const onStationPress = (id: string) => {
    if (!fromId || toId) {
      setFromId(id);
      setToId(null);
    } else if (id === fromId) {
      setFromId(null);
    } else {
      setToId(id);
    }
  };

  const clear = () => {
    setFromId(null);
    setToId(null);
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        {map.status === 'success' ? (
          <>
            <View style={styles.header}>
              <ThemedText type="subtitle">{map.data.network.name}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {map.data.lines.length} lines · {map.data.stations.length} stations
              </ThemedText>
            </View>
            <MetroMap2D
              map={map.data}
              route={route.status === 'success' ? route.data : null}
              selectedStationIds={[fromId, toId].filter((id) => id !== null)}
              onStationPress={onStationPress}
            />
            <RoutePanel
              map={map.data}
              fromId={fromId}
              toId={toId}
              mode={mode}
              onModeChange={setMode}
              onClear={clear}
              route={route}
            />
          </>
        ) : map.status === 'error' ? (
          <View style={styles.centered}>
            <ThemedText type="smallBold">Couldn't load the map</ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={styles.centerText}>
              {map.error.message}
            </ThemedText>
            <Pressable onPress={map.retry} accessibilityRole="button">
              <ThemedView type="backgroundSelected" style={styles.button}>
                <ThemedText type="small">Try again</ThemedText>
              </ThemedView>
            </Pressable>
          </View>
        ) : (
          <View style={styles.centered}>
            <ActivityIndicator />
          </View>
        )}
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  safeArea: {
    flex: 1,
    maxWidth: MaxContentWidth,
    gap: Spacing.three,
    paddingTop: WebTopInset,
    paddingHorizontal: Spacing.three,
    paddingBottom: BottomTabInset + Spacing.three,
  },
  header: {
    gap: Spacing.half,
    paddingTop: Spacing.two,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    padding: Spacing.four,
  },
  centerText: {
    textAlign: 'center',
  },
  button: {
    marginTop: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.three,
  },
});
