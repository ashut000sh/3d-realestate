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
import * as THREE from "three";

const FOV = 50;
const SEGMENTS = 200; // plane points across (the depth is sampled at each)
const DEPTH = 0.15; // how far the nearest things come forward, as a share of the photo height
const SWAY = 0.035; // how far the camera sways, as a share of the photo height
const COVER = 0.93; // the camera stands a little closer than "just fills the screen", so swaying never shows an edge
const MOVE_MS = 1150;
const MAX_ZOOM = 1.8;
const EDGE_GAP = 140; // px kept clear at the sides for the turn buttons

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

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0x0e1714);
    this.renderer.autoClear = false;
    this.renderer.domElement.style.touchAction = "none";
    this.renderer.domElement.style.cursor = "grab";
    container.appendChild(this.renderer.domElement);
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.01, 20);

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
      this.callbacks.onLoaded?.(this.tour);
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
    if (this.move || !this.current || id === this.current.view.id || !this.views.has(id)) return;
    this.move = { start: 0, link, toView: this.views.get(id), ready: false };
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
    const index = this.order.indexOf(this.current.view.id);
    const id = this.order[(index + direction + this.order.length) % this.order.length];
    const link = (this.current.view.links ?? []).find((item) => item.to === id) ?? null;
    this.go(id, link);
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
      if (!link.edge) this.spots.push({ el: button, point: this.current.point(link.u, link.v) });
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
      // Just off the screen (a narrow window crops the photo): pin it inside the edge, clear of
      // the turn buttons and the bars. Far off: hide it.
      const inside = rawX > -0.2 * w && rawX < 1.2 * w && rawY > -0.1 * h && rawY < 1.1 * h;
      const gap = Math.min(EDGE_GAP, w * 0.22);
      const x = THREE.MathUtils.clamp(rawX, gap, w - gap);
      const y = THREE.MathUtils.clamp(rawY, 90, h - 150);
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
      this.clampPan(this.current.aspect, distance);
      if (event.pointerType !== "mouse") {
        // Dragging on a touch screen also sways a little, so the depth shows
        this.swayTarget.set(
          THREE.MathUtils.clamp((event.clientX - this.drag.x) / 200, -1, 1),
          THREE.MathUtils.clamp(-(event.clientY - this.drag.y) / 200, -1, 1),
        );
      }
    });
    el.addEventListener("pointerdown", (event) => {
      this.drag = { x: event.clientX, y: event.clientY, pan: this.pan.clone() };
      el.setPointerCapture(event.pointerId);
      el.style.cursor = "grabbing";
    });
    const end = () => {
      this.drag = null;
      el.style.cursor = "grab";
    };
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
    el.addEventListener("pointerleave", () => this.swayTarget.set(0, 0));
    el.addEventListener(
      "wheel",
      (event) => {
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

  destroy() {
    this.destroyed = true;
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
