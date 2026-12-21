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
      aria-label={`${part.shortName} functions`}
      className="bg-[#0d121c] border-b border-slate-800/80 px-4 sm:px-6 lg:px-8 py-8"
    >
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Bold Highlighted Active Component Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
          <div className="min-w-0">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white text-balance leading-tight">
              <span className="heading-highlight-gold">{part.shortName}</span>{' '}
              <span className="text-white">Functions</span>
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleStep(-1)}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-100 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Prev</span>
            </button>
            <button
              type="button"
              onClick={() => handleStep(1)}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-100 transition-colors cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onOpenSoloPart(part.id === 'system' ? 'motherboard' : part.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Box className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Separate 3D</span>
            </button>
          </div>
        </div>

        {/* ONLY This Component's Functions */}
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {part.functions.map((fnText, i) => (
            <li
              key={i}
              className="flex items-start gap-3 rounded-xl border border-slate-800 bg-[#0b0f17] px-4 py-3.5 text-[15px] text-slate-100 leading-relaxed"
            >
              <span className="font-mono text-xs font-bold tabular-nums mt-0.5 shrink-0 px-2 py-0.5 rounded bg-sky-500/15 text-sky-300">
                0{i + 1}
              </span>
              <span className="font-medium">{fnText}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};
