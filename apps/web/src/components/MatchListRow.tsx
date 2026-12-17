'use client';

import React from 'react';
import Link from 'next/link';
import { getMatchState } from '@do4you/scoring-engine';
import { SPORT_PALETTES } from '@/lib/sportTheme';
import type { MatchRecord } from '@/lib/types';

function teamInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
}

export function MatchListRow({
  match,
  tournamentName,
  showScorerLink = false,
}: {
  match: MatchRecord;
  tournamentName?: string;
  showScorerLink?: boolean;
}) {
  const st = getMatchState(match.engine);
  const palette = SPORT_PALETTES[match.engine.sport];
  const isLive = st.status === 'live';
  const isFinished = st.status === 'finished';

  let leftMetric = '';
  let scoreA = '';
  let scoreB = '';

  if (st.sport === 'cricket') {
    const inn1 = st.innings[0];
    const inn2 = st.innings[1];
    scoreA = inn1 ? `${inn1.runs}/${inn1.wickets} (${inn1.overs})` : '0/0 (0.0)';
    scoreB = inn2 && (inn2.runs > 0 || inn2.legalBalls > 0 || inn2.wickets > 0)
      ? `${inn2.runs}/${inn2.wickets} (${inn2.overs})`
      : isLive && st.currentInnings === 1
      ? 'Yet to bat'
      : '-';
    leftMetric = isLive ? `Inn ${st.currentInnings}` : isFinished ? 'FT' : match.scheduledTime.split(',')[1]?.trim() || 'Soon';
  } else if (st.sport === 'badminton') {
    const ptsA = st.currentGame ? st.currentGame.A : st.games.at(-1)?.A ?? 0;
    const ptsB = st.currentGame ? st.currentGame.B : st.games.at(-1)?.B ?? 0;
    scoreA = st.status === 'upcoming' ? '0' : `${st.setsWon.A} (${ptsA})`;
    scoreB = st.status === 'upcoming' ? '0' : `${st.setsWon.B} (${ptsB})`;
    leftMetric = isLive ? `Set ${st.currentGame?.number ?? 1}` : isFinished ? 'FT' : match.scheduledTime.split(',')[1]?.trim() || 'Soon';
  } else {
    scoreA = st.status === 'upcoming' ? '-' : String(st.score.A);
    scoreB = st.status === 'upcoming' ? '-' : String(st.score.B);
    leftMetric = isLive ? `${st.minute}'` : isFinished ? 'FT' : match.scheduledTime.split(',')[1]?.trim() || 'Soon';
  }

  return (
    <div className={`bg-white border border-slate-200 border-l-4 ${palette.ring} rounded-xl p-3.5 hover:border-[#0071E3] transition-colors`}>
      <div className="flex items-center justify-between gap-2 mb-2 text-xs text-slate-500">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`uppercase font-bold tracking-wider text-[10px] px-1.5 py-0.5 rounded ${palette.badgeBg} ${palette.badgeText}`}>
            {match.engine.sport}
          </span>
          <span className="truncate font-medium text-slate-600">{tournamentName || match.roundLabel}</span>
          {match.isDemo && (
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">Demo</span>
          )}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {isLive && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-[#059669] font-bold text-[11px]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#059669] animate-pulse" />
              LIVE
            </span>
          )}
          {isFinished && (
            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold text-[11px]">
              FINAL
            </span>
          )}
          {st.status === 'upcoming' && (
            <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#0071E3] font-semibold text-[11px]">
              UPCOMING
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Link href={`/match/${match.id}`} className="flex-1 min-w-0 flex items-center gap-3 group">
          <div className="w-12 shrink-0 text-center border-r border-slate-100 pr-2.5">
            <div className={`text-xs font-bold tabular-nums ${isLive ? 'text-[#059669]' : 'text-slate-500'}`}>
              {leftMetric}
            </div>
            <div className="text-[10px] text-slate-400 truncate mt-0.5">{match.courtOrGround}</div>
          </div>

          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-6 h-6 rounded-full bg-[#0F172A] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                  {teamInitials(match.engine.teams.A)}
                </span>
                <span className="font-semibold text-sm text-[#0F172A] truncate group-hover:text-[#0071E3]">
                  {match.engine.teams.A}
                </span>
              </div>
              <span className="text-sm font-bold text-[#0F172A] tabular-nums shrink-0">{scoreA}</span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-6 h-6 rounded-full bg-slate-200 text-[#0F172A] text-[10px] font-bold flex items-center justify-center shrink-0">
                  {teamInitials(match.engine.teams.B)}
                </span>
                <span className="font-semibold text-sm text-[#0F172A] truncate group-hover:text-[#0071E3]">
                  {match.engine.teams.B}
                </span>
              </div>
              <span className="text-sm font-bold text-[#0F172A] tabular-nums shrink-0">{scoreB}</span>
            </div>
          </div>
        </Link>

        {showScorerLink && (
          <div className="shrink-0 flex flex-col gap-1.5 pl-2 border-l border-slate-100">
            <Link
              href={`/scorer/${match.id}`}
              className="px-3 py-1.5 rounded-lg bg-[#0071E3] text-white text-xs font-semibold hover:bg-[#005BB5] text-center"
            >
              Score
            </Link>
            <Link
              href={`/match/${match.id}/overlay`}
              className="px-3 py-1 rounded-lg border border-slate-200 text-slate-600 text-[11px] font-medium hover:bg-slate-50 text-center"
            >
              TV Strip
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
