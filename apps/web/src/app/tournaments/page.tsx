'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useDo4You } from '@/lib/store';
import type { Sport } from '@/lib/types';
import { Search, MapPin, Calendar, Users, Plus } from 'lucide-react';

export default function TournamentsDirectoryPage() {
  const { store } = useDo4You();
  const [query, setQuery] = useState('');
  const [sport, setSport] = useState<'all' | Sport>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return store.tournaments.filter((t) => {
      if (sport !== 'all' && t.sport !== sport) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q) ||
        t.venue.toLowerCase().includes(q)
      );
    });
  }, [store.tournaments, query, sport]);

  return (
    <main className="max-w-6xl mx-auto px-4 py-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A]">Explore Tournaments</h1>
          <p className="text-sm text-slate-500 mt-1">
            {filtered.length} tournament{filtered.length === 1 ? '' : 's'} across Cricket, Badminton, and Football.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/join"
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-[#0F172A] hover:bg-slate-50"
          >
            Join with ID
          </Link>
          {store.session.role === 'main_admin' && (
            <Link
              href="/admin/tournaments/new"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0071E3] text-white text-sm font-semibold hover:bg-[#005BB5]"
            >
              <Plus className="w-4 h-4" />
              Create Tournament
            </Link>
          )}
        </div>
      </div>

      {/* SportinU-inspired search & filter bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tournaments by name, ID, or venue..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#0071E3]"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto">
          {(['all', 'cricket', 'badminton', 'football'] as const).map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => setSport(sp)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize whitespace-nowrap border ${
                sport === sp
                  ? 'bg-[#0F172A] text-white border-[#0F172A]'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {sp === 'all' ? 'All Sports' : sp}
            </button>
          ))}
        </div>
      </div>

      {/* SportinU 2-column tournament cards grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((t) => {
          const regs = store.registrations.filter((r) => r.tournamentId === t.id).length;
          const spotsLeft = Math.max(0, t.maxTeams - regs);
          return (
            <article key={t.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-[#0071E3] transition-colors">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-[#0F172A] text-xs font-bold uppercase">
                      {t.sport}
                    </span>
                    <span className="text-xs font-mono text-slate-500">{t.code}</span>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${
                      t.status === 'live'
                        ? 'bg-emerald-50 text-[#059669]'
                        : t.status === 'open'
                        ? 'bg-blue-50 text-[#0071E3]'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {t.status}
                  </span>
                </div>

                <div>
                  <h2 className="text-lg font-bold text-[#0F172A]">{t.name}</h2>
                  <p className="text-xs text-slate-500 mt-0.5">{t.format} • Organized by {t.organizerName}</p>
                </div>

                <div className="space-y-1.5 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{t.venue}, {t.location}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{t.startDate} to {t.endDate} (Reg closes {t.registrationDeadline})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="tabular-nums">
                      {regs} registered • <strong className="text-[#059669]">{spotsLeft} spots left</strong>
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                <Link
                  href={`/tournaments/${t.id}`}
                  className="flex-1 text-center py-2 px-3 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800"
                >
                  Open Hub
                </Link>
                <Link
                  href={`/join?code=${encodeURIComponent(t.code)}`}
                  className="py-2 px-3 rounded-lg bg-[#0071E3] text-white text-xs font-semibold hover:bg-[#005BB5]"
                >
                  Register
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}
