import { clientFetch } from '@/lib/api/http-client';
import type { AppointmentRecord } from '@/types/scheduling';
import type { QueueService, QueueEntry, EstimatedWaitingTime, WaitingRoomDisplay } from '../types';
/** Proposed BFF endpoints; not used until backend support is implemented. */
export function createQueueHttpAdapter(basePath = '/api/scheduling'): QueueService {
  const id = encodeURIComponent;
  const json = (method: string, body: unknown): RequestInit => ({ method, body: JSON.stringify(body) });
  return {
    getQueue: filters => clientFetch<QueueEntry[]>(`${basePath}/queue?${new URLSearchParams(Object.entries(filters ?? {}).filter(([, value]) => !!value))}`),
    getQueueEntry: queueEntryId => clientFetch<QueueEntry | null>(`${basePath}/queue/${id(queueEntryId)}`),
    getEligibleAppointments: (search = '') => clientFetch<AppointmentRecord[]>(`${basePath}/queue/eligible-appointments?search=${id(search)}`),
    checkInPatient: input => clientFetch<QueueEntry>(`${basePath}/queue/check-in`, json('POST', input)),
    callNextPatient: doctorId => clientFetch<QueueEntry>(`${basePath}/queue/call-next`, json('POST', { doctorId })),
    updateQueueStatus: (queueEntryId, queueStatus) => clientFetch<QueueEntry>(`${basePath}/queue/${id(queueEntryId)}/status`, json('PATCH', { queueStatus })),
    getEstimatedWaitingTime: queueEntryId => clientFetch<EstimatedWaitingTime>(`${basePath}/queue/${id(queueEntryId)}/estimate`),
    getWaitingRoomDisplay: () => clientFetch<WaitingRoomDisplay>(`${basePath}/queue/waiting-room`),
  };
}
