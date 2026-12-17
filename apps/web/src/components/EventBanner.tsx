'use client';

import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Trophy } from 'lucide-react';

export interface LiveEventBurst {
  id: string;
  label: string;
  detail: string;
  tone: 'four' | 'six' | 'wicket' | 'goal' | 'won';
}

const TONE_STYLES: Record<LiveEventBurst['tone'], string> = {
  four: 'bg-[#0071E3] text-white border-[#0071E3]',
  six: 'bg-[#059669] text-white border-[#059669]',
  wicket: 'bg-[#DC2626] text-white border-[#DC2626]',
  goal: 'bg-[#059669] text-white border-[#059669]',
  won: 'bg-[#0F172A] text-white border-[#0F172A]',
};

export function EventBanner({ burst }: { burst: LiveEventBurst | null }) {
  const reduceMotion = useReducedMotion();

  return (
    <AnimatePresence>
      {burst && (
        <motion.div
          key={burst.id}
          initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -8, scale: 0.96 }}
          animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
          transition={{ duration: 0.25 }}
          className={`rounded-lg border px-4 py-2.5 flex items-center justify-between gap-3 ${TONE_STYLES[burst.tone]}`}
          role="status"
        >
          <div className="flex items-center gap-2.5">
            {burst.tone === 'won' && <Trophy className="w-4 h-4 shrink-0 text-amber-300" />}
            <span className="text-xs font-extrabold tracking-wider uppercase px-2 py-0.5 rounded bg-white/15">
              {burst.label}
            </span>
            <span className="text-sm font-medium">{burst.detail}</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
