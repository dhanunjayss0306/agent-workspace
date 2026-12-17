'use client';

import React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useDo4You } from '@/lib/store';
import { CricketMatchView } from '@/components/CricketMatchView';
import { BadmintonMatchView } from '@/components/BadmintonMatchView';
import { FootballMatchView } from '@/components/FootballMatchView';

export default function MatchCenterPage() {
  const params = useParams<{ id: string }>();
  const { store } = useDo4You();
  const match = store.matches.find((m) => m.id === params.id);

  if (!match) {
    return (
      <main className="max-w-4xl mx-auto px-4 py-12">
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-center space-y-3">
          <h1 className="text-xl font-bold text-[#0F172A]">Match not found</h1>
          <p className="text-sm text-slate-500">This fixture does not exist in the current workspace store.</p>
          <Link href="/fixtures" className="inline-block px-4 py-2 rounded-lg bg-[#0071E3] text-white text-sm font-semibold">
            Back to Fixtures
          </Link>
        </div>
      </main>
    );
  }

  const tournament = store.tournaments.find((t) => t.id === match.tournamentId);
  const tournamentMatches = store.matches.filter((m) => m.tournamentId === match.tournamentId);
  const canScore = store.session.role === 'main_admin'
    || (store.session.role === 'volunteer_host' && store.session.assignedMatchIds.includes(match.id));

  return (
    <main className="max-w-6xl mx-auto px-4 py-6">
      {match.engine.sport === 'cricket' && (
        <CricketMatchView
          match={match}
          tournament={tournament}
          tournamentMatches={tournamentMatches}
          canScore={canScore}
        />
      )}
      {match.engine.sport === 'badminton' && (
        <BadmintonMatchView
          match={match}
          tournament={tournament}
          tournamentMatches={tournamentMatches}
          canScore={canScore}
        />
      )}
      {match.engine.sport === 'football' && (
        <FootballMatchView
          match={match}
          tournament={tournament}
          tournamentMatches={tournamentMatches}
          registrations={store.registrations}
          canScore={canScore}
        />
      )}
    </main>
  );
}
