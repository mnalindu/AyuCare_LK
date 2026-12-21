import { LiveAppointmentDetail } from '@/features/integration/appointments';
export default async function AppointmentDetailsPage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <LiveAppointmentDetail id={id} />; }
