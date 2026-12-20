import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ChevronLeft,
  ChevronRight,
  Layers,
  Pause,
  Play,
  RotateCw,
  X,
} from 'lucide-react';
import { COMPUTER_PARTS, PARTS_BY_ID, PartId } from '../data/computerParts';
import { buildStandalonePart } from '../three/standalonePartBuilder';
import { createProceduralTextures } from '../three/proceduralTextures';

interface PartSoloModalProps {
  partId: PartId | null;
  onClose: () => void;
  onChangePart: (id: PartId) => void;
}

const SOLO_PART_LIST = COMPUTER_PARTS.filter((p) => p.id !== 'system');

export const PartSoloModal: React.FC<PartSoloModalProps> = ({
  partId,
  onClose,
  onChangePart,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [explode, setExplode] = useState(0.25);
  const [autoRotate, setAutoRotate] = useState(true);
  const [paused, setPaused] = useState(false);

  const liveRef = useRef({ explode, autoRotate, paused });
  liveRef.current = { explode, autoRotate, paused };

  // Close on Escape
  useEffect(() => {
    if (!partId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [partId, onClose]);

  // Mount / rebuild standalone 3D canvas whenever partId changes
  useEffect(() => {
    if (!partId) return;
    const container = mountRef.current;
    if (!container) return;

    const probeCanvas = document.createElement('canvas');
    const probeGl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!probeGl) return;

    const isSoftwareGl = (() => {
      const ext = probeGl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probeGl.RENDERER;
      const gpu = String(probeGl.getParameter(param));
      probeGl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;

    const w = container.clientWidth || 640;
    const h = container.clientHeight || 480;
    renderer.setSize(w, h);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x090e17);
    scene.fog = new THREE.FogExp2(0x090e17, 0.04);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 50);
    camera.position.set(2.5, 1.85, 3.3);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.065;
    controls.minDistance = 1.4;
    controls.maxDistance = 8.0;
    controls.autoRotate = !isSoftwareGl && !reducedMotion;
    controls.autoRotateSpeed = 1.4;
    controls.target.set(0, 0, 0);
    controls.update();

    // 3-Point Warm/Cool Studio Rig
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x090e17, 0.78);
    const key = new THREE.DirectionalLight(0xfff4e6, 2.25);
    key.position.set(4.5, 6.0, 5.0);
    const rim = new THREE.DirectionalLight(0x38bdf8, 1.25);
    rim.position.set(-4.5, 3.5, -4.5);
    scene.add(hemi, key, rim);

    const textures = createProceduralTextures(
      isSoftwareGl ? 1 : Math.min(4, renderer.capabilities.getMaxAnisotropy())
    );
    const rig = buildStandalonePart(partId, textures, isSoftwareGl);
    scene.add(rig.root);

    // Subtle studio turntable ring beneath part
    const ringGeo = new THREE.RingGeometry(1.45, 1.5, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
    });
    const turntableRing = new THREE.Mesh(ringGeo, ringMat);
    turntableRing.rotation.x = -Math.PI / 2;
    turntableRing.position.y = -1.25;
    scene.add(turntableRing);

    const resizeObserver = new ResizeObserver(() => {
      const cw = container.clientWidth;
      const ch = container.clientHeight;
      if (cw <= 0 || ch <= 0) return;
      camera.aspect = cw / ch;
      camera.updateProjectionMatrix();
      renderer.setSize(cw, ch);
    });
    resizeObserver.observe(container);

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const dt = clock.getDelta();
      const elapsed = clock.getElapsedTime();
      const state = liveRef.current;

      controls.autoRotate = !isSoftwareGl && !reducedMotion && state.autoRotate && !state.paused;
      controls.update();

      rig.update(elapsed, dt, state.explode, state.paused || reducedMotion);
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      frameId = window.setTimeout(tick, 16);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      rig.dispose();
      textures.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [partId]);

  if (!partId) return null;

  const part = PARTS_BY_ID[partId];
  const currentIdx = SOLO_PART_LIST.findIndex((p) => p.id === partId);
  const safeIdx = currentIdx === -1 ? 0 : currentIdx;

  const stepSoloPart = (dir: -1 | 1) => {
    const next = SOLO_PART_LIST[(safeIdx + dir + SOLO_PART_LIST.length) % SOLO_PART_LIST.length];
    onChangePart(next.id);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#05080f]/92 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`${part.name} Separate 3D Diagram`}
    >
      <div className="w-full max-w-[1200px] h-[min(88vh,760px)] rounded-2xl border border-slate-700/80 bg-[#0b0f17] shadow-2xl overflow-hidden flex flex-col">
        {/* Top Modal Bar */}
        <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between gap-4 bg-[#0e1420]">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className="font-mono tabular-nums">
                {String(safeIdx + 1).padStart(2, '0')} / {String(SOLO_PART_LIST.length).padStart(2, '0')}
              </span>
              <span aria-hidden="true">·</span>
              <span style={{ color: part.accentHex }} className="font-medium">
                {part.category}
              </span>
              <span aria-hidden="true">·</span>
              <span>Separate 3D Component Diagram</span>
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-white truncate">
              {part.name}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => stepSoloPart(-1)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Prev Part</span>
            </button>
            <button
              type="button"
              onClick={() => stepSoloPart(1)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
            >
              <span className="hidden sm:inline">Next Part</span>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer"
              aria-label="Close separate 3D viewer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* All Separate 3D Components Switcher Bar */}
        <div className="px-5 py-2 border-b border-slate-800 bg-[#0b1019] flex items-center gap-1.5 overflow-x-auto shrink-0">
          {SOLO_PART_LIST.map((item) => {
            const active = item.id === part.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangePart(item.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-sky-500 text-slate-950 font-semibold'
                    : 'bg-slate-800/70 text-slate-300 hover:bg-slate-700 hover:text-white'
                }`}
              >
                {item.shortName}
              </button>
            );
          })}
        </div>

        {/* Body: Standalone 3D Stage (Left) + Sub-Components & Workings (Right) */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
          {/* 3D Canvas Stage */}
          <div className="lg:col-span-7 relative min-h-[300px] bg-[#090e17] border-b lg:border-b-0 lg:border-r border-slate-800">
            <div ref={mountRef} className="w-full h-full" />

            {/* Bottom Controls inside Solo 3D Stage */}
            <div className="absolute bottom-3 left-3 right-3 rounded-xl border border-slate-700/80 bg-[#0e1420]/95 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Layers className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                <label
                  htmlFor="solo-explode-slider"
                  className="text-xs font-medium text-slate-300 whitespace-nowrap"
                >
                  Sub-Layers
                </label>
                <input
                  id="solo-explode-slider"
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(explode * 100)}
                  onChange={(e) => setExplode(Number(e.target.value) / 100)}
                  className="lab-slider w-24 sm:w-32"
                />
                <span className="font-mono text-xs text-slate-300 tabular-nums w-9 text-right">
                  {Math.round(explode * 100)}%
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setAutoRotate((r) => !r)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                    autoRotate
                      ? 'border-sky-500/70 bg-sky-500/15 text-sky-300'
                      : 'border-slate-700 bg-slate-800/70 text-slate-300'
                  }`}
                >
                  <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Auto-Orbit</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border border-slate-700 bg-slate-800/70 text-slate-300 hover:text-white transition-colors cursor-pointer"
                >
                  {paused ? (
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{paused ? 'Play' : 'Pause'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Educational Breakdown Panel */}
          <div className="lg:col-span-5 p-5 overflow-y-auto space-y-5 bg-[#0b0f17]">
            <div>
              <h3 className="text-xs font-mono font-semibold text-slate-400">
                Component Overview
              </h3>
              <p className="mt-2 text-sm text-slate-200 leading-relaxed">{part.overview}</p>
            </div>

            <div className="pt-4 border-t border-slate-800/80">
              <h3 className="text-xs font-mono font-semibold text-slate-400">
                How It Works
              </h3>
              <ol className="mt-2.5 space-y-2.5">
                {part.howItWorks.map((step, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-slate-300">
                    <span className="font-mono text-xs text-sky-400 tabular-nums mt-0.5 shrink-0">
                      0{i + 1}.
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="pt-4 border-t border-slate-800/80">
              <h3 className="text-xs font-mono font-semibold text-slate-400">
                3D Exploded Sub-Parts
              </h3>
              <dl className="mt-2.5 space-y-2.5">
                {part.subparts.map((sub) => (
                  <div key={sub.name}>
                    <dt className="text-xs font-semibold text-white">{sub.name}</dt>
                    <dd className="text-xs text-slate-400 mt-0.5 leading-snug">{sub.function}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="pt-4 border-t border-slate-800/80 grid grid-cols-2 gap-3">
              {part.specs.map((s) => (
                <div key={s.label}>
                  <div className="text-[11px] text-slate-400">{s.label}</div>
                  <div className="font-mono text-xs font-medium text-slate-100 tabular-nums mt-0.5">
                    {s.value}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
