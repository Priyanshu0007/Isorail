import type { Line } from '@isorail/shared';
import { StyleSheet, Text, View } from 'react-native';

import { Spacing } from '@/common/utils/theme';

/** Coloured pill with a line's code, e.g. "YL". */
export function LineBadge({ line }: { line: Pick<Line, 'code' | 'color'> }) {
  return (
    <View style={[styles.badge, { backgroundColor: line.color }]}>
      <Text style={[styles.text, { color: readableTextOn(line.color) }]}>{line.code}</Text>
    </View>
  );
}

/** Black or white, whichever reads better on the given hex colour. */
function readableTextOn(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#000000' : '#ffffff';
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
    borderRadius: Spacing.one,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
