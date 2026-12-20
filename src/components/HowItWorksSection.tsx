import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { FlowMode, PartId } from '../data/computerParts';

interface HowItWorksSectionProps {
  onSyncLabFlow: (partId: PartId, flowMode: FlowMode) => void;
}

interface PipelineStage {
  step: string;
  title: string;
  partId: PartId;
  flowMode: FlowMode;
  summary: string;
  signalPath: string;
  busSpeed: string;
}

const PIPELINE_STAGES: PipelineStage[] = [
  {
    step: '01',
    title: 'Human Input & Interrupts',
    partId: 'peripherals',
    flowMode: 'gpu',
    summary:
      'Pressing a key or moving the mouse sends digital USB HID packets to the motherboard chipset, which raises a hardware interrupt so the CPU responds within microseconds.',
    signalPath: 'Keyboard / Mouse → USB Controller → Chipset → CPU',
    busSpeed: '1,000 Hz Polling · 1 ms',
  },
  {
    step: '02',
    title: 'CPU Fetch–Decode–Execute',
    partId: 'cpu',
    flowMode: 'cpu',
    summary:
      'The CPU Control Unit fetches binary instructions from cache or RAM, decodes them into micro-operations, and executes arithmetic inside the ALU synced by the system clock.',
    signalPath: 'RAM ↔ Memory Controller ↔ L3/L2/L1 Cache ↔ ALU',
    busSpeed: '5.4 GHz · 0.18 ns Cycle',
  },
  {
    step: '03',
    title: 'Parallel GPU Rendering',
    partId: 'gpu',
    flowMode: 'gpu',
    summary:
      'The CPU dispatches 3D vertices and shaders across 16 PCIe lanes to the GPU. Thousands of cores shade pixels in parallel and write finished frames to DisplayPort.',
    signalPath: 'CPU → PCIe 5.0 x16 → GPU Shaders & VRAM → Monitor',
    busSpeed: 'Up to 64 GB/s PCIe Bus',
  },
  {
    step: '04',
    title: 'Non-Volatile Storage I/O',
    partId: 'ssd',
    flowMode: 'storage',
    summary:
      'Permanent files live in 3D NAND cells (NVMe SSD) or magnetic platters (HDD). When you open an app, blocks are loaded into volatile DDR5 RAM for instant CPU access.',
    signalPath: 'NVMe SSD / SATA HDD → Chipset / PCIe → DDR5 RAM',
    busSpeed: '7,400 MB/s SSD · 220 MB/s HDD',
  },
  {
    step: '05',
    title: 'Power Regulation & Cooling',
    partId: 'psu',
    flowMode: 'power',
    summary:
      'The PSU transforms wall AC into tightly regulated +12V, +5V, and +3.3V DC rails, while copper heatpipes and coordinated intake/exhaust fans carry waste heat out.',
    signalPath: 'AC Mains → PSU DC Rails → VRM / GPU · Intake → Exhaust',
    busSpeed: '750W DC · 600–1,800 RPM',
  },
];

const MEMORY_HIERARCHY = [
  { tier: 'CPU Registers', capacity: 'Bytes – KB', latency: '< 0.5 ns', type: 'Flip-Flop SRAM', width: '18%' },
  { tier: 'L1 / L2 / L3 Cache', capacity: '64 KB – 64 MB', latency: '1 – 12 ns', type: 'On-Die SRAM', width: '34%' },
  { tier: 'DDR5 System RAM', capacity: '16 – 128 GB', latency: '14 – 70 ns', type: 'Volatile DRAM', width: '54%' },
  { tier: 'NVMe M.2 SSD', capacity: '500 GB – 4 TB', latency: '20 – 80 µs', type: '3D NAND Flash', width: '76%' },
  { tier: 'Mechanical HDD', capacity: '2 – 24 TB', latency: '4 – 12 ms', type: 'Magnetic Platter', width: '100%' },
];

export const HowItWorksSection: React.FC<HowItWorksSectionProps> = ({ onSyncLabFlow }) => {
  const [activeStageIndex, setActiveStageIndex] = useState(1);
  const current = PIPELINE_STAGES[activeStageIndex];

  return (
    <section id="how-it-works" className="py-20 border-b border-slate-800/80 bg-[#0d121c]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-mono text-sky-400 tracking-wide">
            System Architecture · Data &amp; Power Flow
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-white mt-2 text-balance">
            How Every Part Works Together
          </h2>
          <p className="mt-3 text-slate-300 text-base leading-relaxed">
            Explore the five core operational stages of a personal computer and compare how fast
            data travels across the memory hierarchy.
          </p>
        </div>

        {/* Two-Zone Educational Layout */}
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: 5-Stage Interactive Pipeline Stepper */}
          <div className="lg:col-span-7 space-y-3">
            {PIPELINE_STAGES.map((stage, idx) => {
              const active = idx === activeStageIndex;
              return (
                <button
                  key={stage.step}
                  type="button"
                  onClick={() => setActiveStageIndex(idx)}
                  className={`w-full text-left rounded-xl border p-4 transition-colors cursor-pointer ${
                    active
                      ? 'border-sky-500/70 bg-slate-900'
                      : 'border-slate-800 bg-[#0b0f17] hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span
                        className={`font-mono text-xs font-semibold tabular-nums ${
                          active ? 'text-sky-400' : 'text-slate-500'
                        }`}
                      >
                        {stage.step}
                      </span>
                      <h3 className="font-display text-base sm:text-lg font-semibold text-white">
                        {stage.title}
                      </h3>
                    </div>
                    <span className="font-mono text-xs text-slate-400 tabular-nums hidden sm:inline">
                      {stage.busSpeed}
                    </span>
                  </div>

                  {active && (
                    <div className="mt-3 pt-3 border-t border-slate-800/80 space-y-3">
                      <p className="text-sm text-slate-300 leading-relaxed">{stage.summary}</p>
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="font-mono text-xs text-sky-300">{stage.signalPath}</div>
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(e) => {
                            e.stopPropagation();
                            onSyncLabFlow(stage.partId, stage.flowMode);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              e.stopPropagation();
                              onSyncLabFlow(stage.partId, stage.flowMode);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold transition-colors"
                        >
                          <span>Animate in 3D Lab</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      </div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Right: Memory Hierarchy Speed vs Capacity Pyramid */}
          <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#0b0f17] p-6">
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-800/80">
              <div>
                <h3 className="font-display text-lg font-semibold text-white">
                  Computer Memory Hierarchy
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Fastest &amp; smallest at top · Largest &amp; persistent at bottom
                </p>
              </div>
              <span className="font-mono text-xs text-sky-400 tabular-nums">
                Stage {current.step}
              </span>
            </div>

            <div className="mt-5 space-y-4">
              {MEMORY_HIERARCHY.map((row) => (
                <div key={row.tier} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-100">{row.tier}</span>
                    <span className="font-mono text-slate-400 tabular-nums">
                      {row.latency} · {row.capacity}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-sm bg-slate-900 overflow-hidden">
                    <div
                      className="h-full bg-sky-500/80 rounded-sm"
                      style={{ width: row.width }}
                    />
                  </div>
                  <div className="text-[11px] text-slate-500">{row.type}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
