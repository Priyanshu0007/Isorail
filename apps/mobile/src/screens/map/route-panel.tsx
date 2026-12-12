import type { NetworkMap, Route, RouteMode } from '@isorail/shared';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { LineBadge } from '@/components/line-badge';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';

type Props = {
  map: NetworkMap;
  fromId: string | null;
  toId: string | null;
  mode: RouteMode;
  onModeChange: (mode: RouteMode) => void;
  onClear: () => void;
  route: { status: 'idle' | 'loading' | 'success' | 'error'; data?: Route; error?: Error; retry: () => void };
};

const MODES: { mode: RouteMode; label: string }[] = [
  { mode: 'fastest', label: 'Fastest' },
  { mode: 'least-interchanges', label: 'Fewest changes' },
];

export function RoutePanel({ map, fromId, toId, mode, onModeChange, onClear, route }: Props) {
  const stationName = (id: string | null) => map.stations.find((s) => s.id === id)?.name ?? '—';
  const lineById = (id: string) => map.lines.find((l) => l.id === id);

  if (!fromId) {
    return (
      <ThemedView type="backgroundElement" style={styles.panel}>
        <ThemedText type="smallBold">Plan a trip</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Tap a station to choose where you start.
        </ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView type="backgroundElement" style={styles.panel}>
      <View style={styles.row}>
        <ThemedText type="smallBold" style={styles.flex} numberOfLines={1}>
          {stationName(fromId)} → {toId ? stationName(toId) : 'tap a destination'}
        </ThemedText>
        <Pressable onPress={onClear} hitSlop={8} accessibilityRole="button">
          <ThemedText type="small" themeColor="textSecondary">
            Clear
          </ThemedText>
        </Pressable>
      </View>

      <View style={styles.modes}>
        {MODES.map((m) => (
          <Pressable key={m.mode} onPress={() => onModeChange(m.mode)} accessibilityRole="button">
            <ThemedView type={mode === m.mode ? 'backgroundSelected' : 'background'} style={styles.chip}>
              <ThemedText type="small" themeColor={mode === m.mode ? 'text' : 'textSecondary'}>
                {m.label}
              </ThemedText>
            </ThemedView>
          </Pressable>
        ))}
      </View>

      {route.status === 'loading' && <ActivityIndicator />}

      {route.status === 'error' && (
        <Pressable onPress={route.retry}>
          <ThemedText type="small">{route.error?.message} Tap to retry.</ThemedText>
        </Pressable>
      )}

      {route.status === 'success' && route.data && (
        <View style={styles.result}>
          <ThemedText type="default">
            {Math.round(route.data.durationS / 60)} min · {(route.data.distanceM / 1000).toFixed(1)} km ·{' '}
            {route.data.interchanges === 0
              ? 'no changes'
              : `${route.data.interchanges} change${route.data.interchanges > 1 ? 's' : ''}`}
          </ThemedText>
          {route.data.legs.map((leg, i) => {
            const line = lineById(leg.lineId);
            const stops = leg.stationIds.length - 1;
            return (
              <View key={i} style={styles.leg}>
                {line && <LineBadge line={line} />}
                <ThemedText type="small" style={styles.flex}>
                  {stationName(leg.stationIds[0]!)} → {stationName(leg.stationIds.at(-1)!)}
                  <ThemedText type="small" themeColor="textSecondary">
                    {'  '}
                    {stops} stop{stops > 1 ? 's' : ''}
                  </ThemedText>
                </ThemedText>
              </View>
            );
          })}
        </View>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Spacing.four,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  flex: {
    flex: 1,
  },
  modes: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  chip: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
    borderRadius: Spacing.three,
  },
  result: {
    gap: Spacing.two,
  },
  leg: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
});
