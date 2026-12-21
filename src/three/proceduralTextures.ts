import * as THREE from 'three';

function makeCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    draw(ctx, width, height);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export interface ProceduralTextureSet {
  motherboard: THREE.CanvasTexture;
  cpuIhs: THREE.CanvasTexture;
  cpuDie: THREE.CanvasTexture;
  gpuBackplate: THREE.CanvasTexture;
  ssdLabel: THREE.CanvasTexture;
  hddPlatter: THREE.CanvasTexture;
  psuPlate: THREE.CanvasTexture;
  monitorScreen: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  benchGrid: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(
  maxAnisotropy: number,
  enable4K = false
): ProceduralTextureSet {
  const m = enable4K ? 2 : 1;

  const motherboard = makeCanvasTexture(
    1024 * m * (enable4K ? 2 : 1),
    1024 * m * (enable4K ? 2 : 1),
    (ctx, w, h) => {
      if (enable4K) ctx.scale(4, 4);
      const vw = enable4K ? 1024 : w;
      const vh = enable4K ? 1024 : h;
      // Matte dark charcoal-emerald fiberglass PCB base
      ctx.fillStyle = '#111923';
      ctx.fillRect(0, 0, vw, vh);

      // Subtle woven fiberglass micro-pattern
      ctx.strokeStyle = 'rgba(255,255,255,0.025)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 1024; i += 16) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 1024);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(1024, i);
        ctx.stroke();
      }

      // Copper trace buses: CPU socket (~380, 320) -> RAM (~680, 300)
      ctx.strokeStyle = '#2a5f4c';
      ctx.lineWidth = 3;
      for (let i = 0; i < 18; i++) {
        const y = 210 + i * 11;
        ctx.beginPath();
        ctx.moveTo(460, y);
        ctx.lineTo(540 + (i % 3) * 12, y);
        ctx.lineTo(565 + (i % 3) * 12, y - 18);
        ctx.lineTo(665, y - 18);
        ctx.stroke();
      }

      // Copper trace buses: CPU -> PCIe x16 (~380, 620)
      ctx.strokeStyle = '#2f6b55';
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 20; i++) {
        const x = 260 + i * 12;
        ctx.beginPath();
        ctx.moveTo(x, 420);
        ctx.lineTo(x, 510);
        ctx.lineTo(x + 20, 535);
        ctx.lineTo(x + 20, 600);
        ctx.stroke();
      }

      // Copper trace buses: CPU / PCIe -> Chipset (~690, 740)
      ctx.strokeStyle = '#1f536e';
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 12; i++) {
        const y = 635 + i * 10;
        ctx.beginPath();
        ctx.moveTo(480, y);
        ctx.lineTo(620, y);
        ctx.lineTo(655, y + 35);
        ctx.lineTo(740, y + 35);
        ctx.stroke();
      }

      // Gold solder pads & mounting rings
      const mountPoints = [
        [48, 48],
        [512, 48],
        [976, 48],
        [48, 512],
        [512, 512],
        [976, 512],
        [48, 976],
        [512, 976],
        [976, 976],
      ];
      for (const [mx, my] of mountPoints) {
        ctx.fillStyle = '#d4af37';
        ctx.beginPath();
        ctx.arc(mx, my, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0b0f17';
        ctx.beginPath();
        ctx.arc(mx, my, 7, 0, Math.PI * 2);
        ctx.fill();
      }

      // Clean silkscreen outline boxes & educational labels
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(245, 195, 220, 220);

      ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
      ctx.font = '600 18px "IBM Plex Mono", monospace';
      ctx.fillText('CPU SOCKET', 260, 180);
      ctx.fillText('DDR5 DIMM', 665, 175);
      ctx.fillText('M.2 NVMe', 260, 505);
      ctx.fillText('PCIe x16', 200, 650);
      ctx.fillText('CHIPSET PCH', 660, 690);
      ctx.fillText('ATX 24-PIN', 845, 360);
    },
    maxAnisotropy
  );

  const cpuIhs = makeCanvasTexture(
    1024 * m,
    1024 * m,
    (ctx) => {
      if (enable4K) ctx.scale(2, 2);
      const vw = 1024;
      const vh = 1024;
      const grad = ctx.createLinearGradient(0, 0, vw, vh);
      grad.addColorStop(0, '#cfd8e3');
      grad.addColorStop(0.5, '#f1f5f9');
      grad.addColorStop(1, '#aeb9c7');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, vw, vh);

      // Fine brushed nickel horizontal lines
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.045)';
      ctx.lineWidth = 1;
      for (let y = 0; y < vh; y += 3) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(vw, y);
        ctx.stroke();
      }

      // Crisp chamfer border
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 6;
      ctx.strokeRect(18, 18, vw - 36, vh - 36);

      // Laser-etched HD markings
      ctx.fillStyle = '#1e293b';
      ctx.textAlign = 'center';
      ctx.font = '700 56px "Outfit", sans-serif';
      ctx.fillText('3D LAB CORE', vw / 2, 380);
      ctx.font = '500 40px "IBM Plex Mono", monospace';
      ctx.fillText('64-BIT · 8 CORES', vw / 2, 480);
      ctx.fillText('5.4 GHz · L3 32MB', vw / 2, 560);

      // Pin 1 gold triangle corner
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.moveTo(64, vh - 64);
      ctx.lineTo(152, vh - 64);
      ctx.lineTo(64, vh - 152);
      ctx.closePath();
      ctx.fill();
    },
    maxAnisotropy
  );

  const cpuDie = makeCanvasTexture(
    1024 * m,
    1024 * m,
    (ctx) => {
      ctx.scale(enable4K ? 4 : 2, enable4K ? 4 : 2);
      const vw = 512;
      const vh = 512;
      const grad = ctx.createLinearGradient(0, 0, vw, vh);
      grad.addColorStop(0, '#0f172a');
      grad.addColorStop(0.5, '#1e293b');
      grad.addColorStop(1, '#09111e');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, vw, vh);

      // Outer border
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4;
      ctx.strokeRect(18, 18, vw - 36, vh - 36);

      // Draw 8 CPU cores (4 left, 4 right)
      const drawCore = (x: number, y: number, label: string) => {
        ctx.fillStyle = '#0c4a6e';
        ctx.fillRect(x, y, 165, 72);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, 165, 72);

        // ALU sub-block
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(x + 8, y + 26, 72, 36);
        // L1/L2 sub-block
        ctx.fillStyle = '#0369a1';
        ctx.fillRect(x + 86, y + 26, 70, 36);

        ctx.fillStyle = '#e0f2fe';
        ctx.font = '600 13px "IBM Plex Mono", monospace';
        ctx.fillText(label, x + 8, y + 18);
        ctx.font = '500 11px "IBM Plex Mono", monospace';
        ctx.fillText('ALU', x + 28, y + 49);
        ctx.fillText('L1/L2', x + 100, y + 49);
      };

      for (let r = 0; r < 4; r++) {
        drawCore(36, 40 + r * 84, `CORE ${r}`);
        drawCore(vw - 201, 40 + r * 84, `CORE ${r + 4}`);
      }

      // Shared L3 Cache strip down center
      ctx.fillStyle = '#14532d';
      ctx.fillRect(212, 40, 88, 324);
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2;
      ctx.strokeRect(212, 40, 88, 324);
      ctx.fillStyle = '#d1fae5';
      ctx.save();
      ctx.translate(262, 202);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.font = '600 18px "IBM Plex Mono", monospace';
      ctx.fillText('SHARED L3 CACHE', 0, 0);
      ctx.restore();

      // Bottom I/O & Memory Controller bar
      ctx.fillStyle = '#4c1d95';
      ctx.fillRect(36, 386, vw - 72, 86);
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 2;
      ctx.strokeRect(36, 386, vw - 72, 86);
      ctx.fillStyle = '#f3e8ff';
      ctx.textAlign = 'center';
      ctx.font = '600 17px "IBM Plex Mono", monospace';
      ctx.fillText('MEMORY CTRL · CONTROL UNIT · PCIe', vw / 2, 435);
    },
    maxAnisotropy
  );

  const gpuBackplate = makeCanvasTexture(
    1024 * m,
    384 * m,
    (ctx) => {
      if (enable4K) ctx.scale(2, 2);
      const vw = 1024;
      const vh = 384;
      ctx.fillStyle = '#181e29';
      ctx.fillRect(0, 0, vw, vh);

      // Diagonal brushed vents on right third
      ctx.fillStyle = '#090d14';
      for (let i = 0; i < 9; i++) {
        ctx.beginPath();
        const x = 670 + i * 32;
        ctx.moveTo(x, 45);
        ctx.lineTo(x + 18, 45);
        ctx.lineTo(x - 10, vh - 45);
        ctx.lineTo(x - 28, vh - 45);
        ctx.closePath();
        ctx.fill();
      }

      // Clean geometric stripe & title
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(48, vh - 64);
      ctx.lineTo(580, vh - 64);
      ctx.stroke();

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 32px "Outfit", sans-serif';
      ctx.fillText('PARALLEL GRAPHICS ENGINE', 48, 120);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '500 20px "IBM Plex Mono", monospace';
      ctx.fillText('GDDR6X · PCIe x16 · VAPOR CHAMBER', 48, 165);
    },
    maxAnisotropy
  );

  const ssdLabel = makeCanvasTexture(
    1024 * m,
    320 * m,
    (ctx) => {
      ctx.scale(enable4K ? 4 : 2, enable4K ? 4 : 2);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 512, 160);
      ctx.strokeStyle = '#14b8a6';
      ctx.lineWidth = 4;
      ctx.strokeRect(8, 8, 496, 144);

      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 28px "Outfit", sans-serif';
      ctx.fillText('NVMe M.2 SSD', 32, 68);
      ctx.fillStyle = '#2dd4bf';
      ctx.font = '500 20px "IBM Plex Mono", monospace';
      ctx.fillText('PCIe 4.0 x4 · 3D NAND FLASH', 32, 114);
    },
    maxAnisotropy
  );

  const hddPlatter = makeCanvasTexture(
    1024 * m,
    1024 * m,
    (ctx) => {
      ctx.scale(enable4K ? 4 : 2, enable4K ? 4 : 2);
      const cx = 256;
      const cy = 256;
      const grad = ctx.createRadialGradient(cx, cy, 30, cx, cy, 256);
      grad.addColorStop(0, '#eef2f7');
      grad.addColorStop(0.5, '#cbd5e1');
      grad.addColorStop(1, '#8b9ab0');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 512);

      // Ultra-crisp magnetic track rings
      for (let r = 56; r < 248; r += 10) {
        ctx.strokeStyle = r % 20 === 0 ? 'rgba(15, 23, 42, 0.22)' : 'rgba(15, 23, 42, 0.08)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Sector marker arc so platter spin speed is visually unmistakable
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(cx + 68, cy);
      ctx.lineTo(cx + 230, cy);
      ctx.stroke();
    },
    maxAnisotropy
  );

  const psuPlate = makeCanvasTexture(
    1024 * m,
    512 * m,
    (ctx) => {
      ctx.scale(enable4K ? 4 : 2, enable4K ? 4 : 2);
      ctx.fillStyle = '#111622';
      ctx.fillRect(0, 0, 512, 256);
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 4;
      ctx.strokeRect(10, 10, 492, 236);

      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 28px "Outfit", sans-serif';
      ctx.fillText('750W · 80+ GOLD PSU', 30, 56);

      ctx.fillStyle = '#fb923c';
      ctx.font = '600 18px "IBM Plex Mono", monospace';
      ctx.fillText('AC INPUT: 100-240V ~ 50/60Hz', 30, 96);

      ctx.strokeStyle = 'rgba(148,163,184,0.35)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(30, 118, 452, 104);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '500 17px "IBM Plex Mono", monospace';
      ctx.fillText('+12V RAIL   62.0A   744W', 46, 152);
      ctx.fillText('+5V  RAIL   20.0A   100W', 46, 180);
      ctx.fillText('+3.3V RAIL  20.0A    66W', 46, 208);
    },
    maxAnisotropy
  );

  const monitorScreen = makeCanvasTexture(
    1024 * m,
    576 * m,
    (ctx) => {
      if (enable4K) ctx.scale(2, 2);
      const w = 1024;
      const h = 576;
      ctx.fillStyle = '#09101c';
      ctx.fillRect(0, 0, w, h);

      // Clean architectural grid
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += 32) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Header bar inside virtual monitor
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(36, 36, w - 72, 64);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
      ctx.lineWidth = 2;
      ctx.strokeRect(36, 36, w - 72, 64);

      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 26px "Outfit", sans-serif';
      ctx.fillText('3D COMPUTER LAB — DISPLAY OUTPUT', 62, 76);

      // 4 Pipeline stage blocks rendered on the virtual monitor
      const stages = [
        { title: '1. INPUT', sub: 'USB HID', color: '#6366f1' },
        { title: '2. CPU', sub: 'FETCH / EXEC', color: '#38bdf8' },
        { title: '3. GPU', sub: 'RASTERIZE', color: '#a855f7' },
        { title: '4. SCANOUT', sub: 'RGB PIXELS', color: '#10b981' },
      ];
      stages.forEach((st, idx) => {
        const bx = 52 + idx * 238;
        const by = 148;
        ctx.fillStyle = '#111827';
        ctx.fillRect(bx, by, 206, 130);
        ctx.strokeStyle = st.color;
        ctx.lineWidth = 3;
        ctx.strokeRect(bx, by, 206, 130);

        ctx.fillStyle = st.color;
        ctx.font = '700 22px "Outfit", sans-serif';
        ctx.fillText(st.title, bx + 20, by + 56);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '500 17px "IBM Plex Mono", monospace';
        ctx.fillText(st.sub, bx + 20, by + 94);
      });

      // Simulated sine signal wave at bottom
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let x = 52; x <= w - 52; x += 6) {
        const y = 410 + Math.sin((x - 52) * 0.025) * 48 * Math.cos((x - 52) * 0.007);
        if (x === 52) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.font = '500 18px "IBM Plex Mono", monospace';
      ctx.fillText('DISPLAYPORT FRAMEBUFFER · 60 FPS RGB SCANOUT', 52, 515);
    },
    maxAnisotropy
  );

  const contactShadow = makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      const grad = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
      grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
      grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.35)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    },
    maxAnisotropy
  );

  const benchGrid = makeCanvasTexture(
    1024,
    1024,
    (ctx, w, h) => {
      ctx.fillStyle = '#0d131f';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= w; i += 64) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(w, i);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.lineWidth = 2;
      for (let i = 0; i <= w; i += 256) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(w, i);
        ctx.stroke();
      }
    },
    maxAnisotropy
  );
  benchGrid.wrapS = THREE.RepeatWrapping;
  benchGrid.wrapT = THREE.RepeatWrapping;
  benchGrid.repeat.set(6, 6);

  return {
    motherboard,
    cpuIhs,
    cpuDie,
    gpuBackplate,
    ssdLabel,
    hddPlatter,
    psuPlate,
    monitorScreen,
    contactShadow,
    benchGrid,
    dispose: () => {
      motherboard.dispose();
      cpuIhs.dispose();
      cpuDie.dispose();
      gpuBackplate.dispose();
      ssdLabel.dispose();
      hddPlatter.dispose();
      psuPlate.dispose();
      monitorScreen.dispose();
      contactShadow.dispose();
      benchGrid.dispose();
    },
  };
}
