import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/common/components/ThemedText';
import { ThemedView } from '@/common/components/ThemedView';
import { useTheme } from '@/common/hooks/useTheme';
import { Radius, Spacing } from '@/common/utils/theme';

export type ButtonVariant = 'primary' | 'secondary' | 'text';

type Props = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  /** Shows a spinner and ignores presses. */
  loading?: boolean;
  /** Defaults to `label`. */
  accessibilityLabel?: string;
};

export function Button({ label, onPress, variant = 'primary', disabled = false, loading = false, accessibilityLabel }: Props) {
  const theme = useTheme();
  const inactive = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      role="button"
      aria-label={accessibilityLabel ?? label}
      aria-disabled={inactive}
      aria-busy={loading}
      hitSlop={variant === 'text' ? Spacing.two : undefined}
      style={({ pressed }) => [pressed && styles.pressed, inactive && styles.inactive]}>
      <ThemedView
        type={variant === 'primary' ? 'backgroundSelected' : variant === 'secondary' ? 'backgroundElement' : undefined}
        style={[styles.base, variant === 'text' ? styles.text : styles.filled]}>
        {loading ? (
          <ActivityIndicator color={theme.text} />
        ) : (
          <ThemedText type={variant === 'primary' ? 'smallBold' : 'small'} themeColor={variant === 'text' ? 'textSecondary' : 'text'}>
            {label}
          </ThemedText>
        )}
      </ThemedView>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  filled: {
    minHeight: 40,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
    borderRadius: Radius.md,
  },
  text: {
    backgroundColor: 'transparent',
  },
  pressed: {
    opacity: 0.7,
  },
  inactive: {
    opacity: 0.5,
  },
});
