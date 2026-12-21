import { SprintGuard } from '@/components/layout/sprint-guard';
import { LiveDoctorSchedules } from '@/features/integration/appointments';
export default function DoctorSchedulesPage() { return <SprintGuard><LiveDoctorSchedules /></SprintGuard>; }
