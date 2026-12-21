import * as THREE from 'three';
import { PartId } from '../data/computerParts';

export interface DiagramLabelAnchor {
  id: string;
  label: string;
  partId?: PartId;
  color: string;
  object: THREE.Object3D;
}

export interface LabelDomSlot {
  badge: HTMLElement | null;
  dot: SVGCircleElement | null;
  line: SVGLineElement | null;
}

interface ProjectedItem {
  index: number;
  ax: number;
  ay: number;
  bx: number;
  by: number;
  halfW: number;
  visible: boolean;
}

const _worldPos = new THREE.Vector3();

/**
 * Helper to create and attach a tiny invisible anchor Object3D to any 3D mesh/group
 * so projected diagram labels track explode offsets, cutaways, and rotations automatically.
 */
export function attachLabelAnchor(
  parent: THREE.Object3D,
  localPos: [number, number, number],
  id: string,
  label: string,
  color: string,
  partId?: PartId
): DiagramLabelAnchor {
  const obj = new THREE.Object3D();
  obj.position.set(localPos[0], localPos[1], localPos[2]);
  parent.add(obj);
  return { id, label, partId, color, object: obj };
}

/**
 * Projects 3D anchors to viewport CSS pixels and nudges overlapping badges vertically
 * using pre-allocated DOM refs (zero React re-renders per frame).
 */
export function projectDiagramLabels(
  anchors: DiagramLabelAnchor[],
  domSlots: LabelDomSlot[],
  camera: THREE.Camera,
  width: number,
  height: number,
  visible: boolean,
  offsetY = -14
): void {
  if (!visible || width <= 0 || height <= 0) {
    for (let i = 0; i < domSlots.length; i++) {
      const slot = domSlots[i];
      if (!slot) continue;
      if (slot.badge) slot.badge.style.opacity = '0';
      if (slot.dot) slot.dot.style.opacity = '0';
      if (slot.line) slot.line.style.opacity = '0';
    }
    return;
  }

  const items: ProjectedItem[] = [];
  const halfWView = width * 0.5;
  const halfHView = height * 0.5;

  for (let i = 0; i < anchors.length; i++) {
    const anchor = anchors[i];
    anchor.object.getWorldPosition(_worldPos);
    _worldPos.project(camera);

    const inFront = _worldPos.z >= -1 && _worldPos.z <= 1;
    const ax = _worldPos.x * halfWView + halfWView;
    const ay = -_worldPos.y * halfHView + halfHView;
    const inBounds = inFront && ax >= 12 && ax <= width - 12 && ay >= 12 && ay <= height - 12;

    const estHalfW = Math.max(32, Math.min(92, anchor.label.length * 3.4 + 12));
    items.push({
      index: i,
      ax,
      ay,
      bx: THREE.MathUtils.clamp(ax, estHalfW + 8, Math.max(estHalfW + 8, width - estHalfW - 8)),
      by: THREE.MathUtils.clamp(ay + offsetY, 22, Math.max(22, height - 22)),
      halfW: estHalfW,
      visible: inBounds,
    });
  }

  // Lightweight collision relaxation (3 passes) so adjacent badges never pile on top of each other
  const active = items.filter((it) => it.visible);
  active.sort((a, b) => a.by - b.by);
  const minVertGap = 21;

  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < active.length; i++) {
      const a = active[i];
      for (let j = i + 1; j < active.length; j++) {
        const b = active[j];
        const xOverlap = Math.abs(a.bx - b.bx) < a.halfW + b.halfW + 6;
        if (!xOverlap) continue;
        const dy = b.by - a.by;
        if (Math.abs(dy) < minVertGap) {
          const push = (minVertGap - Math.abs(dy)) * 0.5 + 0.5;
          a.by = Math.max(20, a.by - push);
          b.by = Math.min(height - 20, b.by + push);
        }
      }
    }
  }

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const slot = domSlots[it.index];
    if (!slot) continue;

    if (!it.visible) {
      if (slot.badge) {
        slot.badge.style.opacity = '0';
        slot.badge.style.pointerEvents = 'none';
      }
      if (slot.dot) slot.dot.style.opacity = '0';
      if (slot.line) slot.line.style.opacity = '0';
      continue;
    }

    if (slot.badge) {
      slot.badge.style.transform = `translate3d(${it.bx.toFixed(1)}px, ${it.by.toFixed(1)}px, 0) translate(-50%, -50%)`;
      slot.badge.style.opacity = '1';
      slot.badge.style.pointerEvents = 'auto';
    }
    if (slot.dot) {
      slot.dot.setAttribute('cx', it.ax.toFixed(1));
      slot.dot.setAttribute('cy', it.ay.toFixed(1));
      slot.dot.style.opacity = '1';
    }
    if (slot.line) {
      slot.line.setAttribute('x1', it.ax.toFixed(1));
      slot.line.setAttribute('y1', it.ay.toFixed(1));
      slot.line.setAttribute('x2', it.bx.toFixed(1));
      slot.line.setAttribute('y2', it.by.toFixed(1));
      slot.line.style.opacity = '0.68';
    }
  }
}
