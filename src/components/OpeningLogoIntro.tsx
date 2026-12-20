import React, { useEffect, useState } from 'react';
import { ComputerLabLogo } from './ComputerLabLogo';

export const OpeningLogoIntro: React.FC = () => {
  const [phase, setPhase] = useState<'visible' | 'exiting' | 'done'>(() => {
    if (typeof window !== 'undefined') {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) return 'done';
    }
    return 'visible';
  });

  useEffect(() => {
    if (phase === 'done') return;

    const exitTimer = window.setTimeout(() => {
      setPhase('exiting');
    }, 2250);

    const doneTimer = window.setTimeout(() => {
      setPhase('done');
    }, 2850);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        setPhase('exiting');
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [phase]);

  if (phase === 'done') return null;

  return (
    <div
      onClick={() => setPhase('exiting')}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#060a12] transition-opacity duration-600 ease-out select-none overflow-hidden ${
        phase === 'exiting' ? 'opacity-0 pointer-events-none' : 'opacity-100 cursor-pointer'
      }`}
      aria-label="3D Computer Lab Opening Animation"
    >
      {/* Subtle architectural radial glow behind the 3D Computer Emblem */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(56, 189, 248, 0.14) 0%, rgba(14, 165, 233, 0.04) 36%, rgba(6, 10, 18, 0) 68%)',
        }}
        aria-hidden="true"
      />

      <div
        className={`relative z-10 flex flex-col items-center text-center px-6 transition-transform duration-600 ease-out ${
          phase === 'exiting' ? 'scale-105 -translate-y-2' : 'scale-100 translate-y-0'
        }`}
      >
        {/* Choreographed 3D Computer Logo */}
        <div className="logo-intro-emblem relative">
          <div className="logo-orbit-ring absolute -inset-4 rounded-full border border-sky-400/20 pointer-events-none" />
          <ComputerLabLogo size={124} animated />
        </div>

        {/* Brand Wordmark */}
        <h2 className="logo-intro-title font-display text-3xl sm:text-5xl font-bold tracking-tight text-white mt-7">
          3D Computer Lab
        </h2>

        {/* Creator Attribution */}
        <p className="logo-intro-subtitle text-sm sm:text-base text-sky-300 font-medium mt-2.5">
          Presented by Muhammad Zakki
        </p>

        <p className="logo-intro-caption text-xs text-slate-400 mt-1.5">
          Interactive 3D Computer Architecture &amp; Hardware Workings
        </p>

        {/* Smooth Progress Line */}
        <div className="logo-intro-bar mt-6 h-0.5 w-44 rounded-full bg-slate-800/90 overflow-hidden">
          <div className="logo-intro-bar-fill h-full bg-sky-400 rounded-full" />
        </div>

        <span className="logo-intro-caption mt-4 text-[11px] text-slate-500">
          Click anywhere to enter immediately
        </span>
      </div>
    </div>
  );
};
