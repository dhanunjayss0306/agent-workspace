'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function AppFooter() {
  const pathname = usePathname();
  if (pathname?.endsWith('/overlay')) {
    return null;
  }

  return (
    <footer className="border-t border-slate-200 bg-white text-slate-500 text-xs">
      <div className="max-w-6xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-[#0F172A]">Do4You</span>
          <span>Phase 1: Cricket, Badminton, Football</span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/fixtures" className="hover:text-[#0F172A]">
            Fixtures
          </Link>
          <Link href="/tournaments" className="hover:text-[#0F172A]">
            Tournaments
          </Link>
          <Link href="/join" className="hover:text-[#0F172A]">
            Register
          </Link>
          <Link href="/profile" className="hover:text-[#0F172A]">
            Profile
          </Link>
        </div>
      </div>
    </footer>
  );
}
