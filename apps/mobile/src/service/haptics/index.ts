import { Presets } from 'react-native-pulsar';

import type { Haptics, ImpactStrength } from './types';

export type { Haptics, ImpactStrength } from './types';

const impacts: Record<ImpactStrength, () => void> = {
  light: Presets.System.impactLight,
  medium: Presets.System.impactMedium,
  heavy: Presets.System.impactHeavy,
  soft: Presets.System.impactSoft,
  rigid: Presets.System.impactRigid,
};

/** Software Mansion Pulsar. Only this folder imports `react-native-pulsar`. */
export const haptics: Haptics = {
  selection: () => Presets.System.selection(),
  impact: (strength = 'light') => impacts[strength](),
  success: () => Presets.System.notificationSuccess(),
  warning: () => Presets.System.notificationWarning(),
  error: () => Presets.System.notificationError(),
};

export const noopHaptics: Haptics = {
  selection: () => {},
  impact: () => {},
  success: () => {},
  warning: () => {},
  error: () => {},
};
