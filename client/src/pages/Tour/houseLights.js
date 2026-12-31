// The lamps of a 3D tour, for the evening and the night.
//
// Where they are:
//   1. empty nodes called Light_01, Light_02 ... in the model (docs/3D-PIPELINE.md)
//   2. otherwise one near the ceiling of every main room. Rooms are found by filling the floor plan
//      at 2.3 m: above the doors, so that each room is closed off from the next.
// Lamps throw no shadows and reach a few metres only. A model with many of them shares a small
// number of real lights (MAX_LIGHTS): they go to the lamps closest to the visitor.
//
//   const lights = new HouseLights({ scene, model, levels, grid, touch });
//   lights.set(1, 1);            // brightness 0-1, and the share of the lamps that is on
//   lights.update(dt, camera);   // every frame while any lamp is on
import * as THREE from "three";

const LIGHT_NODE = /^light[_\s-]*\d+/i;
const WARM = 0xffd6a6;
const BRIGHTNESS = 5.5;
const REACH_M = 9;
const DECAY = 1.25; // softer than real lamps (2): no burnt-out spot on the ceiling, no dark corners
const MAX_LIGHTS = 12;
const MAX_LIGHTS_TOUCH = 6;
const FADE_S = 0.35; // a light that moves to another lamp goes out and comes on again
const CHOOSE_EVERY_S = 0.4;

// Finding the rooms
const PLAN_HEIGHT_M = 2.3;
const LAMP_BELOW_CEILING_M = 0.5;
const MAX_CELLS = 3600;
const CELL_M = 0.25;
const MIN_ROOM_M2 = 4;
const BIG_ROOM_M2 = 32; // one more lamp for every so many square metres
const MAX_PER_ROOM = 3;
const MAX_PER_LEVEL = 6;

const DOWN = new THREE.Vector3(0, -1, 0);
const UP = new THREE.Vector3(0, 1, 0);
const EAST = new THREE.Vector3(1, 0, 0);
const SOUTH = new THREE.Vector3(0, 0, 1);

// Does the model's file bring its own lamps? { nodes, painted }. painted: their light is already in
// the model's pictures (extras { painted: true }), so no real light is put there.
export function findLightNodes(model) {
  const nodes = [];
  model.traverse((node) => LIGHT_NODE.test(node.name) && !node.isMesh && nodes.push(node));
  return { nodes, painted: nodes.some((node) => node.userData.painted === true) };
}

// Spots for lamps on one storey, biggest room first: [Vector3]
function lampSpots(box, grid) {
  const width = box.max.x - box.min.x;
  const depth = box.max.z - box.min.z;
  const cell = Math.max(CELL_M, Math.sqrt((width * depth) / MAX_CELLS));
  const nx = Math.floor(width / cell);
  const nz = Math.floor(depth / cell);
  if (nx < 3 || nz < 3) return [];
  const y = box.min.y + PLAN_HEIGHT_M;
  const at = (i, k) =>
    new THREE.Vector3(box.min.x + (i + 0.5) * cell, y, box.min.z + (k + 0.5) * cell);

  // Cells over a floor, and which neighbours they are open to
  const inside = new Uint8Array(nx * nz);
  const open = new Uint8Array(nx * nz); // 1: to the east, 2: to the south
  for (let k = 0; k < nz; k++) {
    for (let i = 0; i < nx; i++) {
      const here = at(i, k);
      if (!grid.raycast(here, DOWN, PLAN_HEIGHT_M + 0.3)) continue;
      const n = k * nx + i;
      inside[n] = 1;
      if (i + 1 < nx && !grid.raycast(here, EAST, cell)) open[n] |= 1;
      if (k + 1 < nz && !grid.raycast(here, SOUTH, cell)) open[n] |= 2;
    }
  }
  const neighbours = (n) => {
    const i = n % nx;
    const list = [];
    if (open[n] & 1) list.push(n + 1);
    if (open[n] & 2) list.push(n + nx);
    if (i > 0 && open[n - 1] & 1) list.push(n - 1);
    if (n >= nx && open[n - nx] & 2) list.push(n - nx);
    return list.filter((m) => inside[m]);
  };

  const seen = new Uint8Array(nx * nz);
  const rooms = [];
  for (let start = 0; start < inside.length; start++) {
    if (!inside[start] || seen[start]) continue;
    const cells = [start];
    seen[start] = 1;
    for (let c = 0; c < cells.length; c++) {
      for (const n of neighbours(cells[c])) {
        if (!seen[n]) {
          seen[n] = 1;
          cells.push(n);
        }
      }
    }
    const area = cells.length * cell * cell;
    if (area >= MIN_ROOM_M2) rooms.push({ cells, area });
  }
  rooms.sort((a, b) => b.area - a.area);

  // How many steps every cell is from a wall
  const fromWall = new Uint16Array(nx * nz);
  let edge = [];
  for (const { cells } of rooms) {
    for (const n of cells) if (neighbours(n).length < 4) edge.push(n);
  }
  edge.forEach((n) => (fromWall[n] = 1));
  while (edge.length) {
    const next = [];
    for (const n of edge) {
      for (const m of neighbours(n)) {
        if (!fromWall[m]) {
          fromWall[m] = fromWall[n] + 1;
          next.push(m);
        }
      }
    }
    edge = next;
  }

  const spots = [];
  for (const { cells, area } of rooms) {
    const count = Math.min(MAX_PER_ROOM, Math.ceil(area / BIG_ROOM_M2));
    // Big rooms are shared out along their longer side
    const xs = cells.map((n) => n % nx);
    const zs = cells.map((n) => Math.floor(n / nx));
    const span = (list) => list.reduce((m, v) => Math.max(m, v), 0) - Math.min(...list);
    const along = span(xs) >= span(zs) ? (n) => n % nx : (n) => Math.floor(n / nx);
    const ordered = [...cells].sort((a, b) => along(a) - along(b));
    for (let s = 0; s < count; s++) {
      const part = ordered.slice(
        Math.floor((s * ordered.length) / count),
        Math.floor(((s + 1) * ordered.length) / count),
      );
      const middleX = part.reduce((sum, n) => sum + (n % nx), 0) / part.length;
      const middleZ = part.reduce((sum, n) => sum + Math.floor(n / nx), 0) / part.length;
      const enough = Math.min(4, Math.max(...part.map((n) => fromWall[n])));
      let best = null;
      let bestDistance = Infinity;
      for (const n of part) {
        if (fromWall[n] < enough) continue; // never right beside a wall if there is a better place
        const distance = Math.hypot((n % nx) - middleX, Math.floor(n / nx) - middleZ);
        if (distance < bestDistance) [best, bestDistance] = [n, distance];
      }
      const spot = at(best % nx, Math.floor(best / nx));
      const ceiling = grid.raycast(spot, UP, 2);
      if (ceiling) {
        spot.y = Math.max(spot.y - 0.5, ceiling.point.y - LAMP_BELOW_CEILING_M);
      }
      spots.push(spot);
    }
  }
  return spots.slice(0, MAX_PER_LEVEL);
}

export class HouseLights {
  constructor({ scene, model, levels, grid, touch }) {
    this.scene = scene;
    this.lamps = []; // { anchor, own (made here), rank (0 = the biggest room of its storey) }
    this.brightness = 0;
    this.share = 0;
    this.sinceChoice = Infinity;
    this.painted = false;

    const found = findLightNodes(model);
    this.painted = found.painted;
    if (!this.painted) {
      if (found.nodes.length) {
        this.lamps = found.nodes.map((anchor, rank) => ({ anchor, rank, own: false }));
      } else {
        const storeys = levels.length
          ? levels.filter((level) => !level.isRoof)
          : [{ box: new THREE.Box3().setFromObject(model), objects: [model] }];
        for (const storey of storeys) {
          lampSpots(storey.box, grid).forEach((spot, rank) => {
            // On a node of its storey: it is lifted and hidden with it in the Floors view
            const anchor = new THREE.Object3D();
            scene.add(anchor);
            anchor.position.copy(spot);
            anchor.updateMatrixWorld(true);
            storey.objects[0].attach(anchor);
            this.lamps.push({ anchor, rank, own: true });
          });
        }
      }
      this.lamps.forEach((lamp) => (lamp.position = new THREE.Vector3()));
    }

    const slots = Math.min(this.lamps.length, touch ? MAX_LIGHTS_TOUCH : MAX_LIGHTS);
    this.slots = Array.from({ length: slots }, () => {
      const light = new THREE.PointLight(WARM, 0, REACH_M, DECAY);
      light.visible = false; // every visible light costs time in every pixel, even a dark one
      scene.add(light);
      return { light, lamp: null, level: 0 };
    });
  }

  // share: below 0.75 only every other lamp is on, starting with the biggest room of each storey
  set(brightness, share) {
    this.brightness = brightness;
    this.share = share;
    const on = brightness > 0.001;
    for (const slot of this.slots) slot.light.visible = on;
  }

  static shown(object) {
    for (let node = object; node; node = node.parent) if (!node.visible) return false;
    return true;
  }

  update(dt, camera) {
    if (this.brightness <= 0.001 || !this.slots.length) return;
    this.sinceChoice += dt;
    for (const lamp of this.lamps) {
      lamp.anchor.getWorldPosition(lamp.position);
      lamp.lit = (this.share > 0.75 || lamp.rank % 2 === 0) && HouseLights.shown(lamp.anchor);
    }
    if (this.sinceChoice > CHOOSE_EVERY_S) {
      this.sinceChoice = 0;
      const wanted = this.lamps
        .filter((lamp) => lamp.lit)
        .sort(
          (a, b) =>
            a.position.distanceToSquared(camera.position) -
            b.position.distanceToSquared(camera.position),
        )
        .slice(0, this.slots.length);
      for (const slot of this.slots) slot.leaving = slot.lamp && !wanted.includes(slot.lamp);
      this.waiting = wanted.filter((lamp) => !this.slots.some((slot) => slot.lamp === lamp));
    }
    for (const slot of this.slots) {
      if ((slot.leaving && slot.level === 0) || !slot.lamp) {
        slot.lamp = this.waiting?.shift() ?? null;
        slot.leaving = false;
        // The first lamps of all come on with the evening itself, not after it
        slot.level = this.started ? 0 : 1;
      }
      const target = slot.lamp && !slot.leaving && slot.lamp.lit ? 1 : 0;
      const step = dt / FADE_S;
      slot.level = Math.max(0, Math.min(1, slot.level + Math.sign(target - slot.level) * step));
      if (Math.abs(target - slot.level) < step) slot.level = target;
      if (slot.lamp) slot.light.position.copy(slot.lamp.position);
      slot.light.intensity = BRIGHTNESS * this.brightness * slot.level;
    }
    this.started = true;
  }

  dispose() {
    for (const { light } of this.slots) this.scene.remove(light);
    for (const lamp of this.lamps) if (lamp.own) lamp.anchor.removeFromParent();
    this.lamps = [];
    this.slots = [];
  }
}
