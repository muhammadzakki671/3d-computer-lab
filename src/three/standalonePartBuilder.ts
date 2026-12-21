import * as THREE from 'three';
import { PartId } from '../data/computerParts';
import { ProceduralTextureSet } from './proceduralTextures';
import { attachLabelAnchor, DiagramLabelAnchor } from './labelProjector';

export interface StandalonePartRig {
  root: THREE.Group;
  labelAnchors: DiagramLabelAnchor[];
  update: (elapsed: number, delta: number, explode: number, paused: boolean) => void;
  dispose: () => void;
}

interface SubExplodable {
  obj: THREE.Object3D;
  basePos: THREE.Vector3;
  explodeOffset: THREE.Vector3;
}

const _tmpVec = new THREE.Vector3();
const _tmpMat = new THREE.Matrix4();
const _tmpQuat = new THREE.Quaternion();
const _tmpScale = new THREE.Vector3();

function createSoloFan(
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
    const frameThick = 0.08;
    const barThick = 0.05;
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(outer, barThick, frameThick), frameMat);
    topBar.position.y = outer / 2 - barThick / 2;
    const botBar = topBar.clone();
    botBar.position.y = -outer / 2 + barThick / 2;
    const leftBar = new THREE.Mesh(new THREE.BoxGeometry(barThick, outer, frameThick), frameMat);
    leftBar.position.x = -outer / 2 + barThick / 2;
    const rightBar = leftBar.clone();
    rightBar.position.x = outer / 2 - barThick / 2;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.03, 0.025, 10, 32), frameMat);
    assembly.add(topBar, botBar, leftBar, rightBar, ring);
  }

  const rotor = new THREE.Group();
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.28, radius * 0.28, 0.06, 22),
    hubMat
  );
  hub.rotation.x = Math.PI / 2;
  rotor.add(hub);

  const bladeGeo = new THREE.BoxGeometry(radius * 0.22, radius * 0.68, 0.012);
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

export function buildStandalonePart(
  partId: PartId,
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): StandalonePartRig {
  const root = new THREE.Group();
  const labelAnchors: DiagramLabelAnchor[] = [];
  const explodables: SubExplodable[] = [];
  const rotors: { obj: THREE.Object3D; axis: 'x' | 'y' | 'z'; speed: number }[] = [];
  const pulses: THREE.MeshStandardMaterial[] = [];
  let hddArm: THREE.Group | null = null;

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const tGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const tMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const addSub = (obj: THREE.Object3D, explodeOffset: THREE.Vector3) => {
    root.add(obj);
    explodables.push({
      obj,
      basePos: obj.position.clone(),
      explodeOffset,
    });
  };

  // Shared PBR Materials
  const steelDark = tMat(new THREE.MeshStandardMaterial({ color: 0x1a2230, roughness: 0.4, metalness: 0.85 }));
  const chassisMat = tMat(new THREE.MeshStandardMaterial({ color: 0x141a24, roughness: 0.55, metalness: 0.6 }));
  const aluminum = tMat(
    new THREE.MeshPhysicalMaterial({ color: 0xcbd5e1, roughness: 0.2, metalness: 0.92, anisotropy: 0.75 })
  );
  const copper = tMat(
    new THREE.MeshPhysicalMaterial({ color: 0xd97745, roughness: 0.18, metalness: 0.95, anisotropy: 0.6 })
  );
  const gold = tMat(new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.22, metalness: 0.95 }));
  const plastic = tMat(new THREE.MeshStandardMaterial({ color: 0x0f141d, roughness: 0.72, metalness: 0.08 }));
  const siliconMat = tMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.18, metalness: 0.75 }));
  const bladeMat = tMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.2 }));
  const greenPcb = tMat(new THREE.MeshStandardMaterial({ color: 0x0f5132, roughness: 0.48, metalness: 0.18 }));

  if (partId === 'motherboard' || partId === 'system') {
    const pcbMat = tMat(new THREE.MeshStandardMaterial({ map: textures.motherboard, roughness: 0.48, metalness: 0.18 }));
    const pcbEdge = tMat(new THREE.MeshStandardMaterial({ color: 0x11201a, roughness: 0.65, metalness: 0.1 }));
    const pcb = new THREE.Mesh(
      tGeo(new THREE.BoxGeometry(2.1, 2.5, 0.06)),
      [pcbEdge, pcbEdge, pcbEdge, pcbEdge, pcbMat, pcbEdge]
    );
    pcb.castShadow = true;
    root.add(pcb);

    // Socket & retention
    const socket = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.56, 0.56, 0.05)), steelDark);
    socket.position.set(-0.18, 0.48, 0.05);
    addSub(socket, new THREE.Vector3(0, 0, 0.35));

    // VRM Heatsinks
    const vrmLeft = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.24, 0.92, 0.18)), aluminum);
    vrmLeft.position.set(-0.8, 0.52, 0.11);
    addSub(vrmLeft, new THREE.Vector3(-0.35, 0, 0.55));

    const vrmTop = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.86, 0.22, 0.16)), aluminum);
    vrmTop.position.set(-0.18, 1.02, 0.11);
    addSub(vrmTop, new THREE.Vector3(0, 0.35, 0.55));

    // DIMM Slots
    const dimmGroup = new THREE.Group();
    dimmGroup.position.set(0.55, 0.52, 0.06);
    for (let i = 0; i < 4; i++) {
      const slot = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.04, 0.78, 0.07)), i % 2 === 0 ? steelDark : plastic);
      slot.position.x = -0.12 + i * 0.08;
      dimmGroup.add(slot);
    }
    addSub(dimmGroup, new THREE.Vector3(0.25, 0, 0.4));

    // PCIe x16 Steel Slot & M.2 Heatsink
    const pcie = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.95, 0.08, 0.08)), aluminum);
    pcie.position.set(-0.18, -0.4, 0.07);
    addSub(pcie, new THREE.Vector3(0, 0, 0.42));

    const m2Shield = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.62, 0.16, 0.04)), steelDark);
    m2Shield.position.set(-0.22, -0.14, 0.06);
    addSub(m2Shield, new THREE.Vector3(0, 0, 0.65));

    // Chipset Heatsink + CMOS Battery
    const chipsetMat = tMat(new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.45 }));
    pulses.push(chipsetMat);
    const pchGroup = new THREE.Group();
    pchGroup.position.set(0.56, -0.68, 0.08);
    const pchSink = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.52, 0.48, 0.1)), steelDark);
    const pchBar = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.44, 0.04, 0.11)), chipsetMat);
    pchBar.position.y = 0.12;
    pchGroup.add(pchSink, pchBar);
    addSub(pchGroup, new THREE.Vector3(0.25, -0.2, 0.6));

    const cmos = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.095, 0.095, 0.03, 24)), aluminum);
    cmos.rotation.x = Math.PI / 2;
    cmos.position.set(0.08, -0.65, 0.05);
    addSub(cmos, new THREE.Vector3(0, 0, 0.78));

    // Rear I/O Tower
    const rearIo = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.18, 0.85, 0.3)), steelDark);
    rearIo.position.set(-0.96, 0.56, 0.18);
    addSub(rearIo, new THREE.Vector3(-0.45, 0, 0.3));

    labelAnchors.push(
      attachLabelAnchor(pcb, [0.7, -1.1, 0.05], 'pcb', '8-Layer ATX PCB', '#10B981'),
      attachLabelAnchor(socket, [0, 0, 0.06], 'socket', 'CPU Socket', '#38BDF8'),
      attachLabelAnchor(vrmLeft, [0, 0.25, 0.12], 'vrm-l', 'VRM Heatsink', '#cbd5e1'),
      attachLabelAnchor(vrmTop, [0, 0.08, 0.1], 'vrm-t', 'Top VRM Sink', '#cbd5e1'),
      attachLabelAnchor(dimmGroup, [0, 0.32, 0.06], 'dimm', 'DDR5 DIMM Slots', '#F59E0B'),
      attachLabelAnchor(pcie, [-0.1, 0, 0.06], 'pcie', 'PCIe x16 Slot', '#A855F7'),
      attachLabelAnchor(m2Shield, [0.15, 0, 0.05], 'm2', 'M.2 NVMe Shield', '#14B8A6'),
      attachLabelAnchor(pchGroup, [0, -0.05, 0.08], 'pch', 'Chipset (PCH)', '#10B981'),
      attachLabelAnchor(cmos, [0, 0, 0.05], 'cmos', 'CMOS Battery', '#94a3b8'),
      attachLabelAnchor(rearIo, [0, 0.38, 0.1], 'rear-io', 'Rear I/O Ports', '#6366F1')
    );

    root.rotation.x = -0.18;
  } else if (partId === 'cpu') {
    // Bottom gold contact pad matrix
    const padGroup = new THREE.Group();
    padGroup.position.set(0, -0.18, 0);
    const padGeo = tGeo(new THREE.BoxGeometry(0.09, 0.02, 0.09));
    const padInst = new THREE.InstancedMesh(padGeo, gold, 64);
    let idx = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        _tmpVec.set(-0.56 + c * 0.16, 0, -0.56 + r * 0.16);
        _tmpMat.makeTranslation(_tmpVec.x, _tmpVec.y, _tmpVec.z);
        padInst.setMatrixAt(idx++, _tmpMat);
      }
    }
    padInst.instanceMatrix.needsUpdate = true;
    padInst.computeBoundingSphere();
    padGroup.add(padInst);
    addSub(padGroup, new THREE.Vector3(0, -0.55, 0));

    // Substrate PCB
    const substrate = new THREE.Mesh(tGeo(new THREE.BoxGeometry(1.5, 0.12, 1.5)), greenPcb);
    substrate.position.set(0, -0.05, 0);
    addSub(substrate, new THREE.Vector3(0, -0.15, 0));

    // Exposed Silicon Die (Cores, ALU, L1/L2/L3 Cache)
    const dieMat = tMat(
      new THREE.MeshStandardMaterial({
        map: textures.cpuDie,
        emissive: 0x38bdf8,
        emissiveMap: textures.cpuDie,
        emissiveIntensity: 0.75,
        roughness: 0.15,
        metalness: 0.65,
      })
    );
    pulses.push(dieMat);
    const dieMesh = new THREE.Mesh(tGeo(new THREE.BoxGeometry(1.05, 0.09, 1.05)), dieMat);
    dieMesh.position.set(0, 0.06, 0);
    addSub(dieMesh, new THREE.Vector3(0, 0.25, 0));

    // Nickel-plated Copper IHS Lid
    const ihsMat = tMat(
      new THREE.MeshPhysicalMaterial({
        map: textures.cpuIhs,
        roughness: 0.22,
        metalness: 0.9,
        anisotropy: 0.65,
      })
    );
    const ihs = new THREE.Mesh(tGeo(new THREE.BoxGeometry(1.26, 0.11, 1.26)), ihsMat);
    ihs.position.set(0, 0.18, 0);
    addSub(ihs, new THREE.Vector3(0, 0.95, 0));

    labelAnchors.push(
      attachLabelAnchor(ihs, [0.35, 0.08, 0.35], 'ihs', 'Nickel-Plated IHS', '#cbd5e1'),
      attachLabelAnchor(dieMesh, [0, 0.08, 0.38], 'die', 'Silicon Die & Cores', '#38BDF8'),
      attachLabelAnchor(substrate, [-0.62, 0.05, 0.52], 'sub', 'Substrate PCB', '#10B981'),
      attachLabelAnchor(padGroup, [0.55, -0.02, 0.45], 'pads', 'Gold Contact Pads', '#eab308')
    );
  } else if (partId === 'cooler') {
    // Copper Coldplate + 4 U-shaped heatpipes
    const baseGroup = new THREE.Group();
    const coldplate = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.9, 0.18, 0.9)), copper);
    coldplate.position.set(0, -0.95, 0);
    baseGroup.add(coldplate);

    for (let i = 0; i < 4; i++) {
      const zOff = -0.3 + i * 0.2;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.48, 0.9, zOff),
        new THREE.Vector3(-0.36, -0.9, zOff),
        new THREE.Vector3(0, -0.95, zOff),
        new THREE.Vector3(0.36, -0.9, zOff),
        new THREE.Vector3(0.48, 0.9, zOff),
      ]);
      const pipe = new THREE.Mesh(tGeo(new THREE.TubeGeometry(curve, 28, 0.045, 10, false)), copper);
      baseGroup.add(pipe);
    }
    addSub(baseGroup, new THREE.Vector3(0, -0.45, 0));

    // 20 Aluminum Fins
    const finGeo = tGeo(new THREE.BoxGeometry(1.35, 0.025, 1.15));
    const finInst = new THREE.InstancedMesh(finGeo, aluminum, 20);
    for (let i = 0; i < 20; i++) {
      _tmpVec.set(0, -0.58 + i * 0.072, 0);
      _tmpMat.makeTranslation(_tmpVec.x, _tmpVec.y, _tmpVec.z);
      finInst.setMatrixAt(i, _tmpMat);
    }
    finInst.instanceMatrix.needsUpdate = true;
    finInst.computeBoundingSphere();
    addSub(finInst, new THREE.Vector3(0, 0.05, 0));

    // Top Cap
    const cap = new THREE.Mesh(tGeo(new THREE.BoxGeometry(1.38, 0.06, 1.18)), steelDark);
    cap.position.set(0, 0.92, 0);
    addSub(cap, new THREE.Vector3(0, 0.55, 0));

    // Side PWM Fan
    const fan = createSoloFan(0.56, 9, plastic, bladeMat, copper, true);
    fan.assembly.rotation.y = Math.PI / 2;
    fan.assembly.position.set(0.76, 0.12, 0);
    addSub(fan.assembly, new THREE.Vector3(0.7, 0, 0));
    rotors.push({ obj: fan.rotor, axis: 'z', speed: -10 });

    labelAnchors.push(
      attachLabelAnchor(coldplate, [0, -0.05, 0.46], 'coldplate', 'Copper Coldplate', '#d97745'),
      attachLabelAnchor(baseGroup, [-0.42, 0.12, 0.32], 'pipes', 'Copper Heatpipes', '#d97745'),
      attachLabelAnchor(finInst, [-0.55, 0.25, 0.48], 'fins', 'Aluminum Fin Stack', '#cbd5e1'),
      attachLabelAnchor(cap, [0, 0.06, 0.45], 'cap', 'Top Anodized Cap', '#94a3b8'),
      attachLabelAnchor(fan.assembly, [0, 0.55, 0.08], 'fan', 'PWM Cooling Fan', '#0EA5E9')
    );
  } else if (partId === 'ram') {
    const barMat = tMat(
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.7 })
    );
    pulses.push(barMat);

    for (let s = 0; s < 2; s++) {
      const zShift = s === 0 ? -0.35 : 0.35;
      // PCB + Gold edge pins
      const pcb = new THREE.Mesh(tGeo(new THREE.BoxGeometry(2.3, 0.58, 0.035)), greenPcb);
      pcb.position.set(0, -0.05, zShift);
      const pins = new THREE.Mesh(tGeo(new THREE.BoxGeometry(2.26, 0.08, 0.038)), gold);
      pins.position.set(0, -0.36, zShift);
      const pcbGrp = new THREE.Group();
      pcbGrp.add(pcb, pins);

      // 8 DRAM IC chips visible inside
      for (let c = 0; c < 8; c++) {
        const chip = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.19, 0.28, 0.065)), siliconMat);
        chip.position.set(-0.88 + c * 0.25, -0.06, zShift);
        pcbGrp.add(chip);
      }
      addSub(pcbGrp, new THREE.Vector3(0, -0.1, zShift * 0.5));

      // Front & Back Aluminum Heatspreaders
      const hsFront = new THREE.Mesh(tGeo(new THREE.BoxGeometry(2.36, 0.62, 0.035)), steelDark);
      hsFront.position.set(0, 0.04, zShift + 0.065);
      addSub(hsFront, new THREE.Vector3(0, 0.1, zShift * 0.5 + 0.42));

      const hsBack = new THREE.Mesh(tGeo(new THREE.BoxGeometry(2.36, 0.62, 0.035)), steelDark);
      hsBack.position.set(0, 0.04, zShift - 0.065);
      addSub(hsBack, new THREE.Vector3(0, 0.1, zShift * 0.5 - 0.42));

      // Top Lightbar
      const bar = new THREE.Mesh(tGeo(new THREE.BoxGeometry(2.34, 0.08, 0.09)), barMat);
      bar.position.set(0, 0.39, zShift);
      addSub(bar, new THREE.Vector3(0, 0.55, zShift * 0.5));

      if (s === 1) {
        labelAnchors.push(
          attachLabelAnchor(bar, [-0.45, 0.06, 0.06], 'lightbar', 'Lightbar Diffuser', '#F59E0B'),
          attachLabelAnchor(hsFront, [0.55, 0.1, 0.04], 'heatsink', 'Heatspreader', '#94a3b8'),
          attachLabelAnchor(pcbGrp, [-0.35, -0.04, 0.06], 'dram', 'DRAM IC Chips', '#38BDF8'),
          attachLabelAnchor(pins, [0.25, -0.03, 0.05], 'edge', '288-Pin Gold Edge', '#eab308')
        );
      }
    }
  } else if (partId === 'gpu') {
    // Top Backplate
    const backMat = tMat(new THREE.MeshStandardMaterial({ map: textures.gpuBackplate, roughness: 0.35, metalness: 0.72 }));
    const backplate = new THREE.Mesh(tGeo(new THREE.BoxGeometry(2.75, 0.04, 1.05)), backMat);
    backplate.position.set(0, 0.36, 0);
    addSub(backplate, new THREE.Vector3(0, 0.85, 0));

    // GPU PCB with Central Silicon Die & 8 GDDR6X VRAM Chips!
    const pcbGrp = new THREE.Group();
    pcbGrp.position.set(0, 0.2, 0);
    const gpuPcb = new THREE.Mesh(tGeo(new THREE.BoxGeometry(2.45, 0.04, 0.94)), greenPcb);
    const pcieEdge = new THREE.Mesh(tGeo(new THREE.BoxGeometry(1.1, 0.11, 0.03)), gold);
    pcieEdge.position.set(-0.4, -0.05, -0.49);
    const gpuCoreMat = tMat(
      new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0xa855f7, emissiveIntensity: 0.75, metalness: 0.8, roughness: 0.15 })
    );
    pulses.push(gpuCoreMat);
    const gpuDie = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.42, 0.045, 0.42)), gpuCoreMat);
    gpuDie.position.set(-0.15, -0.03, 0);
    pcbGrp.add(gpuPcb, pcieEdge, gpuDie);

    // 8 VRAM packages ringing the GPU die
    const vramPositions = [
      [-0.52, -0.15],
      [-0.52, 0.15],
      [0.22, -0.15],
      [0.22, 0.15],
      [-0.28, -0.34],
      [0.0, -0.34],
      [-0.28, 0.34],
      [0.0, 0.34],
    ];
    for (const [vx, vz] of vramPositions) {
      const vram = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.16, 0.035, 0.14)), siliconMat);
      vram.position.set(vx, -0.03, vz);
      pcbGrp.add(vram);
    }
    addSub(pcbGrp, new THREE.Vector3(0, 0.3, 0));

    // Aluminum Fin Stack + Copper Heatpipes
    const finStack = new THREE.Mesh(tGeo(new THREE.BoxGeometry(2.6, 0.22, 0.94)), aluminum);
    finStack.position.set(0, -0.04, 0);
    addSub(finStack, new THREE.Vector3(0, -0.25, 0));

    // Triple-Fan Shroud
    const shroudGrp = new THREE.Group();
    shroudGrp.position.set(0, -0.24, 0);
    const shroud = new THREE.Mesh(tGeo(new THREE.BoxGeometry(2.75, 0.11, 1.05)), steelDark);
    const bracket = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.05, 0.56, 1.08)), aluminum);
    bracket.position.set(-1.39, 0.22, 0);
    shroudGrp.add(shroud, bracket);

    for (const gx of [-0.82, 0, 0.82]) {
      const gFan = createSoloFan(0.35, 7, plastic, bladeMat, aluminum, false);
      gFan.assembly.rotation.x = Math.PI / 2;
      gFan.assembly.position.set(gx, -0.07, 0);
      shroudGrp.add(gFan.assembly);
      rotors.push({ obj: gFan.rotor, axis: 'z', speed: -11 });
    }
    addSub(shroudGrp, new THREE.Vector3(0, -0.82, 0));

    labelAnchors.push(
      attachLabelAnchor(backplate, [0.55, 0.06, 0.35], 'backplate', 'GPU Backplate', '#cbd5e1'),
      attachLabelAnchor(gpuDie, [0, 0.04, 0.18], 'gpu-die', 'GPU Core Die', '#A855F7'),
      attachLabelAnchor(pcbGrp, [0.26, 0.02, 0.34], 'vram', 'GDDR6X VRAM Chips', '#38BDF8'),
      attachLabelAnchor(pcieEdge, [0, -0.04, -0.03], 'gpu-pcie', 'PCIe x16 Edge', '#eab308'),
      attachLabelAnchor(finStack, [0.78, 0.02, 0.48], 'gpu-fins', 'Aluminum Fin Stack', '#94a3b8'),
      attachLabelAnchor(shroudGrp, [0.42, -0.08, 0.5], 'gpu-fans', 'Triple Axial Fans', '#0EA5E9'),
      attachLabelAnchor(bracket, [-0.04, 0.18, 0.32], 'gpu-io', 'DP / HDMI Bracket', '#6366F1')
    );
  } else if (partId === 'ssd') {
    // M.2 2280 PCB + Gold M-Key Pins
    const pcbGrp = new THREE.Group();
    const pcb = new THREE.Mesh(tGeo(new THREE.BoxGeometry(2.4, 0.05, 0.72)), plastic);
    const mKey = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.18, 0.045, 0.62)), gold);
    mKey.position.x = -1.26;
    pcbGrp.add(pcb, mKey);
    addSub(pcbGrp, new THREE.Vector3(0, -0.25, 0));

    // Controller IC, DRAM Cache, and Two 3D NAND Flash Chips
    const chipsGrp = new THREE.Group();
    chipsGrp.position.set(0, 0.05, 0);
    const ctrlMat = tMat(
      new THREE.MeshStandardMaterial({ color: 0x14b8a6, emissive: 0x14b8a6, emissiveIntensity: 0.55, metalness: 0.6, roughness: 0.2 })
    );
    pulses.push(ctrlMat);
    const controller = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.38, 0.06, 0.38)), ctrlMat);
    controller.position.x = -0.82;
    const dram = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.28, 0.055, 0.34)), siliconMat);
    dram.position.x = -0.34;
    const nand1 = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.54, 0.06, 0.52)), siliconMat);
    nand1.position.x = 0.22;
    const nand2 = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.54, 0.06, 0.52)), siliconMat);
    nand2.position.x = 0.84;
    chipsGrp.add(controller, dram, nand1, nand2);
    addSub(chipsGrp, new THREE.Vector3(0, 0.12, 0));

    // Top Graphene / Aluminum Label Heatsink
    const labelMat = tMat(new THREE.MeshStandardMaterial({ map: textures.ssdLabel, roughness: 0.32, metalness: 0.35 }));
    const labelPlate = new THREE.Mesh(tGeo(new THREE.BoxGeometry(2.15, 0.04, 0.66)), labelMat);
    labelPlate.position.set(0.05, 0.12, 0);
    addSub(labelPlate, new THREE.Vector3(0, 0.65, 0));

    labelAnchors.push(
      attachLabelAnchor(labelPlate, [0.35, 0.05, 0.25], 'ssd-hs', 'Graphene Heatspreader', '#cbd5e1'),
      attachLabelAnchor(controller, [0, 0.06, 0.18], 'ssd-ctrl', 'NVMe Controller IC', '#14B8A6'),
      attachLabelAnchor(dram, [0, 0.06, -0.18], 'ssd-dram', 'DRAM Cache IC', '#F59E0B'),
      attachLabelAnchor(nand1, [0.25, 0.06, 0.22], 'ssd-nand', '3D NAND Flash', '#38BDF8'),
      attachLabelAnchor(mKey, [-0.06, 0.04, 0.2], 'ssd-key', 'M-Key Gold Pins', '#eab308'),
      attachLabelAnchor(pcb, [0.85, -0.04, 0.32], 'ssd-pcb', 'M.2 2280 PCB', '#94a3b8')
    );

    root.rotation.x = 0.22;
  } else if (partId === 'hdd') {
    // Cast Aluminum Chassis Base
    const chassis = new THREE.Mesh(tGeo(new THREE.BoxGeometry(2.1, 0.28, 1.5)), steelDark);
    chassis.position.set(0, -0.1, 0);
    addSub(chassis, new THREE.Vector3(0, -0.35, 0));

    // Bottom SATA Controller PCB
    const sataPcb = new THREE.Mesh(tGeo(new THREE.BoxGeometry(1.1, 0.05, 1.1)), greenPcb);
    sataPcb.position.set(0.32, -0.27, 0);
    addSub(sataPcb, new THREE.Vector3(0, -0.82, 0));

    // Spinning Magnetic Platter + Spindle
    const platterGrp = new THREE.Group();
    platterGrp.position.set(-0.22, 0.08, 0);
    const platter = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.62, 0.62, 0.035, 42)),
      tMat(new THREE.MeshPhysicalMaterial({ map: textures.hddPlatter, roughness: 0.1, metalness: 0.94 }))
    );
    const spindle = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.07, 24)), aluminum);
    spindle.position.y = 0.02;
    platterGrp.add(platter, spindle);
    addSub(platterGrp, new THREE.Vector3(0, 0.22, 0));
    rotors.push({ obj: platter, axis: 'y', speed: 12 });

    // Voice-Coil Actuator Arm
    const armAssembly = new THREE.Group();
    armAssembly.position.set(0.64, 0.12, 0.42);
    const pivot = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.12, 0.12, 0.07, 20)), copper);
    hddArm = new THREE.Group();
    const beam = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.68, 0.025, 0.07)), aluminum);
    beam.position.set(-0.34, 0, -0.16);
    beam.rotation.y = -0.45;
    hddArm.add(beam);
    armAssembly.add(pivot, hddArm);
    addSub(armAssembly, new THREE.Vector3(0, 0.48, 0));

    // Clear Inspection Cover
    const lid = new THREE.Mesh(
      tGeo(new THREE.BoxGeometry(2.04, 0.035, 1.44)),
      tMat(
        new THREE.MeshPhysicalMaterial({
          color: 0xe2e8f0,
          transparent: true,
          opacity: isSoftwareGl ? 0.24 : 0.3,
          roughness: 0.08,
          depthWrite: false,
        })
      )
    );
    lid.position.set(0, 0.26, 0);
    lid.renderOrder = 10;
    addSub(lid, new THREE.Vector3(0, 0.95, 0));

    labelAnchors.push(
      attachLabelAnchor(lid, [0.55, 0.05, 0.55], 'hdd-lid', 'Clear Cover', '#cbd5e1'),
      attachLabelAnchor(platter, [-0.28, 0.05, 0.35], 'hdd-platter', 'Magnetic Platter', '#FB7185'),
      attachLabelAnchor(spindle, [0, 0.08, 0], 'hdd-spindle', 'Spindle Motor', '#94a3b8'),
      attachLabelAnchor(armAssembly, [-0.15, 0.08, -0.1], 'hdd-arm', 'Actuator Arm', '#d97745'),
      attachLabelAnchor(chassis, [-0.82, 0.05, 0.68], 'hdd-chassis', 'Aluminum Chassis', '#64748b'),
      attachLabelAnchor(sataPcb, [0.3, -0.04, 0.45], 'hdd-pcb', 'SATA Controller PCB', '#10B981')
    );
  } else if (partId === 'psu') {
    // Lower housing + Rear AC Switch + Modular Sockets
    const lowerBox = new THREE.Mesh(tGeo(new THREE.BoxGeometry(2.1, 0.55, 1.65)), chassisMat);
    lowerBox.position.set(0, -0.25, 0);
    const ratingPlate = new THREE.Mesh(
      tGeo(new THREE.PlaneGeometry(1.7, 0.85)),
      tMat(new THREE.MeshStandardMaterial({ map: textures.psuPlate, roughness: 0.4 }))
    );
    ratingPlate.position.set(0, -0.05, 0.835);
    const switchBtn = new THREE.Mesh(
      tGeo(new THREE.BoxGeometry(0.06, 0.18, 0.14)),
      tMat(new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xf97316, emissiveIntensity: 0.5 }))
    );
    switchBtn.position.set(-1.06, -0.15, -0.25);
    const baseGrp = new THREE.Group();
    baseGrp.add(lowerBox, ratingPlate, switchBtn);
    addSub(baseGrp, new THREE.Vector3(0, -0.35, 0));

    // Internal Transformers, Copper Coils & Bulk Capacitors (revealed on explode!)
    const internals = new THREE.Group();
    internals.position.set(0, 0.05, 0);
    const transformer = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.48, 0.48, 0.48)), copper);
    transformer.position.set(0.15, 0.1, 0);
    const cap1 = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.45, 20)), steelDark);
    cap1.position.set(-0.55, 0.1, -0.3);
    const cap2 = cap1.clone();
    cap2.position.set(-0.55, 0.1, 0.3);
    const sink1 = new THREE.Mesh(tGeo(new THREE.BoxGeometry(1.2, 0.42, 0.08)), aluminum);
    sink1.position.set(0.1, 0.12, -0.52);
    const sink2 = sink1.clone();
    sink2.position.z = 0.52;
    internals.add(transformer, cap1, cap2, sink1, sink2);
    addSub(internals, new THREE.Vector3(0, 0.08, 0));

    // Top Shroud + Spinning 120mm Cooling Fan
    const topGrp = new THREE.Group();
    topGrp.position.set(0, 0.44, 0);
    const topShell = new THREE.Mesh(tGeo(new THREE.BoxGeometry(2.1, 0.12, 1.65)), steelDark);
    const psuFan = createSoloFan(0.56, 7, plastic, bladeMat, aluminum, false);
    psuFan.assembly.rotation.x = Math.PI / 2;
    psuFan.assembly.position.set(0, 0.08, 0);
    topGrp.add(topShell, psuFan.assembly);
    addSub(topGrp, new THREE.Vector3(0, 0.85, 0));
    rotors.push({ obj: psuFan.rotor, axis: 'z', speed: -10 });

    labelAnchors.push(
      attachLabelAnchor(topGrp, [0.45, 0.14, 0.35], 'psu-fan', '120mm Cooling Fan', '#0EA5E9'),
      attachLabelAnchor(transformer, [0, 0.26, 0.2], 'psu-tx', 'Copper Transformer', '#d97745'),
      attachLabelAnchor(cap1, [0, 0.25, 0.12], 'psu-cap', 'Bulk Capacitors', '#cbd5e1'),
      attachLabelAnchor(sink2, [0.25, 0.24, 0.08], 'psu-sink', 'Power Heatsink', '#94a3b8'),
      attachLabelAnchor(ratingPlate, [0, 0.15, 0.04], 'psu-plate', 'Rating & Rails Plate', '#F97316'),
      attachLabelAnchor(switchBtn, [-0.05, 0.08, 0.05], 'psu-ac', 'AC Switch & Inlet', '#F97316')
    );
  } else {
    // Peripherals: Studio Monitor + Mechanical Keyboard + Optical Mouse on bench pad
    const deskPad = new THREE.Mesh(tGeo(new THREE.BoxGeometry(2.8, 0.05, 1.8)), chassisMat);
    deskPad.position.set(0, -0.78, 0.15);
    root.add(deskPad);

    const monitorGrp = new THREE.Group();
    monitorGrp.position.set(0, 0.15, -0.32);
    const standBase = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.95, 0.05, 0.55)), steelDark);
    standBase.position.set(0, -0.9, 0);
    const standNeck = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.15, 0.95, 0.08)), aluminum);
    standNeck.position.set(0, -0.45, -0.14);
    const monFrame = new THREE.Mesh(tGeo(new THREE.BoxGeometry(2.45, 1.38, 0.07)), steelDark);
    const monScreen = new THREE.Mesh(
      tGeo(new THREE.PlaneGeometry(2.3, 1.24)),
      tMat(
        new THREE.MeshStandardMaterial({
          map: textures.monitorScreen,
          emissive: 0xffffff,
          emissiveMap: textures.monitorScreen,
          emissiveIntensity: 0.7,
        })
      )
    );
    monScreen.position.z = 0.038;
    monitorGrp.add(standBase, standNeck, monFrame, monScreen);
    addSub(monitorGrp, new THREE.Vector3(0, 0.35, -0.35));

    const kbGrp = new THREE.Group();
    kbGrp.position.set(-0.25, -0.72, 0.55);
    const kbBase = new THREE.Mesh(tGeo(new THREE.BoxGeometry(1.45, 0.06, 0.5)), steelDark);
    kbGrp.add(kbBase);
    const keyGeo = tGeo(new THREE.BoxGeometry(0.062, 0.04, 0.062));
    const keyInst = new THREE.InstancedMesh(keyGeo, bladeMat, 60);
    let k = 0;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 15; c++) {
        _tmpVec.set(-0.62 + c * 0.088, 0.045, -0.14 + r * 0.09);
        _tmpMat.makeTranslation(_tmpVec.x, _tmpVec.y, _tmpVec.z);
        keyInst.setMatrixAt(k++, _tmpMat);
      }
    }
    keyInst.instanceMatrix.needsUpdate = true;
    keyInst.computeBoundingSphere();
    kbGrp.add(keyInst);
    addSub(kbGrp, new THREE.Vector3(-0.25, 0, 0.35));

    const mouseGrp = new THREE.Group();
    mouseGrp.position.set(0.82, -0.72, 0.58);
    const shell = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.11, 0.16, 8, 16)), steelDark);
    shell.rotation.x = Math.PI / 2;
    shell.scale.set(1, 1, 0.65);
    shell.position.y = 0.04;
    const wheel = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.03, 16)), aluminum);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(0, 0.09, -0.06);
    mouseGrp.add(shell, wheel);
    addSub(mouseGrp, new THREE.Vector3(0.35, 0, 0.35));

    labelAnchors.push(
      attachLabelAnchor(monFrame, [0, 0.72, 0.05], 'per-mon', 'Studio Display Monitor', '#6366F1'),
      attachLabelAnchor(standNeck, [0.12, -0.1, 0.08], 'per-stand', 'Monitor Stand', '#94a3b8'),
      attachLabelAnchor(kbBase, [-0.15, 0.12, 0.18], 'per-kb', 'Mechanical Keyboard', '#38BDF8'),
      attachLabelAnchor(mouseGrp, [0, 0.18, 0], 'per-mouse', 'Optical Mouse', '#F59E0B')
    );
  }

  let currentExplode = 0;
  let simTime = 0;

  const update = (_elapsed: number, delta: number, explode: number, paused: boolean) => {
    const dt = Math.min(delta, 0.08);
    currentExplode = THREE.MathUtils.damp(currentExplode, explode, 7, dt);

    for (const item of explodables) {
      _tmpVec.copy(item.basePos).addScaledVector(item.explodeOffset, currentExplode);
      item.obj.position.copy(_tmpVec);
    }

    if (!paused) {
      simTime += dt;
      for (const r of rotors) {
        r.obj.rotation[r.axis] += dt * r.speed;
      }
      if (hddArm) {
        hddArm.rotation.y = Math.sin(simTime * 4.8) * 0.25 + Math.sin(simTime * 11) * 0.06;
      }
      const pulseVal = 0.5 + 0.45 * Math.sin(simTime * 3.8);
      for (const m of pulses) {
        m.emissiveIntensity = pulseVal;
      }
    }
  };

  const dispose = () => {
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
  };

  return { root, labelAnchors, update, dispose };
}
