import { DoctorGuard } from '@/components/layout/doctor-guard';
import { PrescriptionEditor } from '@/features/integration/clinical';
export default async function PrescriptionPage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <DoctorGuard><PrescriptionEditor id={id} /></DoctorGuard>; }
