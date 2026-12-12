import { useQuery } from '@tanstack/react-query';
import { screen, userEvent } from '@testing-library/react-native';

import { ThemedText } from '@/common/components';
import { QueryBoundary } from '@/common/components/QueryBoundary';
import { useDependencies } from '@/service/di';

import { fakeApi } from '../../../../../test/utils/fakeAdapter';
import { renderWithProviders } from '../../../../../test/utils/renderWithProviders';

function Items() {
  const { api } = useDependencies();
  const query = useQuery({ queryKey: ['items'], queryFn: ({ signal }) => api.get<string[]>('/items', { signal }) });
  return (
    <QueryBoundary query={query} isEmpty={(items) => items.length === 0} empty={{ title: 'No items' }}>
      {(items) => <ThemedText>{items.join(', ')}</ThemedText>}
    </QueryBoundary>
  );
}

describe('QueryBoundary', () => {
  let fake: ReturnType<typeof fakeApi>;
  afterEach(() => fake.restore());

  it('shows a loader, then the data', async () => {
    fake = fakeApi(() => ({ status: 200, data: ['a', 'b'] }));
    await renderWithProviders(<Items />);
    expect(screen.getByRole('progressbar')).toBeOnTheScreen();
    expect(await screen.findByText('a, b')).toBeOnTheScreen();
  });

  it('shows the empty state', async () => {
    fake = fakeApi(() => ({ status: 200, data: [] }));
    await renderWithProviders(<Items />);
    expect(await screen.findByRole('heading', { name: 'No items' })).toBeOnTheScreen();
  });

  it('shows the error and retries', async () => {
    let calls = 0;
    fake = fakeApi(() => (++calls === 1 ? { networkError: true } : { status: 200, data: ['back'] }));
    await renderWithProviders(<Items />);

    expect(await screen.findByRole('heading', { name: "You're offline" })).toBeOnTheScreen();
    await userEvent.setup().press(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('back')).toBeOnTheScreen();
  });
});
