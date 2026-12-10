'use client';
import { Button } from '@/components/ui/button';
export default function AppointmentError({ reset }: { error: Error & { digest?: string }; reset: () => void }) { return <div role="alert" className="rounded-xl border border-border-subtle bg-white p-8"><h1 className="text-xl font-bold">Appointments could not be loaded</h1><p className="my-4 text-sm text-text-muted">Please retry. Your saved demo records have not been cleared.</p><Button onClick={reset}>Retry appointments</Button></div>; }
