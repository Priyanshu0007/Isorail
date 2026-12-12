import { useDependencies } from '@/service/di';
import { noopHaptics, type Haptics } from '@/service/haptics';
import { useAppSelector } from '@/service/redux/hooks';
import { selectHapticsEnabled } from '@/service/redux/slices/appSlice';

/** Haptics for screen code: the real ones, or no-ops when the user turned them off. */
export function useHaptics(): Haptics {
  const { haptics } = useDependencies();
  const enabled = useAppSelector((state) => selectHapticsEnabled(state));
  return enabled ? haptics : noopHaptics;
}
