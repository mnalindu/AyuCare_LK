import { SprintGuard } from '@/components/layout/sprint-guard';
import { PatientCheckInForm } from '@/features/queue/components/patient-check-in-form';
export default function CheckInPage() { return <SprintGuard managementOnly><PatientCheckInForm /></SprintGuard>; }
