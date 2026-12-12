import { screen, userEvent } from '@testing-library/react-native';

import type { Haptics } from '@/service/haptics';

import MapScreen from '..';
import { fakeApi } from '../../../../test/utils/fakeAdapter';
import { renderWithProviders } from '../../../../test/utils/renderWithProviders';
import { fakeMap, fakeRoute } from './fixtures';

const haptics: jest.Mocked<Haptics> = {
  selection: jest.fn(),
  impact: jest.fn(),
  success: jest.fn(),
  warning: jest.fn(),
  error: jest.fn(),
};

describe('Map screen', () => {
  let fake: ReturnType<typeof fakeApi>;
  afterEach(() => fake.restore());

  const serve = (routeReply: () => { status: number; data?: unknown } = () => ({ status: 200, data: fakeRoute })) =>
    fakeApi((config) => {
      if (config.url === '/v1/networks/test-metro/map') return { status: 200, data: fakeMap };
      if (config.url === '/v1/networks/test-metro/route') return routeReply();
      return undefined;
    });

  it('loads the network and plans a trip between two tapped stations', async () => {
    fake = serve();
    const user = userEvent.setup();
    await renderWithProviders(<MapScreen networkId="test-metro" />, { dependencies: { haptics } });

    expect(await screen.findByRole('heading', { name: 'Test Metro' })).toBeOnTheScreen();
    expect(screen.getByText('1 lines · 3 stations')).toBeOnTheScreen();
    expect(screen.getByText('Tap a station to choose where you start.')).toBeOnTheScreen();

    await user.press(screen.getByLabelText('North Gate station'));
    expect(screen.getByText('North Gate → tap a destination')).toBeOnTheScreen();

    await user.press(screen.getByLabelText('South End station'));
    expect(await screen.findByText('5 min · 2.5 km · no changes')).toBeOnTheScreen();
    expect(haptics.selection).toHaveBeenCalledTimes(2);

    const routeRequest = fake.requests.find((r) => r.url?.endsWith('/route'));
    expect(routeRequest?.params).toEqual({ from: 'north', to: 'south', mode: 'fastest' });
  });

  it('asks for the route again with the other preference', async () => {
    fake = serve();
    const user = userEvent.setup();
    await renderWithProviders(<MapScreen networkId="test-metro" />, { dependencies: { haptics } });

    await user.press(await screen.findByLabelText('North Gate station'));
    await user.press(screen.getByLabelText('South End station'));
    await screen.findByText('5 min · 2.5 km · no changes');

    await user.press(screen.getByRole('radio', { name: 'Fewest changes' }));
    await screen.findByText('5 min · 2.5 km · no changes');
    expect(fake.requests.filter((r) => r.url?.endsWith('/route')).map((r) => r.params.mode)).toEqual([
      'fastest',
      'least-interchanges',
    ]);
  });

  it('shows the server message when a route fails, and clears the trip', async () => {
    fake = serve(() => ({ status: 422, data: { error: 'no-route', message: 'No route between these stations' } }));
    const user = userEvent.setup();
    await renderWithProviders(<MapScreen networkId="test-metro" />, { dependencies: { haptics } });

    await user.press(await screen.findByLabelText('North Gate station'));
    await user.press(screen.getByLabelText('South End station'));
    expect(await screen.findByText('No route between these stations')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Clear trip' }));
    expect(screen.getByText('Tap a station to choose where you start.')).toBeOnTheScreen();
  });

  it('shows an error with retry when the map cannot load', async () => {
    fake = fakeApi(() => ({ networkError: true }));
    await renderWithProviders(<MapScreen networkId="test-metro" />);
    expect(await screen.findByRole('heading', { name: "You're offline" })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeOnTheScreen();
  });

  it('rejects a malformed map as a parse error', async () => {
    fake = fakeApi(() => ({ status: 200, data: { network: { id: 'x' } } }));
    await renderWithProviders(<MapScreen networkId="test-metro" />);
    expect(await screen.findByText('We got an answer we did not understand. Please try again later.')).toBeOnTheScreen();
  });
});
