// First-person "Walk" mode for the tour: look around inside like a visitor.
// Plain three.js, no React. TourViewer creates one WalkController after the model loads.
//
//   const walk = new WalkController({ camera, domElement, model, onChange });
//   walk.spawns            // [{ key: "outside" | "ground" | "upstairs" | "top", label }] found in the model
//   walk.enter("ground");  walk.teleport("upstairs");  walk.exit();
//   walk.setMoveInput(x, y)   // on-screen joystick, -1..1 (y = forward)
//   walk.update(dt)           // every frame while walking
//   walk.route                // the guided walk-through in the model ({ stops }), or null
//   walk.startGuide();  walk.guideStep(1);  walk.guideStep(-1);  walk.stopGuide();
//
// Start points: empty nodes Spawn_Outside / Spawn_Level_1 to Spawn_Level_3 in the .glb (their
// position = the feet on the floor, their rotation = the facing direction, -Z = forward). A model
// without them starts in the middle of its lowest floor.
//
// Guided walk-through: empty nodes Walk_01, Walk_02_Kitchen, ... in the .glb, taken in number
// order, are points on a path (the feet on the floor). A name after the number makes the point a
// stop, a room ("Walk_04_Living_room" -> "Living room"; a stop's own rotation, if it has one, is the
// way to look on arrival). The visitor is in control: the walk-through starts at the first stop and
// only moves when they ask, walking them along the path to the next stop (guideStep(1)) or back to
// the one before (guideStep(-1)); there they look around for as long as they like. They can look
// around on the way too. The path is a smooth curve through the points and is not checked for
// walls, so the points must leave room to walk. Walking with the keys or the joystick ends the
// walk-through, and the visitor walks on from there.
//
// Desktop: click to look with the mouse (pointer lock, Esc releases it), W A S D or the arrows to
// walk, Shift to run. Touch: on-screen joystick to walk, drag anywhere else to look.
//
// Collision is raycasting against the solid triangles, cached once in a grid (TriangleGrid):
//   - walls: short horizontal rays in the move direction at a few heights; if blocked, slide
//     along the wall by trying the X and Z parts of the move on their own
//   - thin things between those rays (table tops, seats, the bed): a short ray down from head
//     height at the front of the body; anything above step height there blocks the move
//   - floors: a ray down from STEP_UP_M above the feet; a floor up to that high is a step
//     (stairs), lower means a fall with simple gravity. Nothing higher can be climbed
// Glass is not solid on purpose, so visitors can walk out through sliding doors. Only the glass of a
// listed floor is (docs/3D-PIPELINE.md, "One floor of a building"): behind it is a drop to the street.
import * as THREE from "three";
import { PointerLockControls } from "three/addons/controls/PointerLockControls.js";

const EYE_HEIGHT_M = 1.6;
const WALK_SPEED = 1.4; // m/s
const RUN_SPEED = 2.8;
const BODY_RADIUS_M = 0.35; // how far ahead the wall rays look
// Wall ray heights above the feet. 1.0 m catches balustrade top rails (their glass is not solid),
// so visitors can't walk off a balcony or the landing.
const WALL_RAY_HEIGHTS = [0.3, 1.0, 1.2];
const STEP_UP_M = 0.4; // stair risers are ~0.18 m
const HEAD_M = 1.75; // the body is solid from step height up to here
const OBSTACLE_PROBE_M = 2.0; // looking down on something in the way: is it a step or a sofa?
const GRAVITY = 9.8;
const MAX_PITCH = THREE.MathUtils.degToRad(80);
const TOUCH_LOOK_SPEED = 0.005; // radians per pixel dragged
const EYE_SMOOTHING = 14; // per second: steps up feel smooth, not jerky

// Guided walk-through
const ROUTE_NODE = /^Walk_(\d+)(?:_(.+))?$/; // Walk_<number>[_<stop name>]
const ROUTE_DIVISIONS = 40; // curve samples between two points, for distances along the path
const GUIDE_SPEED = 0.9; // m/s, a slow stroll
const GUIDE_LONG_WALK_S = 12; // a longer way is walked faster than that, up to WALK_SPEED
const GUIDE_EASE_M = 1.2; // slow down into a stop and speed up out of it over this distance
const GUIDE_MIN_SPEED_SHARE = 0.15;
const GUIDE_LOOK_AHEAD_M = 1.5; // on the way, look at the path this far ahead
const GUIDE_PITCH = THREE.MathUtils.degToRad(-6); // eyes a little down, like a visitor
const GUIDE_TURN_RATE = 2.5; // per second: how quickly the view follows the path
const GUIDE_FLOOR_BELOW_M = 0.5; // stand on a floor up to this far under the path (or STEP_UP_M above)

const SPAWNS = [
  { key: "outside", node: "Spawn_Outside", label: "Outside" },
  { key: "ground", node: "Spawn_Level_1", label: "Ground floor" },
  { key: "upstairs", node: "Spawn_Level_2", label: "Upstairs" },
  { key: "top", node: "Spawn_Level_3", label: "Top floor" },
];

// Material names that are never solid (glass, water and the like). Any transparent material is
// skipped too.
const NOT_SOLID = new Set([
  "glass",
  "glass_dark",
  "curtain",
  "light",
  "globe",
  "led_gold",
  "ev_led",
  "tv",
  "leaf",
  "leaf_light",
  "leaf_dark",
  "flower_white",
  "flower_yellow",
  "rug",
]);

const MOVE_KEYS = {
  KeyW: "forward",
  ArrowUp: "forward",
  KeyS: "back",
  ArrowDown: "back",
  KeyA: "left",
  ArrowLeft: "left",
  KeyD: "right",
  ArrowRight: "right",
};

function isSolid(mesh) {
  const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  return materials.every((m) => m && !m.transparent && !NOT_SOLID.has(m.name));
}

// Meshes named Solid_* are only there to be walked on or bumped into: a ramp over steep stairs, a pane
// in an open railing, the end of the garden. They leave the model again once the grid has them.
const isWalkOnly = (mesh) => mesh.name.startsWith("Solid_");

const isGlass = (mesh) => [mesh.material].flat().every((m) => m?.name.startsWith("glass"));

// The shortest turn from one angle to another, in radians (-PI..PI)
function angleDelta(from, to) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

// The guided walk-through in the model: a smooth path through the Walk_* nodes, with each stop's
// distance along it. Null when the model has fewer than two of them.
function findRoute(model) {
  const points = [];
  const forward = new THREE.Vector3();
  model.traverse((object) => {
    const match = ROUTE_NODE.exec(object.name);
    if (!match) return;
    const quaternion = object.getWorldQuaternion(new THREE.Quaternion());
    forward.set(0, 0, -1).applyQuaternion(quaternion);
    points.push({
      order: Number(match[1]),
      label: match[2] ? match[2].replace(/_/g, " ") : null,
      position: object.getWorldPosition(new THREE.Vector3()),
      // A stop turned on purpose looks that way; an unturned one looks the way it was reached
      yaw: Math.abs(quaternion.w) < 0.9999 ? Math.atan2(-forward.x, -forward.z) : null,
    });
  });
  if (points.length < 2) return null;
  points.sort((a, b) => a.order - b.order);
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => p.position),
    false,
    "centripetal",
  );
  curve.arcLengthDivisions = (points.length - 1) * ROUTE_DIVISIONS;
  const lengths = curve.getLengths(); // lengths[k]: distance along the path to division k
  const stops = [];
  points.forEach((p, i) => {
    if (p.label) stops.push({ label: p.label, at: lengths[i * ROUTE_DIVISIONS], yaw: p.yaw });
  });
  return { curve, length: lengths[lengths.length - 1], stops };
}

// All solid triangles in world space, bucketed by an XZ grid of CELL_M cells once at load. A ray
// only tests the triangles in the cells its segment crosses, instead of every triangle of the big
// merged meshes (THREE.Raycaster took ~20 ms per frame here).
const CELL_M = 0.5;

class TriangleGrid {
  constructor(meshes, box) {
    const v = new THREE.Vector3();
    let count = 0;
    for (const mesh of meshes) {
      const g = mesh.geometry;
      count += (g.index ? g.index.count : g.attributes.position.count) / 3;
    }
    this.tri = new Float32Array(count * 9);
    this.minY = new Float32Array(count);
    this.maxY = new Float32Array(count);
    this.owner = new Uint16Array(count);
    this.meshes = meshes;
    let t = 0;
    meshes.forEach((mesh, m) => {
      const g = mesh.geometry;
      const pos = g.attributes.position;
      const index = g.index;
      const n = index ? index.count : pos.count;
      for (let i = 0; i < n; i += 3, t++) {
        let lo = Infinity;
        let hi = -Infinity;
        for (let k = 0; k < 3; k++) {
          v.fromBufferAttribute(pos, index ? index.getX(i + k) : i + k).applyMatrix4(
            mesh.matrixWorld,
          );
          this.tri.set([v.x, v.y, v.z], t * 9 + k * 3);
          lo = Math.min(lo, v.y);
          hi = Math.max(hi, v.y);
        }
        this.minY[t] = lo;
        this.maxY[t] = hi;
        this.owner[t] = m;
      }
    });
    this.count = t;

    this.x0 = box.min.x;
    this.z0 = box.min.z;
    this.nx = Math.max(1, Math.ceil((box.max.x - box.min.x) / CELL_M) + 1);
    this.nz = Math.max(1, Math.ceil((box.max.z - box.min.z) / CELL_M) + 1);
    // Two passes: count per cell, then fill (one flat list, offsets per cell)
    const cells = this.nx * this.nz;
    const counts = new Uint32Array(cells + 1);
    this.forEachCell((cell) => counts[cell]++);
    this.start = new Uint32Array(cells + 1);
    for (let c = 0; c < cells; c++) this.start[c + 1] = this.start[c] + counts[c];
    this.items = new Uint32Array(this.start[cells]);
    const fill = this.start.slice(0, cells);
    this.forEachCell((cell, tri) => (this.items[fill[cell]++] = tri));
    this.stamp = new Uint32Array(this.count);
    this.query = 0;
  }

  forEachCell(callback) {
    const tri = this.tri;
    for (let t = 0; t < this.count; t++) {
      const o = t * 9;
      const [i0, i1] = this.cellRange(
        Math.min(tri[o], tri[o + 3], tri[o + 6]),
        Math.max(tri[o], tri[o + 3], tri[o + 6]),
        this.x0,
        this.nx,
      );
      const [k0, k1] = this.cellRange(
        Math.min(tri[o + 2], tri[o + 5], tri[o + 8]),
        Math.max(tri[o + 2], tri[o + 5], tri[o + 8]),
        this.z0,
        this.nz,
      );
      for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) callback(k * this.nx + i, t);
    }
  }

  cellRange(lo, hi, origin, n) {
    const clamp = (c) => Math.min(n - 1, Math.max(0, c));
    return [clamp(Math.floor((lo - origin) / CELL_M)), clamp(Math.floor((hi - origin) / CELL_M))];
  }

  // Nearest hit of the segment origin + direction * [0, far], both faces: { distance, point, normalY, object }
  raycast(origin, direction, far) {
    const ox = origin.x,
      oy = origin.y,
      oz = origin.z;
    const dx = direction.x,
      dy = direction.y,
      dz = direction.z;
    const ex = ox + dx * far;
    const ey = oy + dy * far;
    const ez = oz + dz * far;
    const yLo = Math.min(oy, ey);
    const yHi = Math.max(oy, ey);
    const [i0, i1] = this.cellRange(Math.min(ox, ex), Math.max(ox, ex), this.x0, this.nx);
    const [k0, k1] = this.cellRange(Math.min(oz, ez), Math.max(oz, ez), this.z0, this.nz);
    const query = ++this.query;
    const tri = this.tri;
    let best = far;
    let bestTri = -1;
    for (let k = k0; k <= k1; k++) {
      for (let i = i0; i <= i1; i++) {
        const cell = k * this.nx + i;
        for (let j = this.start[cell]; j < this.start[cell + 1]; j++) {
          const t = this.items[j];
          if (this.stamp[t] === query) continue;
          this.stamp[t] = query;
          if (this.maxY[t] < yLo || this.minY[t] > yHi) continue;
          // Moller-Trumbore, double-sided
          const o = t * 9;
          const ax = tri[o],
            ay = tri[o + 1],
            az = tri[o + 2];
          const e1x = tri[o + 3] - ax,
            e1y = tri[o + 4] - ay,
            e1z = tri[o + 5] - az;
          const e2x = tri[o + 6] - ax,
            e2y = tri[o + 7] - ay,
            e2z = tri[o + 8] - az;
          const px = dy * e2z - dz * e2y,
            py = dz * e2x - dx * e2z,
            pz = dx * e2y - dy * e2x;
          const det = e1x * px + e1y * py + e1z * pz;
          if (Math.abs(det) < 1e-12) continue;
          const inv = 1 / det;
          const sx = ox - ax,
            sy = oy - ay,
            sz = oz - az;
          const u = (sx * px + sy * py + sz * pz) * inv;
          if (u < 0 || u > 1) continue;
          const qx = sy * e1z - sz * e1y,
            qy = sz * e1x - sx * e1z,
            qz = sx * e1y - sy * e1x;
          const w = (dx * qx + dy * qy + dz * qz) * inv;
          if (w < 0 || u + w > 1) continue;
          const dist = (e2x * qx + e2y * qy + e2z * qz) * inv;
          if (dist < 0 || dist >= best) continue;
          best = dist;
          bestTri = t;
        }
      }
    }
    if (bestTri < 0) return null;
    const o = bestTri * 9;
    const n = new THREE.Vector3(
      tri[o + 3] - tri[o],
      tri[o + 4] - tri[o + 1],
      tri[o + 5] - tri[o + 2],
    ).cross(
      new THREE.Vector3(tri[o + 6] - tri[o], tri[o + 7] - tri[o + 1], tri[o + 8] - tri[o + 2]),
    );
    return {
      distance: best,
      point: new THREE.Vector3(ox + dx * best, oy + dy * best, oz + dz * best),
      normalY: n.normalize().y,
      object: this.meshes[this.owner[bestTri]],
    };
  }
}

export class WalkController {
  // listed: the level of a building that the listing is about, if there is one ({ number, objects })
  constructor({ camera, domElement, model, listed = null, onChange }) {
    this.camera = camera;
    this.domElement = domElement;
    this.onChange = onChange;
    this.walking = false;
    this.locked = false;

    // Solid meshes, collected once
    model.updateMatrixWorld(true);
    this.colliders = [];
    model.traverse((object) => {
      if (object.isMesh && isSolid(object)) this.colliders.push(object);
    });
    listed?.objects.forEach((part) =>
      part.traverse((object) => {
        if (object.isMesh && !isSolid(object) && isGlass(object)) this.colliders.push(object);
      }),
    );
    this.box = new THREE.Box3().setFromObject(model);
    this.grid = new TriangleGrid(this.colliders, this.box);
    this.colliders.filter(isWalkOnly).forEach((mesh) => {
      mesh.removeFromParent();
      mesh.geometry.dispose();
    });

    // Start points found in the model
    this.spawnPoints = {};
    for (const spawn of SPAWNS) {
      const node = model.getObjectByName(spawn.node);
      if (!node) continue;
      const position = node.getWorldPosition(new THREE.Vector3());
      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(
        node.getWorldQuaternion(new THREE.Quaternion()),
      );
      this.spawnPoints[spawn.key] = { position, yaw: Math.atan2(-forward.x, -forward.z) };
    }
    // A listed floor is called by its number: "Level 3", not "Top floor"
    const listedNode = listed && `Spawn_Level_${listed.number}`;
    this.spawns = SPAWNS.filter((s) => this.spawnPoints[s.key]).map(({ key, node, label }) => ({
      key,
      label: node === listedNode ? `Level ${listed.number}` : label,
    }));
    this.firstSpawn =
      SPAWNS.find((s) => s.node === listedNode && this.spawnPoints[s.key])?.key ??
      (this.spawnPoints.ground ? "ground" : "outside");

    // Guided walk-through: the path in the model, and where the visitor is on it while it plays
    this.route = findRoute(model);
    // { at (m along the path), index (stop stood at), target (stop walked to, or null), from (m),
    //   steer (the guide turns the view; off once the visitor looks around), settle (turning to the
    //   stop's view on arrival), yaw, pitch, baseYaw }
    this.guide = null;
    this.guidePoint = new THREE.Vector3();
    this.guideAhead = new THREE.Vector3();

    this.down = new THREE.Vector3(0, -1, 0);
    this.rayOrigin = new THREE.Vector3();
    this.feet = new THREE.Vector3();
    this.eyeY = 0;
    this.fallSpeed = 0;
    this.pressed = new Set();
    this.run = false;
    this.joystick = new THREE.Vector2();
    this.drag = null;
    this.euler = new THREE.Euler(0, 0, 0, "YXZ");

    this.look = new PointerLockControls(camera, domElement);
    this.look.minPolarAngle = Math.PI / 2 - MAX_PITCH;
    this.look.maxPolarAngle = Math.PI / 2 + MAX_PITCH;
    this.look.addEventListener("lock", () => this.setLocked(true));
    this.look.addEventListener("unlock", () => this.setLocked(false));

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handleBlur = () => this.pressed.clear();
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerUp = this.handlePointerUp.bind(this);
  }

  // ----- enter / leave -----

  enter(key) {
    if (this.walking) return;
    this.walking = true;
    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
    window.addEventListener("blur", this.handleBlur);
    this.domElement.addEventListener("pointerdown", this.handlePointerDown);
    this.domElement.addEventListener("pointermove", this.handlePointerMove);
    this.domElement.addEventListener("pointerup", this.handlePointerUp);
    this.domElement.addEventListener("pointercancel", this.handlePointerUp);
    this.domElement.style.cursor = "grab";
    this.teleport(key ?? this.firstSpawn);
    this.emit();
  }

  exit() {
    if (!this.walking) return;
    this.walking = false;
    window.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("keyup", this.handleKeyUp);
    window.removeEventListener("blur", this.handleBlur);
    this.domElement.removeEventListener("pointerdown", this.handlePointerDown);
    this.domElement.removeEventListener("pointermove", this.handlePointerMove);
    this.domElement.removeEventListener("pointerup", this.handlePointerUp);
    this.domElement.removeEventListener("pointercancel", this.handlePointerUp);
    this.domElement.style.cursor = "";
    if (this.locked) this.look.unlock();
    this.pressed.clear();
    this.joystick.set(0, 0);
    this.drag = null;
    this.guide = null;
    this.emit();
  }

  // Jump to a start point ("outside" | "ground" | "upstairs"), or the middle of the lowest floor.
  // Ends the guided walk-through.
  teleport(key) {
    if (this.guide) this.stopGuide();
    const spawn = this.spawnPoints[key] ?? this.fallbackSpawn();
    this.feet.copy(spawn.position);
    this.fallSpeed = 0;
    this.eyeY = this.feet.y + EYE_HEIGHT_M;
    this.euler.set(0, spawn.yaw, 0);
    this.camera.quaternion.setFromEuler(this.euler);
    this.camera.position.set(this.feet.x, this.eyeY, this.feet.z);
  }

  // Models without Spawn_* nodes: the bounding-box centre, standing on the lowest floor below it
  fallbackSpawn() {
    const center = this.box.getCenter(new THREE.Vector3());
    const origin = new THREE.Vector3(center.x, this.box.max.y + 1, center.z);
    let y = this.box.min.y;
    // Walk down through every surface; the last upward-facing one is the lowest floor
    for (let hit; (hit = this.grid.raycast(origin, this.down, origin.y - this.box.min.y + 1));) {
      if (hit.normalY > 0.5) y = hit.point.y;
      origin.y = hit.point.y - 0.001;
    }
    return { position: new THREE.Vector3(center.x, y, center.z), yaw: 0 };
  }

  setMoveInput(x, y) {
    this.joystick.set(x, y);
  }

  setLocked(locked) {
    this.locked = locked;
    this.domElement.style.cursor = locked || !this.walking ? "" : "grab";
    this.emit();
  }

  emit() {
    this.onChange?.({ walking: this.walking, locked: this.locked, guide: this.guideState() });
  }

  // For the screen: null, or { moving, room, number, count, canBack, canNext }. room is the stop
  // being walked to (moving) or stood at.
  guideState() {
    const guide = this.guide;
    if (!guide) return null;
    const { stops } = this.route;
    const moving = guide.target !== null;
    const index = moving ? guide.target : guide.index;
    return {
      moving,
      room: stops[index]?.label ?? null,
      number: index + 1,
      count: stops.length,
      canBack: !moving && guide.index > 0,
      canNext: !moving && guide.index < stops.length - 1,
    };
  }

  // ----- input -----

  handleKeyDown(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target.closest?.("input, textarea, select, [contenteditable]")) return;
    if (event.key === "Shift") this.run = true;
    const move = MOVE_KEYS[event.code];
    if (!move) return;
    event.preventDefault(); // arrows must not scroll anything
    this.pressed.add(move);
  }

  handleKeyUp(event) {
    if (event.key === "Shift") this.run = false;
    const move = MOVE_KEYS[event.code];
    if (move) this.pressed.delete(move);
  }

  // Mouse: a click locks the pointer (mouse look). Touch (and a mouse if locking fails): drag to look.
  // Looking around yourself takes the view over from the guided walk-through (it still walks on).
  handlePointerDown(event) {
    if (this.guide) {
      this.guide.steer = false;
      this.guide.settle = false;
    }
    if (event.pointerType === "mouse" && !this.locked && event.button === 0) {
      // requestPointerLock returns a promise in newer browsers; a refusal must not be an error
      this.domElement.requestPointerLock?.()?.catch?.(() => {});
    }
    this.drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }

  handlePointerMove(event) {
    if (!this.drag || this.drag.id !== event.pointerId || this.locked) return;
    const dx = event.clientX - this.drag.x;
    const dy = event.clientY - this.drag.y;
    this.drag.x = event.clientX;
    this.drag.y = event.clientY;
    this.euler.setFromQuaternion(this.camera.quaternion, "YXZ");
    this.euler.y -= dx * TOUCH_LOOK_SPEED;
    this.euler.x = THREE.MathUtils.clamp(
      this.euler.x - dy * TOUCH_LOOK_SPEED,
      -MAX_PITCH,
      MAX_PITCH,
    );
    this.euler.z = 0;
    this.camera.quaternion.setFromEuler(this.euler);
  }

  handlePointerUp(event) {
    if (this.drag?.id === event.pointerId) this.drag = null;
  }

  // ----- every frame -----

  update(dt) {
    if (!this.walking) return;
    dt = Math.min(dt, 0.05); // a slow frame must not tunnel through walls

    // Wanted move, in the horizontal plane
    let forward = this.joystick.y;
    let right = this.joystick.x;
    if (this.pressed.has("forward")) forward += 1;
    if (this.pressed.has("back")) forward -= 1;
    if (this.pressed.has("right")) right += 1;
    if (this.pressed.has("left")) right -= 1;
    const amount = Math.hypot(forward, right);
    if (this.guide) {
      if (amount <= 0.01) {
        this.updateGuide(dt);
        return;
      }
      this.stopGuide(); // walking yourself ends the walk-through, right where you are
    }
    if (amount > 0.01) {
      const scale = Math.min(1, amount) / amount;
      const yaw = this.euler.setFromQuaternion(this.camera.quaternion, "YXZ").y;
      const speed = (this.run ? RUN_SPEED : WALK_SPEED) * dt;
      const sin = Math.sin(yaw);
      const cos = Math.cos(yaw);
      const move = new THREE.Vector3(
        (-sin * forward + cos * right) * scale * speed,
        0,
        (-cos * forward - sin * right) * scale * speed,
      );
      this.tryMove(move);
    }

    this.settleOnFloor(dt);
    // The eye follows the feet: smoothly up a step, straight down when falling
    const eyeTarget = this.feet.y + EYE_HEIGHT_M;
    this.eyeY =
      eyeTarget > this.eyeY
        ? this.eyeY + (eyeTarget - this.eyeY) * Math.min(1, dt * EYE_SMOOTHING)
        : eyeTarget;
    this.camera.position.set(this.feet.x, this.eyeY, this.feet.z);
  }

  // Move, or slide along the wall (X and Z parts on their own) if the full move is blocked
  tryMove(move) {
    if (!this.blocked(move)) {
      this.feet.add(move);
      return;
    }
    const alongX = new THREE.Vector3(move.x, 0, 0);
    if (Math.abs(move.x) > 1e-5 && !this.blocked(alongX)) {
      this.feet.add(alongX);
      return;
    }
    const alongZ = new THREE.Vector3(0, 0, move.z);
    if (Math.abs(move.z) > 1e-5 && !this.blocked(alongZ)) this.feet.add(alongZ);
  }

  blocked(move) {
    const distance = move.length();
    if (distance < 1e-6) return false;
    const direction = move.clone().divideScalar(distance);
    for (const height of WALL_RAY_HEIGHTS) {
      this.rayOrigin.set(this.feet.x, this.feet.y + height, this.feet.z);
      const hit = this.grid.raycast(this.rayOrigin, direction, BODY_RADIUS_M + distance);
      if (!hit) continue;
      // Something low in the way may be a step (the next stair tread): look down on it
      if (height < STEP_UP_M + 0.1 && this.isStep(hit.point, direction)) continue;
      return true;
    }
    // Table tops, seats, the bed: look down just in front of the body
    const reach = BODY_RADIUS_M * 0.8 + distance;
    this.rayOrigin.set(
      this.feet.x + direction.x * reach,
      this.feet.y + HEAD_M,
      this.feet.z + direction.z * reach,
    );
    return Boolean(this.grid.raycast(this.rayOrigin, this.down, HEAD_M - STEP_UP_M - 0.02));
  }

  isStep(point, direction) {
    const x = point.x + direction.x * 0.05;
    const z = point.z + direction.z * 0.05;
    this.rayOrigin.set(x, this.feet.y + OBSTACLE_PROBE_M, z);
    const top = this.grid.raycast(this.rayOrigin, this.down, OBSTACLE_PROBE_M);
    return Boolean(top) && top.point.y - this.feet.y <= STEP_UP_M;
  }

  // Step up onto a floor a little higher, or fall to a lower one
  settleOnFloor(dt) {
    this.rayOrigin.set(this.feet.x, this.feet.y + STEP_UP_M, this.feet.z);
    const hit = this.grid.raycast(
      this.rayOrigin,
      this.down,
      STEP_UP_M + this.feet.y - this.box.min.y + 1,
    );
    const floorY = Math.max(hit ? hit.point.y : this.box.min.y, this.box.min.y);

    if (floorY >= this.feet.y - 0.001) {
      // On the floor, or a step up (the ray starts STEP_UP_M up, so nothing higher is climbed)
      this.feet.y = floorY;
      this.fallSpeed = 0;
      return;
    }
    this.fallSpeed += GRAVITY * dt;
    this.feet.y = Math.max(floorY, this.feet.y - this.fallSpeed * dt);
    if (this.feet.y === floorY) this.fallSpeed = 0;
  }

  // ----- guided walk-through -----

  // At the first stop, looking its way (walking must be on: TourViewer.startGuide). Nothing moves
  // until the visitor asks (guideStep).
  startGuide() {
    if (!this.route || !this.walking) return;
    const { curve, length, stops } = this.route;
    const at = stops[0]?.at ?? 0;
    const start = curve.getPointAt(Math.min(1, at / length), new THREE.Vector3());
    const ahead = curve.getPointAt(
      Math.min(1, (at + GUIDE_LOOK_AHEAD_M) / length),
      this.guideAhead,
    );
    const along = Math.atan2(start.x - ahead.x, start.z - ahead.z);
    const yaw = stops[0]?.yaw ?? along;
    this.guide = {
      at,
      index: 0,
      target: null,
      from: at,
      steer: true,
      settle: false,
      yaw,
      pitch: GUIDE_PITCH,
      baseYaw: yaw,
    };
    if (this.locked) this.look.unlock(); // the visitor looks around by dragging
    this.pressed.clear();
    this.feet.copy(start);
    this.fallSpeed = 0;
    this.eyeY = start.y + EYE_HEIGHT_M;
    this.euler.set(GUIDE_PITCH, yaw, 0, "YXZ");
    this.camera.quaternion.setFromEuler(this.euler);
    this.camera.position.set(start.x, this.eyeY, start.z);
    this.emit();
  }

  // Walk to the next stop (1) or back to the one before (-1), from the stop stood at
  guideStep(direction) {
    const guide = this.guide;
    if (!guide || guide.target !== null) return;
    const target = guide.index + Math.sign(direction);
    if (target < 0 || target >= this.route.stops.length) return;
    guide.target = target;
    guide.from = guide.at;
    guide.steer = true; // the view follows the path again, from wherever the visitor looks
    guide.settle = false;
    this.euler.setFromQuaternion(this.camera.quaternion, "YXZ");
    guide.yaw = this.euler.y;
    guide.pitch = this.euler.x;
    if (this.locked) this.look.unlock();
    this.emit();
  }

  // The visitor walks on from where they are
  stopGuide() {
    if (!this.guide) return;
    this.guide = null;
    this.fallSpeed = 0;
    this.emit();
  }

  updateGuide(dt) {
    const guide = this.guide;
    const { curve, length, stops } = this.route;

    // Walking to the stop asked for: a slow stroll, easing out of the start and into the stop
    const direction = guide.target === null ? 0 : Math.sign(stops[guide.target].at - guide.at);
    if (guide.target !== null) {
      const goal = stops[guide.target].at;
      const left = Math.abs(goal - guide.at);
      const done = Math.abs(guide.at - guide.from);
      const ease = Math.sqrt(Math.min(1, Math.min(left, done) / GUIDE_EASE_M));
      const way = Math.abs(goal - guide.from);
      const speed = THREE.MathUtils.clamp(way / GUIDE_LONG_WALK_S, GUIDE_SPEED, WALK_SPEED);
      const step = speed * Math.max(GUIDE_MIN_SPEED_SHARE, ease) * dt;
      if (direction === 0 || step >= left) {
        // Arrived: turn to the room's own view (if the visitor isn't looking around), then it's theirs
        const stop = stops[guide.target];
        guide.at = goal;
        guide.index = guide.target;
        guide.target = null;
        guide.baseYaw = stop.yaw ?? guide.yaw;
        guide.settle = guide.steer && stop.yaw !== null && stop.yaw !== undefined;
        this.emit();
      } else {
        guide.at += direction * step;
      }
    }

    // On the path, standing on the floor under it (stairs, uneven ground)
    const point = curve.getPointAt(Math.min(1, guide.at / length), this.guidePoint);
    this.rayOrigin.set(point.x, point.y + STEP_UP_M, point.z);
    const floor = this.grid.raycast(this.rayOrigin, this.down, STEP_UP_M + GUIDE_FLOOR_BELOW_M);
    this.feet.set(point.x, floor ? floor.point.y : point.y, point.z);
    this.eyeY += (this.feet.y + EYE_HEIGHT_M - this.eyeY) * Math.min(1, dt * EYE_SMOOTHING);
    this.camera.position.set(this.feet.x, this.eyeY, this.feet.z);
    // The visitor looks around themselves: standing at a stop, or after dragging on the way
    if (!guide.steer || (guide.target === null && !guide.settle)) return;

    // Which way to look: along the path (forwards or backwards), or the room's view on arrival
    let yaw = guide.yaw;
    let pitch = GUIDE_PITCH;
    if (guide.target === null) {
      yaw = guide.baseYaw;
      if (Math.abs(angleDelta(guide.yaw, yaw)) < 0.01 && Math.abs(guide.pitch - pitch) < 0.01) {
        guide.settle = false; // there: the view is the visitor's
      }
    } else {
      const ahead = curve.getPointAt(
        THREE.MathUtils.clamp((guide.at + direction * GUIDE_LOOK_AHEAD_M) / length, 0, 1),
        this.guideAhead,
      );
      const flat = Math.hypot(ahead.x - point.x, ahead.z - point.z);
      if (flat > 0.05) {
        yaw = Math.atan2(point.x - ahead.x, point.z - ahead.z);
        pitch += Math.atan2(ahead.y - point.y, flat) * 0.5; // up or down the stairs
      }
    }
    const turn = 1 - Math.exp(-GUIDE_TURN_RATE * dt);
    guide.yaw += angleDelta(guide.yaw, yaw) * turn;
    guide.pitch += (pitch - guide.pitch) * turn;
    this.euler.set(guide.pitch, guide.yaw, 0, "YXZ");
    this.camera.quaternion.setFromEuler(this.euler);
  }

  dispose() {
    this.exit();
    this.look.dispose();
  }
}
