import { act, renderHook } from '@testing-library/react-native';

import { useTripSelection } from '../useTripSelection';

describe('useTripSelection', () => {
  it('picks start, then destination, then starts over', async () => {
    const { result } = await renderHook(() => useTripSelection());

    await act(() => result.current.pressStation('a'));
    expect([result.current.fromId, result.current.toId]).toEqual(['a', null]);

    await act(() => result.current.pressStation('b'));
    expect([result.current.fromId, result.current.toId]).toEqual(['a', 'b']);

    await act(() => result.current.pressStation('c'));
    expect([result.current.fromId, result.current.toId]).toEqual(['c', null]);
  });

  it('clears the start when it is tapped again', async () => {
    const { result } = await renderHook(() => useTripSelection());
    await act(() => result.current.pressStation('a'));
    await act(() => result.current.pressStation('a'));
    expect(result.current.fromId).toBeNull();
  });

  it('clears both', async () => {
    const { result } = await renderHook(() => useTripSelection());
    await act(() => result.current.pressStation('a'));
    await act(() => result.current.pressStation('b'));
    await act(() => result.current.clear());
    expect([result.current.fromId, result.current.toId]).toEqual([null, null]);
  });
});
