'use client';

import React from 'react';
import Link from 'next/link';
import { Activity, ArrowLeft, CalendarDays, Info, RefreshCw } from 'lucide-react';
import { Button } from './button';
import { Skeleton } from './skeleton';

export const controlClass = 'h-10 w-full min-w-0 rounded-lg border border-border-subtle bg-white px-3 text-sm text-text-strong disabled:bg-bg-canvas disabled:opacity-60';

export function PageHeader({ title, description, children, back }: { title: string; description: string; children?: React.ReactNode; back?: string }) {
  return <header className="space-y-4">{back && <Link href={back} className="inline-flex items-center gap-2 text-sm text-teal-700"><ArrowLeft size={15} />Back</Link>}<div className="flex flex-wrap items-center justify-between gap-4"><div><p className="mb-1 text-xs font-semibold uppercase tracking-[.14em] text-teal-700">Clinic workspace</p><h1 className="font-headline text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1><p className="mt-2 max-w-2xl text-sm text-text-muted">{description}</p></div><div className="flex flex-wrap gap-2">{children}</div></div></header>;
}

export function Panel({ title, children, action, className = '' }: { title: string; children: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return <section className={`min-w-0 rounded-xl border border-border-subtle bg-white shadow-level1 ${className}`}><div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle/70 px-5 py-4"><h2 className="font-headline text-sm font-bold">{title}</h2>{action}</div><div className="p-4 sm:p-5">{children}</div></section>;
}

export function DemoNotice() {
  return <div className="flex items-start gap-2 rounded-lg border border-teal-700/20 bg-teal-50 px-4 py-3 text-xs text-navy-800"><Info size={16} className="shrink-0" aria-hidden="true" /><p><strong>Synthetic demo data.</strong> Changes are saved in this browser only. Estimates are illustrative. Use fictional records only.</p></div>;
}

export function SummaryCards({ items }: { items: { label: string; value: React.ReactNode; detail?: string }[] }) {
  const icons = [CalendarDays, Activity];
  return <div className="grid grid-cols-2 gap-3 xl:grid-cols-3 2xl:grid-cols-6">{items.map((item, i) => { const Icon = icons[i % icons.length]; return <div key={item.label} className="min-w-0 rounded-xl border border-border-subtle bg-white p-4 shadow-level1"><div className="mb-3 flex items-center gap-2"><span className="rounded-lg bg-teal-50 p-2 text-teal-700"><Icon size={17} aria-hidden="true" /></span><span className="text-xs text-text-muted">{item.label}</span></div><div className="font-headline text-2xl font-bold tabular-nums">{item.value}</div>{item.detail && <p className="mt-1 text-xs text-text-muted">{item.detail}</p>}</div>; })}</div>;
}

export function ResourceState({ loading, error, retry, empty, children }: { loading: boolean; error: string | null; retry: () => void; empty?: boolean; children: React.ReactNode }) {
  if (error) return <div role="alert" className="rounded-xl border border-danger/20 bg-white p-6"><p className="font-semibold text-danger">Unable to load demo workspace</p><p className="my-3 text-sm text-text-muted">{error}</p><Button variant="secondary" onClick={retry} leftIcon={<RefreshCw size={15} />}>Retry</Button></div>;
  if (loading) return <div role="status" aria-label="Loading workspace" className="space-y-3"><Skeleton className="h-24 w-full" /><Skeleton className="h-60 w-full" /><span className="sr-only">Loading workspace</span></div>;
  if (empty) return <div role="status" className="rounded-lg border border-dashed border-border-subtle bg-white p-10 text-center text-sm text-text-muted">No results. Try a different search or clear your filters.</div>;
  return <>{children}</>;
}

export function ActionLink({ href, children, secondary = false }: { href: string; children: React.ReactNode; secondary?: boolean }) {
  return <Link href={href} className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium ${secondary ? 'border-border-subtle bg-white text-navy-800 hover:bg-teal-50' : 'border-transparent bg-teal-700 text-white hover:bg-primary-hover'}`}>{children}</Link>;
}
