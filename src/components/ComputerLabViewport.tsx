import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  BarChart3,
  Box,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  EyeOff,
  Layers,
  Lock,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import {
  COMPUTER_PARTS,
  FLOW_MODES,
  FlowMode,
  PARTS_BY_ID,
  PartId,
} from '../data/computerParts';
import { buildComputerRig, ComputerRig } from '../three/computerBuilder';
import { createProceduralTextures } from '../three/proceduralTextures';

interface ComputerLabViewportProps {
  selectedPart: PartId;
  onSelectPart: (id: PartId) => void;
  onOpenSoloPart: (id: PartId) => void;
  onOpenOwnerPanel: () => void;
  isOwner?: boolean;
  siteAnnouncement?: string;
  explode: number;
  onChangeExplode: (val: number) => void;
  flowMode: FlowMode;
  onChangeFlowMode: (mode: FlowMode) => void;
  showGlass: boolean;
  onToggleGlass: () => void;
  cpuCutaway: boolean;
  onToggleCpuCutaway: () => void;
  tourActive: boolean;
}

export const ComputerLabViewport: React.FC<ComputerLabViewportProps> = ({
  selectedPart,
  onSelectPart,
  onOpenSoloPart,
  onOpenOwnerPanel,
  isOwner = false,
  siteAnnouncement,
  explode,
  onChangeExplode,
  flowMode,
  onChangeFlowMode,
  showGlass,
  onToggleGlass,
  cpuCutaway,
  onToggleCpuCutaway,
  tourActive,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [infoCollapsed, setInfoCollapsed] = useState(false);
  const [paused, setPaused] = useState(false);
  const [hoveredPart, setHoveredPart] = useState<PartId | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  // Mutable ref holding live React props so WebGL scene never tears down on UI updates
  const liveStateRef = useRef({
    selectedPart,
    explode,
    flowMode,
    showGlass,
    cpuCutaway,
    paused,
    hoveredPart,
  });
  liveStateRef.current = {
    selectedPart,
    explode,
    flowMode,
    showGlass,
    cpuCutaway,
    paused,
    hoveredPart,
  };

  const onSelectPartRef = useRef(onSelectPart);
  onSelectPartRef.current = onSelectPart;

  // Camera smooth fly-to transition state
  const camTransitionRef = useRef<{
    active: boolean;
    targetPos: THREE.Vector3;
    targetLook: THREE.Vector3;
  }>({
    active: false,
    targetPos: new THREE.Vector3(...PARTS_BY_ID.system.cameraPosition),
    targetLook: new THREE.Vector3(...PARTS_BY_ID.system.cameraTarget),
  });

  const rigRef = useRef<ComputerRig | null>(null);

  // Trigger smooth camera fly-to whenever selectedPart changes
  useEffect(() => {
    const part = PARTS_BY_ID[selectedPart];
    camTransitionRef.current.targetPos.set(...part.cameraPosition);
    camTransitionRef.current.targetLook.set(...part.cameraTarget);
    camTransitionRef.current.active = true;
    rigRef.current?.setHighlight(liveStateRef.current.hoveredPart, selectedPart);
  }, [selectedPart]);

  // Keyboard shortcut 'H' to toggle Zen / Hide Controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Initialize Three.js WebGL scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const probeCanvas = document.createElement('canvas');
    const probeGl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!probeGl) {
      setWebglUnavailable(true);
      return;
    }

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
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 620;
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0f17);
    scene.fog = new THREE.FogExp2(0x0b0f17, 0.028);

    // Studio reflection environment on every device
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    camera.position.set(...PARTS_BY_ID.system.cameraPosition);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...PARTS_BY_ID.system.cameraTarget);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.065;
    controls.minDistance = 1.25;
    controls.maxDistance = 14.5;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minPolarAngle = 0.12;
    controls.update();

    // Cancel scripted camera fly-to when user manually interacts
    const onControlStart = () => {
      camTransitionRef.current.active = false;
    };
    controls.addEventListener('start', onControlStart);

    // 3-Point Warm/Cool Studio Lighting + Studio Softboxes
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x0b0f17, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e6, 2.2);
    keyLight.position.set(5.5, 7.5, 6.0);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 22;
    keyLight.shadow.camera.left = -6;
    keyLight.shadow.camera.right = 6;
    keyLight.shadow.camera.top = 6;
    keyLight.shadow.camera.bottom = -6;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.15);
    rimLight.position.set(-5.0, 4.5, -5.5);
    scene.add(rimLight);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softboxTop = new THREE.RectAreaLight(0xe0f2fe, 2.0, 5.5, 2.5);
      softboxTop.position.set(0.5, 4.2, 1.2);
      softboxTop.lookAt(0.5, 0, 0);
      scene.add(softboxTop);
    }

    const textures = createProceduralTextures(
      isSoftwareGl ? 1 : Math.min(4, renderer.capabilities.getMaxAnisotropy())
    );
    const rig = buildComputerRig(textures, isSoftwareGl);
    rigRef.current = rig;
    scene.add(rig.root);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycasting on Layer 1 (throttled hover + click-to-inspect)
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };
    let lastHoverCheck = 0;

    const updatePointer = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 50) return;
      lastHoverCheck = now;
      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(rig.clickableMeshes, false);
      const hitPart = (hits[0]?.object?.userData?.partId as PartId | undefined) ?? null;
      if (hitPart !== liveStateRef.current.hoveredPart) {
        setHoveredPart(hitPart);
        rig.setHighlight(hitPart, liveStateRef.current.selectedPart);
        renderer.domElement.style.cursor = hitPart ? 'pointer' : 'grab';
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      if (dx * dx + dy * dy > 36) return; // drag, not click
      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(rig.clickableMeshes, false);
      const hitPart = hits[0]?.object?.userData?.partId as PartId | undefined;
      if (hitPart) {
        onSelectPartRef.current(hitPart);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Responsive ResizeObserver
    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // Animation loop with software-WebGL pacing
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
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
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
      const delta = clock.getDelta();
      const elapsed = clock.getElapsedTime();
      const dt = Math.min(delta, 0.08);

      // Smooth exponential camera fly-to
      const trans = camTransitionRef.current;
      if (trans.active) {
        const lambda = reducedMotion ? 20 : 5.2;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, trans.targetPos.x, lambda, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, trans.targetPos.y, lambda, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, trans.targetPos.z, lambda, dt);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, trans.targetLook.x, lambda, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, trans.targetLook.y, lambda, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, trans.targetLook.z, lambda, dt);

        if (
          camera.position.distanceToSquared(trans.targetPos) < 0.0005 &&
          controls.target.distanceToSquared(trans.targetLook) < 0.0005
        ) {
          trans.active = false;
        }
      }

      controls.update();

      const s = liveStateRef.current;
      rig.update(elapsed, dt, {
        explode: s.explode,
        flowMode: s.flowMode,
        showGlass: s.showGlass,
        cpuCutaway: s.cpuCutaway || s.selectedPart === 'cpu',
        paused: s.paused,
        reducedMotion,
      });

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
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      rig.dispose();
      textures.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
      rigRef.current = null;
    };
  }, []);

  const currentPart = PARTS_BY_ID[selectedPart];
  const currentIndex = COMPUTER_PARTS.findIndex((p) => p.id === selectedPart);

  const handleStepPart = (dir: -1 | 1) => {
    const nextIdx = (currentIndex + dir + COMPUTER_PARTS.length) % COMPUTER_PARTS.length;
    const nextPart = COMPUTER_PARTS[nextIdx];
    onSelectPart(nextPart.id);
    onChangeFlowMode(nextPart.recommendedFlow);
  };

  const handleResetView = () => {
    onSelectPart('system');
    onChangeExplode(0);
    onChangeFlowMode('all');
    camTransitionRef.current.targetPos.set(...PARTS_BY_ID.system.cameraPosition);
    camTransitionRef.current.targetLook.set(...PARTS_BY_ID.system.cameraTarget);
    camTransitionRef.current.active = true;
  };

  return (
    <section
      id="lab"
      className="relative w-full h-[calc(100vh-64px)] min-h-[640px] max-h-[940px] bg-[#0b0f17] overflow-hidden border-b border-slate-800/80 flex flex-col"
    >
      {/* Top Attribution & Quick Separate 3D Components Strip */}
      <div className="shrink-0 z-20 bg-[#0d121c] border-b border-slate-800/80 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-300">
          <span className="font-medium text-white">Presented by Muhammad Zakki</span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="text-slate-400">
            {siteAnnouncement
              ? siteAnnouncement
              : 'Interactive 3D Hardware & System Workings Lab'}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenOwnerPanel}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isOwner
                ? 'border-emerald-500/60 bg-emerald-950/40 hover:bg-emerald-950/70 text-emerald-300'
                : 'border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200'
            }`}
            title="Owner Traffic Analytics & Site Controls (Muhammad Zakki only)"
          >
            {isOwner ? (
              <BarChart3 className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
            ) : (
              <Lock className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
            )}
            <span>{isOwner ? 'Owner Traffic (Active)' : 'Owner & Traffic'}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenSoloPart(selectedPart === 'system' ? 'motherboard' : selectedPart)}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Box className="w-3.5 h-3.5" aria-hidden="true" />
            <span>3D Separate Components</span>
          </button>
        </div>
      </div>

      {/* Main Interactive 3D Stage Wrapper */}
      <div className="relative flex-1 min-h-0 w-full">
        {/* Dedicated WebGL Mount Container (never contains React overlays) */}
        <div ref={mountRef} className="w-full h-full" />

      {/* WebGL Unavailable or Context Lost Fallback */}
      {(webglUnavailable || contextLost) && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0b0f17] p-6 text-center">
          <div className="max-w-md rounded-xl border border-slate-800 bg-slate-900 p-6">
            <h2 className="font-display text-xl font-semibold text-white">
              {contextLost ? '3D Graphics Context Paused' : 'WebGL 3D Viewport Unavailable'}
            </h2>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">
              {contextLost
                ? 'Your browser temporarily released the GPU context. Reload or scroll down to explore all component diagrams.'
                : 'Enable hardware acceleration / WebGL in your browser to interact with the 3D scene, or explore the full component guide below.'}
            </p>
            <a
              href="#components"
              className="mt-4 inline-block px-4 py-2 rounded-lg bg-sky-500 text-slate-950 text-xs font-semibold"
            >
              Browse All Parts
            </a>
          </div>
        </div>
      )}

      {/* Top-Left Compact Active Part Inspector (solid dark surface, zero backdrop-filter over WebGL) */}
      {!dockCollapsed && (
        <div className="absolute top-4 left-4 z-20 max-w-[360px] w-[calc(100vw-2rem)] sm:w-auto pointer-events-auto">
          <div className="rounded-xl border border-slate-700/80 bg-[#0e1420]/95 shadow-2xl overflow-hidden">
            <div className="px-4 py-3 flex items-center justify-between gap-3 border-b border-slate-800/80">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <span style={{ color: currentPart.accentHex }} className="font-medium">
                    {currentPart.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {currentIndex + 1} / {COMPUTER_PARTS.length}
                  </span>
                  {tourActive && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-amber-400 font-medium">Guided Tour</span>
                    </>
                  )}
                </div>
                <h1 className="font-display text-base sm:text-lg font-semibold text-white truncate mt-0.5">
                  {currentPart.name}
                </h1>
              </div>

              <button
                type="button"
                onClick={() => setInfoCollapsed((v) => !v)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                aria-label={infoCollapsed ? 'Expand part details' : 'Minimize part details'}
              >
                {infoCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
              </button>
            </div>

            {!infoCollapsed && (
              <div className="px-4 py-3 space-y-3">
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {currentPart.tagline}
                </p>

                {/* Key Specs Grid (tabular numerals) */}
                <div className="grid grid-cols-2 gap-x-3 gap-y-2 pt-2 border-t border-slate-800/80">
                  {currentPart.specs.slice(0, 4).map((spec) => (
                    <div key={spec.label} className="min-w-0">
                      <div className="text-[11px] text-slate-400 truncate">{spec.label}</div>
                      <div className="font-mono text-xs font-medium text-slate-100 tabular-nums truncate">
                        {spec.value}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Prev / Next Part Stepper + Separate 3D + Full Diagram Jump */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleStepPart(-1)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Prev</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStepPart(1)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
                    >
                      <span>Next</span>
                      <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenSoloPart(currentPart.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-xs font-semibold text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Box className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Separate 3D</span>
                    </button>
                  </div>
                  <a
                    href={`#part-${currentPart.id === 'system' ? 'motherboard' : currentPart.id}`}
                    className="text-xs font-medium text-sky-400 hover:text-sky-300 transition-colors whitespace-nowrap"
                  >
                    Workings →
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Subtle Hover / Orbit Hint at Top-Right (non-intrusive, static text) */}
      {!dockCollapsed && (
        <div className="hidden lg:flex absolute top-4 right-4 z-20 items-center gap-3 px-3 py-1.5 rounded-lg bg-[#0e1420]/90 border border-slate-800 text-xs text-slate-300 pointer-events-none">
          <span>
            {hoveredPart && hoveredPart !== 'system'
              ? `Click to inspect ${PARTS_BY_ID[hoveredPart].shortName}`
              : 'Drag to orbit · Scroll to zoom · Click any part'}
          </span>
        </div>
      )}

      {/* Collapsible Bottom Control Dock (Unified, Zero Center Viewport Occlusion) */}
      <div
        className={`fixed md:absolute bottom-4 left-1/2 -translate-x-1/2 z-30 w-[min(960px,95vw)] transition-transform duration-200 ease-out ${
          dockCollapsed ? 'translate-y-[calc(100%-34px)]' : 'translate-y-0'
        }`}
      >
        {/* Collapse / Expand Handle */}
        <div className="flex justify-center mb-1.5">
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-t-lg border border-b-0 border-slate-700/80 bg-[#0e1420]/95 text-[11px] font-medium text-slate-300 hover:text-white cursor-pointer"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Show Controls (H)</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Hide Controls (H)</span>
              </>
            )}
          </button>
        </div>

        {/* Main Unified Dock */}
        <div className="rounded-xl border border-slate-700/80 bg-[#0e1420]/95 p-3 shadow-2xl space-y-2.5">
          {/* Row 1: Component Focus Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {COMPUTER_PARTS.map((part) => {
              const active = selectedPart === part.id;
              return (
                <button
                  key={part.id}
                  type="button"
                  onClick={() => {
                    onSelectPart(part.id);
                    onChangeFlowMode(part.recommendedFlow);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-sky-500 text-slate-950 font-semibold'
                      : 'bg-slate-800/70 text-slate-300 hover:bg-slate-700/80 hover:text-white'
                  }`}
                >
                  {part.shortName}
                </button>
              );
            })}
          </div>

          {/* Row 2: Exploded View Slider, Flow Modes & Toggles */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
            {/* Exploded Diagram Slider */}
            <div className="flex items-center gap-2.5 min-w-[200px]">
              <Layers className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
              <label
                htmlFor="explode-slider"
                className="text-xs font-medium text-slate-300 whitespace-nowrap"
              >
                Explode
              </label>
              <input
                id="explode-slider"
                type="range"
                min={0}
                max={100}
                value={Math.round(explode * 100)}
                onChange={(e) => onChangeExplode(Number(e.target.value) / 100)}
                className="lab-slider w-24 sm:w-32"
              />
              <span className="font-mono text-xs text-slate-300 tabular-nums w-9 text-right">
                {Math.round(explode * 100)}%
              </span>
            </div>

            {/* Signal & Workings Flow Mode */}
            <div className="flex items-center gap-1 overflow-x-auto">
              {FLOW_MODES.map((m) => {
                const active = flowMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChangeFlowMode(m.id)}
                    title={m.description}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-slate-100 text-slate-950'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>

            {/* Quick Scene Controls */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onToggleCpuCutaway}
                className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                  cpuCutaway || selectedPart === 'cpu'
                    ? 'border-sky-500/70 bg-sky-500/15 text-sky-300'
                    : 'border-slate-700 bg-slate-800/60 text-slate-300 hover:text-white'
                }`}
              >
                CPU Cutaway
              </button>

              <button
                type="button"
                onClick={onToggleGlass}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border border-slate-700 bg-slate-800/60 text-slate-300 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                title="Toggle tempered glass side panel"
              >
                {showGlass ? (
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>Glass</span>
              </button>

              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border border-slate-700 bg-slate-800/60 text-slate-300 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                aria-label={paused ? 'Resume animations' : 'Pause animations'}
              >
                {paused ? (
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{paused ? 'Play' : 'Pause'}</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenSoloPart(selectedPart === 'system' ? 'motherboard' : selectedPart)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-sky-500 hover:bg-sky-400 text-slate-950 transition-colors whitespace-nowrap cursor-pointer"
                title="Inspect all computer parts separately in 3D"
              >
                <Box className="w-3.5 h-3.5" aria-hidden="true" />
                <span>All Separate 3D</span>
              </button>

              <button
                type="button"
                onClick={handleResetView}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border border-slate-700 bg-slate-800/60 text-slate-300 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                title="Reset camera and assembly"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </div>
        </div>
      </div>
    </section>
  );
};
