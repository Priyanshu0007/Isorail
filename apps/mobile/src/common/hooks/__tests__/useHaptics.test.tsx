import { screen, userEvent } from '@testing-library/react-native';

import { Button } from '@/common/components';
import { useHaptics } from '@/common/hooks';
import type { Haptics } from '@/service/haptics';
import { initialAppState } from '@/service/redux/slices/appSlice';

import { renderWithProviders } from '../../../../test/utils/renderWithProviders';

const fakeHaptics = (): jest.Mocked<Haptics> => ({
  selection: jest.fn(),
  impact: jest.fn(),
  success: jest.fn(),
  warning: jest.fn(),
  error: jest.fn(),
});

function Tap() {
  const haptics = useHaptics();
  return <Button label="Tap" onPress={() => haptics.selection()} />;
}

describe('useHaptics', () => {
  it('plays haptics when enabled', async () => {
    const haptics = fakeHaptics();
    await renderWithProviders(<Tap />, { dependencies: { haptics } });
    await userEvent.setup().press(screen.getByRole('button', { name: 'Tap' }));
    expect(haptics.selection).toHaveBeenCalledTimes(1);
  });

  it('stays silent when the user turned haptics off', async () => {
    const haptics = fakeHaptics();
    await renderWithProviders(<Tap />, {
      dependencies: { haptics },
      preloadedState: { app: { ...initialAppState, hapticsEnabled: false } },
    });
    await userEvent.setup().press(screen.getByRole('button', { name: 'Tap' }));
    expect(haptics.selection).not.toHaveBeenCalled();
  });
});
