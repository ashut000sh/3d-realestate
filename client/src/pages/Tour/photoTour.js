// Photo walkthrough with a 3D depth effect (docs/3D-PIPELINE.md, "Photo walkthrough").
//
// Each stop is one photo plus a depth picture of it (white = near). The photo is drawn on a finely
// divided plane whose points are pushed toward the camera by that depth, so when the camera sways
// a little (mouse, drag or a slow idle drift) near things move against far things, like standing
// in the room. Arrows walk to the next photo: the camera dollies toward the arrow while the next
// photo fades in and settles. Info points open a close-up card.
//
// tour.json: { title, start, rooms: [name], views: [{ id, name, room, image, depth, thumb,
//   links: [{ to, u, v, label } | { to, edge: "left" | "right", label }],
//   info: [{ u, v, title, text, image }] }] }
// u, v: the spot in the photo, 0..1 from its top-left corner.
//
// With a "model" (dollhouse.js) and each stop's place on it ("at", "look", optional "h"), the tour
// works like a scanned tour: it opens on a 3D dollhouse of the house and flies in to the first
// stop, walking from stop to stop flies through the model while one photo fades into the next,
// and the Dollhouse and Floor plan views show a disc wherever photos were taken.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { Dollhouse } from "./dollhouse.js";

const FOV = 50;
const SEGMENTS = 200; // plane points across (the depth is sampled at each)
const DEPTH = 0.15; // how far the nearest things come forward, as a share of the photo height
const SWAY = 0.035; // how far the camera sways, as a share of the photo height
const COVER = 0.93; // the camera stands a little closer than "just fills the screen", so swaying never shows an edge
const MOVE_MS = 1150;
const MAX_ZOOM = 1.8;
const EDGE_GAP = 140; // px kept clear at the sides for the turn buttons
const TURN_DRAG = 70; // px dragged past the photo's edge that turns to the next view (a side link)
const EYE_FOV = 62; // the camera inside the model, standing at a stop
const HOUSE_FOV = 42; // the camera of the Dollhouse and Floor plan views
const INTRO_MS = 2200; // the dollhouse shows this long before flying in to the first stop

const VERTEX = /* glsl */ `
  uniform sampler2D depthMap;
  uniform float depthScale;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    p.z += texture2D(depthMap, uv).r * depthScale;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D map;
  uniform float opacity;
  varying vec2 vUv;
  void main() {
    gl_FragColor = vec4(texture2D(map, vUv).rgb, opacity);
    #include <colorspace_fragment>
  }
`;

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load ${url}`));
    img.src = url;
  });
}

// One stop: its plane, textures and the depth values (for placing arrows at the right depth)
class Stop {
  constructor(view, photo, depthImg) {
    this.view = view;
    this.aspect = photo.width / photo.height;
    const map = new THREE.Texture(photo);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    map.needsUpdate = true;
    const depthMap = new THREE.Texture(depthImg);
    depthMap.minFilter = THREE.LinearFilter;
    depthMap.generateMipmaps = false;
    depthMap.needsUpdate = true;
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        map: { value: map },
        depthMap: { value: depthMap },
        depthScale: { value: DEPTH },
        opacity: { value: 1 },
      },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
    });
    const rows = Math.max(8, Math.round(SEGMENTS / this.aspect));
    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(this.aspect, 1, SEGMENTS, rows),
      this.material,
    );
    this.scene = new THREE.Scene();
    this.scene.add(this.mesh);

    // Depth values on a small grid, to put each arrow on the surface it points at
    const canvas = document.createElement("canvas");
    canvas.width = 96;
    canvas.height = Math.max(8, Math.round(96 / this.aspect));
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(depthImg, 0, 0, canvas.width, canvas.height);
    this.depth = {
      w: canvas.width,
      h: canvas.height,
      data: ctx.getImageData(0, 0, canvas.width, canvas.height).data,
    };
  }

  // The 3D point for a spot (u, v) in the photo
  point(u, v) {
    const { w, h, data } = this.depth;
    const x = Math.min(w - 1, Math.max(0, Math.round(u * (w - 1))));
    const y = Math.min(h - 1, Math.max(0, Math.round(v * (h - 1))));
    const d = data[(y * w + x) * 4] / 255;
    return new THREE.Vector3((u - 0.5) * this.aspect, 0.5 - v, d * DEPTH);
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.material.uniforms.map.value.dispose();
    this.material.uniforms.depthMap.value.dispose();
    this.material.dispose();
  }
}

export class PhotoTour {
  // callbacks: onLoaded(tour), onError(error), onChange({ id, name, room, index, count, moving }),
  //            onInfo(info)
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;
    this.stops = new Map(); // id -> Promise<Stop>
    this.current = null; // Stop on screen
    this.next = null; // Stop fading in
    this.move = null; // { start, from, to, link }
    this.pan = new THREE.Vector2(); // where the camera looks, in photo units from its centre
    this.zoom = 1;
    this.sway = new THREE.Vector2(); // -1..1, eased toward swayTarget
    this.swayTarget = new THREE.Vector2();
    this.lastPointer = 0;
    this.drag = null;
    this.destroyed = false;
    this.mode = "inside"; // inside | dollhouse | plan
    this.flight = null; // a camera move through the dollhouse (see fly)
    this.house = null;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0x0e1714);
    this.renderer.autoClear = false;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; // the dollhouse only (the photos' shader skips it)
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.touchAction = "none";
    this.renderer.domElement.style.cursor = "grab";
    container.appendChild(this.renderer.domElement);
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.01, 20);
    this.houseCamera = new THREE.PerspectiveCamera(HOUSE_FOV, 1, 0.2, 600);

    // Arrows and info points are HTML, placed over the photo every frame
    this.layer = document.createElement("div");
    this.layer.className = "photo-tour-spots";
    container.appendChild(this.layer);

    this.onResize = () => this.resize();
    window.addEventListener("resize", this.onResize);
    this.bindPointer();
    this.resize();
    this.frame = this.frame.bind(this);
    this.raf = requestAnimationFrame(this.frame);
  }

  async load(url) {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Tour file ${response.status}`);
      this.tour = await response.json();
      this.base = url.slice(0, url.lastIndexOf("/") + 1);
      this.views = new Map(this.tour.views.map((view) => [view.id, view]));
      this.order = this.tour.views.map((view) => view.id);
      const first = await this.stop(this.tour.start ?? this.order[0]);
      if (this.destroyed) return;
      this.show(first);
      if (this.tour.model) this.setupHouse();
      this.callbacks.onLoaded?.(this.tour);
      this.callbacks.onMode?.(this.mode);
    } catch (error) {
      if (!this.destroyed) this.callbacks.onError?.(error);
    }
  }

  file(name) {
    return this.base + name;
  }

  // Load a stop once; later calls get the same promise
  stop(id) {
    if (!this.stops.has(id)) {
      const view = this.views.get(id);
      const promise = Promise.all([
        loadImage(this.file(view.image)),
        loadImage(this.file(view.depth)),
      ]).then(([photo, depthImg]) => new Stop(view, photo, depthImg));
      promise.catch(() => this.stops.delete(id));
      this.stops.set(id, promise);
    }
    return this.stops.get(id);
  }

  show(stop) {
    this.current = stop;
    this.pan.set(0, 0);
    this.zoom = 1;
    this.buildSpots();
    this.report(false);
    // Get the places the arrows lead to ready, so walking there starts at once
    for (const link of stop.view.links ?? []) this.stop(link.to).catch(() => {});
    // Free stops that are far away (keeps memory low on phones)
    if (this.stops.size > 8) {
      const keep = new Set([stop.view.id, ...(stop.view.links ?? []).map((link) => link.to)]);
      for (const [id, promise] of this.stops) {
        if (keep.has(id)) continue;
        this.stops.delete(id);
        promise
          .then((old) => old !== this.current && old !== this.next && old.dispose())
          .catch(() => {});
      }
    }
  }

  report(moving) {
    const view = (moving && this.move?.toView) || this.current.view;
    this.callbacks.onChange?.({
      id: view.id,
      name: view.name,
      room: view.room,
      index: this.order.indexOf(view.id),
      count: this.order.length,
      moving,
    });
  }

  // Walk to another stop. link: the arrow used (the camera moves toward it), or null.
  async go(id, link = null) {
    if (this.flight || this.move || !this.current || !this.views.has(id)) return;
    if (this.mode !== "inside") return this.enter(id);
    if (id === this.current.view.id) return;
    const toView = this.views.get(id);
    if (this.house && this.current.view.at && toView.at) return this.walkThrough(toView);
    this.move = { start: 0, link, toView, ready: false };
    this.clearSpots();
    this.report(true);
    try {
      this.next = await this.stop(id);
    } catch (error) {
      this.move = null;
      this.buildSpots();
      this.report(false);
      this.callbacks.onError?.(error);
      return;
    }
    if (this.destroyed) return;
    const aim = link && link.u !== undefined ? this.current.point(link.u, link.v) : null;
    const side = link?.edge === "left" ? -1 : link?.edge === "right" ? 1 : 0;
    this.move = {
      ...this.move,
      start: performance.now(),
      aim,
      side,
      fromPan: this.pan.clone(),
      fromZoom: this.zoom,
    };
  }

  // Next / previous in the tour's order (keyboard and the Next / Back buttons)
  step(direction) {
    if (!this.current) return;
    this.intro = null;
    const index = this.order.indexOf(this.current.view.id);
    const id =
      this.mode === "inside"
        ? this.order[(index + direction + this.order.length) % this.order.length]
        : this.current.view.id; // from the dollhouse, Next goes back in where you were
    const link = (this.current.view.links ?? []).find((item) => item.to === id) ?? null;
    this.go(id, link);
  }

  // ----- the dollhouse -----

  setupHouse() {
    const model = this.tour.model;
    this.house = new Dollhouse(model, this.base);
    // One disc per place photos were taken (stops taken from the same place share it)
    const spots = new Map();
    for (const view of this.tour.views) {
      if (!view.at) continue;
      const key = view.at.join(",");
      if (!spots.has(key))
        spots.set(key, { key, x: view.at[0], y: view.at[1], ground: 0, first: view });
    }
    this.house.setSpots([...spots.values()]);
    this.controls = new OrbitControls(this.houseCamera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.enabled = false;
    this.controls.addEventListener("start", () => {
      this.intro = null;
    });
    const r = Math.max(...model.size) * 1.15;
    const target = new THREE.Vector3(model.center[0], 2, model.center[1]);
    const offset = new THREE.Vector3().setFromSphericalCoords(r, 0.92, -0.5);
    this.orbit = { pos: target.clone().add(offset), target, fov: HOUSE_FOV };
    // Open on the dollhouse, turning slowly, then fly in to the first stop
    this.mode = "dollhouse";
    this.configureControls();
    this.setPose(this.houseCamera, {
      pos: target.clone().add(offset.clone().multiplyScalar(1.25)),
      target,
      fov: HOUSE_FOV,
    });
    this.clearSpots();
    this.intro = { until: performance.now() + INTRO_MS };
  }

  // Where the camera stands for a stop: at the place it was taken, looking its way
  eye(view) {
    const model = this.tour.model;
    const pos = new THREE.Vector3(view.at[0], view.h ?? model.eye, view.at[1]);
    const yaw =
      view.look !== undefined
        ? THREE.MathUtils.degToRad(view.look)
        : Math.atan2(model.center[0] - view.at[0], view.at[1] - model.center[1]);
    const pitch = view.h ? -0.55 : -0.05;
    return { pos, yaw, pitch, fov: EYE_FOV };
  }

  lookPoint(pose) {
    if (pose.target) return pose.target;
    const c = Math.cos(pose.pitch);
    return pose.pos
      .clone()
      .add(
        new THREE.Vector3(
          Math.sin(pose.yaw) * c,
          Math.sin(pose.pitch),
          -Math.cos(pose.yaw) * c,
        ).multiplyScalar(10),
      );
  }

  setPose(camera, pose) {
    camera.position.copy(pose.pos);
    camera.fov = pose.fov;
    camera.updateProjectionMatrix();
    camera.lookAt(this.lookPoint(pose));
    camera.updateMatrixWorld();
  }

  cameraPose() {
    const camera = this.houseCamera;
    const target = this.controls?.enabled
      ? this.controls.target.clone()
      : camera.position
          .clone()
          .add(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(10));
    return { pos: camera.position.clone(), target, fov: camera.fov };
  }

  planPose() {
    const model = this.tour.model;
    const tan = Math.tan(THREE.MathUtils.degToRad(HOUSE_FOV / 2));
    const fit = Math.max(
      model.size[1] / 2 / tan,
      model.size[0] / 2 / (tan * this.houseCamera.aspect),
    );
    const target = new THREE.Vector3(model.size[0] / 2, 0, model.size[1] / 2);
    return {
      pos: target.clone().add(new THREE.Vector3(0, fit * 1.12, 0.01)),
      target,
      fov: HOUSE_FOV,
    };
  }

  // A camera move between two poses: eye to eye turns along the shorter way round
  path(from, to) {
    if (from.yaw !== undefined && to.yaw !== undefined) {
      let turn = (to.yaw - from.yaw) % (Math.PI * 2);
      if (turn > Math.PI) turn -= Math.PI * 2;
      if (turn < -Math.PI) turn += Math.PI * 2;
      return (k) => ({
        pos: from.pos.clone().lerp(to.pos, k),
        yaw: from.yaw + turn * k,
        pitch: THREE.MathUtils.lerp(from.pitch, to.pitch, k),
        fov: THREE.MathUtils.lerp(from.fov, to.fov, k),
      });
    }
    const a = this.lookPoint(from);
    const b = this.lookPoint(to);
    // Into or out of the house: rise in an arc rather than cutting through walls
    const lift = Math.max(0, Math.min(from.pos.y, to.pos.y) < 8 ? 6 : 0);
    return (k) => ({
      pos: from.pos
        .clone()
        .lerp(to.pos, k)
        .add(new THREE.Vector3(0, Math.sin(k * Math.PI) * lift, 0)),
      target: a.clone().lerp(b, k),
      fov: THREE.MathUtils.lerp(from.fov, to.fov, k),
    });
  }

  // flight: { ms, path, from (photo fading out), to (photo fading in), done }
  fly(flight) {
    this.clearSpots();
    this.clearLabels();
    if (this.controls) this.controls.enabled = false;
    this.flight = {
      fromPan: this.pan.clone(),
      fromZoom: this.zoom,
      ...flight,
      start: performance.now(),
    };
  }

  // Walking between stops inside: through the model, one photo fading into the next
  async walkThrough(toView) {
    this.move = { toView };
    this.clearSpots();
    this.report(true);
    let next;
    try {
      next = await this.stop(toView.id);
    } catch (error) {
      this.move = null;
      this.buildSpots();
      this.report(false);
      this.callbacks.onError?.(error);
      return;
    }
    if (this.destroyed) return;
    const from = this.eye(this.current.view);
    const to = this.eye(toView);
    const turn = Math.abs(Math.atan2(Math.sin(to.yaw - from.yaw), Math.cos(to.yaw - from.yaw)));
    const ms = THREE.MathUtils.clamp(
      650 + from.pos.distanceTo(to.pos) * 55 + turn * 260,
      900,
      2100,
    );
    this.next = next;
    this.fly({
      ms,
      path: this.path(from, to),
      from: this.current,
      to: next,
      done: () => {
        this.next = null;
        this.move = null;
        this.show(next);
      },
    });
  }

  // From the Dollhouse or Floor plan into a stop
  async enter(id) {
    if (this.flight || this.move) return;
    this.intro = null;
    const view = this.views.get(id);
    // The dollhouse stays on screen until the stop's photo is loaded
    this.move = { toView: view };
    this.report(true);
    let stop;
    try {
      stop = await this.stop(id);
    } catch (error) {
      this.move = null;
      this.callbacks.onError?.(error);
      return;
    }
    if (this.destroyed) return;
    const from = this.cameraPose();
    this.mode = "inside";
    this.callbacks.onMode?.(this.mode);
    const to = view.at ? { ...this.eye(view), target: undefined } : from;
    this.fly({
      ms: view.at ? 1900 : 700,
      path: this.path(from, { pos: to.pos, target: this.lookPoint(to), fov: to.fov }),
      from: null,
      to: stop,
      fadeIn: 0.55,
      done: () => {
        this.move = null;
        if (view.at) this.setPose(this.houseCamera, to);
        this.show(stop);
      },
    });
  }

  // Inside / Dollhouse / Floor plan
  setMode(mode) {
    if (!this.house || this.flight || this.move || mode === this.mode) return;
    this.intro = null;
    if (mode === "inside") return this.enter(this.current.view.id);
    if (this.mode === "dollhouse") this.orbit = { ...this.cameraPose(), fov: HOUSE_FOV };
    const leavingPhoto = this.mode === "inside";
    const from =
      leavingPhoto && this.current.view.at ? this.eye(this.current.view) : this.cameraPose();
    const to = mode === "plan" ? this.planPose() : this.orbit;
    if (leavingPhoto && !this.current.view.at) this.setPose(this.houseCamera, to);
    this.mode = mode;
    this.callbacks.onMode?.(mode);
    this.fly({
      ms: 1500,
      path: this.path({ pos: from.pos, target: this.lookPoint(from), fov: from.fov }, to),
      from: leavingPhoto ? this.current : null,
      fadeOut: [0, 0.35],
      to: null,
      done: () => this.configureControls(),
    });
  }

  configureControls() {
    const c = this.controls;
    if (!c) return;
    const plan = this.mode === "plan";
    const pose = plan ? this.planPose() : this.orbit;
    this.setPose(this.houseCamera, pose);
    c.target.copy(pose.target);
    c.enableRotate = !plan;
    c.screenSpacePanning = true;
    c.mouseButtons.LEFT = plan ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE;
    c.touches.ONE = plan ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE;
    c.minPolarAngle = 0;
    c.maxPolarAngle = plan ? 0.0001 : 1.3;
    c.minDistance = 12;
    c.maxDistance = 220;
    c.enabled = true;
    c.update();
    this.buildLabels();
  }

  // Room names over the Dollhouse and Floor plan views
  buildLabels() {
    this.clearLabels();
    this.labels = (this.tour.model.labels ?? []).map((label) => {
      const el = document.createElement("span");
      el.className = "photo-tour-room";
      el.textContent = label.text;
      this.layer.appendChild(el);
      return {
        el,
        point: new THREE.Vector3(label.at[0], this.mode === "plan" ? 0 : 0.2, label.at[1]),
      };
    });
  }

  clearLabels() {
    for (const label of this.labels ?? []) label.el.remove();
    this.labels = [];
  }

  placeLabels() {
    const { clientWidth: w, clientHeight: h } = this.container;
    const v = new THREE.Vector3();
    for (const label of this.labels ?? []) {
      v.copy(label.point).project(this.houseCamera);
      const visible = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      label.el.style.transform = `translate(${(v.x * 0.5 + 0.5) * w}px, ${(-v.y * 0.5 + 0.5) * h}px)`;
      label.el.style.opacity = visible ? "1" : "0";
    }
  }

  // The disc under the pointer in the Dollhouse / Floor plan views
  spotAt(event) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(
      new THREE.Vector2(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1,
      ),
      this.houseCamera,
    );
    return this.house.pick(ray);
  }

  // ----- arrows and info points -----

  clearSpots() {
    this.layer.replaceChildren();
    this.spots = [];
  }

  buildSpots() {
    this.clearSpots();
    const view = this.current.view;
    for (const link of view.links ?? []) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = link.edge
        ? `photo-tour-edge photo-tour-edge-${link.edge}`
        : "photo-tour-arrow";
      button.setAttribute("aria-label", `Go to ${link.label ?? this.views.get(link.to)?.name}`);
      button.innerHTML = `<span class="photo-tour-ring"></span><span class="photo-tour-label"></span>`;
      button.querySelector(".photo-tour-label").textContent =
        link.label ?? this.views.get(link.to)?.name ?? "";
      button.addEventListener("click", (event) => {
        event.stopPropagation();
        this.go(link.to, link);
      });
      this.layer.appendChild(button);
      if (!link.edge) {
        button.style.setProperty(
          "--s",
          THREE.MathUtils.clamp((link.v - 0.42) * 2.3, 0.55, 1.15).toFixed(2),
        );
        this.spots.push({ el: button, point: this.current.point(link.u, link.v) });
      }
    }
    for (const info of view.info ?? []) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "photo-tour-info";
      button.setAttribute("aria-label", `About: ${info.title}`);
      button.textContent = "i";
      button.addEventListener("click", (event) => {
        event.stopPropagation();
        this.callbacks.onInfo?.({ ...info, image: info.image ? this.file(info.image) : null });
      });
      this.layer.appendChild(button);
      this.spots.push({ el: button, point: this.current.point(info.u, info.v) });
    }
  }

  placeSpots() {
    if (!this.spots?.length) return;
    const { clientWidth: w, clientHeight: h } = this.container;
    const v = new THREE.Vector3();
    for (const spot of this.spots) {
      v.copy(spot.point).project(this.camera);
      const rawX = (v.x * 0.5 + 0.5) * w;
      const rawY = (-v.y * 0.5 + 0.5) * h;
      // Just off the screen (a narrow or wide window crops the photo): pin it inside the edge,
      // clear of the turn buttons and the bars. Far off: hide it. Floor circles of a tall photo
      // on a wide screen are often below the edge, so more room is allowed downward.
      const inside = rawX > -0.2 * w && rawX < 1.2 * w && rawY > -0.1 * h && rawY < 1.6 * h;
      const gap = Math.min(EDGE_GAP, w * 0.22);
      const x = THREE.MathUtils.clamp(rawX, gap, w - gap);
      const y = THREE.MathUtils.clamp(rawY, 90, h - (w < 768 ? 270 : 160));
      spot.el.style.transform = `translate(${x}px, ${y}px)`;
      spot.el.style.opacity = inside ? "1" : "0";
      spot.el.style.pointerEvents = inside ? "auto" : "none";
    }
  }

  // ----- camera -----

  resize() {
    const { clientWidth: w, clientHeight: h } = this.container;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    this.houseCamera.aspect = this.camera.aspect;
    this.houseCamera.updateProjectionMatrix();
  }

  // Distance at which a photo of this aspect just fills the screen
  coverDistance(aspect) {
    const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const byHeight = 0.5 / tan;
    const byWidth = aspect / 2 / (tan * this.camera.aspect);
    return Math.min(byHeight, byWidth) * COVER;
  }

  // How far the view can pan before an edge shows
  panLimit(aspect, distance) {
    const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const halfH = distance * tan;
    const halfW = halfH * this.camera.aspect;
    return { x: Math.max(0, aspect / 2 - halfW), y: Math.max(0, 0.5 - halfH) };
  }

  clampPan(aspect, distance) {
    const limit = this.panLimit(aspect, distance);
    this.pan.x = THREE.MathUtils.clamp(this.pan.x, -limit.x, limit.x);
    this.pan.y = THREE.MathUtils.clamp(this.pan.y, -limit.y, limit.y);
  }

  // Put the camera for a stop: looking at pan, at the zoomed distance, swayed a little
  placeCamera(camera, aspect, pan, zoom, sway, push = 0, sideways = 0) {
    const distance = this.coverDistance(aspect) / zoom;
    const target = new THREE.Vector3(pan.x, pan.y, 0);
    camera.position.set(
      pan.x + sway.x * SWAY + sideways,
      pan.y + sway.y * SWAY * 0.6,
      distance * (1 - push),
    );
    camera.lookAt(target);
    camera.updateMatrixWorld();
    return distance;
  }

  // ----- pointer -----

  bindPointer() {
    const el = this.renderer.domElement;
    el.addEventListener("pointermove", (event) => {
      const rect = el.getBoundingClientRect();
      this.lastPointer = performance.now();
      if (this.mode !== "inside") {
        if (this.flight || !this.house || event.pointerType !== "mouse") return;
        const spot = this.spotAt(event);
        this.hoverKey = spot?.key ?? null;
        el.style.cursor = spot ? "pointer" : this.mode === "plan" ? "move" : "grab";
        el.title = spot ? `${spot.first.room} · ${spot.first.name}` : "";
        return;
      }
      if (event.pointerType === "mouse" && !this.drag) {
        this.swayTarget.set(
          ((event.clientX - rect.left) / rect.width) * 2 - 1,
          -(((event.clientY - rect.top) / rect.height) * 2 - 1),
        );
      }
      if (!this.drag || !this.current || this.move) return;
      const distance = this.coverDistance(this.current.aspect) / this.zoom;
      const unitsPerPixel =
        (2 * distance * Math.tan(THREE.MathUtils.degToRad(FOV / 2))) / rect.height;
      this.pan.x = this.drag.pan.x - (event.clientX - this.drag.x) * unitsPerPixel;
      this.pan.y = this.drag.pan.y + (event.clientY - this.drag.y) * unitsPerPixel;
      const wanted = this.pan.x;
      this.clampPan(this.current.aspect, distance);
      // Dragged past the photo's edge: on letting go, turn to the view on that side
      this.drag.over = (wanted - this.pan.x) / unitsPerPixel;
      if (event.pointerType !== "mouse") {
        // Dragging on a touch screen also sways a little, so the depth shows
        this.swayTarget.set(
          THREE.MathUtils.clamp((event.clientX - this.drag.x) / 200, -1, 1),
          THREE.MathUtils.clamp(-(event.clientY - this.drag.y) / 200, -1, 1),
        );
      }
    });
    el.addEventListener("pointerdown", (event) => {
      this.intro = null;
      if (this.mode !== "inside") {
        this.press = { x: event.clientX, y: event.clientY, time: performance.now() };
        return;
      }
      this.drag = { x: event.clientX, y: event.clientY, pan: this.pan.clone(), over: 0 };
      el.setPointerCapture(event.pointerId);
      el.style.cursor = "grabbing";
    });
    const end = (event) => {
      if (this.mode !== "inside") {
        // A click (not a drag) on a disc goes in there
        const press = this.press;
        this.press = null;
        if (
          press &&
          event?.type === "pointerup" &&
          Math.hypot(event.clientX - press.x, event.clientY - press.y) < 8 &&
          performance.now() - press.time < 500
        ) {
          const spot = this.spotAt(event);
          if (spot) this.enter(spot.first.id);
        }
        return;
      }
      const over = this.drag?.over ?? 0;
      this.drag = null;
      el.style.cursor = "grab";
      if (Math.abs(over) > TURN_DRAG && !this.move && !this.flight) {
        const side = over < 0 ? "left" : "right";
        const link = (this.current?.view.links ?? []).find((item) => item.edge === side);
        if (link) this.go(link.to, link);
      }
    };
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
    el.addEventListener("pointerleave", () => this.swayTarget.set(0, 0));
    el.addEventListener(
      "wheel",
      (event) => {
        if (this.mode !== "inside") return; // the dollhouse's own controls zoom
        event.preventDefault();
        if (!this.current || this.move) return;
        this.zoom = THREE.MathUtils.clamp(
          this.zoom * Math.exp(-event.deltaY * 0.0015),
          1,
          MAX_ZOOM,
        );
        this.clampPan(this.current.aspect, this.coverDistance(this.current.aspect) / this.zoom);
      },
      { passive: false },
    );
  }

  // ----- frame -----

  frame(now) {
    if (this.destroyed) return;
    this.raf = requestAnimationFrame(this.frame);
    if (!this.current) return;
    if (this.flight) return this.frameFlight(now);
    if (this.mode !== "inside") return this.frameHouse(now);

    // With no mouse for a while, drift slowly so the room still feels 3D
    if (now - this.lastPointer > 2500 && !this.drag) {
      const t = now / 1000;
      this.swayTarget.set(Math.sin(t * 0.35) * 0.55, Math.sin(t * 0.23 + 1) * 0.35);
    }
    this.sway.lerp(this.swayTarget, 0.06);

    const r = this.renderer;
    r.clear();
    if (this.move?.start && this.next) {
      const t = Math.min(1, (now - this.move.start) / MOVE_MS);
      const k = ease(t);
      // Leaving: walk toward the arrow (or turn to the side), fading out
      const fromPan = this.move.fromPan.clone();
      if (this.move.aim) fromPan.lerp(new THREE.Vector2(this.move.aim.x, this.move.aim.y), k);
      this.current.material.uniforms.opacity.value = 1;
      this.placeCamera(
        this.camera,
        this.current.aspect,
        fromPan,
        this.move.fromZoom,
        this.sway,
        this.move.aim ? k * 0.45 : k * 0.12,
        this.move.side * k * 0.35,
      );
      r.render(this.current.scene, this.camera);
      // Arriving: the next photo starts a little closer (or from the side) and settles
      r.clearDepth();
      const fade = THREE.MathUtils.smoothstep(t, 0.35, 0.75);
      this.next.material.uniforms.opacity.value = fade;
      const arrive = 1 - k;
      this.placeCamera(
        this.camera,
        this.next.aspect,
        new THREE.Vector2(),
        1,
        this.sway,
        this.move.aim ? -arrive * 0.18 : 0,
        -this.move.side * arrive * 0.25,
      );
      r.render(this.next.scene, this.camera);
      if (t >= 1) {
        this.next.material.uniforms.opacity.value = 1;
        const arrived = this.next;
        this.next = null;
        this.move = null;
        this.show(arrived);
      }
      return;
    }
    this.current.material.uniforms.opacity.value = 1;
    this.placeCamera(this.camera, this.current.aspect, this.pan, this.zoom, this.sway);
    r.render(this.current.scene, this.camera);
    this.placeSpots();
  }

  // A move through the dollhouse, the photos fading out and in over it
  frameFlight(now) {
    const f = this.flight;
    const r = this.renderer;
    const t = Math.min(1, (now - f.start) / f.ms);
    const k = ease(t);
    this.sway.lerp(this.swayTarget, 0.06);
    const pose = f.path(k);
    this.setPose(this.houseCamera, pose);
    this.house.showDiscs(false);
    this.house.eyeLevel(pose.pos.y < this.tour.model.height * 1.6);
    r.clear();
    r.render(this.house.scene, this.houseCamera);
    if (f.from) {
      // The two photos' fades overlap, so the plain model only ever shows through them
      const opacity =
        1 - THREE.MathUtils.smoothstep(t, f.fadeOut?.[0] ?? 0.1, f.fadeOut?.[1] ?? 0.62);
      if (opacity > 0) {
        f.from.material.uniforms.opacity.value = opacity;
        this.placeCamera(this.camera, f.from.aspect, f.fromPan, f.fromZoom, this.sway, k * 0.3);
        r.clearDepth();
        r.render(f.from.scene, this.camera);
      }
    }
    if (f.to) {
      const opacity = THREE.MathUtils.smoothstep(t, f.fadeIn ?? 0.38, 0.9);
      if (opacity > 0) {
        f.to.material.uniforms.opacity.value = opacity;
        this.placeCamera(
          this.camera,
          f.to.aspect,
          new THREE.Vector2(),
          1,
          this.sway,
          -(1 - k) * 0.12,
        );
        r.clearDepth();
        r.render(f.to.scene, this.camera);
      }
    }
    if (t >= 1) {
      if (f.to) f.to.material.uniforms.opacity.value = 1;
      if (f.from) f.from.material.uniforms.opacity.value = 1;
      this.flight = null;
      f.done?.();
    }
  }

  // The Dollhouse and Floor plan views
  frameHouse(now) {
    const c = this.controls;
    if (this.intro) {
      c.autoRotate = true;
      c.autoRotateSpeed = 0.8;
      if (now > this.intro.until) {
        this.intro = null;
        c.autoRotate = false;
        this.orbit = { ...this.cameraPose(), fov: HOUSE_FOV };
        this.enter(this.current.view.id);
        return;
      }
    } else c.autoRotate = false;
    if (c.enabled) c.update();
    this.house.showDiscs(true);
    this.house.eyeLevel(false);
    this.house.highlight(this.current.view.at?.join(","), this.hoverKey);
    this.renderer.clear();
    this.renderer.render(this.house.scene, this.houseCamera);
    this.placeLabels();
  }

  destroy() {
    this.destroyed = true;
    this.controls?.dispose();
    this.house?.dispose();
    cancelAnimationFrame(this.raf);
    window.removeEventListener("resize", this.onResize);
    for (const promise of this.stops.values())
      promise.then((stop) => stop.dispose()).catch(() => {});
    this.renderer.dispose();
    this.renderer.domElement.remove();
    this.layer.remove();
  }
}

export function isPhotoTour(tourUrl) {
  return Boolean(tourUrl) && tourUrl.endsWith(".json");
}
