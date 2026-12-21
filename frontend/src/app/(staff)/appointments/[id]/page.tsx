import { AppointmentDetails } from '@/features/appointments/components/appointment-details';
export default async function AppointmentDetailsPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ action?: string }> }) { const { id } = await params; const { action } = await searchParams; return <AppointmentDetails appointmentId={id} initialAction={action} />; }
