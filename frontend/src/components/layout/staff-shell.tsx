'use client';

import React, { useState } from 'react';
import { usePathname } from 'next/navigation';
import { Sidebar } from './sidebar';
import { Topbar } from './topbar';
import { MobileNav } from './mobile-nav';
import type { StaffUser } from '@/types/auth';

export interface StaffShellProps {
  user: StaffUser | null;
  children: React.ReactNode;
}

export function StaffShell({ user, children }: StaffShellProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  // The protected display surface contains no staff contact/profile chrome.
  if (pathname === '/queue/waiting-room') return <main className="min-h-screen bg-bg-canvas p-4 sm:p-8">{children}</main>;

  return (
    <div className="min-h-screen bg-bg-canvas flex flex-col">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded focus:bg-white focus:p-3">Skip to content</a>
      {/* Desktop Persistent Sidebar (hidden on < 1024px) */}
      <Sidebar className="hidden lg:flex" user={user} />

      {/* Mobile Off-Canvas Navigation Drawer */}
      <MobileNav
        user={user}
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
      />

      {/* Top Navigation Bar */}
      <Topbar
        user={user}
        onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
      />

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-[248px] pt-16">
        <main id="main-content" className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

