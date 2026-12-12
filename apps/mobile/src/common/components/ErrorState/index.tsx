import { StyleSheet, View } from 'react-native';

import { Button } from '@/common/components/Button';
import { ThemedText } from '@/common/components/ThemedText';
import { describeError } from '@/common/helpers/describeError';
import { Spacing } from '@/common/utils/theme';

type Props = {
  error: unknown;
  /** Shows a "Try again" button when given. */
  onRetry?: () => void;
  /** Overrides the title from `describeError`. */
  title?: string;
};

/** Fills the available area with an error message worded by `describeError`. */
export function ErrorState({ error, onRetry, title }: Props) {
  const described = describeError(error);
  return (
    <View style={styles.container}>
      <ThemedText type="smallBold" role="heading" style={styles.center}>
        {title ?? described.title}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
        {described.message}
      </ThemedText>
      {onRetry && (
        <View style={styles.action}>
          <Button label="Try again" onPress={onRetry} />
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
