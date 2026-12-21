import React from 'react';
import { ComputerLabLogo } from './ComputerLabLogo';

interface AboutSectionProps {
  onOpenOwnerPanel: () => void;
}

export const AboutSection: React.FC<AboutSectionProps> = ({ onOpenOwnerPanel }) => {
  return (
    <section id="about" className="py-20 bg-[#0b0f17]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left: Creator & Mission */}
          <div className="lg:col-span-7 space-y-5">
            <div className="flex items-center gap-3.5">
              <ComputerLabLogo size={46} />
              <div>
                <p className="text-xs font-mono font-semibold text-sky-400">About the Project</p>
                <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-white mt-1 leading-tight">
                  <span className="heading-highlight-gold">3D Computer Lab</span>
                </h2>
              </div>
            </div>

            <p className="text-base text-slate-200 leading-relaxed max-w-2xl">
              <strong>3D Computer Lab</strong> is a free interactive website{' '}
              <strong>made by Muhammad Zakki for educational purposes</strong>. It helps students
              learn every computer part using simple 3D diagrams and clear step-by-step points.
            </p>

            <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
              Rotate the computer, separate its parts in 3D, click any labeled component to read how
              it works, and open individual 3D diagrams for closer study.
            </p>
          </div>

          {/* Right: Structured Educational Overview */}
          <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#0f1521] p-6 space-y-5">
            <div className="pb-3 border-b border-slate-800">
              <h3 className="subheading-highlight-sky">
                Project Credits
              </h3>
            </div>

            <dl className="space-y-3.5 text-sm">
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-slate-400">Logo &amp; Platform</dt>
                <dd className="font-semibold text-slate-100">3D Computer Lab</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-slate-400">Created By</dt>
                <dd className="font-semibold text-sky-300">Muhammad Zakki</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-slate-400">Purpose</dt>
                <dd className="text-slate-200 text-right">Computer Architecture Education</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-slate-400">Interactive Diagrams</dt>
                <dd className="font-mono text-xs text-slate-200 tabular-nums">
                  9 Subsystems · Exploded 3D
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-slate-400">Simulated Workings</dt>
                <dd className="text-slate-200 text-right">
                  CPU Cycle · GPU · Storage · PSU
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      {/* Quiet Editorial Footer */}
      <footer className="mt-16 pt-8 border-t border-slate-800/80 max-w-[1280px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
        <div>
          <span className="font-display font-semibold text-slate-200">3D Computer Lab</span>
          <span className="mx-2" aria-hidden="true">·</span>
          <span>Made by Muhammad Zakki for educational purposes</span>
        </div>
        <div className="flex items-center gap-5">
          <a href="#lab" className="hover:text-slate-200 transition-colors">
            3D Lab
          </a>
          <a href="#components" className="hover:text-slate-200 transition-colors">
            All Parts
          </a>
          <a href="#how-it-works" className="hover:text-slate-200 transition-colors">
            How It Works
          </a>
          <button
            type="button"
            onClick={onOpenOwnerPanel}
            className="hover:text-sky-300 transition-colors cursor-pointer"
          >
            Owner &amp; Traffic
          </button>
        </div>
      </footer>
    </section>
  );
};
