'use client';

import React from 'react';
import type { DerivedStandingsRow } from '@/lib/types';

export function StandingsTable({
  rows,
  title = 'Standings',
}: {
  rows: DerivedStandingsRow[];
  title?: string;
}) {
  if (!rows.length) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-5 text-sm text-slate-500">
        No finished matches recorded yet. Standings calculate automatically from verified match results.
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
        <h3 className="text-sm font-bold text-[#0F172A]">{title}</h3>
        <span className="text-xs text-slate-500">Derived from finished matches</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse min-w-[460px]">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500 bg-slate-50">
              <th className="py-2.5 pl-4 pr-2 text-left w-10">#</th>
              <th className="py-2.5 px-2 text-left">Team</th>
              <th className="py-2.5 px-2 text-right tabular-nums">P</th>
              <th className="py-2.5 px-2 text-right tabular-nums">W</th>
              <th className="py-2.5 px-2 text-right tabular-nums">D</th>
              <th className="py-2.5 px-2 text-right tabular-nums">L</th>
              <th className="py-2.5 px-2 text-right tabular-nums">DIFF</th>
              <th className="py-2.5 px-2 text-center">Last 5</th>
              <th className="py-2.5 pl-2 pr-4 text-right tabular-nums">PTS</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, idx) => (
              <tr key={r.team} className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50/80">
                <td className="py-2.5 pl-4 pr-2 font-semibold text-slate-600 tabular-nums relative">
                  {idx < 2 && <span className="absolute left-0 top-1 bottom-1 w-1 rounded-r bg-[#059669]" />}
                  {idx + 1}
                </td>
                <td className="py-2.5 px-2 font-semibold text-[#0F172A]">{r.team}</td>
                <td className="py-2.5 px-2 text-right tabular-nums text-slate-600">{r.played}</td>
                <td className="py-2.5 px-2 text-right tabular-nums text-slate-600">{r.won}</td>
                <td className="py-2.5 px-2 text-right tabular-nums text-slate-600">{r.drawn}</td>
                <td className="py-2.5 px-2 text-right tabular-nums text-slate-600">{r.lost}</td>
                <td className="py-2.5 px-2 text-right tabular-nums text-slate-600">
                  {r.diff > 0 ? `+${r.diff}` : r.diff}
                </td>
                <td className="py-2.5 px-2">
                  <div className="flex items-center justify-center gap-1">
                    {r.form.length === 0 ? (
                      <span className="text-xs text-slate-400">-</span>
                    ) : (
                      r.form.slice(-5).map((f, i) => (
                        <span
                          key={i}
                          className={`w-5 h-5 rounded text-[10px] font-bold flex items-center justify-center text-white ${
                            f === 'W' ? 'bg-[#059669]' : f === 'D' ? 'bg-slate-400' : 'bg-[#DC2626]'
                          }`}
                        >
                          {f}
                        </span>
                      ))
                    )}
                  </div>
                </td>
                <td className="py-2.5 pl-2 pr-4 text-right font-bold text-[#0F172A] tabular-nums">{r.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
