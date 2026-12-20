import { NotReadyScreen } from '@/components/v3/NotReadyScreen';
import { FeatureGate } from '@/features/hospital/FeatureGate';

/** Built in step F07. */
export default function PharmacyScreen() {
  return (
    <FeatureGate feature="pharmacy">
      <NotReadyScreen testID="pharmacy-screen" />
    </FeatureGate>
  );
}
