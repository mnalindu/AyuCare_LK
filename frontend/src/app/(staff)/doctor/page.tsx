import { DoctorGuard } from '@/components/layout/doctor-guard';
import { DoctorDashboard } from '@/features/integration/clinical';
export default function DoctorPage() { return <DoctorGuard><DoctorDashboard /></DoctorGuard>; }
