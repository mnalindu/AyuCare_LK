'use client';
import React, { useId, useState } from 'react';
import { Input } from '@/components/ui/input';
import { controlClass } from '@/components/ui/workspace';
import type { PatientOption, DoctorOption } from '../types';
interface SelectionProps { value: string; onChange: (id: string) => void; loading?: boolean; error?: string; disabled?: boolean }
interface SearchOption { id: string; label: string; disabled?: boolean }
export function SearchableSelection({ label, options, value, onChange, loading, error, disabled }: SelectionProps & { label: string; options: SearchOption[] }) {
  const id = useId(); const [search, setSearch] = useState('');
  const filtered = options.filter(option => option.id === value || `${option.label} ${option.id}`.toLowerCase().includes(search.trim().toLowerCase()));
  return <div className="space-y-2"><Input type="search" label={`Search ${label.toLowerCase()}s`} value={search} onChange={e => setSearch(e.target.value)} placeholder={`Search by name or ID`} disabled={disabled || loading} /><label htmlFor={id} className="block text-xs font-semibold">{label} <span aria-hidden="true" className="text-danger">*</span></label><select id={id} className={controlClass} required value={value} onChange={e => onChange(e.target.value)} disabled={disabled || loading} aria-invalid={!!error} aria-describedby={`${id}-message`}><option value="">{loading ? 'Loading options...' : `Select ${label.toLowerCase()}`}</option>{filtered.map(option => <option key={option.id} value={option.id} disabled={option.disabled}>{option.label} · {option.id}{option.disabled ? ' (unavailable)' : ''}</option>)}</select><p id={`${id}-message`} role={error ? 'alert' : 'status'} className={`min-h-4 text-xs ${error ? 'text-danger' : 'text-text-muted'}`}>{error || (loading ? 'Loading options...' : !filtered.length ? 'No matching options.' : `${filtered.length} option${filtered.length === 1 ? '' : 's'} available`)}</p></div>;
}
export function PatientSelect({ patients, ...props }: SelectionProps & { patients: PatientOption[] }) { return <SearchableSelection {...props} label="Patient" options={patients.map(p => ({ id: p.patientId, label: p.name }))} />; }
export function DoctorSelect({ doctors, availableOnly = false, ...props }: SelectionProps & { doctors: DoctorOption[]; availableOnly?: boolean }) { return <SearchableSelection {...props} label="Doctor" options={doctors.map(d => ({ id: d.doctorId, label: `${d.name} (${d.specialty})`, disabled: availableOnly && !d.available }))} />; }
