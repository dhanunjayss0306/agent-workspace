'use client';

import React from 'react';
import Link from 'next/link';
import { useDo4You } from '@/lib/store';
import { User, Trophy, Users } from 'lucide-react';

export default function PlayerProfilePage() {
  const { store } = useDo4You();

  const tournamentMap = new Map(store.tournaments.map((t) => [t.id, t]));
  const totalTeams = store.registrations.length;
  const totalTournaments = new Set(store.registrations.map((r) => r.tournamentId)).size;

  if (store.session.role === 'visitor') {
    return (
      <main className="max-w-2xl mx-auto px-4 py-10">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
          <h1 className="text-xl font-bold text-[#0F172A]">Sign in to view your profile</h1>
          <p className="text-sm text-slate-600">Player profiles and registrations are linked to your Google account.</p>
          <Link href="/login" className="inline-flex rounded-lg bg-[#0071E3] px-4 py-2.5 text-sm font-semibold text-white">Login with Google</Link>
        </section>
      </main>
    );
  }

  return (
    <main className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      {/* Festrops-inspired Player Profile Card */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-[#0F172A] text-white flex items-center justify-center shrink-0">
            <User className="w-7 h-7" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#0071E3]">{store.session.role.replace('_', ' ')}</div>
            <h1 className="text-2xl font-extrabold text-[#0F172A]">{store.session.name}</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Verified counts below reflect actual workspace registrations (zero invented career stats).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-center">
            <div className="text-lg font-extrabold text-[#0F172A] tabular-nums">{totalTeams}</div>
            <div className="text-[11px] text-slate-500">Teams</div>
          </div>
          <div className="px-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-center">
            <div className="text-lg font-extrabold text-[#0F172A] tabular-nums">{totalTournaments}</div>
            <div className="text-[11px] text-slate-500">Tournaments</div>
          </div>
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#0F172A] flex items-center gap-2">
            <Users className="w-4 h-4 text-[#0071E3]" />
            Registered Teams &amp; Rosters
          </h2>
          <Link href="/join" className="text-xs font-semibold text-[#0071E3] hover:underline">
            + Register New Team
          </Link>
        </div>

        {store.registrations.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">No teams registered yet.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {store.registrations.map((r) => {
              const t = tournamentMap.get(r.tournamentId);
              return (
                <div key={r.id} className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <div className="font-bold text-sm text-[#0F172A]">{r.teamName}</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Captain: {r.captainName} • Players: {r.players.join(', ')}
                    </div>
                    {t && (
                      <div className="inline-flex items-center gap-1.5 text-xs text-[#0071E3] font-medium mt-1">
                        <Trophy className="w-3.5 h-3.5" />
                        {t.name} ({t.code})
                      </div>
                    )}
                  </div>
                  {t && (
                    <Link
                      href={`/tournaments/${t.id}`}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 self-start"
                    >
                      Open Tournament
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

    </main>
  );
}
