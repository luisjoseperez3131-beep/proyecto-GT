import { useEffect } from 'react';
import { motion } from 'motion/react';
import { LpUnchartedLogo } from './LpUnchartedLogo.tsx';

interface IntroSplashProps {
  studioName: string;
  ownerFullName: string;
  tagline: string;
  onComplete: () => void;
}

export function IntroSplash({
  studioName,
  ownerFullName,
  tagline,
  onComplete,
}: IntroSplashProps) {
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const durationMs = prefersReduced ? 600 : 2500;
    const timer = setTimeout(onComplete, durationMs);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#090B10] px-6 text-white"
    >
      {/* Subtle Cartographic / Astrolabe Rings in Background */}
      <motion.div
        initial={{ opacity: 0, rotate: -25, scale: 0.9 }}
        animate={{ opacity: 0.16, rotate: 0, scale: 1 }}
        transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1] }}
        aria-hidden="true"
        className="pointer-events-none absolute flex items-center justify-center"
      >
        <svg viewBox="0 0 400 400" className="h-[460px] w-[460px] sm:h-[560px] sm:w-[560px]">
          <circle
            cx="200"
            cy="200"
            r="192"
            fill="none"
            stroke="#D4A243"
            strokeWidth="1"
            strokeDasharray="4 8"
          />
          <circle
            cx="200"
            cy="200"
            r="152"
            fill="none"
            stroke="#D4A243"
            strokeWidth="0.8"
          />
          <line x1="200" y1="8" x2="200" y2="392" stroke="#D4A243" strokeWidth="0.6" />
          <line x1="8" y1="200" x2="392" y2="200" stroke="#D4A243" strokeWidth="0.6" />
        </svg>
      </motion.div>

      {/* Center Uncharted Relic Crest + Title */}
      <div className="relative z-10 flex flex-col items-center text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.72, rotate: -18 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
        >
          <LpUnchartedLogo size="xl" />
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="mt-5 font-display text-3xl font-bold tracking-wide text-white sm:text-4xl"
        >
          {studioName}
        </motion.h1>

        {/* Brushed Gold Divider */}
        <motion.div
          initial={{ opacity: 0, scaleX: 0 }}
          animate={{ opacity: 1, scaleX: 1 }}
          transition={{ delay: 0.7, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="mt-3 h-px w-44 bg-gradient-to-r from-transparent via-[#D4A243] to-transparent"
        />

        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="mt-3 font-display text-xs font-semibold uppercase tracking-[0.28em] text-[#E6BE6A]"
        >
          {tagline}
        </motion.p>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.15, duration: 0.45 }}
          className="mt-2 text-xs text-slate-400"
        >
          By {ownerFullName}
        </motion.p>
      </div>

      {/* Skip Intro Button */}
      <motion.button
        type="button"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4, duration: 0.3 }}
        onClick={onComplete}
        className="absolute bottom-7 rounded-lg border border-slate-800 bg-slate-900/70 px-4 py-1.5 text-xs font-medium text-slate-400 transition-colors hover:border-slate-700 hover:text-white"
      >
        Saltar intro
      </motion.button>
    </motion.div>
  );
}
