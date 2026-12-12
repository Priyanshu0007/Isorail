import type { Haptics } from './types';

export type { Haptics, ImpactStrength } from './types';

/** Pulsar has no web module (it would throw on import), so the web build gets no-ops. */
export const noopHaptics: Haptics = {
  selection: () => {},
  impact: () => {},
  success: () => {},
  warning: () => {},
  error: () => {},
};

export const haptics: Haptics = noopHaptics;
