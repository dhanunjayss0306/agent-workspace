'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useDo4You } from '@/lib/store';

function JoinTournamentInner() {
  const searchParams = useSearchParams();
  const { store, registerTeam } = useDo4You();
  const initialCode = searchParams.get('code') || store.tournaments[0]?.code || '';

  const [code, setCode] = useState(initialCode);
  const [teamName, setTeamName] = useState('');
  const [captainName, setCaptainName] = useState(store.session.name || '');
  const [playersText, setPlayersText] = useState('');
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const canRegister = store.session.role === 'player';

  useEffect(() => {
    if (!captainName && store.session.role === 'player') setCaptainName(store.session.name);
  }, [captainName, store.session.name, store.session.role]);

  const matchedTournament = store.tournaments.find(
    (t) => t.code.toUpperCase() === code.trim().toUpperCase()
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!matchedTournament) {
      setError('Enter a valid Tournament ID from the Tournaments directory.');
      return;
    }
    if (!teamName.trim() || !captainName.trim()) {
      setError('Enter your team or player name and captain name.');
      return;
    }
    const players = playersText
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);
    if (players.length === 0) players.push(captainName.trim());

    try {
      await registerTeam({
        tournamentId: matchedTournament.id,
        teamName: teamName.trim(),
        captainName: captainName.trim(),
        players,
      });
      setSubmittedId(matchedTournament.id);
      setTeamName('');
      setPlayersText('');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to submit the registration.');
    }
  };

  return (
    <main className="max-w-3xl mx-auto px-4 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0F172A]">Tournament Registration</h1>
        <p className="text-sm text-slate-500 mt-1">
          Enter a Tournament ID or pick an open tournament to register your team or player entry.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-6 items-start">
        <form onSubmit={handleSubmit} className="md:col-span-3 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          {!canRegister && (
            <div className="rounded-lg border border-sky-200 bg-sky-50 p-3 text-xs text-sky-900">
              {store.session.role === 'visitor' ? 'Sign in with Google as a Player to register.' : 'Registrations are available to Player accounts.'}
              {store.session.role === 'visitor' && <Link href="/login" className="ml-1 font-bold underline">Login</Link>}
            </div>
          )}
          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">Tournament ID</label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="e.g. AU26-BDM-01"
              className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm font-mono uppercase"
            />
            {matchedTournament ? (
              <p className="text-xs text-[#059669] font-semibold mt-1">
                Matched: {matchedTournament.name} ({matchedTournament.sport})
              </p>
            ) : (
              <p className="text-xs text-slate-500 mt-1">Pick one from the open list or check `/tournaments`.</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">Team / Pair Name</label>
            <input
              type="text"
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              placeholder="e.g. Vizag Strikers"
              className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">Captain / Player Name</label>
            <input
              type="text"
              value={captainName}
              onChange={(e) => setCaptainName(e.target.value)}
              placeholder="Enter your full name"
              className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">
              Squad Players (comma-separated)
            </label>
            <input
              type="text"
              value={playersText}
              onChange={(e) => setPlayersText(e.target.value)}
              placeholder="Player 1, Player 2, Player 3"
              className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm"
            />
          </div>

          {error && <p className="text-xs font-semibold text-[#DC2626]">{error}</p>}
          {submittedId && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 text-xs font-semibold text-[#059669]">
            Registration received and awaiting Main Admin approval.{' '}
              <Link href={`/tournaments/${submittedId}`} className="underline">
                View Tournament Hub
              </Link>
            </div>
          )}

          <button
            type="submit"
            disabled={!canRegister}
            className="w-full py-2.5 px-4 rounded-xl bg-[#0071E3] text-white text-sm font-semibold hover:bg-[#005BB5]"
          >
            Submit Registration
          </button>
        </form>

        <aside className="md:col-span-2 bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <h2 className="text-sm font-bold text-[#0F172A]">Available Tournament IDs</h2>
          <div className="space-y-2">
            {store.tournaments.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setCode(t.code)}
                className="w-full text-left p-3 rounded-lg border border-slate-200 hover:border-[#0071E3] transition-colors"
              >
                <div className="text-xs font-mono font-bold text-[#0071E3]">{t.code}</div>
                <div className="text-sm font-semibold text-[#0F172A] mt-0.5">{t.name}</div>
                <div className="text-xs text-slate-500 capitalize">{t.sport} • {t.venue}</div>
              </button>
            ))}
          </div>
        </aside>
      </div>
    </main>
  );
}

export default function JoinTournamentPage() {
  return (
    <Suspense fallback={<div className="max-w-3xl mx-auto px-4 py-8 text-sm text-slate-500">Loading registration...</div>}>
      <JoinTournamentInner />
    </Suspense>
  );
}
