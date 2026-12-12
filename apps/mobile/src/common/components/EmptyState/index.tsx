import { StyleSheet, View } from 'react-native';

import { Button } from '@/common/components/Button';
import { ThemedText } from '@/common/components/ThemedText';
import { Spacing } from '@/common/utils/theme';

type Props = {
  title: string;
  message?: string;
  action?: { label: string; onPress: () => void };
};

/** Fills the available area with a "nothing here" message. */
export function EmptyState({ title, message, action }: Props) {
  return (
    <View style={styles.container}>
      <ThemedText type="smallBold" role="heading" style={styles.center}>
        {title}
      </ThemedText>
      {message && (
        <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
          {message}
        </ThemedText>
      )}
      {action && (
        <View style={styles.action}>
          <Button label={action.label} onPress={action.onPress} variant="secondary" />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    padding: Spacing.four,
  },
  center: {
    textAlign: 'center',
  },
  action: {
    marginTop: Spacing.two,
  },
});
