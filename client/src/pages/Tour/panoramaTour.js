// 360° photo walkthrough, the way Matterport or RealTourVision tours work: the visitor stands on a
// spot and looks around its photo-real 360° picture, and steps to a nearby spot by clicking its
// circle on the floor (or anywhere towards it). Between two spots the camera glides through the 3D
// model while the next picture fades in, so the move feels like walking, not a slideshow.
//
// A spot is a node of the model whose glTF extras have "panorama" (see panoramas.js: an
// equirectangular JPEG taken at eye height above the node, its centre facing -Z) and "links": the
// names of the nodes a visitor can step to from it. Its room is extras "room", or read from the
// node's name (Walk_05_Living_room -> "Living room"). A node turned about Y sets the first look.
//
// Spots with pictures of other times ("panoramaTimes") follow the tour's time of day: the picture
// fades over on the spot, and the visitor keeps looking the same way.
import { TOUR_TIME } from "@realestate/shared";
import * as THREE from "three";
import { pictureUrls } from "./panoramas.js";

const EYE_M = 1.6; // the pictures are taken this high above the node
const MOVE_S = 0.9; // the glide from one spot to the next
const FADE_OUT_S = 0.3; // the old picture is gone this soon after the glide starts...
const FADE_IN_S = 0.35; // ...and the new one is in by the end
const FADE_TIME_S = 0.8; // from one time of day to another, on the same spot
const KEEP = 5; // pictures kept in memory (a 4096 px one takes about 90 MB of graphics memory)
const SPHERE_RADIUS = 10;
const FOV_START = 75;
const FOV_MIN = 35;
const FOV_MAX = 90;
const LOOK_SPEED = 0.0045; // radians per pixel dragged, at FOV_START
const CLICK_TOLERANCE_PX = 6;
const AIM_DEG = 16; // a click this close (in angle) to a neighbour's spot steps there
const MARKER_COLOR = 0xffffff;
const MARKER_MAX_RISE_M = 2.5;

const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

function roomFromName(name) {
  if (name === "Spawn_Outside") return "Outside";
  const match = /^(?:Walk|Pano)_\d+_(.+)$/.exec(name);
  return match ? match[1].replace(/_/g, " ") : "";
}

// [{ name, room, feet: Vector3, urls: { day, … }, links: [names], yaw: number | null }] for every
// node with a panorama and links. detailed: use the sharper pictures (panoramaDetailed) if any.
export function findTourSpots(model, tourUrl, detailed) {
  const base = new URL(tourUrl, window.location.href);
  const spots = [];
  model.updateMatrixWorld(true);
  model.traverse((node) => {
    const { panorama, links, room } = node.userData;
    if (typeof panorama !== "string" || !Array.isArray(links) || !links.length) return;
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(
      node.getWorldQuaternion(new THREE.Quaternion()),
    );
    const turned = Math.abs(forward.y) < 0.9999 && Math.hypot(forward.x, forward.z + 1) > 1e-4;
    spots.push({
      name: node.name,
      room: typeof room === "string" ? room : roomFromName(node.name),
      feet: node.getWorldPosition(new THREE.Vector3()),
      urls: pictureUrls(node.userData, base, detailed),
      links: links.filter((link) => typeof link === "string"),
      yaw: turned ? Math.atan2(-forward.x, -forward.z) : null,
    });
  });
  // Only links to spots that exist
  const names = new Set(spots.map((spot) => spot.name));
  for (const spot of spots) spot.links = spot.links.filter((link) => names.has(link));
  return spots.filter((spot) => spot.links.length);
}

// Floor plans for the map (optional): a node's extras "panoramaPlans": [{ image, ylo, yhi, x0, z0,
// x1, z1 }], a picture of the floor seen from above (the street at +Z, at the bottom) covering x0..x1
// and z0..z1, for the floor whose spots stand between heights ylo and yhi (metres).
export function findTourPlans(model, tourUrl) {
  const base = new URL(tourUrl, window.location.href);
  const plans = [];
  model.traverse((node) => {
    const list = node.userData.panoramaPlans;
    if (!Array.isArray(list)) return;
    for (const plan of list) {
      const numbers = ["ylo", "yhi", "x0", "z0", "x1", "z1"];
      if (typeof plan?.image !== "string" || !numbers.every((k) => Number.isFinite(plan[k])))
        continue;
      plans.push({ ...plan, url: new URL(plan.image, base).href });
    }
  });
  return plans;
}

// The spots seen from above, floor by floor, for the map in Tour.jsx. Spots more than FLOOR_GAP_M
// apart in height are on different floors; a spot alone at its height (on the stairs) goes with
// the floor below it.
const FLOOR_GAP_M = 1.2;

function makeMap(spots, plans) {
  const byHeight = [...spots].sort((a, b) => a.feet.y - b.feet.y);
  const groups = [];
  for (const spot of byHeight) {
    const last = groups.at(-1);
    if (last && spot.feet.y - last.at(-1).feet.y <= FLOOR_GAP_M) last.push(spot);
    else groups.push([spot]);
  }
  for (let i = groups.length - 1; i >= 0; i--) {
    if (groups.length > 1 && groups[i].length === 1) {
      const into = groups[i - 1] ?? groups[i + 1];
      into.push(...groups[i]);
      groups.splice(i, 1);
    }
  }
  const floorOf = new Map();
  groups.forEach((group, floor) => group.forEach((spot) => floorOf.set(spot.name, floor)));
  const links = [];
  for (const spot of spots) {
    for (const link of spot.links) {
      if (spot.name < link && floorOf.get(spot.name) === floorOf.get(link))
        links.push([spot.name, link]);
    }
  }
  // Each floor's plan: the one whose height range holds the floor's spots (most of them)
  const floorPlans = groups.map((group) => {
    const middle = group.map((spot) => spot.feet.y).sort((a, b) => a - b)[group.length >> 1];
    const plan = plans.find((p) => middle >= p.ylo && middle < p.yhi);
    return plan ? { url: plan.url, x0: plan.x0, z0: plan.z0, x1: plan.x1, z1: plan.z1 } : null;
  });
  return {
    floors: groups.length,
    floorOf,
    plans: floorPlans,
    spots: spots.map((spot) => ({
      name: spot.name,
      room: spot.room,
      x: spot.feet.x,
      z: spot.feet.z,
      floor: floorOf.get(spot.name),
    })),
    links,
  };
}

export class PanoramaTour {
  // onChange({ active, name, room, count, loading, times (are there pictures of other times of
  //            day), rooms: [{ room, name }],
  //            map: { floors, plans, spots: [{ name, room, x, z, floor }], links: [[a, b]] }, floor })
  constructor({ scene, camera, renderer, spots, plans = [], onChange }) {
    this.scene = scene;
    this.camera = camera;
    this.domElement = renderer.domElement;
    this.anisotropy = renderer.capabilities.getMaxAnisotropy();
    this.spots = spots;
    this.byName = new Map(spots.map((spot) => [spot.name, spot]));
    this.onChange = onChange;
    this.active = false;
    this.current = null;
    this.time = TOUR_TIME.DAY;
    this.times = spots.some((spot) => Object.keys(spot.urls).length > 1);
    // { from, to, url (the picture of "to"), t, started, sameSpot (only the time of day changes) }
    this.move = null;
    this.yaw = 0;
    this.pitch = 0;
    this.loader = new THREE.TextureLoader();
    this.cache = new Map(); // url -> { texture, loading, failed, used, waiters }
    this.queue = []; // urls to load next, one at a time
    this.loading = false;
    this.drag = null;
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();

    // Rooms in walking order, each with its first spot (for the room list)
    this.rooms = [];
    const sorted = [...spots].sort((a, b) => this.order(a) - this.order(b));
    for (const spot of sorted) {
      if (spot.room && !this.rooms.some((r) => r.room === spot.room)) {
        this.rooms.push({ room: spot.room, name: spot.name });
      }
    }

    this.map = makeMap(spots, plans);

    // Two picture spheres: the one shown, and the next one fading in. Seen from inside (mirrored),
    // turned so the picture's centre faces -Z, drawn over everything.
    this.spheres = [0, 1].map(() => {
      const geometry = new THREE.SphereGeometry(SPHERE_RADIUS, 96, 48);
      geometry.scale(-1, 1, 1);
      const material = new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthTest: false,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.rotation.y = -Math.PI / 2;
      mesh.renderOrder = 1000;
      mesh.frustumCulled = false;
      mesh.visible = false;
      scene.add(mesh);
      return mesh;
    });

    // Circles on the floor where the visitor can step to
    this.markers = new THREE.Group();
    this.markers.renderOrder = 1001;
    this.markers.visible = false;
    scene.add(this.markers);
    this.ringGeometry = new THREE.RingGeometry(0.2, 0.27, 48).rotateX(-Math.PI / 2);
    this.discGeometry = new THREE.CircleGeometry(0.2, 48).rotateX(-Math.PI / 2);

    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerUp = this.handlePointerUp.bind(this);
    this.handleWheel = this.handleWheel.bind(this);
  }

  // Outside first, then the guided stops' order (Walk_NN), then the other spots (Pano_NN)
  order(spot) {
    if (spot.name === "Spawn_Outside") return -1;
    const n = Number(/^(?:Walk|Pano)_(\d+)/.exec(spot.name)?.[1] ?? 999);
    return spot.name.startsWith("Walk_") ? n : 100 + n;
  }

  get count() {
    return this.spots.length;
  }

  // Standing on a spot, its picture covers the whole view: the model behind it need not be drawn
  get covering() {
    return this.active && Boolean(this.current) && (!this.move || Boolean(this.move.sameSpot));
  }

  // On the way somewhere. While the picture of another time is still loading, the visitor may go on
  get busy() {
    return Boolean(this.move) && !(this.move.sameSpot && !this.move.started);
  }

  // The spot's picture at this time of day, or its day picture
  urlOf(spot) {
    return spot.urls[this.time] ?? spot.urls[TOUR_TIME.DAY];
  }

  // ----- in / out -----

  enter(name) {
    if (this.active) return;
    const start =
      this.byName.get(name) ??
      this.byName.get("Spawn_Outside") ??
      [...this.spots].sort((a, b) => this.order(a) - this.order(b))[0];
    if (!start) return;
    this.active = true;
    this.savedFov = this.camera.fov;
    this.camera.fov = FOV_START;
    this.camera.updateProjectionMatrix();
    this.camera.rotation.order = "YXZ";
    this.yaw = start.yaw ?? 0;
    this.pitch = 0;
    this.domElement.addEventListener("pointerdown", this.handlePointerDown);
    this.domElement.addEventListener("pointermove", this.handlePointerMove);
    this.domElement.addEventListener("pointerup", this.handlePointerUp);
    this.domElement.addEventListener("wheel", this.handleWheel, { passive: false });
    this.jump(start);
  }

  exit() {
    if (!this.active) return;
    this.active = false;
    this.move = null;
    this.current = null;
    this.shownUrl = null;
    this.spheres.forEach((sphere) => {
      sphere.visible = false;
      sphere.material.opacity = 0;
    });
    this.clearMarkers();
    this.camera.fov = this.savedFov ?? this.camera.fov;
    this.camera.updateProjectionMatrix();
    this.domElement.removeEventListener("pointerdown", this.handlePointerDown);
    this.domElement.removeEventListener("pointermove", this.handlePointerMove);
    this.domElement.removeEventListener("pointerup", this.handlePointerUp);
    this.domElement.removeEventListener("wheel", this.handleWheel);
    this.domElement.style.cursor = "";
    this.notify();
  }

  // ----- moving between spots -----

  // Step to a linked spot: glide there through the model
  goTo(name) {
    const to = this.byName.get(name);
    if (!this.active || !to || this.busy || to === this.current) return;
    this.startMove({ from: this.current, to });
  }

  // Straight to a spot (the room list, the first spot): the picture swaps where you stand
  jump(spot) {
    this.startMove({ from: null, to: spot });
  }

  // TOUR_TIME: on the spot, the picture of that time fades in over the one shown
  setTime(time) {
    if (time === this.time) return;
    this.time = time;
    // Pictures of the old time that nobody is waiting for need not load any more
    const waiting = this.move?.sameSpot ? null : this.move?.url;
    for (const url of this.queue) if (url !== waiting) this.cache.delete(url);
    this.queue = this.queue.filter((url) => url === waiting);
    // On the way somewhere the old picture still arrives, then arrive() comes back here
    if (this.active && this.current && !this.busy) this.followTime();
  }

  followTime() {
    this.move = null;
    if (this.urlOf(this.current) === this.shownUrl) {
      this.arrive(this.current);
      return;
    }
    this.startMove({ from: null, to: this.current, sameSpot: true });
  }

  startMove(move) {
    this.move = { ...move, url: this.urlOf(move.to), t: 0, started: false };
    if (!move.sameSpot) this.clearMarkers();
    this.request(this.move.url, true);
    this.notify();
  }

  // From the map: glide there when it is next to this spot, else straight there
  goToSpot(name) {
    const spot = this.byName.get(name);
    if (!spot || !this.active || this.busy || spot === this.current) return;
    if (this.current?.links.includes(name)) {
      this.goTo(name);
      return;
    }
    if (spot.yaw !== null) this.yaw = spot.yaw;
    this.jump(spot);
  }

  jumpToRoom(room) {
    const entry = this.rooms.find((r) => r.room === room);
    const spot = entry && this.byName.get(entry.name);
    if (!spot || !this.active || this.busy || spot === this.current) return;
    if (spot.yaw !== null) this.yaw = spot.yaw; // the room's own first look
    this.jump(spot);
  }

  eye(spot, target = new THREE.Vector3()) {
    return target.copy(spot.feet).setY(spot.feet.y + EYE_M);
  }

  arrive(spot) {
    this.current = spot;
    this.move = null;
    const [shown, other] = this.spheres;
    shown.material.opacity = 1;
    shown.visible = true;
    other.visible = false;
    other.material.opacity = 0;
    this.eye(spot, this.camera.position);
    shown.position.copy(this.camera.position);
    shown.renderOrder = 1000;
    this.showMarkers(spot);
    if (this.shownUrl !== this.urlOf(spot)) {
      this.followTime(); // the time of day changed on the way here
      return;
    }
    // Load the neighbours' pictures ahead, nearest first
    [...spot.links]
      .map((link) => this.byName.get(link))
      .sort((a, b) => a.feet.distanceTo(spot.feet) - b.feet.distanceTo(spot.feet))
      .forEach((next) => this.request(this.urlOf(next)));
    this.notify();
  }

  // Once per frame while active
  update(dt) {
    if (!this.active) return;
    const move = this.move;
    if (move) {
      const entry = this.cache.get(move.url);
      if (!move.started) {
        if (entry?.failed) {
          this.move = null; // no picture: stay where you are
          if (this.current) this.showMarkers(this.current);
          this.notify();
        } else if (entry?.texture) {
          // Next picture on the second sphere, at the new spot
          const [shown, next] = this.spheres;
          next.material.map = entry.texture;
          next.material.needsUpdate = true;
          next.material.opacity = 0;
          next.visible = true;
          next.renderOrder = 1000.5; // over the one shown, below the circles
          this.eye(move.to, next.position);
          move.started = true;
          if (!move.from && !move.sameSpot) shown.material.opacity = 0;
        }
      } else {
        const duration = move.from ? MOVE_S : move.sameSpot ? FADE_TIME_S : FADE_IN_S;
        move.t = Math.min(1, move.t + dt / duration);
        const [shown, next] = this.spheres;
        if (move.from) {
          const k = easeInOut(move.t);
          const a = this.eye(move.from);
          const b = this.eye(move.to);
          this.camera.position.lerpVectors(a, b, k);
          const out = move.t * (MOVE_S / FADE_OUT_S);
          shown.material.opacity = THREE.MathUtils.clamp(1 - out, 0, 1);
          const inStart = 1 - FADE_IN_S / MOVE_S;
          next.material.opacity = THREE.MathUtils.clamp((move.t - inStart) / (1 - inStart), 0, 1);
        } else {
          this.eye(move.to, this.camera.position);
          next.material.opacity = move.t;
        }
        shown.visible = shown.material.opacity > 0;
        if (move.t >= 1) {
          this.spheres.reverse(); // the next sphere is now the one shown
          this.cache.get(move.url).used = performance.now();
          this.shownUrl = move.url;
          this.arrive(move.to);
        }
      }
    }
    this.camera.rotation.set(this.pitch, this.yaw, 0, "YXZ");
    this.pumpQueue();
  }

  // ----- the circles -----

  showMarkers(spot) {
    this.clearMarkers();
    for (const link of spot.links) {
      const to = this.byName.get(link);
      // A spot on the stairs gets its circle on its step; a whole floor up or down has none
      // (clicking towards it still goes there)
      if (Math.abs(to.feet.y - spot.feet.y) > MARKER_MAX_RISE_M) continue;
      const ring = new THREE.Mesh(
        this.ringGeometry,
        new THREE.MeshBasicMaterial({
          color: MARKER_COLOR,
          transparent: true,
          opacity: 0.85,
          depthTest: false,
          depthWrite: false,
          fog: false,
          toneMapped: false,
        }),
      );
      const disc = new THREE.Mesh(
        this.discGeometry,
        new THREE.MeshBasicMaterial({
          color: MARKER_COLOR,
          transparent: true,
          opacity: 0.18,
          depthTest: false,
          depthWrite: false,
          fog: false,
          toneMapped: false,
        }),
      );
      const marker = new THREE.Group();
      marker.add(disc, ring);
      marker.position.copy(to.feet).setY(to.feet.y + 0.02);
      marker.userData.spot = link;
      ring.renderOrder = disc.renderOrder = 1001;
      this.markers.add(marker);
    }
    this.markers.visible = true;
  }

  clearMarkers() {
    for (const marker of [...this.markers.children]) {
      marker.children.forEach((mesh) => mesh.material.dispose());
      this.markers.remove(marker);
    }
    this.markers.visible = false;
    this.hovered = null;
  }

  setHovered(marker) {
    if (this.hovered === marker) return;
    if (this.hovered) this.hovered.scale.setScalar(1);
    this.hovered = marker;
    if (marker) marker.scale.setScalar(1.25);
    this.domElement.style.cursor = marker ? "pointer" : "";
  }

  // ----- input -----

  setPointer(event) {
    const rect = this.domElement.getBoundingClientRect();
    this.pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(this.pointer, this.camera);
  }

  markerUnder(event) {
    this.setPointer(event);
    const hit = this.raycaster.intersectObjects(this.markers.children, true)[0];
    let node = hit?.object;
    while (node && !node.userData.spot) node = node.parent;
    return node ?? null;
  }

  handlePointerDown(event) {
    this.drag = { x: event.clientX, y: event.clientY, lastX: event.clientX, lastY: event.clientY };
    this.domElement.setPointerCapture?.(event.pointerId);
  }

  handlePointerMove(event) {
    if (!this.drag) {
      if (event.pointerType === "mouse" && !this.busy) this.setHovered(this.markerUnder(event));
      return;
    }
    const speed = LOOK_SPEED * (this.camera.fov / FOV_START);
    this.yaw += (event.clientX - this.drag.lastX) * speed;
    this.pitch += (event.clientY - this.drag.lastY) * speed;
    this.pitch = THREE.MathUtils.clamp(this.pitch, -1.45, 1.45);
    this.drag.lastX = event.clientX;
    this.drag.lastY = event.clientY;
  }

  handlePointerUp(event) {
    const drag = this.drag;
    this.drag = null;
    if (!drag || this.busy || !this.current) return;
    if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) > CLICK_TOLERANCE_PX) return;
    const marker = this.markerUnder(event);
    if (marker) {
      this.goTo(marker.userData.spot);
      return;
    }
    // Clicked near a neighbour (its floor spot, or its eye for the stairs): step there
    const eye = this.camera.position;
    const ray = this.raycaster.ray.direction;
    let best = null;
    let bestAngle = THREE.MathUtils.degToRad(AIM_DEG);
    for (const link of this.current.links) {
      const to = this.byName.get(link);
      for (const point of [to.feet, this.eye(to)]) {
        const angle = ray.angleTo(point.clone().sub(eye));
        if (angle < bestAngle) {
          bestAngle = angle;
          best = link;
        }
      }
    }
    if (best) this.goTo(best);
  }

  handleWheel(event) {
    event.preventDefault();
    this.camera.fov = THREE.MathUtils.clamp(
      this.camera.fov + event.deltaY * 0.03,
      FOV_MIN,
      FOV_MAX,
    );
    this.camera.updateProjectionMatrix();
  }

  // Turn the view by keyboard (arrows) or buttons
  turn(radians) {
    this.yaw += radians;
  }

  // ----- pictures -----

  // urgent: load it next (the visitor is waiting for it)
  request(url, urgent = false) {
    const cached = this.cache.get(url);
    if (cached) {
      cached.used = performance.now();
      return cached;
    }
    const entry = { texture: null, loading: false, failed: false, used: performance.now() };
    this.cache.set(url, entry);
    if (urgent) this.queue.unshift(url);
    else this.queue.push(url);
    this.pumpQueue();
    return entry;
  }

  pumpQueue() {
    if (this.loading || !this.queue.length) return;
    const url = this.queue.shift();
    const entry = this.cache.get(url);
    if (!entry || entry.texture || entry.failed) return;
    entry.loading = true;
    this.loading = true;
    this.notify();
    this.loader.load(
      url,
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = this.anisotropy;
        entry.texture = texture;
        entry.loading = false;
        this.loading = false;
        this.evict();
        this.notify();
      },
      undefined,
      () => {
        entry.loading = false;
        entry.failed = true; // left in the cache, so it is not asked for again
        this.loading = false;
        this.notify();
      },
    );
  }

  // Keep only the pictures used last (never one on a sphere, nor one the visitor is waiting for)
  evict() {
    const inUse = new Set(this.spheres.map((sphere) => sphere.material.map));
    const waiting = this.move?.url;
    const loaded = [...this.cache.entries()].filter(([, entry]) => entry.texture);
    loaded.sort((a, b) => b[1].used - a[1].used);
    for (const [url, entry] of loaded.slice(KEEP)) {
      if (inUse.has(entry.texture) || url === waiting) continue;
      entry.texture.dispose();
      this.cache.delete(url);
    }
  }

  notify() {
    const spot = this.move?.to ?? this.current;
    const waiting = this.move && !this.move.started;
    this.onChange?.({
      active: this.active,
      name: spot?.name ?? null,
      room: spot?.room ?? "",
      rooms: this.rooms,
      map: this.map,
      floor: spot ? this.map.floorOf.get(spot.name) : 0,
      count: this.count,
      times: this.times,
      loading: Boolean(waiting),
    });
  }

  dispose() {
    this.exit();
    this.spheres.forEach((sphere) => {
      this.scene.remove(sphere);
      sphere.geometry.dispose();
      sphere.material.dispose();
    });
    this.scene.remove(this.markers);
    this.ringGeometry.dispose();
    this.discGeometry.dispose();
    for (const entry of this.cache.values()) entry.texture?.dispose();
    this.cache.clear();
  }
}
