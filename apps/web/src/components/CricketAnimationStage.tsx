'use client';

import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

export type CricketBurstKind = 'six' | 'four' | 'wicket' | null;

export function CricketAnimationStage({
  burstKey,
  kind,
}: {
  burstKey: string | null;
  kind: CricketBurstKind;
}) {
  const reduceMotion = useReducedMotion();

  if (!kind || !burstKey) return null;

  const isSix = kind === 'six';
  const isFour = kind === 'four';

  const bg = isSix
    ? 'bg-gradient-to-r from-[#064E3B] via-[#059669] to-[#047857] border-emerald-400'
    : isFour
    ? 'bg-gradient-to-r from-[#0F172A] via-[#0071E3] to-[#0284C7] border-sky-400'
    : 'bg-gradient-to-r from-[#7F1D1D] via-[#DC2626] to-[#B91C1C] border-red-400';

  const label = isSix ? 'SIX!' : isFour ? 'FOUR!' : 'WICKET!';
  const subtitle = isSix
    ? 'Over the boundary (+6 runs)'
    : isFour
    ? 'Boundary hit (+4 runs)'
    : 'Batter dismissed';

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={burstKey}
        initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -8, scale: 0.97 }}
        animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
        exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
        transition={{ duration: 0.28, ease: 'easeOut' }}
        className={`relative overflow-hidden rounded-xl border text-white px-4 py-3 ${bg}`}
        role="status"
      >
        <div className="flex items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-3">
            <motion.span
              initial={reduceMotion ? {} : { scale: 0.7 }}
              animate={reduceMotion ? {} : { scale: [0.7, 1.15, 1] }}
              transition={{ duration: 0.4 }}
              className="px-3 py-1 rounded-lg bg-white text-[#0F172A] font-extrabold text-sm tracking-wider"
            >
              {label}
            </motion.span>
            <span className="text-sm font-semibold">{subtitle}</span>
          </div>

          {/* Google Sports-inspired parabolic ball arc */}
          {!reduceMotion && (
            <svg viewBox="0 0 120 40" className="w-28 h-9 shrink-0" aria-hidden="true">
              <path
                d={isSix ? 'M 8 34 Q 60 -6 112 18' : isFour ? 'M 8 32 Q 42 18 68 32 Q 92 22 112 28' : 'M 8 28 L 96 28'}
                fill="none"
                stroke="rgba(255,255,255,0.4)"
                strokeWidth="2"
                strokeDasharray="4 3"
              />
              {isSix && (
                <motion.circle
                  r="4.5"
                  fill="#FDE047"
                  initial={{ cx: 8, cy: 34 }}
                  animate={{ cx: [8, 60, 112], cy: [34, 4, 18] }}
                  transition={{ duration: 0.85, ease: 'easeOut' }}
                />
              )}
              {isFour && (
                <motion.circle
                  r="4"
                  fill="#FFFFFF"
                  initial={{ cx: 8, cy: 32 }}
                  animate={{ cx: [8, 68, 112], cy: [32, 32, 28] }}
                  transition={{ duration: 0.75, ease: 'easeOut' }}
                />
              )}
              {!isSix && !isFour && (
                <>
                  <motion.line
                    x1="100"
                    y1="14"
                    x2="100"
                    y2="34"
                    stroke="#FDE047"
                    strokeWidth="3"
                    strokeLinecap="round"
                    initial={{ rotate: 0 }}
                    animate={{ rotate: 48 }}
                    transition={{ duration: 0.45, delay: 0.25 }}
                  />
                  <motion.circle
                    r="4"
                    fill="#FFFFFF"
                    initial={{ cx: 8, cy: 28 }}
                    animate={{ cx: 98, cy: 26 }}
                    transition={{ duration: 0.35 }}
                  />
                </>
              )}
            </svg>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
