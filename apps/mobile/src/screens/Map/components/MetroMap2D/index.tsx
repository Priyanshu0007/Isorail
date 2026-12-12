import { projectToMeters, segmentKey, type NetworkMap, type Route } from '@isorail/shared';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Polyline, Text as SvgText } from 'react-native-svg';

import { useTheme } from '@/common/hooks/useTheme';

/** All sizes are in map metres, so the drawing scales with the viewBox. */
const PADDING_M = 900;
const LINE_WIDTH_M = 110;
const STATION_R_M = 95;
const INTERCHANGE_R_M = 150;
const HIT_R_M = 380;
const LABEL_SIZE_M = 230;

type Props = {
  map: NetworkMap;
  route?: Route | null;
  /** Stations to ring, e.g. the chosen start and destination. */
  selectedStationIds?: string[];
  onStationPress?: (stationId: string) => void;
};

/**
 * Geographic 2D map: stations at their real positions, lines drawn between them.
 * Uses the same projection as the 3D view will (`projectToMeters`), so both line up.
 */
export function MetroMap2D({ map, route, selectedStationIds = [], onStationPress }: Props) {
  const theme = useTheme();

  const layout = useMemo(() => {
    const raw = new Map(map.stations.map((s) => [s.id, projectToMeters(s.location, map.bounds)]));
    const height = Math.max(...[...raw.values()].map((p) => p.y));
    const width = Math.max(...[...raw.values()].map((p) => p.x));
    // SVG y grows downwards; north should be up.
    const points = new Map([...raw].map(([id, p]) => [id, { x: p.x, y: height - p.y }]));
    const lineColor = new Map(map.lines.map((l) => [l.id, l.color]));
    return {
      points,
      lineColor,
      viewBox: `${-PADDING_M} ${-PADDING_M} ${width + PADDING_M * 2} ${height + PADDING_M * 2}`,
    };
  }, [map]);

  const routeSegments = useMemo(() => {
    const keys = new Set<string>();
    for (const leg of route?.legs ?? []) {
      for (let i = 0; i < leg.stationIds.length - 1; i++) {
        keys.add(segmentKey(leg.lineId, leg.stationIds[i]!, leg.stationIds[i + 1]!));
      }
    }
    return keys;
  }, [route]);
  const routeStations = useMemo(() => new Set(route?.legs.flatMap((l) => l.stationIds)), [route]);
  const hasRoute = routeSegments.size > 0;

  const pointsAttr = (ids: string[]) =>
    ids
      .map((id) => layout.points.get(id))
      .filter((p) => p !== undefined)
      .map((p) => `${p.x},${p.y}`)
      .join(' ');

  return (
    <View style={styles.container}>
      <Svg width="100%" height="100%" viewBox={layout.viewBox} preserveAspectRatio="xMidYMid meet">
        {/* Lines (dimmed while a route is shown) */}
        <G opacity={hasRoute ? 0.18 : 1}>
          {map.lines.map((line) => (
            <Polyline
              key={line.id}
              points={pointsAttr(line.isLoop ? [...line.stationIds, line.stationIds[0]!] : line.stationIds)}
              fill="none"
              stroke={line.color}
              strokeWidth={LINE_WIDTH_M}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ))}
        </G>

        {/* The planned route, drawn on top */}
        {route?.legs.map((leg, i) => (
          <Polyline
            key={`${leg.lineId}-${i}`}
            points={pointsAttr(leg.stationIds)}
            fill="none"
            stroke={layout.lineColor.get(leg.lineId) ?? theme.text}
            strokeWidth={LINE_WIDTH_M * 1.6}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ))}

        {/* Stations */}
        {map.stations.map((station) => {
          const p = layout.points.get(station.id)!;
          const isInterchange = station.platforms.length > 1;
          const isSelected = selectedStationIds.includes(station.id);
          const dimmed = hasRoute && !routeStations.has(station.id);
          const r = isInterchange ? INTERCHANGE_R_M : STATION_R_M;
          const ringColor = isInterchange ? theme.text : (layout.lineColor.get(station.platforms[0]!.lineId) ?? theme.text);

          return (
            <G
              key={station.id}
              opacity={dimmed ? 0.3 : 1}
              onPress={() => onStationPress?.(station.id)}
              accessible
              accessibilityRole="button"
              accessibilityLabel={`${station.name} station`}>
              <Circle cx={p.x} cy={p.y} r={HIT_R_M} fill="transparent" />
              {isSelected && <Circle cx={p.x} cy={p.y} r={r * 2.3} fill={theme.text} opacity={0.18} />}
              <Circle
                cx={p.x}
                cy={p.y}
                r={r}
                fill={theme.background}
                stroke={ringColor}
                strokeWidth={isInterchange ? 45 : 40}
              />
              {/* Label: a halo in the background colour first, so it stays readable over lines */}
              {[true, false].map((halo) => (
                <SvgText
                  key={halo ? 'halo' : 'label'}
                  x={p.x + r + 90}
                  y={p.y + LABEL_SIZE_M * 0.35}
                  fontSize={LABEL_SIZE_M}
                  fontWeight={isInterchange || isSelected ? '700' : '500'}
                  fill={theme.text}
                  stroke={halo ? theme.background : 'none'}
                  strokeWidth={halo ? 60 : 0}
                  strokeLinejoin="round">
                  {station.name}
                </SvgText>
              ))}
            </G>
          );
        })}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignSelf: 'stretch',
  },
});
