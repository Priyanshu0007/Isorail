import { DarkTheme, DefaultTheme, ThemeProvider, type ErrorBoundaryProps } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';

import { ErrorState, ThemedView } from '@/common/components';
import { useColorScheme } from '@/common/hooks';
import { logger } from '@/service/logger';
import AppTabs from '@/service/navigation/AppTabs';
import { AppProviders } from '@/service/providers';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <AppProviders>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <AppTabs />
      </ThemeProvider>
    </AppProviders>
  );
}

const log = logger.child('render');

/** Expo Router shows this when a route throws while rendering. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    log.error('render crashed', { message: error.message, stack: error.stack });
  }, [error]);
  return (
    <ThemedView style={styles.fill}>
      <ErrorState error={error} onRetry={() => void retry()} />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
});
