'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, Trophy, ShieldCheck, Radio } from 'lucide-react';
import { useDo4You } from '@/lib/store';
import type { UserRole } from '@/lib/types';

const ROLE_LABELS: Record<UserRole, string> = {
  spectator: 'Public Spectator',
  organizer: 'Organizer / Admin',
  umpire: 'Umpire / Scorer',
  player: 'Player / Manager',
};

export function AppHeader() {
  const pathname = usePathname();
  const { store, setRole } = useDo4You();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (pathname?.endsWith('/overlay')) {
    return null;
  }

  const navItems = [
    { href: '/', label: 'Home' },
    { href: '/fixtures', label: 'Fixtures' },
    { href: '/tournaments', label: 'Tournaments' },
    { href: '/join', label: 'Join' },
    { href: '/profile', label: 'Profile' },
  ];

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
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                    active ? 'bg-slate-800 text-white' : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            {store.session.role === 'organizer' && (
              <Link
                href="/admin/tournaments/new"
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  pathname?.startsWith('/admin')
                    ? 'bg-[#0071E3] text-white'
                    : 'text-sky-300 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                Create Tournament
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {store.session.role === 'umpire' && (
            <Link
              href="/fixtures"
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 text-xs font-semibold"
            >
              <Radio className="w-3.5 h-3.5" />
              Umpire Console
            </Link>
          )}

          <div className="hidden sm:flex items-center gap-1.5 bg-slate-800/90 border border-slate-700 rounded-md px-2 py-1">
            <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
            <label htmlFor="role-switcher" className="sr-only">
              Active Role
            </label>
            <select
              id="role-switcher"
              value={store.session.role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="bg-transparent text-xs font-medium text-slate-100 focus:outline-none cursor-pointer"
            >
              {Object.entries(ROLE_LABELS).map(([val, label]) => (
                <option key={val} value={val} className="bg-[#0F172A] text-white">
                  {label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden p-2 rounded-md text-slate-200 hover:bg-slate-800"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-800 bg-[#0F172A] px-4 py-3 space-y-2">
          <div className="flex flex-col gap-1">
            {navItems.map((item) => {
              const active = item.href === '/' ? pathname === '/' : pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`px-3 py-2 rounded-md text-sm font-medium ${
                    active ? 'bg-slate-800 text-white' : 'text-slate-300 hover:bg-slate-800/60'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            {store.session.role === 'organizer' && (
              <Link
                href="/admin/tournaments/new"
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2 rounded-md text-sm font-medium text-sky-300 hover:bg-slate-800/60"
              >
                Create Tournament
              </Link>
            )}
          </div>
          <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
            <span className="text-xs text-slate-400">Role preview</span>
            <select
              value={store.session.role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="bg-slate-800 border border-slate-700 rounded-md px-2 py-1.5 text-xs text-white"
            >
              {Object.entries(ROLE_LABELS).map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
    </header>
  );
}
