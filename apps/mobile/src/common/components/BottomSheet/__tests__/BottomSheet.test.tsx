import { screen, userEvent } from '@testing-library/react-native';

import { AppBottomSheet, Button, ThemedText, useBottomSheet } from '@/common/components';

import { renderWithProviders } from '../../../../../test/utils/renderWithProviders';

function Example() {
  const sheet = useBottomSheet();
  return (
    <>
      <Button label="Open filters" onPress={sheet.open} />
      <AppBottomSheet visible={sheet.visible} onClose={sheet.close} title="Filters">
        <ThemedText>Sheet body</ThemedText>
        <Button label="Done" onPress={sheet.close} />
      </AppBottomSheet>
    </>
  );
}

describe('AppBottomSheet', () => {
  it('mounts its content only while open', async () => {
    const user = userEvent.setup();
    await renderWithProviders(<Example />);
    expect(screen.queryByText('Sheet body')).not.toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Open filters' }));
    expect(screen.getByRole('heading', { name: 'Filters' })).toBeOnTheScreen();
    expect(screen.getByText('Sheet body')).toBeOnTheScreen();
  });
});
