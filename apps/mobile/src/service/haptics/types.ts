export type ImpactStrength = 'light' | 'medium' | 'heavy' | 'soft' | 'rigid';

/** App haptics. Screen code gets it from `useHaptics()`, which respects the user's setting. */
export interface Haptics {
  /** A choice changed: picking a station, a tab, a chip. */
  selection(): void;
  /** Something physical: a press that commits, a sheet snapping. */
  impact(strength?: ImpactStrength): void;
  success(): void;
  warning(): void;
  error(): void;
}
