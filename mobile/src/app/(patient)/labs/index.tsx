import { NotReadyScreen } from '@/components/v3/NotReadyScreen';
import { FeatureGate } from '@/features/hospital/FeatureGate';

/** Built in step F09. */
export default function LabsScreen() {
  return (
    <FeatureGate feature="labs">
      <NotReadyScreen testID="labs-screen" />
    </FeatureGate>
  );
}
