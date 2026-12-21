import React from 'react';
import { Box, ChevronLeft, ChevronRight } from 'lucide-react';
import { COMPUTER_PARTS, PARTS_BY_ID, PartId } from '../data/computerParts';

interface PartWorkingsStripProps {
  selectedPart: PartId;
  onSelectPart: (id: PartId) => void;
  onOpenSoloPart: (id: PartId) => void;
}

export const PartWorkingsStrip: React.FC<PartWorkingsStripProps> = ({
  selectedPart,
  onSelectPart,
  onOpenSoloPart,
}) => {
  const part = PARTS_BY_ID[selectedPart];
  const idx = COMPUTER_PARTS.findIndex((p) => p.id === selectedPart);

  const handleStep = (dir: -1 | 1) => {
    const next = COMPUTER_PARTS[(idx + dir + COMPUTER_PARTS.length) % COMPUTER_PARTS.length];
    onSelectPart(next.id);
  };

  return (
    <section
      aria-label="Selected component function and working introduction"
      className="bg-[#0d121c] border-b border-slate-800/80 px-4 sm:px-6 lg:px-8 py-7"
    >
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Clean Header Row */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-medium">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: part.accentHex }}
                aria-hidden="true"
              />
              <span style={{ color: part.accentHex }}>{part.category}</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="font-mono text-slate-400 tabular-nums">
                {idx + 1} / {COMPUTER_PARTS.length}
              </span>
            </div>
            <h2 className="font-display text-2xl font-bold text-white mt-1">
              {part.name}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleStep(-1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Prev</span>
            </button>
            <button
              type="button"
              onClick={() => handleStep(1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onOpenSoloPart(part.id === 'system' ? 'motherboard' : part.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Box className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Separate 3D</span>
            </button>
          </div>
        </div>

        {/* Simple 3-Column Point-Form Function & Working Guide */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Column 1: Introduction & Main Function */}
          <div className="space-y-3">
            <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-400">
              Function Introduction
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-200 leading-relaxed">
              <li className="flex items-start gap-2.5">
                <span
                  className="w-1.5 h-1.5 rounded-full mt-2 shrink-0"
                  style={{ backgroundColor: part.accentHex }}
                  aria-hidden="true"
                />
                <span>{part.tagline}</span>
              </li>
              {part.specs.map((spec) => (
                <li key={spec.label} className="flex items-start gap-2.5 text-slate-300">
                  <span
                    className="w-1.5 h-1.5 rounded-full mt-2 shrink-0 bg-slate-500"
                    aria-hidden="true"
                  />
                  <span>
                    <strong className="text-white font-medium">{spec.label}:</strong>{' '}
                    <span className="font-mono text-xs text-slate-200">{spec.value}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 2: How It Works (Step-by-Step Points) */}
          <div className="space-y-3">
            <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-400">
              How It Works (Points)
            </h3>
            <ol className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              {part.howItWorks.map((step, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span
                    className="font-mono text-xs font-semibold tabular-nums mt-0.5 shrink-0"
                    style={{ color: part.accentHex }}
                  >
                    0{i + 1}.
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* Column 3: Key Parts in the Diagram */}
          <div className="space-y-3">
            <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-400">
              Parts Inside the Diagram
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
              {part.subparts.map((sub) => (
                <li key={sub.name} className="flex items-start gap-2.5">
                  <span
                    className="w-1.5 h-1.5 rounded-full mt-2 shrink-0"
                    style={{ backgroundColor: part.accentHex }}
                    aria-hidden="true"
                  />
                  <span>
                    <strong className="text-white font-medium">{sub.name}:</strong>{' '}
                    {sub.function}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
};
