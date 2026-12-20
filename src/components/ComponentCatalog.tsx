import React, { useState } from 'react';
import { ArrowUpRight, Box } from 'lucide-react';
import { COMPUTER_PARTS, ComputerPartInfo, PartId } from '../data/computerParts';

interface ComponentCatalogProps {
  selectedPart: PartId;
  onInspectPart: (id: PartId) => void;
  onOpenSoloPart: (id: PartId) => void;
}

type CategoryFilter = 'all' | 'compute' | 'memory' | 'power';

function PartSchematicIcon({ id, color }: { id: PartId; color: string }) {
  switch (id) {
    case 'motherboard':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10 shrink-0" fill="none" aria-hidden="true">
          <rect x="6" y="6" width="36" height="36" rx="3" stroke={color} strokeWidth="1.8" />
          <rect x="13" y="13" width="12" height="12" rx="1.5" stroke={color} strokeWidth="1.6" />
          <path d="M30 12V26M35 12V26" stroke={color} strokeWidth="2" strokeLinecap="round" />
          <path d="M12 32H30M12 36H26" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
          <rect x="31" y="30" width="6" height="6" stroke={color} strokeWidth="1.5" />
        </svg>
      );
    case 'cpu':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10 shrink-0" fill="none" aria-hidden="true">
          <rect x="12" y="12" width="24" height="24" rx="2.5" stroke={color} strokeWidth="1.8" />
          <rect x="18" y="18" width="12" height="12" rx="1" stroke={color} strokeWidth="1.6" />
          <path
            d="M17 6V12M24 6V12M31 6V12M17 36V42M24 36V42M31 36V42M6 17H12M6 24H12M6 31H12M36 17H42M36 24H42M36 31H42"
            stroke={color}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'cooler':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10 shrink-0" fill="none" aria-hidden="true">
          <circle cx="24" cy="24" r="16" stroke={color} strokeWidth="1.8" />
          <circle cx="24" cy="24" r="4" stroke={color} strokeWidth="1.6" />
          <path
            d="M24 20C24 14 29 11 33 13M28 24C34 24 37 29 35 33M24 28C24 34 19 37 15 35M20 24C14 24 11 19 13 15"
            stroke={color}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'ram':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10 shrink-0" fill="none" aria-hidden="true">
          <rect x="6" y="15" width="36" height="16" rx="2" stroke={color} strokeWidth="1.8" />
          <rect x="11" y="19" width="5" height="7" stroke={color} strokeWidth="1.4" />
          <rect x="19" y="19" width="5" height="7" stroke={color} strokeWidth="1.4" />
          <rect x="27" y="19" width="5" height="7" stroke={color} strokeWidth="1.4" />
          <path d="M10 31V35M15 31V35M21 31V35M27 31V35M33 31V35M38 31V35" stroke={color} strokeWidth="1.6" />
        </svg>
      );
    case 'gpu':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10 shrink-0" fill="none" aria-hidden="true">
          <rect x="6" y="13" width="36" height="20" rx="2.5" stroke={color} strokeWidth="1.8" />
          <circle cx="17" cy="23" r="6" stroke={color} strokeWidth="1.6" />
          <circle cx="31" cy="23" r="6" stroke={color} strokeWidth="1.6" />
          <path d="M14 33V37H28V33" stroke={color} strokeWidth="1.6" />
        </svg>
      );
    case 'ssd':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10 shrink-0" fill="none" aria-hidden="true">
          <rect x="8" y="17" width="32" height="14" rx="2" stroke={color} strokeWidth="1.8" />
          <rect x="15" y="20" width="7" height="8" stroke={color} strokeWidth="1.5" />
          <rect x="25" y="20" width="10" height="8" stroke={color} strokeWidth="1.5" />
          <path d="M8 21H5M8 27H5" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'hdd':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10 shrink-0" fill="none" aria-hidden="true">
          <rect x="10" y="7" width="28" height="34" rx="3" stroke={color} strokeWidth="1.8" />
          <circle cx="24" cy="21" r="9.5" stroke={color} strokeWidth="1.6" />
          <circle cx="24" cy="21" r="2.5" stroke={color} strokeWidth="1.6" />
          <path d="M31 35L24 26" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'psu':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10 shrink-0" fill="none" aria-hidden="true">
          <rect x="7" y="12" width="34" height="24" rx="2.5" stroke={color} strokeWidth="1.8" />
          <circle cx="19" cy="24" r="7.5" stroke={color} strokeWidth="1.6" />
          <path d="M32 18L29 24H35L32 30" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10 shrink-0" fill="none" aria-hidden="true">
          <rect x="7" y="9" width="22" height="18" rx="2" stroke={color} strokeWidth="1.8" />
          <path d="M14 27V32H22V27" stroke={color} strokeWidth="1.6" />
          <rect x="33" y="9" width="9" height="24" rx="1.5" stroke={color} strokeWidth="1.8" />
          <rect x="8" y="36" width="24" height="5" rx="1" stroke={color} strokeWidth="1.6" />
        </svg>
      );
  }
}

function matchesCategory(part: ComputerPartInfo, filter: CategoryFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'compute') return ['motherboard', 'cpu', 'gpu'].includes(part.id);
  if (filter === 'memory') return ['ram', 'ssd', 'hdd'].includes(part.id);
  return ['cooler', 'psu', 'peripherals'].includes(part.id);
}

export const ComponentCatalog: React.FC<ComponentCatalogProps> = ({
  selectedPart,
  onInspectPart,
  onOpenSoloPart,
}) => {
  const [filter, setFilter] = useState<CategoryFilter>('all');
  const individualParts = COMPUTER_PARTS.filter((p) => p.id !== 'system');
  const filteredParts = individualParts.filter((p) => matchesCategory(p, filter));

  return (
    <section id="components" className="py-20 border-b border-slate-800/80 bg-[#0b0f17]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10 border-b border-slate-800/80">
          <div className="max-w-2xl">
            <p className="text-xs font-mono text-sky-400 tracking-wide">
              Hardware Reference · 09 Subsystems
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white mt-2 text-balance">
              Every Part of a Computer &amp; How It Works
            </h2>
            <p className="mt-3 text-slate-300 text-base leading-relaxed">
              Every computer component below can be inspected separately in its own 360° 3D diagram
              with explodable sub-layers, or viewed in context inside the complete PC tower above.
            </p>
          </div>

          {/* Interactive Filter Tabs */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-900 border border-slate-800 self-start md:self-auto">
            {(
              [
                { id: 'all', label: 'All Parts' },
                { id: 'compute', label: 'Processing' },
                { id: 'memory', label: 'Memory & Storage' },
                { id: 'power', label: 'Cooling, Power & I/O' },
              ] as { id: CategoryFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === tab.id
                    ? 'bg-sky-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Clean Single-Elevation Component Cards */}
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredParts.map((part, idx) => {
            const isSelected = selectedPart === part.id;
            return (
              <article
                key={part.id}
                id={`part-${part.id}`}
                className={`rounded-xl border p-6 transition-colors flex flex-col justify-between ${
                  isSelected
                    ? 'border-sky-500/70 bg-slate-900/90'
                    : 'border-slate-800 bg-[#0f1521] hover:border-slate-700'
                }`}
              >
                <div>
                  {/* Header with custom SVG diagram & unboxed metadata */}
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800">
                        <PartSchematicIcon id={part.id} color={part.accentHex} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 text-xs text-slate-400">
                          <span className="font-mono tabular-nums">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span style={{ color: part.accentHex }}>{part.category}</span>
                        </div>
                        <h3 className="font-display text-xl font-semibold text-white mt-1">
                          {part.name}
                        </h3>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenSoloPart(part.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Box className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Separate 3D</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onInspectPart(part.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>In Full PC</span>
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <p className="mt-4 text-sm text-slate-300 leading-relaxed">{part.overview}</p>

                  {/* Step-by-Step Inner Workings */}
                  <div className="mt-5 pt-4 border-t border-slate-800/80">
                    <h4 className="text-xs font-mono font-semibold text-slate-400 tracking-wide">
                      Internal Working Mechanism
                    </h4>
                    <ol className="mt-2.5 space-y-2">
                      {part.howItWorks.map((step, sIdx) => (
                        <li key={sIdx} className="flex items-start gap-2.5 text-sm text-slate-300">
                          <span className="font-mono text-xs text-sky-400 tabular-nums mt-0.5 shrink-0">
                            0{sIdx + 1}.
                          </span>
                          <span className="leading-relaxed">{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  {/* Key Sub-Parts */}
                  <div className="mt-5 pt-4 border-t border-slate-800/80">
                    <h4 className="text-xs font-mono font-semibold text-slate-400 tracking-wide">
                      3D Diagram Sub-Components
                    </h4>
                    <dl className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-2.5">
                      {part.subparts.map((sub) => (
                        <div key={sub.name}>
                          <dt className="text-xs font-semibold text-slate-100">{sub.name}</dt>
                          <dd className="text-xs text-slate-400 leading-snug mt-0.5">
                            {sub.function}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </div>

                {/* Tabular Key Specifications Strip */}
                <div className="mt-6 pt-4 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {part.specs.map((spec) => (
                    <div key={spec.label}>
                      <div className="text-[11px] text-slate-400">{spec.label}</div>
                      <div className="font-mono text-xs font-medium text-slate-100 tabular-nums mt-0.5">
                        {spec.value}
                      </div>
                    </div>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
