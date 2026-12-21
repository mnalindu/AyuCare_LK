import { DoctorGuard } from '@/components/layout/doctor-guard';
import { PatientHistory } from '@/features/integration/clinical';
export default async function HistoryPage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <DoctorGuard><PatientHistory patientId={id} /></DoctorGuard>; }
