import { SprintGuard } from '@/components/layout/sprint-guard';
import { LiveCheckIn } from '@/features/integration/queue';
export default async function CheckInPage({ searchParams }: { searchParams: Promise<{ appointmentId?: string | string[] }> }) { const query = await searchParams; return <SprintGuard managementOnly><LiveCheckIn initialAppointmentId={typeof query.appointmentId === 'string' ? query.appointmentId : ''} /></SprintGuard>; }
