'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { getMatchState } from '@do4you/scoring-engine';
import { useDo4You } from '@/lib/store';
import { MatchListRow } from '@/components/MatchListRow';
import type { Sport } from '@/lib/types';
import { ArrowRight, Radio, Calendar, Trophy } from 'lucide-react';

type StatusFilter = 'all' | 'live' | 'upcoming' | 'finished';

export default function HomePage() {
  const { store } = useDo4You();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sportFilter, setSportFilter] = useState<'all' | Sport>('all');

  const tournamentMap = useMemo(() => {
    const map = new Map(store.tournaments.map((t) => [t.id, t]));
    return map;
  }, [store.tournaments]);

  const filteredMatches = useMemo(() => {
    return store.matches.filter((m) => {
      if (sportFilter !== 'all' && m.engine.sport !== sportFilter) return false;
      if (statusFilter === 'all') return true;
      return getMatchState(m.engine).status === statusFilter;
    });
  }, [store.matches, sportFilter, statusFilter]);

  const liveCount = useMemo(
    () => store.matches.filter((m) => getMatchState(m.engine).status === 'live').length,
    [store.matches]
  );

  const isMainAdmin = store.session.role === 'main_admin';

  return (
    <main className="max-w-6xl mx-auto px-4 py-6 sm:py-8 space-y-8">
      {/* Supahero-inspired compact top fold: sharp headline, primary CTA, live now count */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[#059669] text-xs font-bold">
            <span className="w-2 h-2 rounded-full bg-[#059669] animate-pulse" />
            <span>{liveCount} Live Match{liveCount === 1 ? '' : 'es'} Now</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F172A] leading-tight">
            Tournament scoring and live match centers, synchronized in real time.
          </h1>
          <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
            Cricket scorecards, badminton set tracking, and football timelines built for organizers, umpires, players, and spectators.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/tournaments"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0071E3] text-white text-sm font-semibold hover:bg-[#005BB5]"
            >
              Explore Tournaments
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/fixtures"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-300 text-[#0F172A] text-sm font-semibold hover:bg-slate-50"
            >
              <Calendar className="w-4 h-4 text-slate-500" />
              All Fixtures
            </Link>
            {isMainAdmin && (
              <Link
                href="/admin/tournaments/new"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F172A] text-white text-sm font-semibold hover:bg-slate-800"
              >
                Create Tournament
              </Link>
            )}
          </div>
        </div>

        {/* Google Sports compact live snapshot strip with per-sport color accents */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3 lg:w-[360px] shrink-0">
          {[
            { sport: 'cricket' as Sport, label: 'Cricket', activeCls: 'border-emerald-500 bg-emerald-50', dotCls: 'bg-[#059669]', count: store.matches.filter((m) => m.engine.sport === 'cricket').length },
            { sport: 'badminton' as Sport, label: 'Badminton', activeCls: 'border-[#0071E3] bg-sky-50', dotCls: 'bg-[#0071E3]', count: store.matches.filter((m) => m.engine.sport === 'badminton').length },
            { sport: 'football' as Sport, label: 'Football', activeCls: 'border-orange-500 bg-amber-50', dotCls: 'bg-[#EA580C]', count: store.matches.filter((m) => m.engine.sport === 'football').length },
          ].map((item) => (
            <button
              key={item.sport}
              type="button"
              onClick={() => setSportFilter(item.sport)}
              className={`p-3 rounded-xl border text-left transition-colors ${
                sportFilter === item.sport
                  ? item.activeCls
                  : 'border-slate-200 bg-slate-50/70 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full shrink-0 ${item.dotCls}`} />
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">{item.label}</span>
              </div>
              <div className="text-xl font-extrabold text-[#0F172A] tabular-nums mt-1">{item.count}</div>
              <div className="text-[11px] text-slate-500">Matches</div>
            </button>
          ))}
        </div>
      </section>

      {/* Sofascore-style Home Live List & Open Tournaments split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <section className="lg:col-span-2 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-[#0F172A] flex items-center gap-2">
              <Radio className="w-4 h-4 text-[#059669]" />
              Live &amp; Scheduled Matches
            </h2>

            <div className="flex flex-wrap items-center gap-1.5 bg-white border border-slate-200 rounded-lg p-1">
              {(['all', 'live', 'upcoming', 'finished'] as StatusFilter[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatusFilter(s)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold capitalize transition-colors ${
                    statusFilter === s ? 'bg-[#0F172A] text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {s === 'live' ? `Live (${liveCount})` : s}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'cricket', 'badminton', 'football'] as const).map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => setSportFilter(sp)}
                className={`px-3 py-1 rounded-full text-xs font-semibold capitalize border transition-colors ${
                  sportFilter === sp
                    ? 'bg-[#0071E3] text-white border-[#0071E3]'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                }`}
              >
                {sp === 'all' ? 'All Sports' : sp}
              </button>
            ))}
          </div>

          <div className="space-y-2.5">
            {filteredMatches.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-6 text-center text-sm text-slate-500">
                No matches match this filter.
              </div>
            ) : (
              filteredMatches.map((m) => (
                <MatchListRow
                  key={m.id}
                  match={m}
                  tournamentName={tournamentMap.get(m.tournamentId)?.name}
                  showScorerLink={isMainAdmin || (store.session.role === 'volunteer_host' && store.session.assignedMatchIds.includes(m.id))}
                />
              ))
            )}
          </div>
        </section>

        {/* Right rail: Featured Tournaments (SportinU / Festrops style) */}
        <aside className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#0F172A] flex items-center gap-2">
              <Trophy className="w-4 h-4 text-[#0071E3]" />
              Tournaments
            </h2>
            <Link href="/tournaments" className="text-xs font-semibold text-[#0071E3] hover:underline">
              See all
            </Link>
          </div>

          <div className="space-y-2.5">
            {store.tournaments.slice(0, 4).map((t) => (
              <Link
                key={t.id}
                href={`/tournaments/${t.id}`}
                className="block bg-white border border-slate-200 rounded-xl p-4 hover:border-[#0071E3] transition-colors"
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    {t.sport}
                  </span>
                  <span
                    className={`text-[11px] font-bold uppercase px-2 py-0.5 rounded ${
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
                <h3 className="font-bold text-sm text-[#0F172A]">{t.name}</h3>
                <p className="text-xs text-slate-500 mt-1">
                  {t.format} • {t.venue}
                </p>
                <p className="text-xs text-slate-400 mt-1">ID: {t.code}</p>
              </Link>
            ))}
          </div>
        </aside>
      </div>
    </main>
  );
}
