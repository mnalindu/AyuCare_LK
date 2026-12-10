import { SprintGuard } from '@/components/layout/sprint-guard';
import { DoctorSchedules } from '@/features/appointments/components/doctor-schedules';
export default function DoctorSchedulesPage() { return <SprintGuard><DoctorSchedules /></SprintGuard>; }
