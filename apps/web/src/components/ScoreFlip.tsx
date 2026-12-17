'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

export function ScoreFlip({
  value,
  className = '',
  highlightClass = 'text-[#0071E3]',
}: {
  value: string | number;
  className?: string;
  highlightClass?: string;
}) {
  const reduceMotion = useReducedMotion();
  const prevValue = useRef<string | number>(value);
  const [changed, setChanged] = useState(false);

  useEffect(() => {
    if (prevValue.current !== value) {
      prevValue.current = value;
      setChanged(true);
      const t = setTimeout(() => setChanged(false), 600);
      return () => clearTimeout(t);
    }
  }, [value]);

  if (reduceMotion) {
    return <span className={`tabular-nums inline-block ${className}`}>{value}</span>;
  }

  return (
    <span className={`relative inline-flex overflow-hidden tabular-nums ${changed ? highlightClass : ''} transition-colors duration-300 ${className}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={String(value)}
          initial={{ y: -14, opacity: 0, rotateX: 55 }}
          animate={{ y: 0, opacity: 1, rotateX: 0 }}
          exit={{ y: 14, opacity: 0, rotateX: -55 }}
          transition={{ duration: 0.24, ease: 'easeOut' }}
          className="inline-block"
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
