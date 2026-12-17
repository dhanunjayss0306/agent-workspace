'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { getMatchState } from '@do4you/scoring-engine';
import { useDo4You } from '@/lib/store';
import { MatchListRow } from '@/components/MatchListRow';
import type { Sport } from '@/lib/types';

export default function FixturesPage() {
  const { store } = useDo4You();
  const [sport, setSport] = useState<'all' | Sport>('all');
  const [status, setStatus] = useState<'all' | 'live' | 'upcoming' | 'finished'>('all');

  const tournamentMap = useMemo(
    () => new Map(store.tournaments.map((t) => [t.id, t])),
    [store.tournaments]
  );

  const items = useMemo(
    () =>
      store.matches.filter((m) => {
        if (sport !== 'all' && m.engine.sport !== sport) return false;
        if (status !== 'all' && getMatchState(m.engine).status !== status) return false;
        return true;
      }),
    [store.matches, sport, status]
  );

  const isMainAdmin = store.session.role === 'main_admin';

  return (
    <main className="max-w-6xl mx-auto px-4 py-6 space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A]">Match Fixtures</h1>
          <p className="text-sm text-slate-500 mt-1">
            Tap any fixture to open its live match center. Umpires and organizers can open the scoring pad directly.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/tournaments"
            className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-[#0F172A] hover:bg-slate-50"
          >
            Browse Tournaments
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'cricket', 'badminton', 'football'] as const).map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => setSport(sp)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize border transition-colors ${
                sport === sp
                  ? 'bg-[#0071E3] text-white border-[#0071E3]'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              {sp === 'all' ? 'All Sports' : sp}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg p-1">
          {(['all', 'live', 'upcoming', 'finished'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatus(st)}
              className={`px-3 py-1 rounded-md text-xs font-semibold capitalize ${
                status === st ? 'bg-[#0F172A] text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {items.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-6 text-center text-sm text-slate-500">
            No fixtures found for the selected filters.
          </div>
        ) : (
          items.map((m) => (
            <MatchListRow
              key={m.id}
              match={m}
              tournamentName={tournamentMap.get(m.tournamentId)?.name}
              showScorerLink={isMainAdmin || (store.session.role === 'volunteer_host' && store.session.assignedMatchIds.includes(m.id))}
            />
          ))
        )}
      </div>
    </main>
  );
}
