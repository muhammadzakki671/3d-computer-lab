import React from 'react';
import { Compass, Square } from 'lucide-react';
import { ComputerLabLogo } from './ComputerLabLogo';

interface NavbarProps {
  tourActive: boolean;
  onToggleTour: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ tourActive, onToggleTour }) => {
  return (
    <header className="sticky top-0 z-40 w-full bg-[#0b0f17]/95 border-b border-slate-800/80">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Custom 3D Computer Lab Logo Structure */}
        <a
          href="#lab"
          className="group flex items-center gap-2.5 text-slate-100 hover:text-sky-300 transition-colors whitespace-nowrap shrink-0"
          aria-label="3D Computer Lab Home"
        >
          <ComputerLabLogo
            size={34}
            animated
            className="transition-transform duration-200 ease-out group-hover:scale-105"
          />
          <span className="font-display text-lg font-extrabold tracking-tight text-white">
            3D Computer Lab
          </span>
        </a>

        {/* Zone 2: 4 Clean Single-Line Navigation Links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
          <a
            href="#lab"
            className="hover:text-white hover:underline underline-offset-4 decoration-sky-400 transition-colors whitespace-nowrap shrink-0"
          >
            3D Lab
          </a>
          <a
            href="#components"
            className="hover:text-white hover:underline underline-offset-4 decoration-sky-400 transition-colors whitespace-nowrap shrink-0"
          >
            All Parts
          </a>
          <a
            href="#how-it-works"
            className="hover:text-white hover:underline underline-offset-4 decoration-sky-400 transition-colors whitespace-nowrap shrink-0"
          >
            How It Works
          </a>
          <a
            href="#about"
            className="hover:text-white hover:underline underline-offset-4 decoration-sky-400 transition-colors whitespace-nowrap shrink-0"
          >
            About
          </a>
        </nav>

        {/* Zone 3: 1 Primary Action Button */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onToggleTour}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tourActive
                ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
            }`}
          >
            {tourActive ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                <span>Stop Tour</span>
              </>
            ) : (
              <>
                <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Guided Tour</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
