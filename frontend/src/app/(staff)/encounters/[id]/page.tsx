import { DoctorGuard } from '@/components/layout/doctor-guard';
import { Consultation } from '@/features/integration/clinical';
export default async function EncounterPage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <DoctorGuard><Consultation id={id} /></DoctorGuard>; }
