import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useTheme } from '@/common/hooks/useTheme';
import { Spacing } from '@/common/utils/theme';

/** Fills the available area with a centred spinner. */
export function Loader({ label = 'Loading' }: { label?: string }) {
  const theme = useTheme();
  return (
    <View style={styles.container} accessible role="progressbar" aria-label={label} aria-busy>
      <ActivityIndicator color={theme.textSecondary} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
  },
});
