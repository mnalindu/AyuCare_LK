import { NotReadyScreen } from '@/components/v3/NotReadyScreen';
import { FeatureGate } from '@/features/hospital/FeatureGate';

/** Built in step F10. */
export default function BillsScreen() {
  return (
    <FeatureGate feature="bills">
      <NotReadyScreen testID="bills-screen" />
    </FeatureGate>
  );
}
