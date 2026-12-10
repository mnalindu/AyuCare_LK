import { SprintGuard } from '@/components/layout/sprint-guard';
import { AppointmentForm } from '@/features/appointments/components/appointment-form';
export default async function NewAppointmentPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams; const string = (value: string | string[] | undefined) => typeof value === 'string' ? value : '';
  return <SprintGuard managementOnly><AppointmentForm initialDoctor={string(query.doctorId)} initialDate={string(query.date)} initialTime={string(query.time)} /></SprintGuard>;
}
