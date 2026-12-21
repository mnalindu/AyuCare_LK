"use client";
import React from 'react';
import { HealthcareOrbitAnimation } from '@/components/auth/HealthcareOrbitAnimation';
import { Activity, CalendarDays, Users, ChartNoAxesCombined } from 'lucide-react';
export function AuthVisualPanel({ mode }: { mode: 'login' | 'signup' }) {
  return <section className="relative hidden min-w-0 flex-col justify-between overflow-hidden bg-gradient-to-br from-navy-950 via-navy-950 to-navy-800 p-8 text-white md:flex md:p-6 lg:p-8 xl:p-12" aria-label="Connected clinic care">
    <div className="pointer-events-none absolute inset-0 opacity-[.06]" aria-hidden="true" style={{ backgroundImage: 'linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)', backgroundSize: '56px 56px' }} />
    <div className="relative flex items-center gap-3"><span className="rounded-lg bg-teal-700 p-2"><Activity size={24} /></span><div><p className="font-headline text-xl font-bold">AyuCare<span className="ml-1 text-teal-200">LK</span></p><p className="text-[10px] uppercase tracking-[.2em] text-white/60">Care. Connected.</p></div></div>
    <div className="relative mx-auto w-full max-w-xl py-8"><p className="mb-5 text-xs font-semibold uppercase tracking-[.18em] text-teal-200">Your clinic, in sync</p><h2 className="font-headline text-3xl font-bold leading-tight lg:text-4xl xl:text-5xl">Care, connected.<br /><span className="text-teal-200">Work, simplified.</span></h2><p className="mt-5 max-w-sm text-sm leading-7 text-white/70">One connected workspace for your clinic. Bring appointments, patients and everyday care together.</p><div className="mx-auto my-4 w-full max-w-[280px] lg:max-w-[360px] xl:max-w-[400px]"><HealthcareOrbitAnimation /></div></div>
    <div className="relative grid grid-cols-3 gap-2 rounded-xl border border-white/10 bg-white/5 p-4 text-xs text-white/70">{[{ Icon: CalendarDays, label: 'Appointments' }, { Icon: Users, label: 'Patient flow' }, { Icon: ChartNoAxesCombined, label: 'Daily overview' }].map(({ Icon, label }) => <div key={label} className="space-y-2"><Icon size={18} className="text-teal-200" /><p>{label}</p></div>)}</div>
    {mode === 'signup' && <p className="relative mt-4 text-xs text-white/60">Staff accounts are provisioned by your clinic administrator.</p>}
  </section>;
}
