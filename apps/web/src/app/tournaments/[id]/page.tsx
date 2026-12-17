'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { getMatchState } from '@do4you/scoring-engine';
import { useDo4You } from '@/lib/store';
import { deriveTournamentStandings, formatMatchCompactScore } from '@/lib/stats';
import { MatchListRow } from '@/components/MatchListRow';
import { StandingsTable } from '@/components/StandingsTable';
import { Calendar, MapPin, Users } from 'lucide-react';

type Tab = 'overview' | 'fixtures' | 'bracket' | 'leaderboard';

export default function TournamentDetailPage() {
  const params = useParams<{ id: string }>();
  const { store, assignVolunteerByEmail, lastError } = useDo4You();
  const [tab, setTab] = useState<Tab>('overview');
  const [volunteerEmail, setVolunteerEmail] = useState('');
  const [assignmentMessage, setAssignmentMessage] = useState<string | null>(null);

  const tournament = store.tournaments.find((t) => t.id === params.id);
  const matches = useMemo(
    () => store.matches.filter((m) => m.tournamentId === params.id),
    [store.matches, params.id]
  );
  const registrations = useMemo(
    () => store.registrations.filter((r) => r.tournamentId === params.id),
    [store.registrations, params.id]
  );
  const standings = useMemo(() => deriveTournamentStandings(matches), [matches]);

  if (!tournament) {
    return (
      <main className="max-w-4xl mx-auto px-4 py-12">
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-center space-y-3">
          <h1 className="text-xl font-bold">Tournament not found</h1>
          <Link href="/tournaments" className="inline-block px-4 py-2 rounded-lg bg-[#0071E3] text-white text-sm font-semibold">
            Back to Tournaments
          </Link>
        </div>
      </main>
    );
  }

  const canScore = (matchId: string) => store.session.role === 'main_admin'
    || (store.session.role === 'volunteer_host' && store.session.assignedMatchIds.includes(matchId));

  const assignHost = async (event: React.FormEvent) => {
    event.preventDefault();
    setAssignmentMessage(null);
    try {
      const firstMatch = matches[0];
      if (!firstMatch) throw new Error('Create the tournament match before assigning a host.');
      await assignVolunteerByEmail(firstMatch.id, volunteerEmail);
      setAssignmentMessage('Volunteer Host assigned to this match.');
      setVolunteerEmail('');
    } catch (caught) {
      setAssignmentMessage(caught instanceof Error ? caught.message : 'Unable to assign this Volunteer Host.');
    }
  };

  return (
    <main className="max-w-6xl mx-auto px-4 py-6 space-y-5">
      {/* Festrops-inspired Tournament Header Banner & Tabs */}
      <section className="bg-[#0F172A] text-white rounded-2xl overflow-hidden border border-slate-800">
        <div className="p-6 sm:p-8 space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-2.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold uppercase">
              {tournament.status}
            </span>
            <span className="px-2.5 py-0.5 rounded bg-slate-800 text-slate-200 font-semibold uppercase">
              {tournament.sport}
            </span>
            <span className="font-mono text-slate-300">ID: {tournament.code}</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{tournament.name}</h1>

          <div className="flex flex-wrap gap-2 text-xs text-slate-300">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-800/80 border border-slate-700">
              <Calendar className="w-3.5 h-3.5 text-sky-400" />
              {tournament.startDate} to {tournament.endDate}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-800/80 border border-slate-700">
              <MapPin className="w-3.5 h-3.5 text-emerald-400" />
              {tournament.venue}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-800/80 border border-slate-700">
              <Users className="w-3.5 h-3.5 text-slate-300" />
              {tournament.format} • {registrations.length}/{tournament.maxTeams} teams
            </span>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <Link
              href={`/join?code=${encodeURIComponent(tournament.code)}`}
              className="px-4 py-2 rounded-lg bg-[#0071E3] text-white text-sm font-semibold hover:bg-[#005BB5]"
            >
              Join Tournament
            </Link>
            <button
              type="button"
              onClick={() => setTab('fixtures')}
              className="px-4 py-2 rounded-lg bg-white text-[#0F172A] text-sm font-semibold hover:bg-slate-100"
            >
              View Fixtures ({matches.length})
            </button>
          </div>
        </div>

        {/* Festrops tab bar */}
        <div className="px-4 sm:px-6 bg-slate-900 border-t border-slate-800 flex items-center gap-2 overflow-x-auto">
          {([
            ['overview', 'Overview'],
            ['fixtures', 'Fixtures'],
            ['bracket', 'Bracket'],
            ['leaderboard', 'Leaderboard'],
          ] as Array<[Tab, string]>).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`px-4 py-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
                tab === k
                  ? 'border-[#0071E3] text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {store.session.role === 'main_admin' && matches[0] && (
        <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <div>
            <h2 className="text-sm font-bold text-[#0F172A]">Assign Volunteer Host</h2>
            <p className="text-xs text-slate-500 mt-1">Enter the approved Google account email. Hosts can score only matches assigned to them.</p>
          </div>
          <form onSubmit={(event) => void assignHost(event)} className="flex flex-col sm:flex-row gap-2">
            <input type="email" required value={volunteerEmail} onChange={(event) => setVolunteerEmail(event.target.value)} placeholder="volunteer@example.com" className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <button type="submit" className="rounded-lg bg-[#0071E3] px-4 py-2 text-sm font-semibold text-white hover:bg-[#005BB5]">Assign to match</button>
          </form>
          {(assignmentMessage || lastError) && <p role="status" className="text-xs text-slate-600">{assignmentMessage || lastError}</p>}
        </section>
      )}

      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-3">
            <h2 className="text-base font-bold text-[#0F172A]">Matches</h2>
            {matches.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-5 text-sm text-slate-500">
                No fixtures scheduled yet.
              </div>
            ) : (
              matches.map((m) => (
                <MatchListRow key={m.id} match={m} tournamentName={tournament.name} showScorerLink={canScore(m.id)} />
              ))
            )}
          </div>

          <div className="space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
              <h3 className="text-sm font-bold text-[#0F172A]">Registered Teams ({registrations.length})</h3>
              {registrations.length === 0 ? (
                <p className="text-xs text-slate-500">No teams registered yet. Share Tournament ID {tournament.code}.</p>
              ) : (
                <ul className="divide-y divide-slate-100 text-sm">
                  {registrations.map((r) => (
                    <li key={r.id} className="py-2">
                      <div className="font-semibold text-[#0F172A]">{r.teamName}</div>
                      <div className="text-xs text-slate-500">{r.players.join(', ')}</div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <StandingsTable rows={standings} title="Leaderboard" />
          </div>
        </div>
      )}

      {tab === 'fixtures' && (
        <div className="space-y-3">
          {matches.map((m) => (
            <MatchListRow key={m.id} match={m} tournamentName={tournament.name} showScorerLink={canScore(m.id)} />
          ))}
        </div>
      )}

      {tab === 'bracket' && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#0F172A]">Knockout &amp; Match Progression</h2>
            <span className="text-xs text-slate-500">{tournament.format}</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {matches.map((m) => {
              const st = getMatchState(m.engine);
              return (
                <Link
                  key={m.id}
                  href={`/match/${m.id}`}
                  className="border border-slate-200 rounded-xl p-4 hover:border-[#0071E3] transition-colors block"
                >
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                    {m.roundLabel} • {st.status}
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between font-semibold text-[#0F172A]">
                      <span>{m.engine.teams.A}</span>
                      <span className="tabular-nums text-xs text-slate-500">{formatMatchCompactScore(m)}</span>
                    </div>
                    <div className="border-t border-slate-100 pt-2 flex items-center justify-between font-semibold text-[#0F172A]">
                      <span>{m.engine.teams.B}</span>
                      <span className="text-[11px] text-[#0071E3]">Open</span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'leaderboard' && <StandingsTable rows={standings} title={`${tournament.name} Standings`} />}
    </main>
  );
}
