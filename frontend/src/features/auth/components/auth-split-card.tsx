"use client";
import React, { useState } from 'react';
import { LoginForm } from './login-form';
import { SignUpForm } from './signup-form';
import { AuthVisualPanel } from './auth-visual-panel';
import { Activity, LockKeyhole } from 'lucide-react';
export interface AuthSplitCardProps { expiredNotice?: boolean; initialMode?: 'login' | 'signup' }
export function AuthSplitCard({ expiredNotice = false, initialMode = 'login' }: AuthSplitCardProps) {
  const [mode, setMode] = useState(initialMode);
  return <div className="grid min-h-screen w-full lg:grid-cols-[52%_48%]">
    <AuthVisualPanel mode={mode} />
    <div className="relative flex flex-col bg-white px-6 py-8 sm:px-12 lg:px-16 xl:px-24">
      <div className="mb-12 flex items-center justify-between text-xs text-text-muted"><span className="flex items-center gap-2 font-semibold text-navy-950"><Activity size={20} className="text-teal-700" />AyuCare LK</span><span className="flex items-center gap-1.5"><LockKeyhole size={13} />Staff portal</span></div>
      <div className="m-auto w-full max-w-md py-6">{mode === 'login' ? <LoginForm expiredNotice={expiredNotice} onSwitchToSignUp={() => setMode('signup')} /> : <SignUpForm onSwitchToLogin={() => setMode('login')} />}</div>
      <p className="mt-12 text-center text-xs leading-6 text-text-muted">AyuCare LK ? Clinic management<br />For authorized clinic staff</p>
    </div>
  </div>;
}
