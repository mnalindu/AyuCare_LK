'use client';

import React, { useId, useState } from 'react';
import { CalendarCheck2, UserPlus, ShieldPlus, ClipboardPlus, Receipt, ChartColumn, Pause, Play } from 'lucide-react';

const stages = [
  { Icon: CalendarCheck2, label: 'Appointment booking' },
  { Icon: ShieldPlus, label: 'Healthcare protection' },
  { Icon: ClipboardPlus, label: 'Clinical records' },
  { Icon: Receipt, label: 'Billing' },
  { Icon: ChartColumn, label: 'Analytics' },
  { Icon: UserPlus, label: 'Patient registration' },
];

/** SVG and CSS only. The hospital is outside the rotating ring. */
export function HealthcareOrbitAnimation() {
  const [paused, setPaused] = useState(false);
  const marker = useId().replace(/:/g, '');
  const point = (degrees: number) => { const angle = degrees * Math.PI / 180; return [50 + 38 * Math.sin(angle), 50 - 38 * Math.cos(angle)]; };
  return <div className="mx-auto w-full max-w-[440px]">
    <div className="healthcare-orbit" data-paused={paused} role="img" aria-label="A stationary hospital surrounded by six connected care stages: appointments, registration, protection, records, billing and analytics.">
      <div className="orbit-halo" aria-hidden="true" />
      <svg className="orbit-hospital" viewBox="0 0 180 180" fill="none" aria-hidden="true">
        <defs><linearGradient id={`${marker}-building`} x1="25" y1="35" x2="150" y2="160"><stop stopColor="#fff" /><stop offset="1" stopColor="#b9e4e9" /></linearGradient></defs>
        <ellipse cx="90" cy="154" rx="70" ry="9" fill="#0D8585" opacity=".22" />
        <path d="M22 80H58V151H22zM122 80H158V151H122z" fill={`url(#${marker}-building)`} stroke="#e8f5f4" strokeWidth="3" />
        <path d="M55 40H125V153H55z" fill={`url(#${marker}-building)`} stroke="white" strokeWidth="3" />
        <path d="M51 39H129M18 79H58M122 79H162M17 154H163" stroke="white" strokeWidth="6" strokeLinecap="round" />
        <circle cx="90" cy="65" r="16" fill="#0D8585" /><path d="M90 56V74M81 65H99" stroke="white" strokeWidth="5" strokeLinecap="round" />
        {[32, 137].map(x => [91, 113, 135].map(y => <rect key={`${x}-${y}`} x={x} y={y} width="11" height="11" rx="1" fill="#205260" />))}
        {[67, 96].map(x => [92, 113].map(y => <rect key={`${x}-${y}`} x={x} y={y} width="17" height="11" rx="1" fill="#205260" />))}
        <path d="M77 153V131H103V153M90 131V153" stroke="#205260" strokeWidth="4" />
      </svg>
      <div className="orbit-ring" aria-hidden="true">
        <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full overflow-visible">
          <defs><marker id={marker} viewBox="0 0 6 6" refX="5" refY="3" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L6 3L0 6z" fill="#a2dee2" /></marker></defs>
          <circle cx="50" cy="50" r="38" stroke="#b4e6e8" strokeWidth=".2" strokeDasharray=".6 2" fill="none" opacity=".45" />
          {stages.map((stage, index) => { const [sx, sy] = point(index * 60 + 17); const [ex, ey] = point(index * 60 + 43); return <path key={stage.label} d={`M${sx} ${sy} A38 38 0 0 1 ${ex} ${ey}`} stroke="#a2dee2" strokeWidth="1.1" fill="none" markerEnd={`url(#${marker})`} />; })}
        </svg>
        {stages.map(({ Icon, label }, index) => { const [left, top] = point(index * 60); return <div key={label} className="orbit-position" style={{ left: `${left}%`, top: `${top}%` }}><div className="orbit-icon"><Icon className="h-[45%] w-[45%]" strokeWidth={1.7} /></div></div>; })}
      </div>
    </div>
    <div className="flex justify-center"><button type="button" onClick={() => setPaused(value => !value)} aria-pressed={paused} className="inline-flex items-center gap-2 rounded-full border border-white/20 px-3 py-2 text-xs text-white/80 hover:bg-white/10">{paused ? <Play size={12} /> : <Pause size={12} />}{paused ? 'Resume animation' : 'Pause animation'}</button></div>
  </div>;
}
