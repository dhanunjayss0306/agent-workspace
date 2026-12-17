'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogOut, Menu, Radio, ShieldCheck, Trophy, X } from 'lucide-react';
import { useDo4You } from '@/lib/store';
import type { UserRole } from '@/lib/types';

const ROLE_LABELS: Record<UserRole, string> = {
  visitor: 'Visitor',
  main_admin: 'Main Admin',
  volunteer_host: 'Volunteer Host',
  player: 'Player / Manager',
};

function isStaff(role: UserRole): boolean {
  return role === 'main_admin' || role === 'volunteer_host';
}

export function AppHeader() {
  const pathname = usePathname();
  const { store, signOut } = useDo4You();
  const [mobileOpen, setMobileOpen] = useState(false);
  const staff = isStaff(store.session.role);

  if (pathname?.endsWith('/overlay')) return null;

  const navItems = [
    { href: '/', label: 'Home' },
    { href: '/fixtures', label: 'Fixtures' },
    { href: '/tournaments', label: 'Tournaments' },
    { href: '/join', label: 'Join' },
    ...(store.session.role === 'visitor' ? [] : [{ href: '/profile', label: 'Profile' }]),
  ];

  const roleMenu = (
    <details className="relative hidden sm:block">
      <summary className="list-none cursor-pointer inline-flex items-center gap-1.5 bg-slate-800/90 border border-slate-700 rounded-md px-2.5 py-1.5 text-xs font-semibold text-slate-100">
        <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
        <span>Umpire / Scorer</span>
        <span className="border-l border-slate-600 pl-1.5 text-slate-300">{ROLE_LABELS[store.session.role]}</span>
      </summary>
      <div className="absolute right-0 mt-2 w-48 rounded-lg border border-slate-700 bg-[#0F172A] p-1.5 shadow-xl">
        <div className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">{ROLE_LABELS[store.session.role]}</div>
        <Link href="/profile" className="block rounded-md px-3 py-2 text-xs text-slate-200 hover:bg-slate-800">Profile</Link>
        <button type="button" onClick={() => void signOut()} className="w-full inline-flex items-center gap-2 rounded-md px-3 py-2 text-left text-xs text-slate-200 hover:bg-slate-800">
          <LogOut className="w-3.5 h-3.5" /> Log out
        </button>
      </div>
    </details>
  );

  return (
    <header className="sticky top-0 z-40 bg-[#0F172A] text-white border-b border-slate-800">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2 font-bold text-lg tracking-tight text-white">
            <span className="w-7 h-7 rounded-md bg-[#0071E3] flex items-center justify-center">
              <Trophy className="w-4 h-4 text-white" />
            </span>
            <span>Do4You</span>
          </Link>

          <nav className="hidden md:flex items-center gap-1" aria-label="Primary navigation">
            {navItems.map((item) => {
              const active = item.href === '/' ? pathname === '/' : pathname?.startsWith(item.href);
              return (
                <Link key={item.href} href={item.href} className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${active ? 'bg-slate-800 text-white' : 'text-slate-300 hover:text-white hover:bg-slate-800/60'}`}>
                  {item.label}
                </Link>
              );
            })}
            {store.session.role === 'main_admin' && (
              <Link href="/admin/tournaments/new" className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${pathname?.startsWith('/admin') ? 'bg-[#0071E3] text-white' : 'text-sky-300 hover:text-white hover:bg-slate-800/60'}`}>
                Create Tournament
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {store.session.role === 'visitor' && (
            <Link href="/login" className="px-3.5 py-1.5 rounded-md bg-[#0071E3] text-white text-xs font-bold hover:bg-[#005BB5]">Login</Link>
          )}
          {staff && (
            <Link href="/fixtures" className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 text-xs font-semibold">
              <Radio className="w-3.5 h-3.5" /> Umpire Console
            </Link>
          )}
          {store.session.role === 'player' && (
            <div className="hidden sm:flex items-center gap-2">
              <Link href="/profile" className="px-2.5 py-1.5 rounded-md border border-slate-700 text-slate-200 text-xs font-semibold">Player / Manager</Link>
              <button type="button" onClick={() => void signOut()} className="px-2.5 py-1.5 rounded-md text-slate-300 text-xs hover:bg-slate-800">Log out</button>
            </div>
          )}
          {staff && roleMenu}
          <button type="button" onClick={() => setMobileOpen((value) => !value)} className="md:hidden p-2 rounded-md text-slate-200 hover:bg-slate-800" aria-label="Toggle menu" aria-expanded={mobileOpen}>
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-800 bg-[#0F172A] px-4 py-3 space-y-2">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {navItems.map((item) => (
              <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-md text-sm font-medium text-slate-200 hover:bg-slate-800">
                {item.label}
              </Link>
            ))}
            {store.session.role === 'main_admin' && (
              <Link href="/admin/tournaments/new" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-md text-sm font-medium text-sky-300 hover:bg-slate-800/60">Create Tournament</Link>
            )}
            {staff && (
              <Link href="/fixtures" onClick={() => setMobileOpen(false)} className="inline-flex items-center gap-2 px-3 py-2 rounded-md text-sm font-semibold text-emerald-300 hover:bg-slate-800">
                <Radio className="w-4 h-4" /> Umpire Console
              </Link>
            )}
            {store.session.role === 'visitor' && <Link href="/login" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-md text-sm font-bold text-sky-300 hover:bg-slate-800">Login</Link>}
            {store.session.role === 'player' && <button type="button" onClick={() => void signOut()} className="px-3 py-2 rounded-md text-left text-sm text-slate-300 hover:bg-slate-800">Log out</button>}
          </nav>
          {staff && (
            <details className="pt-2 border-t border-slate-800">
              <summary className="cursor-pointer list-none px-3 py-2 text-xs font-semibold text-slate-300">Umpire / Scorer · {ROLE_LABELS[store.session.role]}</summary>
              <div className="flex flex-col gap-1 px-1">
                <Link href="/profile" onClick={() => setMobileOpen(false)} className="rounded-md px-3 py-2 text-xs text-slate-200 hover:bg-slate-800">Profile</Link>
                <button type="button" onClick={() => void signOut()} className="rounded-md px-3 py-2 text-left text-xs text-slate-200 hover:bg-slate-800">Log out</button>
              </div>
            </details>
          )}
        </div>
      )}
    </header>
  );
}
