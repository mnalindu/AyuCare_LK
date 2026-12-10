import { SprintGuard } from '@/components/layout/sprint-guard';
import { PatientCheckInForm } from '@/features/queue/components/patient-check-in-form';
export default async function CheckInPage({ searchParams }: { searchParams: Promise<{ appointmentId?: string | string[] }> }) { const query = await searchParams; return <SprintGuard managementOnly><PatientCheckInForm initialAppointmentId={typeof query.appointmentId === 'string' ? query.appointmentId : ''} /></SprintGuard>; }
