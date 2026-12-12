import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing, WebTopInset } from '@/constants/theme';

/**
 * Placeholder for the 3D view. The data is already there: every station platform
 * carries `level` and `elevationM`, and `projectToMeters` gives the same x/y as the 2D map.
 * Next step: render it with @react-three/fiber (expo-gl on native, WebGL on web).
 */
export default function ThreeDRoute() {
  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ThemedText type="subtitle">3D view</ThemedText>
        <ThemedText type="default" themeColor="textSecondary">
          Coming next: the network in 3D, with underground platforms below the street and elevated
          tracks above it.
        </ThemedText>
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
    paddingTop: WebTopInset + Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingBottom: BottomTabInset,
  },
});
