export type PartId =
  | 'system'
  | 'motherboard'
  | 'cpu'
  | 'cooler'
  | 'ram'
  | 'gpu'
  | 'ssd'
  | 'hdd'
  | 'psu'
  | 'peripherals';

export type FlowMode = 'all' | 'cpu' | 'gpu' | 'storage' | 'power';

export interface PartSubcomponent {
  name: string;
  function: string;
}

export interface PartSpec {
  label: string;
  value: string;
}

export interface ComputerPartInfo {
  id: PartId;
  name: string;
  shortName: string;
  category: string;
  accentHex: string;
  tagline: string;
  functions: string[];
  overview: string;
  howItWorks: string[];
  subparts: PartSubcomponent[];
  specs: PartSpec[];
  recommendedFlow: FlowMode;
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
}

export const COMPUTER_PARTS: ComputerPartInfo[] = [
  {
    id: 'system',
    name: 'Complete PC Architecture',
    shortName: 'Full System',
    category: 'System Overview',
    accentHex: '#38BDF8',
    tagline: 'How input, processing, memory, storage, power, and output operate as one unified machine.',
    functions: [
      'Takes user commands from the keyboard and mouse.',
      'Processes data and runs programs using the CPU, RAM, and GPU.',
      'Saves files safely on the SSD and Hard Drive.',
      'Powers all hardware from the PSU and displays output on the monitor.',
    ],
    overview:
      'A modern desktop computer routes electrical power from the PSU to every circuit, fetches instructions from storage into RAM, executes billions of calculations per second inside the CPU and GPU, and renders results onto your display.',
    howItWorks: [
      'Input devices (keyboard and mouse) send electrical interrupts through USB controllers to the motherboard chipset.',
      'The CPU fetches program instructions and active data from RAM over high-speed dual-channel memory traces.',
      'Graphics workloads travel across 16 PCIe lanes into the GPU, which calculates millions of pixels in parallel for the monitor.',
      'The PSU converts AC wall current into regulated 12V, 5V, and 3.3V DC rails while intake and exhaust fans remove heat.',
    ],
    subparts: [
      { name: 'System Bus Network', function: 'Copper motherboard traces linking CPU, RAM, PCIe, and chipset.' },
      { name: 'Airflow Tunnel', function: 'Front cool intake passing across RAM, VRM, and CPU tower to rear exhaust.' },
      { name: 'Power Harness', function: 'Regulated 12V, 5V, and 3.3V DC power delivery from the PSU.' },
      { name: 'External I/O Loop', function: 'Human input signals entering via USB and video leaving via DisplayPort.' },
    ],
    specs: [
      { label: 'Architecture', value: 'Von Neumann' },
      { label: 'Primary Buses', value: 'PCIe / DDR5 / SATA' },
      { label: 'Core Subsystems', value: '9 Hardware Units' },
      { label: 'Voltage Rails', value: '12V · 5V · 3.3V' },
    ],
    recommendedFlow: 'all',
    cameraPosition: [6.2, 3.4, 7.6],
    cameraTarget: [0.3, 0.3, 0.0],
  },
  {
    id: 'motherboard',
    name: 'Motherboard (ATX System Board)',
    shortName: 'Motherboard',
    category: 'Interconnect Backbone',
    accentHex: '#10B981',
    tagline: 'The multi-layer printed circuit board that unites power delivery, data buses, and expansion slots.',
    functions: [
      'Connects the CPU, RAM, GPU, storage drives, and external ports together.',
      'Delivers clean, regulated electrical power to every chip and slot.',
      'Carries high-speed data signals through copper PCB pathways.',
      'Stores BIOS/UEFI startup settings using the CMOS battery.',
    ],
    overview:
      'The motherboard is the central nervous system of a computer. Built from 6 to 12 stacked fiberglass and copper layers, it delivers clean power via VRMs and synchronizes data pathways between the CPU, RAM, GPU, storage, and external ports.',
    howItWorks: [
      'The VRM (Voltage Regulator Module) steps 12V PSU power down to ~1.1V–1.35V with chokes and solid capacitors for the CPU.',
      'Direct high-frequency copper traces route memory signals straight from the CPU socket to the DDR5 DIMM slots.',
      'Sixteen direct PCIe lanes connect the CPU to the steel-reinforced x16 graphics slot, plus 4 lanes to the primary M.2 NVMe slot.',
      'The Platform Controller Hub (Chipset) manages slower I/O buses including SATA drives, USB ports, audio, and Ethernet.',
    ],
    subparts: [
      { name: 'CPU Socket & Retention', function: 'Precision pin array making 1,700+ electrical contacts with the processor.' },
      { name: 'VRM Heatsinks & Chokes', function: 'Filters and steps down 12V power into stable ultra-low-voltage CPU current.' },
      { name: 'PCIe x16 & M.2 Slots', function: 'High-bandwidth serial lanes for graphics cards and NVMe solid-state drives.' },
      { name: 'Chipset & CMOS Battery', function: 'Routes peripheral I/O and keeps BIOS firmware settings powered via CR2032 cell.' },
    ],
    specs: [
      { label: 'Form Factor', value: 'Standard ATX' },
      { label: 'PCB Layers', value: '8-Layer Copper' },
      { label: 'Primary Expansion', value: 'PCIe 5.0 x16' },
      { label: 'Power Input', value: '24-Pin + 8-Pin' },
    ],
    recommendedFlow: 'all',
    cameraPosition: [2.4, 1.3, 3.6],
    cameraTarget: [-0.25, 0.35, -0.35],
  },
  {
    id: 'cpu',
    name: 'Central Processing Unit (CPU)',
    shortName: 'CPU',
    category: 'Primary Compute Engine',
    accentHex: '#38BDF8',
    tagline: 'Billions of microscopic transistors executing the Fetch–Decode–Execute instruction cycle.',
    functions: [
      'Acts as the main brain that runs the operating system and apps.',
      'Performs math, logic, and decision-making inside its ALU.',
      'Controls and coordinates timing across all connected hardware.',
      'Stores active instructions briefly in ultra-fast on-chip cache.',
    ],
    overview:
      'Often called the brain of the computer, the CPU runs operating system logic, math, branching decisions, and hardware coordination. Under its nickel-plated copper heat spreader lies a silicon die containing processor cores, ALUs, registers, and ultra-fast SRAM cache.',
    howItWorks: [
      'Fetch: The Control Unit reads the next binary instruction address from the Program Counter and fetches it from L1 cache or RAM.',
      'Decode: Instruction decoders translate binary opcodes into micro-operations and schedule execution units.',
      'Execute: The Arithmetic Logic Unit (ALU) performs integer/floating-point math and bitwise logic inside registers.',
      'Writeback & Cache: Results are written to ultra-fast registers and L1/L2/L3 cache while synchronized by a gigahertz clock crystal.',
    ],
    subparts: [
      { name: 'Silicon Die & Cores', function: 'Multiple independent execution cores running instructions simultaneously.' },
      { name: 'ALU & Control Unit', function: 'Performs arithmetic/logic math and orchestrates instruction timing.' },
      { name: 'L1 / L2 / L3 Cache', function: 'On-die SRAM holding frequently accessed instructions nanoseconds from cores.' },
      { name: 'Nickel-Plated IHS & Pads', function: 'Transfers intense thermal heat out to the cooler and connects via gold pads.' },
    ],
    specs: [
      { label: 'Clock Rate', value: '4.8 – 5.6 GHz' },
      { label: 'Instruction Cycle', value: 'Fetch·Decode·Exec' },
      { label: 'On-Die Cache', value: 'L1 + L2 + L3 SRAM' },
      { label: 'Process Node', value: 'Sub-5nm FinFET' },
    ],
    recommendedFlow: 'cpu',
    cameraPosition: [1.55, 1.35, 2.05],
    cameraTarget: [-0.28, 0.72, -0.35],
  },
  {
    id: 'cooler',
    name: 'CPU Tower Cooler & Thermal System',
    shortName: 'CPU Cooler',
    category: 'Thermal Dissipation',
    accentHex: '#0EA5E9',
    tagline: 'Phase-change copper heatpipes and fin stacks carrying processor heat into moving air.',
    functions: [
      'Absorbs heat straight off the CPU surface through the copper base.',
      'Moves heat rapidly up into aluminum fins using sealed heatpipes.',
      'Blows cool air through the fin stack with a speed-controlled fan.',
      'Prevents overheating so the CPU stays fast and safe.',
    ],
    overview:
      'Because a CPU concentrates over 120–250 watts of thermal energy into a thumbnail-sized silicon die, a dedicated cooler is vital. Copper heatpipes vaporize internal working fluid at the base, carry heat up to dozens of aluminum fins, and condense it as a PWM fan pushes cool air through.',
    howItWorks: [
      'Conduction: Thermal paste fills microscopic gaps between the CPU IHS and the machined copper coldplate.',
      'Phase Change: Working fluid inside sealed copper heatpipes boils at the hot base and rises as vapor to the fin stack.',
      'Convection: Aluminum fins multiply surface area so heat spreads rapidly into surrounding air channels.',
      'Forced Airflow: The 9-blade PWM fan spins faster as CPU temperature rises, exhausting warm air toward the rear case fan.',
    ],
    subparts: [
      { name: 'Copper Coldplate', function: 'High-conductivity base absorbing heat directly from the CPU spreader.' },
      { name: 'U-Shaped Heatpipes', function: 'Four vacuum-sealed copper tubes moving heat via evaporation and condensation.' },
      { name: 'Aluminum Fin Array', function: 'Stacked thin metal plates maximizing surface area for heat transfer.' },
      { name: 'PWM Axial Fan', function: 'Pulse-width modulated fan adjusting RPM dynamically based on thermal sensors.' },
    ],
    specs: [
      { label: 'Heatpipes', value: '4 × Ø6mm Copper' },
      { label: 'Thermal Capacity', value: 'Up to 220W TDP' },
      { label: 'Fan Speed', value: '600 – 1,800 RPM' },
      { label: 'Control Signal', value: '4-Pin PWM' },
    ],
    recommendedFlow: 'power',
    cameraPosition: [1.9, 1.65, 2.35],
    cameraTarget: [-0.28, 0.72, 0.15],
  },
  {
    id: 'ram',
    name: 'RAM (DDR5 Dual-Channel Memory)',
    shortName: 'RAM Memory',
    category: 'Volatile Working Memory',
    accentHex: '#F59E0B',
    tagline: 'Ultra-fast volatile workspace holding active applications and data for instant CPU access.',
    functions: [
      'Temporarily holds running apps, open tabs, and active data.',
      'Gives the CPU instant read/write access in nanoseconds.',
      'Speeds up multitasking using two matched dual-channel sticks.',
      'Clears its data automatically whenever the computer shuts down.',
    ],
    overview:
      'Random Access Memory (RAM) bridges the massive speed gap between the CPU and permanent drives. Each DRAM chip stores bits inside microscopic capacitor-transistor cells that can be read or written in nanoseconds—losing data only when power turns off.',
    howItWorks: [
      'Addressing: The CPU memory controller sends a Row Address and Column Address strobe to locate exact memory cells.',
      'Charge Sensing: Sense amplifiers read tiny electrical charges in DRAM capacitors (1 = charged, 0 = discharged).',
      'Periodic Refresh: Because capacitors leak charge within milliseconds, memory controllers refresh rows thousands of times per second.',
      'Dual-Channel Parallelism: Installing two matched DIMMs doubles the bus width from 64-bit to 128-bit for higher bandwidth.',
    ],
    subparts: [
      { name: 'DRAM IC Packages', function: 'Grid of silicon memory chips storing billions of capacitor-transistor bits.' },
      { name: 'Anodized Heatspreaders', function: 'Aluminum fins dissipating heat from high-frequency DDR5 modules and PMIC.' },
      { name: 'On-Module PMIC', function: 'Power Management IC regulating clean voltage directly on the memory stick.' },
      { name: '288-Pin Gold Edge', function: 'High-integrity contacts seated inside the motherboard DIMM latches.' },
    ],
    specs: [
      { label: 'Transfer Rate', value: '6,000 MT/s' },
      { label: 'Access Latency', value: '~14 – 70 ns' },
      { label: 'Channel Bus', value: 'Dual 128-Bit' },
      { label: 'Persistence', value: 'Volatile (SRAM/DRAM)' },
    ],
    recommendedFlow: 'cpu',
    cameraPosition: [1.65, 1.45, 2.25],
    cameraTarget: [0.42, 0.72, -0.25],
  },
  {
    id: 'gpu',
    name: 'Graphics Processing Unit (GPU)',
    shortName: 'GPU',
    category: 'Parallel Graphics & AI',
    accentHex: '#A855F7',
    tagline: 'Thousands of parallel shader cores transforming 3D geometry, textures, and AI matrices.',
    functions: [
      'Creates images, video, and smooth 3D graphics for the screen.',
      'Runs thousands of small math calculations at the same time.',
      'Holds textures and finished video frames inside fast VRAM.',
      'Sends the final picture to your monitor over HDMI or DisplayPort.',
    ],
    overview:
      'While a CPU excels at complex sequential tasks with a few fast cores, a GPU packs thousands of smaller arithmetic cores built for massive parallelism. It renders 3D triangles, lighting, shaders, and video frames into high-speed VRAM before scanning them to your display.',
    howItWorks: [
      'Geometry Ingestion: The CPU sends draw calls, 3D vertex buffers, and textures across 16 PCIe lanes into GPU VRAM.',
      'Vertex & Raster Stages: Programmable shaders transform 3D coordinates into screen space and rasterize triangles into pixel fragments.',
      'Parallel Shading: Thousands of cores compute PBR lighting, reflections, and shadows simultaneously across millions of pixels.',
      'Scanout & Cooling: Finished frames enter the display engine (HDMI/DisplayPort) while triple fans cool the vapor-chamber fin stack.',
    ],
    subparts: [
      { name: 'GPU Die & GDDR6X VRAM', function: 'Parallel compute processor surrounded by ultra-wide video memory chips.' },
      { name: 'Triple Axial Fans', function: 'Counter-rotating fans driving airflow through dense horizontal cooling fins.' },
      { name: 'Copper Heatpipe Array', function: 'Distributes thermal load evenly across the full-length heatsink.' },
      { name: 'PCIe x16 & Display Bracket', function: 'High-speed host interface and external DisplayPort / HDMI outputs.' },
    ],
    specs: [
      { label: 'Host Interface', value: 'PCIe 4.0/5.0 x16' },
      { label: 'Parallel Cores', value: '4,000 – 16,000+' },
      { label: 'VRAM Bandwidth', value: '500 – 1,000 GB/s' },
      { label: 'Dedicated Power', value: '12VHPWR / 8-Pin' },
    ],
    recommendedFlow: 'gpu',
    cameraPosition: [2.2, 0.55, 3.0],
    cameraTarget: [0.05, -0.15, 0.2],
  },
  {
    id: 'ssd',
    name: 'NVMe M.2 Solid State Drive (SSD)',
    shortName: 'NVMe SSD',
    category: 'Non-Volatile Flash Storage',
    accentHex: '#14B8A6',
    tagline: 'Pure silicon flash storage reading and writing gigabytes per second with zero moving parts.',
    functions: [
      'Stores the operating system, programs, and files permanently.',
      'Loads Windows, apps, and games rapidly using PCIe lanes.',
      'Saves data in flash chips with zero spinning parts or noise.',
      'Keeps files safe even when the computer is completely turned off.',
    ],
    overview:
      'Unlike spinning mechanical disks, an NVMe M.2 SSD stores operating systems, games, and files in microscopic 3D NAND flash memory cells. Plugged straight into the motherboard PCIe bus, it eliminates SATA bottlenecks with multi-gigabyte-per-second throughput.',
    howItWorks: [
      'NVMe Queueing: The SSD Controller processes up to 64,000 parallel command queues directly over 4 PCIe lanes.',
      'Charge Trap Flash: Electrons are injected into insulated floating-gate / charge-trap cells to represent binary bits without power.',
      'DRAM Mapping Cache: An onboard DRAM chip holds the Flash Translation Layer table so blocks are located instantaneously.',
      'Wear Leveling: Firmware spreads writes evenly across NAND blocks to maximize endurance and sustained speed.',
    ],
    subparts: [
      { name: 'NVMe Controller IC', function: 'Multi-core ARM chip managing PCIe packets, ECC error correction, and wear leveling.' },
      { name: '3D NAND Flash Chips', function: 'Stacked vertical memory layers holding terabytes of non-volatile data.' },
      { name: 'DRAM Cache IC', function: 'High-speed lookup table accelerating random 4K read/write operations.' },
      { name: 'M-Key Edge Connector', function: 'Compact M.2 2280 connector delivering both 3.3V power and 4x PCIe lanes.' },
    ],
    specs: [
      { label: 'Form Factor', value: 'M.2 2280' },
      { label: 'Protocol', value: 'NVMe over PCIe x4' },
      { label: 'Sequential Read', value: 'Up to 7,400 MB/s' },
      { label: 'Moving Parts', value: '0 (Solid State)' },
    ],
    recommendedFlow: 'storage',
    cameraPosition: [1.5, 0.7, 2.25],
    cameraTarget: [-0.25, 0.12, -0.25],
  },
  {
    id: 'hdd',
    name: 'Hard Disk Drive (Mechanical HDD)',
    shortName: 'Hard Drive',
    category: 'Magnetic Mass Storage',
    accentHex: '#FB7185',
    tagline: 'Precision spinning magnetic platters and flying read/write heads for high-capacity archiving.',
    functions: [
      'Stores large amounts of photos, videos, and backup files permanently.',
      'Spins magnetic platters at high speed to reach stored data.',
      'Moves a tiny read/write head across tracks to read and write bits.',
      'Sends stored files to the motherboard over a SATA cable.',
    ],
    overview:
      'Hard Disk Drives store vast archives using magnetism rather than trapped electrons. Inside a sealed aluminum chamber (shown with a clear inspection cover here), polished glass/aluminum platters spin at 7,200 RPM while a voice-coil actuator positions microscopic magnetic heads nanometers above the surface.',
    howItWorks: [
      'Spindle Rotation: A brushless DC motor spins magnetic platters steadily at 5,400 or 7,200 revolutions per minute.',
      'Air Bearing Flight: Moving air lifts the aerodynamic slider so the read/write head hovers ~5 nanometers above the platter.',
      'Actuator Seek: Electromagnetic coils swing the pivot arm radially across concentric data tracks in milliseconds.',
      'Magnetic Flux Flip: Write coils polarize microscopic magnetic grains (N/S) while magnetoresistive sensors read bits back over SATA.',
    ],
    subparts: [
      { name: 'Magnetic Platter', function: 'Mirror-smooth cobalt-alloy disk divided into billions of concentric tracks and sectors.' },
      { name: 'Spindle Motor', function: 'Precision fluid-dynamic bearing motor spinning platters at constant RPM.' },
      { name: 'Voice-Coil Actuator Arm', function: 'Electromagnetically driven arm sweeping heads across tracks at high speed.' },
      { name: 'SATA Controller PCB', function: 'Translates analog magnetic head signals into digital SATA packets.' },
    ],
    specs: [
      { label: 'Rotational Speed', value: '7,200 RPM' },
      { label: 'Interface', value: 'SATA III (6 Gbps)' },
      { label: 'Head Hover Height', value: '~5 Nanometers' },
      { label: 'Sequential Speed', value: '180 – 260 MB/s' },
    ],
    recommendedFlow: 'storage',
    cameraPosition: [2.5, 0.45, 2.3],
    cameraTarget: [0.85, -0.82, -0.15],
  },
  {
    id: 'psu',
    name: 'Power Supply Unit (PSU)',
    shortName: 'Power Supply',
    category: 'Power Conversion & Regulation',
    accentHex: '#F97316',
    tagline: 'Converts high-voltage wall AC into tightly regulated 12V, 5V, and 3.3V DC power rails.',
    functions: [
      'Converts high-voltage wall AC power into safe low-voltage DC power.',
      'Supplies steady +12V, +5V, and +3.3V rails to every computer part.',
      'Protects hardware from power surges, short circuits, and overheating.',
      'Cools its internal circuits with a built-in intake fan.',
    ],
    overview:
      'Computer silicon cannot survive raw 120V/240V alternating current from a wall outlet. The PSU rectifies AC into high-voltage DC, switches it at high frequency across isolation transformers, and filters it into ultra-clean 12V (CPU/GPU/motors), 5V (USB/logic), and 3.3V (SSD/RAM/chipset) rails.',
    howItWorks: [
      'EMI Filtering & Rectification: Input filters suppress electrical noise before bridge rectifiers convert AC waves to DC.',
      'Primary Switching & Transformer: High-speed MOSFETs pulse energy across a ferrite transformer for galvanic isolation and step-down.',
      'DC-to-DC Regulation: Secondary coils and bulk capacitors smooth ripples to produce exact +12V, +5V, and +3.3V rails.',
      'Protection & Cooling: Built-in sensors monitor Over-Voltage (OVP) and Short-Circuit (SCP) while the intake fan cools power MOSFETs.',
    ],
    subparts: [
      { name: 'Cooling Fan & Grille', function: 'Draws cool air across internal transformers, heatsinks, and bulk capacitors.' },
      { name: 'AC Inlet & Rocker Switch', function: 'Mains power socket with master mechanical disconnect switch.' },
      { name: 'Modular DC Outputs', function: 'Dedicated sockets for 24-pin ATX, 8-pin EPS CPU, PCIe GPU, and SATA rails.' },
      { name: 'Rating Plate & Protections', function: 'Specifies rail amperage limits and active Over-Current / Thermal safety.' },
    ],
    specs: [
      { label: 'Input Voltage', value: '100 – 240V AC' },
      { label: 'Output Rails', value: '+12V · +5V · +3.3V' },
      { label: 'Efficiency', value: '80+ Gold (~90%)' },
      { label: 'Safety Suite', value: 'OVP · OCP · SCP · OTP' },
    ],
    recommendedFlow: 'power',
    cameraPosition: [1.9, -0.35, 3.0],
    cameraTarget: [-0.4, -0.92, -0.1],
  },
  {
    id: 'peripherals',
    name: 'Chassis, Display & Input Peripherals',
    shortName: 'Case & I/O',
    category: 'Enclosure & Human Interface',
    accentHex: '#6366F1',
    tagline: 'Structural airflow enclosure paired with keyboard, mouse, and monitor human-computer I/O.',
    functions: [
      'Holds and protects all internal hardware inside a metal frame.',
      'Guides cool air in the front and warm air out the back.',
      'Accepts typing and pointer movement from the keyboard and mouse.',
      'Displays clear visuals and text on the studio monitor.',
    ],
    overview:
      'A computer only becomes useful when humans can interact with it. The PC chassis shields sensitive electronics, channels cooling airflow front-to-back, and grounds components, while peripherals close the Input → Process → Output loop via USB and DisplayPort.',
    howItWorks: [
      'Input Scan: Keyboard switches and the mouse optical sensor encode physical motion and keystrokes into USB HID packets.',
      'Interrupt Handling: The motherboard USB controller triggers a hardware interrupt so the CPU reads input within microseconds.',
      'Airflow Management: Front chassis intake fans build positive pressure, forcing dust-filtered air over hot components to the rear exhaust.',
      'Display Scanout: The GPU streams uncompressed pixel buffers over DisplayPort into the LCD/OLED monitor timing controller.',
    ],
    subparts: [
      { name: 'Tempered Glass & Frame', function: 'Rigid steel chassis frame with toggleable transparent inspection side panel.' },
      { name: 'Intake & Exhaust Fans', function: 'Coordinated case fans maintaining continuous cool-to-warm airflow.' },
      { name: 'Keyboard & Optical Mouse', function: 'Primary human input devices sending USB HID scan codes and X/Y deltas.' },
      { name: 'Studio Display Monitor', function: 'Receives RGB pixel frames from GPU DisplayPort output at 60–240 Hz.' },
    ],
    specs: [
      { label: 'Input Bus', value: 'USB HID (1,000 Hz)' },
      { label: 'Video Link', value: 'DisplayPort 1.4' },
      { label: 'Airflow Path', value: 'Front → Rear/Top' },
      { label: 'Ground Shield', value: 'SECC Steel Chassis' },
    ],
    recommendedFlow: 'gpu',
    cameraPosition: [6.8, 3.0, 8.2],
    cameraTarget: [1.35, 0.25, 0.2],
  },
];

export const PARTS_BY_ID: Record<PartId, ComputerPartInfo> = COMPUTER_PARTS.reduce(
  (acc, part) => {
    acc[part.id] = part;
    return acc;
  },
  {} as Record<PartId, ComputerPartInfo>
);

export const FLOW_MODES: { id: FlowMode; label: string; description: string }[] = [
  { id: 'all', label: 'All Flows', description: 'Power, CPU-RAM, GPU & Storage buses active' },
  { id: 'cpu', label: 'CPU Cycle', description: 'Fetch–Decode–Execute signals between CPU & RAM' },
  { id: 'gpu', label: 'GPU Pipeline', description: 'CPU → PCIe x16 → GPU → DisplayPort Monitor' },
  { id: 'storage', label: 'Storage I/O', description: 'NVMe SSD & HDD data packets via Chipset' },
  { id: 'power', label: 'Power & Cooling', description: '12V/5V/3.3V PSU rails & airflow streamlines' },
];
