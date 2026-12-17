'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { getMatchState } from '@do4you/scoring-engine';
import type { BadmintonState, CricketState, FootballState } from '@do4you/scoring-engine';
import { useDo4You } from '@/lib/store';
import type { BroadcastTheme } from '@/lib/types';

export default function BroadcastOverlayPage() {
  const params = useParams<{ id: string }>();
  const { store } = useDo4You();
  const [theme, setTheme] = useState<BroadcastTheme>('broadcast');
  const [transparentBg, setTransparentBg] = useState(false);

  const match = store.matches.find((m) => m.id === params.id);
  if (!match) {
    return (
      <div className="p-6 text-sm text-slate-600">
        Match not found. <Link href="/fixtures" className="text-[#0071E3] underline">Back to fixtures</Link>
      </div>
    );
  }

  const tournament = store.tournaments.find((t) => t.id === match.tournamentId);
  const st = getMatchState(match.engine);

  const stripClasses =
    theme === 'minimal'
      ? 'bg-white text-[#0F172A] border border-slate-300'
      : theme === 'dark-stadium'
      ? 'bg-slate-950 text-white border border-slate-800'
      : 'bg-[#0F172A] text-white border border-blue-500/40';

  return (
    <main className={`min-h-screen flex flex-col justify-between p-4 sm:p-6 ${transparentBg ? 'bg-transparent' : 'bg-slate-900'}`}>
      {/* Sportsbd-inspired theme switcher bar */}
      <div className="bg-white/95 border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-bold text-[#0F172A]">Sportsbd TV Strip Controls</span>
          <Link href={`/match/${match.id}`} className="text-[#0071E3] font-semibold hover:underline">
            Back to Match Center
          </Link>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {([
            ['broadcast', 'Broadcast Strip'],
            ['minimal', 'Clean Minimal'],
            ['dark-stadium', 'Dark Stadium'],
          ] as Array<[BroadcastTheme, string]>).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTheme(k)}
              className={`px-3 py-1 rounded-md font-semibold ${
                theme === k ? 'bg-[#0071E3] text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setTransparentBg((v) => !v)}
            className={`px-3 py-1 rounded-md font-semibold border ${
              transparentBg ? 'border-[#059669] bg-emerald-50 text-[#059669]' : 'border-slate-300 text-slate-700'
            }`}
          >
            {transparentBg ? 'OBS Transparent: ON' : 'OBS Transparent: OFF'}
          </button>
        </div>
      </div>

      {/* Lower-third TV Score Strip (Sportsbd themes/18 style) */}
      <div className={`w-full max-w-4xl mx-auto rounded-xl overflow-hidden shadow-sm ${stripClasses}`}>
        <div className="px-4 py-1.5 bg-[#0071E3] text-white text-[11px] font-bold uppercase tracking-wider flex items-center justify-between">
          <span>{tournament?.name ?? 'Do4You Live'} • {match.roundLabel}</span>
          <span>{st.status === 'live' ? 'LIVE' : st.status.toUpperCase()}</span>
        </div>

        <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-4">
          {st.sport === 'cricket' && (() => {
            const c = st as CricketState;
            const inn = c.innings[c.currentInnings - 1] ?? c.innings[0];
            const batTeam = inn?.battingSide === 'A' ? match.engine.teams.A : match.engine.teams.B;
            const bowlTeam = inn?.battingSide === 'A' ? match.engine.teams.B : match.engine.teams.A;
            return (
              <>
                <div className="flex items-center gap-3">
                  <span className="font-extrabold text-base uppercase tracking-wide">{batTeam}</span>
                  <span className="px-3 py-1 rounded bg-[#059669] text-white font-extrabold text-xl tabular-nums">
                    {inn?.runs ?? 0}-{inn?.wickets ?? 0}
                  </span>
                  <span className="text-sm font-semibold opacity-80 tabular-nums">{inn?.overs ?? '0.0'} ov</span>
                </div>
                <div className="text-xs font-semibold opacity-85">
                  vs {bowlTeam} {c.target !== null ? `• TARGET ${c.target}` : ''}
                </div>
              </>
            );
          })()}

          {st.sport === 'badminton' && (() => {
            const b = st as BadmintonState;
            const ptsA = b.currentGame ? b.currentGame.A : b.games.at(-1)?.A ?? 0;
            const ptsB = b.currentGame ? b.currentGame.B : b.games.at(-1)?.B ?? 0;
            return (
              <div className="w-full flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <span className="font-bold">{match.engine.teams.A}</span>
                  <span className="px-2.5 py-1 rounded bg-[#0071E3] text-white font-extrabold tabular-nums">
                    {b.setsWon.A} ({ptsA})
                  </span>
                  <span className="text-xs opacity-60">VS</span>
                  <span className="px-2.5 py-1 rounded bg-slate-700 text-white font-extrabold tabular-nums">
                    ({ptsB}) {b.setsWon.B}
                  </span>
                  <span className="font-bold">{match.engine.teams.B}</span>
                </div>
                <span className="text-xs font-bold uppercase text-[#10B981]">
                  Set {b.currentGame?.number ?? 1} • Serve: {b.serverSide === 'A' ? match.engine.teams.A : match.engine.teams.B}
                </span>
              </div>
            );
          })()}

          {st.sport === 'football' && (() => {
            const f = st as FootballState;
            return (
              <div className="w-full flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="font-extrabold text-base">{match.engine.teams.A}</span>
                  <span className="px-3 py-1 rounded bg-[#059669] text-white font-extrabold text-xl tabular-nums">
                    {f.score.A} - {f.score.B}
                  </span>
                  <span className="font-extrabold text-base">{match.engine.teams.B}</span>
                </div>
                <span className="px-2.5 py-1 rounded bg-white/10 font-bold text-xs tabular-nums">
                  {f.status === 'finished' ? 'FT' : `${f.minute}'`}
                </span>
              </div>
            );
          })()}
        </div>
      </div>
    </main>
  );
}
