import { useState } from 'react';

export type TripSelection = {
  fromId: string | null;
  toId: string | null;
  /** First tap picks the start, second the destination, a third starts over. Tapping the start again clears it. */
  pressStation: (stationId: string) => void;
  clear: () => void;
};

export function useTripSelection(): TripSelection {
  const [fromId, setFromId] = useState<string | null>(null);
  const [toId, setToId] = useState<string | null>(null);

  const pressStation = (stationId: string) => {
    if (!fromId || toId) {
      setFromId(stationId);
      setToId(null);
    } else if (stationId === fromId) {
      setFromId(null);
    } else {
      setToId(stationId);
    }
  };

  const clear = () => {
    setFromId(null);
    setToId(null);
  };

  return { fromId, toId, pressStation, clear };
}
