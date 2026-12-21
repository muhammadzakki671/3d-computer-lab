import * as THREE from 'three';
import { FlowMode, PartId } from '../data/computerParts';
import { ProceduralTextureSet } from './proceduralTextures';
import { attachLabelAnchor, DiagramLabelAnchor } from './labelProjector';

export interface AnimatedFlowTrack {
  curve: THREE.CatmullRomCurve3;
  tubeMesh: THREE.Mesh;
  flowType: Exclude<FlowMode, 'all'>;
  speed: number;
  packetCount: number;
  color: number;
}

export interface ComputerRig {
  root: THREE.Group;
  partGroups: Record<PartId, THREE.Group>;
  glassPanel: THREE.Mesh;
  cpuIhsLid: THREE.Group;
  hddPlatter: THREE.Mesh;
  hddArm: THREE.Group;
  fans: THREE.Object3D[];
  ramLightBars: THREE.MeshStandardMaterial[];
  cpuCoreGlow: THREE.MeshStandardMaterial;
  gpuCoreGlow: THREE.MeshStandardMaterial;
  clickableMeshes: THREE.Object3D[];
  labelAnchors: DiagramLabelAnchor[];
  update: (elapsed: number, delta: number, state: RigAnimationState) => void;
  setHighlight: (hoveredPart: PartId | null, selectedPart: PartId) => void;
  dispose: () => void;
}

export interface RigAnimationState {
  explode: number; // 0..1
  flowMode: FlowMode;
  showGlass: boolean;
  cpuCutaway: boolean;
  paused: boolean;
  reducedMotion: boolean;
}

interface ExplodablePart {
  group: THREE.Group;
  basePos: THREE.Vector3;
  explodeOffset: THREE.Vector3;
}

// Pre-allocated scratch objects to ensure zero GC inside render loop
const _tmpVec = new THREE.Vector3();
const _tmpMat = new THREE.Matrix4();
const _tmpQuat = new THREE.Quaternion();
const _tmpScale = new THREE.Vector3();
const _packetAxis = new THREE.Vector3(0, 1, 0);
const _packetTangent = new THREE.Vector3();

function tagPartRecursive(obj: THREE.Object3D, partId: PartId, clickables: THREE.Object3D[]) {
  obj.userData.partId = partId;
  obj.traverse((child) => {
    child.userData.partId = partId;
    if ((child as THREE.Mesh).isMesh && !child.userData.noRaycast) {
      child.layers.enable(1);
      clickables.push(child);
    }
  });
}

function createFanAssembly(
  radius: number,
  bladeCount: number,
  frameMat: THREE.Material,
  bladeMat: THREE.Material,
  hubMat: THREE.Material,
  withFrame = true
): { assembly: THREE.Group; rotor: THREE.Group } {
  const assembly = new THREE.Group();

  if (withFrame) {
    const outer = radius * 2.15;
    const frameThick = 0.055;
    const barThick = 0.035;
    // 4 frame rails around fan
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(outer, barThick, frameThick), frameMat);
    topBar.position.y = outer / 2 - barThick / 2;
    const botBar = topBar.clone();
    botBar.position.y = -outer / 2 + barThick / 2;
    const leftBar = new THREE.Mesh(new THREE.BoxGeometry(barThick, outer, frameThick), frameMat);
    leftBar.position.x = -outer / 2 + barThick / 2;
    const rightBar = leftBar.clone();
    rightBar.position.x = outer / 2 - barThick / 2;
    const shroudRing = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 1.03, 0.018, 10, 32),
      frameMat
    );
    assembly.add(topBar, botBar, leftBar, rightBar, shroudRing);
  }

  const rotor = new THREE.Group();
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.28, radius * 0.28, 0.04, 20),
    hubMat
  );
  hub.rotation.x = Math.PI / 2;
  rotor.add(hub);

  const bladeGeo = new THREE.BoxGeometry(radius * 0.22, radius * 0.68, 0.008);
  for (let i = 0; i < bladeCount; i++) {
    const angle = (i / bladeCount) * Math.PI * 2;
    const pivot = new THREE.Group();
    pivot.rotation.z = angle;
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.position.y = radius * 0.56;
    blade.rotation.y = 0.42;
    pivot.add(blade);
    rotor.add(pivot);
  }

  assembly.add(rotor);
  return { assembly, rotor };
}

export function buildComputerRig(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): ComputerRig {
  const root = new THREE.Group();
  const clickableMeshes: THREE.Object3D[] = [];
  const labelAnchors: DiagramLabelAnchor[] = [];
  const fans: THREE.Object3D[] = [];
  const explodables: ExplodablePart[] = [];
  const disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[] } = {
    geometries: [],
    materials: [],
  };

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.materials.push(m);
    return m;
  };

  // Shared calibrated PBR materials (varying roughness >= 0.25 and metalness between adjacent parts)
  const steelDarkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1a2230, roughness: 0.42, metalness: 0.85 })
  );
  const chassisMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x141a24, roughness: 0.58, metalness: 0.62 })
  );
  const aluminumMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xcbd5e1,
      roughness: 0.22,
      metalness: 0.92,
      anisotropy: 0.75,
    })
  );
  const copperMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xd97745,
      roughness: 0.18,
      metalness: 0.95,
      anisotropy: 0.6,
    })
  );
  const goldPinMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.24, metalness: 0.95 })
  );
  const blackPlasticMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f141d, roughness: 0.72, metalness: 0.08 })
  );
  const fanBladeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.2 })
  );
  const pcbMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.motherboard,
      roughness: 0.48,
      metalness: 0.18,
    })
  );
  const pcbEdgeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x12221c, roughness: 0.65, metalness: 0.1 })
  );

  // Workbench floor plane + soft contact shadows
  const benchFloor = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(24, 18)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.benchGrid,
        roughness: 0.85,
        metalness: 0.08,
      })
    )
  );
  benchFloor.rotation.x = -Math.PI / 2;
  benchFloor.position.y = -1.65;
  benchFloor.receiveShadow = true;
  benchFloor.userData.noRaycast = true;
  root.add(benchFloor);

  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    })
  );
  const towerShadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.4, 2.4)), shadowMat);
  towerShadow.rotation.x = -Math.PI / 2;
  towerShadow.position.set(-0.2, -1.635, -0.1);
  towerShadow.userData.noRaycast = true;
  root.add(towerShadow);

  const deskShadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.2, 2.2)), shadowMat);
  deskShadow.rotation.x = -Math.PI / 2;
  deskShadow.position.set(3.0, -1.635, 0.25);
  deskShadow.userData.noRaycast = true;
  root.add(deskShadow);

  // =========================================================================
  // 1. CHASSIS & PERIPHERALS GROUP ('peripherals')
  // =========================================================================
  const peripheralsGroup = new THREE.Group();
  root.add(peripheralsGroup);

  // PC Case Frame (left rear wall, bottom floor, top frame, PSU shroud divider, front mesh, rear I/O)
  const caseFrameGroup = new THREE.Group();
  peripheralsGroup.add(caseFrameGroup);

  // Back wall behind motherboard
  const caseBackWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.5, 3.16, 0.05)), chassisMat);
  caseBackWall.position.set(0.05, 0.0, -0.84);
  caseBackWall.castShadow = true;
  caseBackWall.receiveShadow = true;
  caseFrameGroup.add(caseBackWall);

  // Bottom floor & 4 rubber feet sitting flush at y = -1.65
  const caseBottom = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.5, 0.06, 1.54)), chassisMat);
  caseBottom.position.set(0.05, -1.55, -0.09);
  caseBottom.receiveShadow = true;
  caseFrameGroup.add(caseBottom);

  const footGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.1, 0.07, 16));
  for (const [fx, fz] of [
    [-1.02, -0.72],
    [1.12, -0.72],
    [-1.02, 0.54],
    [1.12, 0.54],
  ]) {
    const foot = new THREE.Mesh(footGeo, blackPlasticMat);
    foot.position.set(fx, -1.615, fz);
    caseFrameGroup.add(foot);
  }

  // Top frame + perforated mesh panel
  const caseTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.5, 0.06, 1.54)), chassisMat);
  caseTop.position.set(0.05, 1.58, -0.09);
  caseTop.castShadow = true;
  caseFrameGroup.add(caseTop);

  // Rear vertical wall (left) with exhaust fan
  const caseRearWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 3.12, 1.54)), chassisMat);
  caseRearWall.position.set(-1.17, 0.015, -0.09);
  caseRearWall.castShadow = true;
  caseFrameGroup.add(caseRearWall);

  const rearFan = createFanAssembly(0.32, 7, steelDarkMat, fanBladeMat, aluminumMat, true);
  rearFan.assembly.rotation.y = Math.PI / 2;
  rearFan.assembly.position.set(-1.12, 0.85, -0.15);
  caseFrameGroup.add(rearFan.assembly);
  fans.push(rearFan.rotor);

  // Front vertical bezel (right) with 2 intake fans
  const frontTopBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 3.12, 0.14)), chassisMat);
  frontTopBar.position.set(1.27, 0.015, -0.78);
  const frontFrontBar = frontTopBar.clone();
  frontFrontBar.position.z = 0.6;
  caseFrameGroup.add(frontTopBar, frontFrontBar);

  for (const fy of [0.65, -0.22]) {
    const intakeFan = createFanAssembly(0.34, 9, steelDarkMat, fanBladeMat, aluminumMat, true);
    intakeFan.assembly.rotation.y = Math.PI / 2;
    intakeFan.assembly.position.set(1.24, fy, -0.09);
    caseFrameGroup.add(intakeFan.assembly);
    fans.push(intakeFan.rotor);
  }

  // Tempered glass side panel (with depthWrite: false & renderOrder for clean transparency)
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xb8d4f0,
      roughness: 0.08,
      metalness: 0.05,
      transmission: isSoftwareGl ? 0 : 0.72,
      transparent: true,
      opacity: isSoftwareGl ? 0.2 : 0.34,
      ior: 1.5,
      thickness: 0.06,
      depthWrite: false,
    })
  );
  const glassPanel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.44, 3.06, 0.025)), glassMat);
  glassPanel.position.set(0.05, 0.015, 0.67);
  glassPanel.renderOrder = 20;
  glassPanel.userData.noRaycast = true;
  caseFrameGroup.add(glassPanel);

  // Monitor, Keyboard, Mouse on right side of workbench
  const monitorGroup = new THREE.Group();
  monitorGroup.position.set(2.95, 0.15, -0.25);
  monitorGroup.rotation.y = -0.26;
  peripheralsGroup.add(monitorGroup);

  const standBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.04, 0.56)), steelDarkMat);
  standBase.position.set(0, -1.78, 0);
  const standNeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 1.45, 0.08)), aluminumMat);
  standNeck.position.set(0, -1.06, -0.16);
  const monBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.35, 1.38, 0.06)), steelDarkMat);
  monBody.position.set(0, -0.28, 0.0);
  monBody.castShadow = true;
  const monScreen = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2.22, 1.25)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.monitorScreen,
        emissive: 0xffffff,
        emissiveMap: textures.monitorScreen,
        emissiveIntensity: 0.65,
        roughness: 0.25,
        metalness: 0.05,
      })
    )
  );
  monScreen.position.set(0, -0.28, 0.032);
  monitorGroup.add(standBase, standNeck, monBody, monScreen);

  // Mechanical Keyboard (InstancedMesh keycaps)
  const keyboardGroup = new THREE.Group();
  keyboardGroup.position.set(2.95, -1.61, 0.72);
  keyboardGroup.rotation.y = -0.12;
  peripheralsGroup.add(keyboardGroup);

  const kbBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.05, 0.42)), steelDarkMat);
  kbBase.castShadow = true;
  keyboardGroup.add(kbBase);

  const keycapGeo = trackGeo(new THREE.BoxGeometry(0.052, 0.032, 0.052));
  const keycapMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.1 })
  );
  const cols = 15;
  const rows = 5;
  const keyInstanced = new THREE.InstancedMesh(keycapGeo, keycapMat, cols * rows);
  let kIdx = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      _tmpVec.set(-0.5 + c * 0.071, 0.038, -0.14 + r * 0.068);
      _tmpMat.makeTranslation(_tmpVec.x, _tmpVec.y, _tmpVec.z);
      keyInstanced.setMatrixAt(kIdx++, _tmpMat);
    }
  }
  keyInstanced.instanceMatrix.needsUpdate = true;
  keyInstanced.computeBoundingSphere();
  keyboardGroup.add(keyInstanced);

  // Optical Mouse
  const mouseGroup = new THREE.Group();
  mouseGroup.position.set(3.85, -1.61, 0.76);
  peripheralsGroup.add(mouseGroup);
  const mouseShell = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.09, 0.14, 8, 16)),
    steelDarkMat
  );
  mouseShell.rotation.x = Math.PI / 2;
  mouseShell.scale.set(1, 1, 0.65);
  mouseShell.position.y = 0.03;
  const scrollWheel = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.025, 16)),
    aluminumMat
  );
  scrollWheel.rotation.z = Math.PI / 2;
  scrollWheel.position.set(0, 0.075, -0.055);
  mouseGroup.add(mouseShell, scrollWheel);

  tagPartRecursive(peripheralsGroup, 'peripherals', clickableMeshes);
  labelAnchors.push(
    attachLabelAnchor(caseFrameGroup, [1.28, 1.0, 0.05], 'intake-fans', 'Intake Fans', '#38BDF8', 'peripherals'),
    attachLabelAnchor(caseFrameGroup, [-1.14, 1.22, -0.05], 'exhaust-fan', 'Exhaust Fan', '#38BDF8', 'peripherals'),
    attachLabelAnchor(monitorGroup, [0, 0.56, 0.05], 'monitor', 'Monitor', '#6366F1', 'peripherals'),
    attachLabelAnchor(keyboardGroup, [0, 0.14, 0], 'keyboard', 'Keyboard', '#6366F1', 'peripherals'),
    attachLabelAnchor(mouseGroup, [0, 0.14, 0], 'mouse', 'Mouse', '#6366F1', 'peripherals')
  );

  // =========================================================================
  // 2. MOTHERBOARD ('motherboard')
  // =========================================================================
  const moboGroup = new THREE.Group();
  const moboBase = new THREE.Vector3(-0.22, 0.35, -0.68);
  moboGroup.position.copy(moboBase);
  root.add(moboGroup);
  explodables.push({
    group: moboGroup,
    basePos: moboBase.clone(),
    explodeOffset: new THREE.Vector3(0, 0, 0.15),
  });

  // Main 8-layer PCB slab (front face uses motherboard CanvasTexture)
  const pcbMats = [
    pcbEdgeMat,
    pcbEdgeMat,
    pcbEdgeMat,
    pcbEdgeMat,
    pcbMat,
    pcbEdgeMat,
  ];
  const pcbMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.56, 1.88, 0.045)), pcbMats);
  pcbMesh.castShadow = true;
  pcbMesh.receiveShadow = true;
  moboGroup.add(pcbMesh);

  // VRM Heatsinks (top + left)
  const vrmLeft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.72, 0.14)), aluminumMat);
  vrmLeft.position.set(-0.6, 0.42, 0.08);
  const vrmTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.16, 0.13)), aluminumMat);
  vrmTop.position.set(-0.14, 0.78, 0.08);
  moboGroup.add(vrmLeft, vrmTop);

  // Instanced VRM Chokes & Capacitors (14 parts)
  const capGeo = trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.055, 12));
  const capMesh = new THREE.InstancedMesh(capGeo, aluminumMat, 14);
  for (let i = 0; i < 14; i++) {
    const px = i < 7 ? -0.45 : -0.35 + (i - 7) * 0.07;
    const py = i < 7 ? 0.16 + i * 0.075 : 0.65;
    _tmpQuat.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
    _tmpVec.set(px, py, 0.045);
    _tmpScale.set(1, 1, 1);
    _tmpMat.compose(_tmpVec, _tmpQuat, _tmpScale);
    capMesh.setMatrixAt(i, _tmpMat);
  }
  capMesh.instanceMatrix.needsUpdate = true;
  capMesh.computeBoundingSphere();
  moboGroup.add(capMesh);

  // CPU Socket Retention Frame
  const socketFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.42, 0.035)), steelDarkMat);
  socketFrame.position.set(-0.14, 0.36, 0.035);
  moboGroup.add(socketFrame);

  // Steel-reinforced PCIe x16 Slot + Secondary Slot
  const pcieSlot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.64, 0.055, 0.06)), aluminumMat);
  pcieSlot.position.set(-0.12, -0.32, 0.05);
  const pcieSlot2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.64, 0.045, 0.055)), blackPlasticMat);
  pcieSlot2.position.set(-0.12, -0.62, 0.048);
  moboGroup.add(pcieSlot, pcieSlot2);

  // Chipset PCH Heatsink (bottom right)
  const chipsetSink = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.36, 0.07)), steelDarkMat);
  chipsetSink.position.set(0.42, -0.52, 0.055);
  const chipsetAccent = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.035, 0.075)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.45 }))
  );
  chipsetAccent.position.set(0.42, -0.4, 0.058);
  moboGroup.add(chipsetSink, chipsetAccent);

  // CR2032 CMOS Battery
  const cmos = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.068, 0.068, 0.025, 24)), aluminumMat);
  cmos.rotation.x = Math.PI / 2;
  cmos.position.set(0.08, -0.48, 0.035);
  moboGroup.add(cmos);

  // 24-Pin ATX & 8-Pin EPS Power Headers
  const atx24 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.07, 0.34, 0.08)), blackPlasticMat);
  atx24.position.set(0.69, 0.25, 0.055);
  const eps8 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.065, 0.075)), blackPlasticMat);
  eps8.position.set(-0.58, 0.86, 0.055);
  moboGroup.add(atx24, eps8);

  // Rear I/O Shield Tower
  const rearIo = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.65, 0.24)), steelDarkMat);
  rearIo.position.set(-0.73, 0.44, 0.14);
  moboGroup.add(rearIo);

  tagPartRecursive(moboGroup, 'motherboard', clickableMeshes);
  labelAnchors.push(
    attachLabelAnchor(moboGroup, [0.42, 0.96, 0.08], 'motherboard', 'Motherboard', '#10B981', 'motherboard')
  );

  // =========================================================================
  // 3. CPU ('cpu') with Lift-Open Cutaway Lid & Silicon Die
  // =========================================================================
  const cpuGroup = new THREE.Group();
  const cpuBase = new THREE.Vector3(-0.36, 0.71, -0.61);
  cpuGroup.position.copy(cpuBase);
  root.add(cpuGroup);
  explodables.push({
    group: cpuGroup,
    basePos: cpuBase.clone(),
    explodeOffset: new THREE.Vector3(0, 0.12, 0.85),
  });

  // Substrate PCB
  const cpuSubstrate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.32, 0.022)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x0f5132, roughness: 0.45, metalness: 0.2 }))
  );
  cpuGroup.add(cpuSubstrate);

  // Underside Gold Contact Pad Grid (InstancedMesh 36 pads)
  const padGeo = trackGeo(new THREE.BoxGeometry(0.025, 0.025, 0.008));
  const padMesh = new THREE.InstancedMesh(padGeo, goldPinMat, 36);
  let pIdx = 0;
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 6; c++) {
      _tmpVec.set(-0.11 + c * 0.044, -0.11 + r * 0.044, -0.014);
      _tmpMat.makeTranslation(_tmpVec.x, _tmpVec.y, _tmpVec.z);
      padMesh.setMatrixAt(pIdx++, _tmpMat);
    }
  }
  padMesh.instanceMatrix.needsUpdate = true;
  padMesh.computeBoundingSphere();
  cpuGroup.add(padMesh);

  // Exposed Internal Silicon Die (8 Cores + ALU + L1/L2/L3 Cache)
  const cpuCoreGlow = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.cpuDie,
      emissive: 0x38bdf8,
      emissiveMap: textures.cpuDie,
      emissiveIntensity: 0.65,
      roughness: 0.15,
      metalness: 0.6,
    })
  );
  const siliconDie = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.24, 0.016)), cpuCoreGlow);
  siliconDie.position.z = 0.016;
  cpuGroup.add(siliconDie);

  // Removable Nickel-Plated Copper IHS Lid (lifts off in Cutaway or CPU focus!)
  const cpuIhsLid = new THREE.Group();
  cpuIhsLid.position.set(0, 0, 0.032);
  const ihsPlate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.28, 0.28, 0.018)),
    trackMat(
      new THREE.MeshPhysicalMaterial({
        map: textures.cpuIhs,
        roughness: 0.22,
        metalness: 0.9,
        anisotropy: 0.65,
      })
    )
  );
  cpuIhsLid.add(ihsPlate);
  cpuGroup.add(cpuIhsLid);

  tagPartRecursive(cpuGroup, 'cpu', clickableMeshes);
  labelAnchors.push(
    attachLabelAnchor(cpuGroup, [0, 0.2, 0.08], 'cpu', 'CPU (Processor)', '#38BDF8', 'cpu')
  );

  // =========================================================================
  // 4. CPU TOWER COOLER ('cooler')
  // =========================================================================
  const coolerGroup = new THREE.Group();
  const coolerBase = new THREE.Vector3(-0.36, 0.71, -0.22);
  coolerGroup.position.copy(coolerBase);
  root.add(coolerGroup);
  explodables.push({
    group: coolerGroup,
    basePos: coolerBase.clone(),
    explodeOffset: new THREE.Vector3(0, 0.28, 2.05),
  });

  // Copper Coldplate
  const coldplate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.28, 0.06)), copperMat);
  coldplate.position.z = -0.32;
  coolerGroup.add(coldplate);

  // 4 U-shaped Copper Heatpipes (TubeGeometry)
  for (let i = 0; i < 4; i++) {
    const offsetY = -0.09 + i * 0.06;
    const pipeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.18, offsetY, 0.16),
      new THREE.Vector3(-0.14, offsetY, -0.31),
      new THREE.Vector3(0.0, offsetY, -0.32),
      new THREE.Vector3(0.14, offsetY, -0.31),
      new THREE.Vector3(0.18, offsetY, 0.16),
    ]);
    const pipeMesh = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(pipeCurve, 24, 0.016, 10, false)),
      copperMat
    );
    coolerGroup.add(pipeMesh);
  }

  // Stacked Aluminum Fin Array (InstancedMesh 20 fins)
  const finGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.56, 0.008));
  const finInstanced = new THREE.InstancedMesh(finGeo, aluminumMat, 20);
  for (let i = 0; i < 20; i++) {
    _tmpVec.set(0, 0, -0.22 + i * 0.02);
    _tmpMat.makeTranslation(_tmpVec.x, _tmpVec.y, _tmpVec.z);
    finInstanced.setMatrixAt(i, _tmpMat);
  }
  finInstanced.instanceMatrix.needsUpdate = true;
  finInstanced.computeBoundingSphere();
  coolerGroup.add(finInstanced);

  // Top Anodized Cap
  const coolerCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.47, 0.57, 0.018)), steelDarkMat);
  coolerCap.position.z = 0.175;
  coolerGroup.add(coolerCap);

  // Side-mounted 120mm PWM Fan pushing air front-to-back (+X toward -X)
  const coolerFan = createFanAssembly(0.24, 9, blackPlasticMat, fanBladeMat, copperMat, true);
  coolerFan.assembly.rotation.y = Math.PI / 2;
  coolerFan.assembly.position.set(0.28, 0, -0.03);
  coolerGroup.add(coolerFan.assembly);
  fans.push(coolerFan.rotor);

  tagPartRecursive(coolerGroup, 'cooler', clickableMeshes);
  labelAnchors.push(
    attachLabelAnchor(coolerGroup, [0, 0.36, 0.18], 'cooler', 'CPU Cooler', '#0EA5E9', 'cooler')
  );

  // =========================================================================
  // 5. DUAL-CHANNEL DDR5 RAM ('ram')
  // =========================================================================
  const ramGroup = new THREE.Group();
  const ramBase = new THREE.Vector3(0.32, 0.71, -0.49);
  ramGroup.position.copy(ramBase);
  root.add(ramGroup);
  explodables.push({
    group: ramGroup,
    basePos: ramBase.clone(),
    explodeOffset: new THREE.Vector3(0.65, 0.25, 1.15),
  });

  const ramLightBars: THREE.MeshStandardMaterial[] = [];
  for (let s = 0; s < 2; s++) {
    const stick = new THREE.Group();
    stick.position.x = s * 0.095;

    // Gold edge pin strip
    const pins = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.018, 0.54, 0.03)), goldPinMat);
    pins.position.z = -0.11;
    // Aluminum brushed heatspreader
    const spreader = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.032, 0.58, 0.18)),
      steelDarkMat
    );
    spreader.position.z = -0.01;
    // Visible DRAM chips peeking at bottom edge
    const dramBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.024, 0.52, 0.05)),
      blackPlasticMat
    );
    dramBar.position.z = -0.09;
    // Lightbar diffuser showing live memory bus activity
    const barMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.55,
        roughness: 0.25,
      })
    );
    ramLightBars.push(barMat);
    const diffuser = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.026, 0.56, 0.028)), barMat);
    diffuser.position.z = 0.088;

    stick.add(pins, spreader, dramBar, diffuser);
    ramGroup.add(stick);
  }

  tagPartRecursive(ramGroup, 'ram', clickableMeshes);
  labelAnchors.push(
    attachLabelAnchor(ramGroup, [0.06, 0.36, 0.08], 'ram', 'RAM Memory', '#F59E0B', 'ram')
  );

  // =========================================================================
  // 6. GPU ('gpu')
  // =========================================================================
  const gpuGroup = new THREE.Group();
  const gpuBase = new THREE.Vector3(-0.08, -0.02, -0.18);
  gpuGroup.position.copy(gpuBase);
  root.add(gpuGroup);
  explodables.push({
    group: gpuGroup,
    basePos: gpuBase.clone(),
    explodeOffset: new THREE.Vector3(0, -0.12, 2.35),
  });

  // Backplate (top face)
  const gpuBack = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.38, 0.025, 0.52)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.gpuBackplate,
        roughness: 0.35,
        metalness: 0.72,
      })
    )
  );
  gpuBack.position.y = 0.11;
  gpuBack.castShadow = true;
  gpuGroup.add(gpuBack);

  // Internal Heatsink Fin Core & Glowing Parallel Compute Core Strip
  const gpuCoreGlow = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xa855f7,
      emissive: 0xa855f7,
      emissiveIntensity: 0.65,
      roughness: 0.2,
    })
  );
  const gpuFinCore = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.28, 0.14, 0.46)), aluminumMat);
  gpuFinCore.position.y = 0.02;
  const gpuAccentStrip = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.95, 0.025, 0.02)),
    gpuCoreGlow
  );
  gpuAccentStrip.position.set(0.05, 0.06, 0.265);
  gpuGroup.add(gpuFinCore, gpuAccentStrip);

  // Lower Fan Shroud & 3 Axial Fans
  const gpuShroud = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.38, 0.06, 0.52)), steelDarkMat);
  gpuShroud.position.y = -0.075;
  gpuGroup.add(gpuShroud);

  for (const gx of [-0.42, 0.0, 0.42]) {
    const gFan = createFanAssembly(0.17, 7, blackPlasticMat, fanBladeMat, aluminumMat, false);
    gFan.assembly.rotation.x = Math.PI / 2;
    gFan.assembly.position.set(gx, -0.112, 0);
    gpuGroup.add(gFan.assembly);
    fans.push(gFan.rotor);
  }

  // PCIe x16 Gold Connector Edge + Rear I/O Bracket
  const gpuPcie = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.045, 0.022)), goldPinMat);
  gpuPcie.position.set(-0.24, 0.05, -0.27);
  const gpuBracket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.26, 0.54)), aluminumMat);
  gpuBracket.position.set(-0.7, 0.01, -0.01);
  gpuGroup.add(gpuPcie, gpuBracket);

  tagPartRecursive(gpuGroup, 'gpu', clickableMeshes);
  labelAnchors.push(
    attachLabelAnchor(gpuGroup, [0.44, 0.16, 0.28], 'gpu', 'GPU (Graphics)', '#A855F7', 'gpu')
  );

  // =========================================================================
  // 7. NVMe M.2 SSD ('ssd')
  // =========================================================================
  const ssdGroup = new THREE.Group();
  const ssdBase = new THREE.Vector3(-0.32, 0.22, -0.62);
  ssdGroup.position.copy(ssdBase);
  root.add(ssdGroup);
  explodables.push({
    group: ssdGroup,
    basePos: ssdBase.clone(),
    explodeOffset: new THREE.Vector3(-0.65, 0.05, 0.95),
  });

  const ssdPcb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.13, 0.016)), blackPlasticMat);
  const ssdFront = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.42, 0.11)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.ssdLabel,
        roughness: 0.35,
        metalness: 0.25,
      })
    )
  );
  ssdFront.position.z = 0.01;
  const ssdPins = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.11, 0.014)), goldPinMat);
  ssdPins.position.x = -0.245;
  ssdGroup.add(ssdPcb, ssdFront, ssdPins);

  tagPartRecursive(ssdGroup, 'ssd', clickableMeshes);
  labelAnchors.push(
    attachLabelAnchor(ssdGroup, [-0.14, 0.14, 0.05], 'ssd', 'NVMe M.2 SSD', '#14B8A6', 'ssd')
  );

  // =========================================================================
  // 8. HARD DISK DRIVE ('hdd') with Spinning Platter & Moving Actuator Arm
  // =========================================================================
  const hddGroup = new THREE.Group();
  const hddBase = new THREE.Vector3(0.68, -1.08, -0.14);
  hddGroup.position.copy(hddBase);
  root.add(hddGroup);
  explodables.push({
    group: hddGroup,
    basePos: hddBase.clone(),
    explodeOffset: new THREE.Vector3(1.15, -0.1, 0.95),
  });

  // Cast aluminum HDD chassis
  const hddBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.14, 0.56)), steelDarkMat);
  hddBody.castShadow = true;
  hddGroup.add(hddBody);

  // Spinning Magnetic Platter
  const hddPlatter = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.014, 36)),
    trackMat(
      new THREE.MeshPhysicalMaterial({
        map: textures.hddPlatter,
        roughness: 0.12,
        metalness: 0.92,
      })
    )
  );
  hddPlatter.position.set(-0.08, 0.075, 0);
  hddGroup.add(hddPlatter);

  const spindle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.025, 20)), aluminumMat);
  spindle.position.set(-0.08, 0.08, 0);
  hddGroup.add(spindle);

  // Sweeping Voice-Coil Actuator Arm
  const hddArm = new THREE.Group();
  hddArm.position.set(0.22, 0.086, 0.16);
  const armPivot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.025, 16)), copperMat);
  const armBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.008, 0.025)), aluminumMat);
  armBeam.position.set(-0.12, 0, -0.06);
  armBeam.rotation.y = -0.45;
  hddArm.add(armPivot, armBeam);
  hddGroup.add(hddArm);

  // Clear Acrylic Inspection Cover
  const hddWindow = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.72, 0.012, 0.52)),
    trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xe2e8f0,
        transparent: true,
        opacity: 0.22,
        roughness: 0.08,
        depthWrite: false,
      })
    )
  );
  hddWindow.position.y = 0.105;
  hddWindow.renderOrder = 15;
  hddGroup.add(hddWindow);

  tagPartRecursive(hddGroup, 'hdd', clickableMeshes);
  labelAnchors.push(
    attachLabelAnchor(hddGroup, [0, 0.2, 0.18], 'hdd', 'Hard Drive (HDD)', '#FB7185', 'hdd')
  );

  // =========================================================================
  // 9. POWER SUPPLY UNIT ('psu')
  // =========================================================================
  const psuGroup = new THREE.Group();
  const psuBase = new THREE.Vector3(-0.56, -1.16, -0.14);
  psuGroup.position.copy(psuBase);
  root.add(psuGroup);
  explodables.push({
    group: psuGroup,
    basePos: psuBase.clone(),
    explodeOffset: new THREE.Vector3(-0.85, -0.35, 0.95),
  });

  const psuBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.52, 0.72)), chassisMat);
  psuBox.castShadow = true;
  psuGroup.add(psuBox);

  // Rating spec plate on front-facing side
  const psuLabel = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.76, 0.38)),
    trackMat(new THREE.MeshStandardMaterial({ map: textures.psuPlate, roughness: 0.4 }))
  );
  psuLabel.position.set(0, 0, 0.362);
  psuGroup.add(psuLabel);

  // Top PSU intake fan
  const psuFan = createFanAssembly(0.22, 7, steelDarkMat, fanBladeMat, aluminumMat, false);
  psuFan.assembly.rotation.x = Math.PI / 2;
  psuFan.assembly.position.set(0, 0.265, 0);
  psuGroup.add(psuFan.assembly);
  fans.push(psuFan.rotor);

  // Rear AC Inlet + Orange Rocker Switch
  const acSocket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.14, 0.18)), blackPlasticMat);
  acSocket.position.set(-0.48, -0.05, 0.1);
  const rockerSwitch = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.03, 0.08, 0.06)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xf97316, emissiveIntensity: 0.4 }))
  );
  rockerSwitch.position.set(-0.48, -0.05, -0.1);
  psuGroup.add(acSocket, rockerSwitch);

  tagPartRecursive(psuGroup, 'psu', clickableMeshes);
  labelAnchors.push(
    attachLabelAnchor(psuGroup, [-0.1, 0.32, 0.3], 'psu', 'Power Supply (PSU)', '#F97316', 'psu')
  );

  // =========================================================================
  // 10. ANIMATED DATA BUS, POWER RAILS & THERMAL AIRFLOW TRACKS
  // =========================================================================
  const flowTracks: AnimatedFlowTrack[] = [];
  const flowGroup = new THREE.Group();
  root.add(flowGroup);

  const addFlowTrack = (
    points: THREE.Vector3[],
    flowType: Exclude<FlowMode, 'all'>,
    color: number,
    speed: number,
    packetCount: number,
    radius = 0.013
  ) => {
    const curve = new THREE.CatmullRomCurve3(points);
    const tubeGeo = trackGeo(new THREE.TubeGeometry(curve, 36, radius, 8, false));
    const tubeMat = trackMat(
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.32,
      })
    );
    const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
    tubeMesh.userData.noRaycast = true;
    flowGroup.add(tubeMesh);

    flowTracks.push({ curve, tubeMesh, flowType, speed, packetCount, color });
  };

  // CPU <-> RAM Dual-Channel Fetch/Decode/Execute Loop
  addFlowTrack(
    [
      new THREE.Vector3(-0.36, 0.72, -0.56),
      new THREE.Vector3(-0.02, 0.88, -0.49),
      new THREE.Vector3(0.32, 0.72, -0.49),
    ],
    'cpu',
    0x38bdf8,
    0.55,
    5
  );
  addFlowTrack(
    [
      new THREE.Vector3(0.32, 0.62, -0.49),
      new THREE.Vector3(-0.02, 0.56, -0.49),
      new THREE.Vector3(-0.36, 0.66, -0.56),
    ],
    'cpu',
    0xf59e0b,
    0.55,
    5
  );

  // GPU Pipeline: CPU -> PCIe x16 -> GPU -> DisplayPort -> Monitor
  addFlowTrack(
    [
      new THREE.Vector3(-0.36, 0.66, -0.56),
      new THREE.Vector3(-0.36, 0.25, -0.56),
      new THREE.Vector3(-0.32, 0.02, -0.35),
      new THREE.Vector3(-0.08, 0.0, -0.18),
    ],
    'gpu',
    0xa855f7,
    0.48,
    6
  );
  addFlowTrack(
    [
      new THREE.Vector3(-0.78, -0.02, -0.18),
      new THREE.Vector3(-1.35, -0.25, -0.25),
      new THREE.Vector3(-1.2, -1.52, -0.78),
      new THREE.Vector3(1.5, -1.52, -0.75),
      new THREE.Vector3(2.85, -0.45, -0.35),
    ],
    'gpu',
    0xc084fc,
    0.34,
    8,
    0.016
  );

  // Input Peripherals (Keyboard/Mouse) -> Motherboard Rear I/O USB
  addFlowTrack(
    [
      new THREE.Vector3(2.95, -1.55, 0.5),
      new THREE.Vector3(1.4, -1.55, -0.82),
      new THREE.Vector3(-1.05, 0.45, -0.82),
      new THREE.Vector3(-0.92, 0.62, -0.55),
    ],
    'gpu',
    0x6366f1,
    0.4,
    5,
    0.012
  );

  // Storage I/O: NVMe SSD -> CPU & HDD -> Chipset -> RAM
  addFlowTrack(
    [
      new THREE.Vector3(-0.32, 0.22, -0.58),
      new THREE.Vector3(-0.34, 0.48, -0.57),
      new THREE.Vector3(-0.36, 0.68, -0.57),
    ],
    'storage',
    0x14b8a6,
    0.65,
    4
  );
  addFlowTrack(
    [
      new THREE.Vector3(0.45, -1.04, -0.2),
      new THREE.Vector3(0.25, -0.55, -0.56),
      new THREE.Vector3(0.2, -0.18, -0.58),
      new THREE.Vector3(0.32, 0.48, -0.52),
    ],
    'storage',
    0xfb7185,
    0.38,
    5
  );

  // Power Rails: PSU -> 24-pin ATX + CPU 8-pin + GPU 12VHPWR
  addFlowTrack(
    [
      new THREE.Vector3(-0.1, -1.05, -0.14),
      new THREE.Vector3(0.56, -0.55, -0.35),
      new THREE.Vector3(0.48, 0.58, -0.58),
    ],
    'power',
    0xf97316,
    0.42,
    6,
    0.016
  );
  addFlowTrack(
    [
      new THREE.Vector3(-0.42, -0.95, -0.05),
      new THREE.Vector3(0.25, -0.45, 0.05),
      new THREE.Vector3(0.18, -0.02, 0.05),
    ],
    'power',
    0xfb923c,
    0.5,
    4,
    0.014
  );

  // Thermal Airflow Path: Front Intake Fans -> CPU Cooler -> Rear Exhaust Fan
  addFlowTrack(
    [
      new THREE.Vector3(1.42, 0.65, -0.12),
      new THREE.Vector3(0.55, 0.72, -0.12),
      new THREE.Vector3(-0.36, 0.74, -0.12),
      new THREE.Vector3(-1.32, 0.85, -0.15),
    ],
    'power',
    0x0ea5e9,
    0.35,
    6,
    0.011
  );

  // Build InstancedMesh for glowing packets across all tracks
  const totalPackets = flowTracks.reduce((sum, t) => sum + t.packetCount, 0);
  const packetGeo = trackGeo(new THREE.CapsuleGeometry(0.024, 0.055, 6, 10));
  const packetMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
    })
  );
  const packetInstanced = new THREE.InstancedMesh(packetGeo, packetMat, totalPackets);
  packetInstanced.frustumCulled = false;
  packetInstanced.userData.noRaycast = true;
  flowGroup.add(packetInstanced);

  const packetColor = new THREE.Color();
  let packetOffset = 0;
  for (const track of flowTracks) {
    packetColor.setHex(track.color);
    for (let i = 0; i < track.packetCount; i++) {
      packetInstanced.setColorAt(packetOffset++, packetColor);
    }
  }
  if (packetInstanced.instanceColor) packetInstanced.instanceColor.needsUpdate = true;

  // =========================================================================
  // HIGHLIGHT & ANIMATION LOOP
  // =========================================================================
  let currentExplode = 0;
  let currentLidLift = 0;
  let simTime = 0;

  const setHighlight = (hoveredPart: PartId | null, selectedPart: PartId) => {
    const activeSet = new Set<PartId>();
    if (hoveredPart && hoveredPart !== 'system') activeSet.add(hoveredPart);
    if (selectedPart !== 'system') activeSet.add(selectedPart);

    // Subtle scale lift or emissive feedback on selected/hovered component groups
    (Object.keys(partGroups) as PartId[]).forEach((pid) => {
      if (pid === 'system') return;
      const g = partGroups[pid];
      const isFocused = pid === selectedPart;
      const isHovered = pid === hoveredPart;
      g.userData.targetScale = isFocused ? 1.03 : isHovered ? 1.018 : 1.0;
    });
  };

  const partGroups: Record<PartId, THREE.Group> = {
    system: root,
    motherboard: moboGroup,
    cpu: cpuGroup,
    cooler: coolerGroup,
    ram: ramGroup,
    gpu: gpuGroup,
    ssd: ssdGroup,
    hdd: hddGroup,
    psu: psuGroup,
    peripherals: peripheralsGroup,
  };

  const update = (_elapsed: number, delta: number, state: RigAnimationState) => {
    const dt = Math.min(delta, 0.08);
    const speedFactor = state.paused || state.reducedMotion ? 0 : 1;
    simTime += dt * speedFactor;

    // Smooth exponential damping for Exploded View
    const targetExplode = state.explode;
    currentExplode = THREE.MathUtils.damp(currentExplode, targetExplode, 6.5, dt);

    for (const item of explodables) {
      _tmpVec.copy(item.basePos).addScaledVector(item.explodeOffset, currentExplode);
      item.group.position.copy(_tmpVec);
    }

    // Tempered glass visibility & smooth slide away when exploded or hidden
    const targetGlassZ = state.showGlass ? 0.67 + currentExplode * 2.8 : 0.67 + 2.5;
    glassPanel.position.z = THREE.MathUtils.damp(glassPanel.position.z, targetGlassZ, 7, dt);
    glassPanel.visible = state.showGlass || glassPanel.position.z < 2.2;
    glassMat.opacity = THREE.MathUtils.damp(
      glassMat.opacity,
      state.showGlass ? (isSoftwareGl ? 0.2 : 0.34) : 0,
      9,
      dt
    );

    // Smooth scale highlight feedback
    (Object.keys(partGroups) as PartId[]).forEach((pid) => {
      if (pid === 'system' || pid === 'peripherals') return;
      const g = partGroups[pid];
      const ts = g.userData.targetScale ?? 1;
      const s = THREE.MathUtils.damp(g.scale.x, ts, 9, dt);
      g.scale.setScalar(s);
    });

    // CPU IHS Cutaway Lid lift
    const lidTarget = state.cpuCutaway ? 0.24 : 0.032;
    currentLidLift = THREE.MathUtils.damp(currentLidLift, lidTarget, 7, dt);
    cpuIhsLid.position.z = currentLidLift;
    cpuIhsLid.position.y = (currentLidLift - 0.032) * 0.6;

    // Spin Cooling Fans + HDD Platter + Sweep Actuator Arm
    if (speedFactor > 0) {
      for (const rotor of fans) {
        rotor.rotation.z -= dt * 9.5;
      }
      hddPlatter.rotation.y += dt * 11.0;
      hddArm.rotation.y = Math.sin(simTime * 5.2) * 0.24 + Math.sin(simTime * 11.7) * 0.07;
    }

    // Subtle pulsing on silicon die, RAM bus lightbars, and GPU core strip
    const pulse = 0.55 + 0.35 * Math.sin(simTime * 4.0);
    cpuCoreGlow.emissiveIntensity =
      state.flowMode === 'cpu' || state.flowMode === 'all' ? 0.45 + pulse * 0.55 : 0.25;
    gpuCoreGlow.emissiveIntensity =
      state.flowMode === 'gpu' || state.flowMode === 'all' ? 0.45 + pulse * 0.55 : 0.25;
    for (const barMat of ramLightBars) {
      barMat.emissiveIntensity =
        state.flowMode === 'cpu' || state.flowMode === 'all' ? 0.4 + pulse * 0.6 : 0.2;
    }

    // Animate Data & Power Flow Pulses along CatmullRomCurve3 tracks
    // Fade tracks smoothly during deep exploded separation so pathways stay clean
    const flowVisFactor = Math.max(0, 1 - currentExplode * 1.45);
    let idx = 0;

    for (const track of flowTracks) {
      const isModeActive = state.flowMode === 'all' || state.flowMode === track.flowType;
      const trackVisible = isModeActive && flowVisFactor > 0.05;
      track.tubeMesh.visible = trackVisible;
      (track.tubeMesh.material as THREE.MeshBasicMaterial).opacity = 0.28 * flowVisFactor;

      for (let i = 0; i < track.packetCount; i++) {
        if (!trackVisible || state.reducedMotion) {
          _tmpMat.makeScale(0, 0, 0);
          packetInstanced.setMatrixAt(idx++, _tmpMat);
          continue;
        }
        const t = (simTime * track.speed + i / track.packetCount) % 1;
        track.curve.getPointAt(t, _tmpVec);
        track.curve.getTangentAt(t, _packetTangent);
        _tmpQuat.setFromUnitVectors(_packetAxis, _packetTangent);
        const s = flowVisFactor;
        _tmpScale.set(s, s, s);
        _tmpMat.compose(_tmpVec, _tmpQuat, _tmpScale);
        packetInstanced.setMatrixAt(idx++, _tmpMat);
      }
    }
    packetInstanced.instanceMatrix.needsUpdate = true;
  };

  const dispose = () => {
    disposables.geometries.forEach((g) => g.dispose());
    disposables.materials.forEach((m) => m.dispose());
  };

  return {
    root,
    partGroups,
    glassPanel,
    cpuIhsLid,
    hddPlatter,
    hddArm,
    fans,
    ramLightBars,
    cpuCoreGlow,
    gpuCoreGlow,
    clickableMeshes,
    labelAnchors,
    update,
    setHighlight,
    dispose,
  };
}
