import type { NetworkMap, RouteMode } from '@isorail/shared';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { QueryBoundary, ThemedText, ThemedView } from '@/common/components';
import { useHaptics } from '@/common/hooks';
import { BottomTabInset, MaxContentWidth, Spacing, WebTopInset } from '@/common/utils/theme';

import { useNetworkMapQuery, useRouteQuery } from './api/queries';
import { MetroMap2D } from './components/MetroMap2D';
import { RoutePanel } from './components/RoutePanel';
import { DEFAULT_NETWORK_ID } from './constants';
import { useTripSelection } from './hooks/useTripSelection';

export default function MapScreen({ networkId = DEFAULT_NETWORK_ID }: { networkId?: string }) {
  const mapQuery = useNetworkMapQuery(networkId);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <QueryBoundary query={mapQuery} loadingLabel="Loading map">
          {(map) => <TripPlanner networkId={networkId} map={map} />}
        </QueryBoundary>
      </SafeAreaView>
    </ThemedView>
  );
}

function TripPlanner({ networkId, map }: { networkId: string; map: NetworkMap }) {
  const haptics = useHaptics();
  const trip = useTripSelection();
  const [mode, setMode] = useState<RouteMode>('fastest');
  const routeQuery = useRouteQuery(networkId, { from: trip.fromId, to: trip.toId, mode });

  return (
    <>
      <View style={styles.header}>
        <ThemedText type="subtitle" role="heading">
          {map.network.name}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {map.lines.length} lines · {map.stations.length} stations
        </ThemedText>
      </View>
      <MetroMap2D
        map={map}
        route={routeQuery.data ?? null}
        selectedStationIds={[trip.fromId, trip.toId].filter((id) => id !== null)}
        onStationPress={(id) => {
          haptics.selection();
          trip.pressStation(id);
        }}
      />
      <RoutePanel
        map={map}
        fromId={trip.fromId}
        toId={trip.toId}
        mode={mode}
        onModeChange={(next) => {
          haptics.selection();
          setMode(next);
        }}
        onClear={trip.clear}
        route={routeQuery}
      />
    </>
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
});
