import { ModalBottomSheet } from '@swmansion/react-native-bottom-sheet';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/common/components/ThemedText';
import { useTheme } from '@/common/hooks/useTheme';
import { MaxContentWidth, Radius, Spacing } from '@/common/utils/theme';

const CLOSED = 0;
const OPEN = 1;

type Props = {
  visible: boolean;
  /** Called when the user drags the sheet down, taps the scrim, or presses Back / Escape. */
  onClose: () => void;
  title?: string;
  children: ReactNode;
};

/**
 * The app's modal bottom sheet (Software Mansion `ModalBottomSheet`), sized to
 * its content. Only this file and the providers import the library; add a prop
 * here when a sheet needs more.
 *
 *   const sheet = useBottomSheet();
 *   <AppBottomSheet visible={sheet.visible} onClose={sheet.close} title="Filters">…</AppBottomSheet>
 */
export function AppBottomSheet({ visible, onClose, title, children }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <ModalBottomSheet
      index={visible ? OPEN : CLOSED}
      detents={[0, 'content']}
      onIndexChange={(index) => {
        if (index === CLOSED) onClose();
      }}
      onCloseRequest={onClose}
      scrimColor={theme.scrim}
      maxWidth={MaxContentWidth}
      lazy
      surface={<View style={[StyleSheet.absoluteFill, { backgroundColor: theme.background }]} />}
      surfaceStyle={styles.surface}>
      <View
        style={[styles.content, { paddingBottom: insets.bottom + Spacing.three }]}
        aria-modal
        role="dialog"
        aria-label={title}>
        <View style={[styles.handle, { backgroundColor: theme.backgroundSelected }]} />
        {title && (
          <ThemedText type="smallBold" role="heading">
            {title}
          </ThemedText>
        )}
        {children}
      </View>
    </ModalBottomSheet>
  );
}

/** Open/close state for one `AppBottomSheet`. */
export function useBottomSheet(initiallyVisible = false) {
  const [visible, setVisible] = useState(initiallyVisible);
  return {
    visible,
    open: () => setVisible(true),
    close: () => setVisible(false),
    toggle: () => setVisible((v) => !v),
  };
}

const styles = StyleSheet.create({
  surface: {
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    boxShadow: '0px -4px 24px rgba(0, 0, 0, 0.12)',
  },
  content: {
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
  },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 5,
    borderRadius: Radius.full,
  },
});
