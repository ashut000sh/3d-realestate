// The one floor of a building that a listing is about: a gold outline and a warm glow around it.
// Plain three.js, no React. TourViewer makes one when a level has the glTF extras { listed: true }
// (docs/3D-PIPELINE.md, "One floor of a building").
//
//   const floor = new ListedFloor({ scene, level });
//   floor.pulse();                 // three times brighter, then it stays on
//   floor.show(false);             // fades out (inside the rooms), show(true) brings it back
//   floor.update(dt);              // every frame
//   floor.isHit(raycaster);        // does this ray meet the floor from outside?
//   floor.corners                  // [Vector3], its outline half way up, for the label
//
// It is drawn over the model and does not touch it, so it looks the same at every time of day.
import * as THREE from "three";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";

const GOLD = 0xffc247;
const GLOW = new THREE.Color(1, 0.7, 0.28);
const LINE_PX = 2.5;
const CELL_M = 0.08; // how finely the outline is traced
const CUT_AT = 0.6; // share of the level's height where it is traced: through walls and windows
const AWAY_M = 0.05; // outline and glow stand this far in front of the walls
const SPILL_M = 0.9; // the glow fades out over this height above and below the floor
const FADE_SECONDS = 0.45;
const PULSES = 3;
const PULSE_SECONDS = 1.1;
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// The outer line of a level, seen from above: [Vector2(x, z)], corners only. Cuts the level at
// height y, marks the cut on a grid, fills it from outside and walks around what is left.
export function footprint(objects, box, y) {
  const x0 = box.min.x - 2 * CELL_M;
  const z0 = box.min.z - 2 * CELL_M;
  const nx = Math.ceil((box.max.x - x0) / CELL_M) + 2;
  const nz = Math.ceil((box.max.z - z0) / CELL_M) + 2;
  const grid = new Uint8Array(nx * nz); // 0 free, 1 wall, 2 outside
  const mark = (ax, az, bx, bz) => {
    const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / (CELL_M / 2)) || 1;
    for (let i = 0; i <= steps; i++) {
      const u = Math.floor((ax + ((bx - ax) * i) / steps - x0) / CELL_M);
      const w = Math.floor((az + ((bz - az) * i) / steps - z0) / CELL_M);
      if (u >= 0 && w >= 0 && u < nx && w < nz) grid[w * nx + u] = 1;
    }
  };
  const corner = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (const object of objects) {
    object.traverse((mesh) => {
      if (!mesh.isMesh) return;
      const { index, attributes } = mesh.geometry;
      const count = index ? index.count : attributes.position.count;
      for (let i = 0; i < count; i += 3) {
        const cut = [];
        for (let k = 0; k < 3; k++) {
          corner[k]
            .fromBufferAttribute(attributes.position, index ? index.getX(i + k) : i + k)
            .applyMatrix4(mesh.matrixWorld);
        }
        for (let k = 0; k < 3; k++) {
          const a = corner[k];
          const b = corner[(k + 1) % 3];
          if (a.y < y === b.y < y) continue;
          const t = (y - a.y) / (b.y - a.y);
          cut.push(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t);
        }
        if (cut.length === 4) mark(...cut);
      }
    });
  }
  // Everything that can be reached from the edge of the grid lies outside
  const todo = [0];
  grid[0] = 2;
  while (todo.length) {
    const c = todo.pop();
    const u = c % nx;
    for (const [next, ok] of [
      [c - 1, u > 0],
      [c + 1, u < nx - 1],
      [c - nx, c >= nx],
      [c + nx, c < nx * (nz - 1)],
    ]) {
      if (ok && grid[next] === 0) {
        grid[next] = 2;
        todo.push(next);
      }
    }
  }
  // Walk along the border, the building on the right hand
  const inside = (u, w) => u >= 0 && w >= 0 && u < nx && w < nz && grid[w * nx + u] !== 2;
  const next = new Map();
  const key = (u, w) => w * (nx + 1) + u;
  for (let w = 0; w < nz; w++) {
    for (let u = 0; u < nx; u++) {
      if (!inside(u, w)) continue;
      if (!inside(u, w - 1)) next.set(key(u, w), [u + 1, w]);
      if (!inside(u + 1, w)) next.set(key(u + 1, w), [u + 1, w + 1]);
      if (!inside(u, w + 1)) next.set(key(u + 1, w + 1), [u, w + 1]);
      if (!inside(u - 1, w)) next.set(key(u, w + 1), [u, w]);
    }
  }
  let longest = [];
  while (next.size) {
    const [start] = next.keys();
    const loop = [];
    for (let at = start; next.has(at);) {
      const [u, w] = next.get(at);
      next.delete(at);
      loop.push([u, w]);
      at = key(u, w);
    }
    if (loop.length > longest.length) longest = loop;
  }
  const corners = straighten(longest);
  if (corners.length < 4) {
    return [
      new THREE.Vector2(box.min.x, box.min.z),
      new THREE.Vector2(box.max.x, box.min.z),
      new THREE.Vector2(box.max.x, box.max.z),
      new THREE.Vector2(box.min.x, box.max.z),
    ];
  }
  return corners.map(([u, w]) => new THREE.Vector2(x0 + u * CELL_M, z0 + w * CELL_M));
}

// Corners only: what is less than four cells (a third of a metre) away from a straight line belongs to
// it, such as a window that stands back in its wall
function straighten(loop) {
  if (loop.length < 4) return [];
  const first = loop.reduce(
    (best, p, i) => (p[0] + p[1] < loop[best][0] + loop[best][1] ? i : best),
    0,
  );
  const points = [...loop.slice(first), ...loop.slice(0, first + 1)];
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const parts = [[0, points.length - 1]];
  while (parts.length) {
    const [a, b] = parts.pop();
    const [ax, az] = points[a];
    const dx = points[b][0] - ax;
    const dz = points[b][1] - az;
    const length = Math.hypot(dx, dz);
    let far = 4.2;
    let at = -1;
    for (let i = a + 1; i < b; i++) {
      const [x, z] = points[i];
      const d = length
        ? Math.abs((x - ax) * dz - (z - az) * dx) / length
        : Math.hypot(x - ax, z - az);
      if (d > far) {
        far = d;
        at = i;
      }
    }
    if (at < 0) continue;
    keep[at] = 1;
    parts.push([a, at], [at, b]);
  }
  const corners = points.filter((_, i) => keep[i] && i < points.length - 1).map((p) => [...p]);
  // Walls that run along an axis but for a cell become exactly straight
  corners.forEach((p, i) => {
    const q = corners[(i + 1) % corners.length];
    for (const k of [0, 1]) if (p[k] !== q[k] && Math.abs(p[k] - q[k]) <= 4) q[k] = p[k];
  });
  return corners;
}

// The same outline a little further out
function outward(points, distance) {
  const area = points.reduce((sum, p, i) => {
    const q = points[(i + 1) % points.length];
    return sum + p.x * q.y - q.x * p.y;
  }, 0);
  const side = Math.sign(area) || 1;
  const normal = (a, b) => new THREE.Vector2(b.y - a.y, a.x - b.x).normalize().multiplyScalar(side);
  return points.map((p, i) => {
    const before = points[(i + points.length - 1) % points.length];
    const after = points[(i + 1) % points.length];
    const n1 = normal(before, p);
    const n2 = normal(p, after);
    const both = n1.clone().add(n2);
    const scale = distance / Math.max(0.3, both.dot(n1));
    return p.clone().add(both.multiplyScalar(scale));
  });
}

export class ListedFloor {
  constructor({ scene, level }) {
    this.scene = scene;
    const { box } = level;
    const bottom = box.min.y;
    const top = box.max.y;
    this.bottom = bottom;
    const line = footprint(level.objects, box, bottom + (top - bottom) * CUT_AT);
    const around = outward(line, AWAY_M);
    const middle = (bottom + top) / 2;
    this.corners = around.map((p) => new THREE.Vector3(p.x, middle, p.y));
    this.level = 0; // 0 = hidden, 1 = shown
    this.wanted = 1;
    this.pulsing = null; // seconds since the pulses began

    // Outline: along the bottom, along the top and up every corner
    const lines = [];
    around.forEach((p, i) => {
      const q = around[(i + 1) % around.length];
      lines.push(p.x, bottom, p.y, q.x, bottom, q.y);
      lines.push(p.x, top, p.y, q.x, top, q.y);
      lines.push(p.x, bottom, p.y, p.x, top, p.y);
    });
    this.outline = new LineSegments2(
      new LineSegmentsGeometry().setPositions(lines),
      new LineMaterial({ color: GOLD, linewidth: LINE_PX, transparent: true, depthWrite: false }),
    );
    this.outline.material.toneMapped = false;
    this.outline.renderOrder = 6;

    // Glow: a sheet of light around the walls, brightest at the outline
    const rows = [
      [bottom - SPILL_M, 0],
      [bottom, 0.5],
      [bottom + (top - bottom) * 0.3, 0.16],
      [bottom + (top - bottom) * 0.7, 0.16],
      [top, 0.5],
      [top + SPILL_M, 0],
    ];
    const positions = [];
    const light = [];
    const index = [];
    const flip = THREE.ShapeUtils.area(around) > 0;
    around.forEach((p, i) => {
      const q = around[(i + 1) % around.length];
      const first = positions.length / 3;
      for (const [y, strength] of rows) {
        positions.push(p.x, y, p.y, q.x, y, q.y);
        light.push(strength, strength);
      }
      for (let r = 0; r < rows.length - 1; r++) {
        const a = first + r * 2;
        index.push(
          ...(flip
            ? [a, a + 2, a + 1, a + 1, a + 2, a + 3]
            : [a, a + 1, a + 2, a + 1, a + 3, a + 2]),
        );
      }
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("light", new THREE.Float32BufferAttribute(light, 1));
    geometry.setIndex(index);
    this.glow = new THREE.Mesh(
      geometry,
      new THREE.ShaderMaterial({
        uniforms: { color: { value: GLOW }, strength: { value: 0 } },
        vertexShader: `attribute float light;
          varying float vLight;
          void main() {
            vLight = light;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: `uniform vec3 color;
          uniform float strength;
          varying float vLight;
          void main() {
            float glow = vLight * vLight * 1.5 + vLight * 0.25;
            gl_FragColor = vec4(color, min(0.85, glow * strength));
          }`,
        transparent: true,
        depthWrite: false,
      }),
    );
    this.glow.renderOrder = 5;
    scene.add(this.outline, this.glow);
    this.update(0);
  }

  pulse() {
    this.pulsing = reducedMotion() ? null : 0;
  }

  show(on) {
    this.wanted = on ? 1 : 0;
    if (!on) this.pulsing = null;
  }

  update(dt) {
    const step = reducedMotion() ? 1 : dt / FADE_SECONDS;
    this.level += Math.max(-step, Math.min(step, this.wanted - this.level));
    let extra = 0;
    if (this.pulsing !== null) {
      this.pulsing += dt;
      if (this.pulsing < PULSES * PULSE_SECONDS) {
        extra = Math.sin((this.pulsing / PULSE_SECONDS) * Math.PI) ** 2;
      } else this.pulsing = null;
    }
    this.outline.visible = this.glow.visible = this.level > 0;
    this.outline.material.opacity = this.level;
    this.outline.material.linewidth = LINE_PX + 1.5 * extra;
    this.glow.material.uniforms.strength.value = this.level * (0.8 + 1.5 * extra);
  }

  // Only from outside: a look down through the roof meets the glow from behind
  isHit(raycaster) {
    return this.level > 0.5 && raycaster.intersectObject(this.glow, false).length > 0;
  }

  dispose() {
    this.scene.remove(this.outline, this.glow);
    for (const part of [this.outline, this.glow]) {
      part.geometry.dispose();
      part.material.dispose();
    }
  }
}
