// The 3D part of the Tour screen, written with plain three.js (no React inside).
// Tour.jsx creates one TourViewer, and calls destroy() when the screen closes.
//
//   const viewer = new TourViewer(containerElement, { onProgress, onLoaded, onError, onMeasure,
//                                                     onLevels, onFloorsChange, onWalkChange,
//                                                     onWalkSpawns, onWalkRoute, onPanoTour });
//   viewer.load(url, detailedUrl);  viewer.setMeasuring(true);  viewer.resetView();  viewer.destroy();
//   viewer.setExploded(true);  viewer.focusLevel(1);  viewer.focusLevel(null)   // "Floors" view
//   viewer.enterWalk();  viewer.walkTo("upstairs");  viewer.exitWalk()          // "Walk" view
//   viewer.startGuide();  viewer.guideStep(1);  viewer.stopGuide()            // guided walk-through
//   viewer.enterPanoTour();  viewer.panoTourRoom("Kitchen");  viewer.exitPanoTour() // 360° walkthrough
//
// Measuring: click two points on the model and the distance appears between them.
// LiDAR scans are saved in metres, so 1 unit in the scene = 1 metre.
//
// Floors: multi-storey models can be pulled apart, each level lifted by (index x gap) so you can
// look into every storey. Levels come from tourLevels.js (named nodes, or found by height).
// Measuring is switched off while the floors are apart (Tour.jsx), so distances stay true.
// Picking one level hides the levels above it and fades the ones below.
//
// Walk: first-person view inside the model (walkMode.js). The orbit camera is remembered on the
// way in and put back exactly on the way out. A model with Walk_* nodes also has a guided
// walk-through: the visitor is walked along that path room by room (onWalkRoute: its stop count).
// Spots with a 360° photo (panoramas.js) show it while the walking visitor stands on them.
//
// Opening: a tour with a 360° walkthrough shows the whole house for a moment, then the camera flies
// down into it (fly), like a scanned tour. The levels above the spot fade away on the way down.
// A touch or a scroll during the opening keeps the whole house on screen instead.
//
// 360° walkthrough (panoramaTour.js): when the spots also say which spots are next to them, the
// visitor can tour the home photo by photo, Matterport style (onPanoTour: its state, or null when
// the model has none).
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { KTX2Loader } from "three/addons/loaders/KTX2Loader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { findLevels } from "./tourLevels.js";
import { WalkController } from "./walkMode.js";
import { PanoramaView, findPanoramaSpots } from "./panoramas.js";
import { Surroundings, findSurroundings } from "./surroundings.js";
import { PanoramaTour, findTourPlans, findTourSpots } from "./panoramaTour.js";

const GOLD = 0xc39a4b;
const CLICK_TOLERANCE_PX = 5; // a drag shorter than this still counts as a click
const EXPLODE_MS = 600;
const FLY_MS = 2600; // from the whole house down to a 360° spot, or back up
const INTRO_MS = 1900; // the whole house turns this long before the first flight
const INTRO_TURN = 2.2; // OrbitControls autoRotateSpeed during it
const EYE_LOOK = new THREE.Euler(0, 0, 0, "YXZ");
const EXPLODE_GAP = 0.6; // gap between lifted levels, as a share of a level's height
const FADED_OPACITY = 0.15; // levels below the one in focus
const SKY = 0xdfe9f3; // light sky background (and fog, so the far edge melts into it)
// Decoder for compressed (KTX2 / Basis) textures, fetched only when a tour has them. A copy of
// three's examples/jsm/libs/basis, kept in client/public/basis: update it when three is upgraded.
const BASIS_TRANSCODER_PATH = "/basis/";
const MIN_ZOOM_M = 0.5; // closest the orbit camera gets to its target
const PUSH_THROUGH_M = 0.35; // per wheel notch once at MIN_ZOOM_M: keep going (through a roof)

const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// The shader is made for see-through or solid, so it must be remade when that changes
function setTransparent(material, on) {
  if (material.transparent === on) return;
  material.transparent = on;
  material.needsUpdate = true;
}

// "Ground floor", "1st floor", "2nd floor"... (British / Nepali usage: level 1 = ground)
function floorName(number) {
  if (number === 1) return "Ground floor";
  const n = number - 1;
  const teen = n % 100 >= 11 && n % 100 <= 13;
  const suffix = teen ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th");
  return `${n}${suffix} floor`;
}

export class TourViewer {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;
    this.measuring = false;
    this.pendingPoint = null; // first click of a measurement
    this.measurements = []; // { id, a, b, meters, line, dots, label }
    this.nextId = 1;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(SKY);
    this.scene.fog = new THREE.Fog(SKY, 30, 90);

    this.camera = new THREE.PerspectiveCamera(55, 1, 0.05, 500);
    this.camera.position.set(6, 5, 8);

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.shadowMap.enabled = true;
    container.appendChild(this.renderer.domElement);

    // Soft studio-like reflections and fill light for PBR materials (glass, metal, marble)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    this.scene.environment = this.environment;
    this.scene.environmentIntensity = 0.6;

    // Labels for measurements are plain HTML on top of the canvas
    this.labelLayer = document.createElement("div");
    this.labelLayer.style.cssText = "position:absolute;inset:0;pointer-events:none;overflow:hidden";
    container.appendChild(this.labelLayer);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.autoRotateSpeed = 0.6;
    // Scroll zooms towards the pointer, so you can zoom through a window into a room
    // (the orbit centre of a big model can sit inside a wall)
    this.controls.zoomToCursor = true;
    this.controls.maxPolarAngle = 0.49 * Math.PI; // stay above the ground

    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x8a9a8f, 1.2));
    const sun = new THREE.DirectionalLight(0xfff4e0, 2.0);
    sun.position.set(8, 14, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    this.scene.add(sun);
    this.sun = sun;

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.model = null;

    // Floors view
    this.levels = []; // see setupLevels()
    this.gap = 0; // metres between lifted levels
    this.explode = 0; // 0 = together, 1 = apart (animated in between)
    this.exploded = false;
    this.focusedLevel = null; // index, or null = all levels
    this.tween = null; // running animation, see startTween()
    this.ownMaterials = []; // per-level material copies made for fading (disposed in destroy)
    this.measurementsHidden = false;

    // Walk view and 360° photos (created once the model is loaded)
    this.walk = null;
    this.panoramas = null;
    this.panoTour = null;
    this.surroundings = null; // the view behind the windows, when the model has one
    this.orbitBeforeWalk = null; // { position, target } to restore on the way out
    this.flight = null; // the camera on its way into or out of the house, see fly()
    this.introUntil = 0; // while the opening shows the whole house: when it ends
    this.lastFrame = performance.now();

    this.handleResize = this.handleResize.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handlePointerUp = this.handlePointerUp.bind(this);
    this.handleKey = this.handleKey.bind(this);
    this.handleWheel = this.handleWheel.bind(this);
    window.addEventListener("resize", this.handleResize);
    window.addEventListener("keydown", this.handleKey);
    this.renderer.domElement.addEventListener("pointerdown", this.handlePointerDown);
    this.renderer.domElement.addEventListener("pointerup", this.handlePointerUp);
    this.renderer.domElement.addEventListener("wheel", this.handleWheel, { passive: true });
    this.handleResize();

    this.renderer.setAnimationLoop(() => this.render());
  }

  // detailedUrl (optional): a full-detail version of the same tour for computers. It is loaded
  // instead when this device can take it (canShowDetailed); if it fails, the normal one is loaded.
  load(url, detailedUrl = null) {
    const file = detailedUrl && this.canShowDetailed() ? detailedUrl : url;
    const loader = new GLTFLoader();
    // Tours may use compressed textures (KHR_texture_basisu: about 4-6 times less graphics memory
    // than JPEG once loaded) and compressed geometry (EXT_meshopt_compression); others load as before.
    if (!this.ktx2Loader) {
      this.ktx2Loader = new KTX2Loader()
        .setTranscoderPath(BASIS_TRANSCODER_PATH)
        .detectSupport(this.renderer);
    }
    loader.setKTX2Loader(this.ktx2Loader);
    loader.setMeshoptDecoder(MeshoptDecoder);
    loader.load(
      file,
      (gltf) => {
        this.model = gltf.scene;
        this.prepareMaterials();
        this.scene.add(this.model);
        this.addGround();
        this.fitCamera();
        this.setupLevels();
        this.walk = new WalkController({
          camera: this.camera,
          domElement: this.renderer.domElement,
          model: this.model,
          onChange: (state) => this.callbacks.onWalkChange?.(state),
        });
        this.callbacks.onWalkSpawns?.(this.walk.spawns);
        this.callbacks.onWalkRoute?.(this.walk.route?.stops.length ?? 0);
        const around = findSurroundings(this.model, file);
        if (around) this.surroundings = new Surroundings({ scene: this.scene, url: around });
        const spots = findPanoramaSpots(this.model, file, file === detailedUrl);
        if (spots.length) {
          this.panoramas = new PanoramaView({
            scene: this.scene,
            camera: this.camera,
            renderer: this.renderer,
            spots,
          });
        }
        const tourSpots = findTourSpots(this.model, file, file === detailedUrl);
        if (tourSpots.length > 1) {
          this.panoTour = new PanoramaTour({
            scene: this.scene,
            camera: this.camera,
            renderer: this.renderer,
            spots: tourSpots,
            plans: findTourPlans(this.model, file),
            onChange: (state) => this.callbacks.onPanoTour?.(state),
          });
          this.panoTour.notify();
          this.startIntro();
        }
        this.callbacks.onLoaded?.();
      },
      (event) => {
        if (event.total)
          this.callbacks.onProgress?.(Math.round((event.loaded / event.total) * 100));
      },
      (error) => {
        if (file !== url) this.load(url);
        else this.callbacks.onError?.(error);
      },
    );
  }

  // Full-detail tours have 4096 px textures (about 1.2 GB of graphics memory as JPEG, about 0.3 GB
  // as KTX2) and weigh up to 50 MB: only for computers with a mouse, enough memory and no data saver.
  canShowDetailed() {
    const touch = window.matchMedia("(pointer: coarse)").matches;
    const saveData = navigator.connection?.saveData === true;
    const memoryGb = navigator.deviceMemory ?? 8; // Chrome and Edge only (and capped at 8)
    const bigTextures = this.renderer.capabilities.maxTextureSize >= 4096;
    return !touch && !saveData && memoryGb >= 8 && bigTextures;
  }

  // Real-time shadows, and sharp textures at low angles (floors seen while walking).
  // Baked scans use unlit materials (KHR_materials_unlit) whose textures already hold the light and
  // shadows: tone mapping and real-time shadows would darken and wash them out a second time.
  prepareMaterials() {
    const maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();
    this.model.traverse((child) => {
      if (!child.isMesh) return;
      const materials = [child.material].flat();
      const isBaked = materials.every((material) => material.isMeshBasicMaterial);
      child.castShadow = !isBaked;
      child.receiveShadow = !isBaked;
      for (const material of materials) {
        if (material.isMeshBasicMaterial) material.toneMapped = false;
        if (material.map) material.map.anisotropy = maxAnisotropy;
      }
    });
  }

  // Soft shadow catcher under the model
  addGround() {
    const box = new THREE.Box3().setFromObject(this.model);
    const size = box.getSize(new THREE.Vector3());
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(Math.max(size.x, size.z) * 1.2, 64),
      new THREE.ShadowMaterial({ opacity: 0.35 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = box.min.y - 0.001;
    ground.receiveShadow = true;
    ground.userData.isGround = true;
    this.scene.add(ground);
  }

  fitCamera() {
    const box = new THREE.Box3().setFromObject(this.model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const radius = size.length() / 2;
    const distance = radius / Math.sin(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const direction = new THREE.Vector3(0.9, 0.75, 1).normalize();
    this.home = {
      position: center.clone().add(direction.multiplyScalar(distance * 0.85)),
      target: center.clone(),
    };
    this.controls.maxDistance = distance * 3;
    this.controls.minDistance = Math.min(MIN_ZOOM_M, Math.max(0.3, radius * 0.05));
    this.sun.position.copy(center).add(new THREE.Vector3(radius, radius * 2, radius * 0.8));
    this.sun.target.position.copy(center);
    const shadowSize = radius * 1.5;
    Object.assign(this.sun.shadow.camera, {
      left: -shadowSize,
      right: shadowSize,
      top: shadowSize,
      bottom: -shadowSize,
      far: radius * 6,
    });
    // One shadow map is stretched over the whole model: on big sites (garden + street) each
    // texel covers several cm, so flat ground shows banding ("shadow acne") without a bias.
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.normalBias = radius * 0.002;
    this.sun.shadow.camera.updateProjectionMatrix();
    this.scene.fog.near = distance * 2;
    this.scene.fog.far = distance * 6;
    this.resetView();
  }

  // Back to the default camera, with the floors together and every level showing
  // While walking, Reset leaves the walk and puts the orbit camera back where it was.
  resetView() {
    if (!this.home || this.flight) return;
    this.stopIntro();
    if (this.panoTour?.active) {
      this.exitPanoTour();
      return;
    }
    if (this.walk?.walking) {
      this.exitWalk();
      return;
    }
    this.tween = null;
    this.controls.enabled = true;
    if (this.levels.length) {
      this.focusLevel(null, { moveCamera: false });
      this.applyExplode(0);
      this.setFloorsState(false);
    }
    this.camera.position.copy(this.home.position);
    this.controls.target.copy(this.home.target);
    this.controls.update();
  }

  // ----- floors view -----

  // Finds the levels and remembers where every part starts, so lifting is always relative to
  // the model as it was built (no drift after many toggles).
  setupLevels() {
    this.levels = findLevels(this.model).map((level) => ({
      ...level,
      dimmed: false,
      hidden: false,
      parts: level.objects.map((object) => {
        // A 1 m world-space lift, expressed in the parent's space (scans can have scaled or
        // rotated parent nodes)
        const a = object.parent.worldToLocal(new THREE.Vector3(0, 0, 0));
        const b = object.parent.worldToLocal(new THREE.Vector3(0, 1, 0));
        return { object, base: object.position.clone(), perMetre: b.sub(a) };
      }),
      label: this.makeLevelLabel(level),
    }));
    // One gap for the whole house: 60% of a typical (median) level height
    const heights = this.levels.map((l) => l.height).sort((x, y) => x - y);
    this.gap = EXPLODE_GAP * (heights[Math.floor(heights.length / 2)] ?? 3);
    this.callbacks.onLevels?.(
      this.levels.map(({ number, summary, isRoof }) => ({
        number,
        summary,
        isRoof,
        name: isRoof ? "Roof" : floorName(number),
      })),
    );
  }

  // Label beside a level: "LEVEL 2" in gold, a white line under it, a thin grey callout line
  makeLevelLabel(level) {
    const el = document.createElement("div");
    el.style.cssText =
      "position:absolute;display:none;align-items:center;gap:8px;transform:translateY(-50%);" +
      "pointer-events:none;transition:opacity .2s";
    const line = document.createElement("span");
    line.style.cssText = "display:block;width:40px;height:1px;background:rgba(255,255,255,.45)";
    const text = document.createElement("span");
    text.style.cssText =
      "display:block;padding:6px 10px;border-radius:10px;background:rgba(14,23,20,.72);" +
      "backdrop-filter:blur(6px);white-space:nowrap;font-family:Inter,system-ui,sans-serif";
    const title = document.createElement("span");
    title.style.cssText =
      "display:block;font-size:10px;font-weight:700;letter-spacing:.18em;color:#c39a4b";
    title.textContent = level.isRoof ? "ROOF" : `LEVEL ${level.number}`;
    const sub = document.createElement("span");
    sub.style.cssText = "display:block;font-size:13px;font-weight:600;color:#fff";
    sub.textContent = level.summary || (level.isRoof ? "Roof" : floorName(level.number));
    text.append(title, sub);
    el.append(line, text);
    this.labelLayer.appendChild(el);
    return { el };
  }

  // Lift every level by its share of the explode amount (0 = together, 1 = apart)
  applyExplode(amount) {
    this.explode = amount;
    this.levels.forEach((level, index) => {
      const lift = index * this.gap * amount;
      for (const part of level.parts) {
        part.object.position.copy(part.base).addScaledVector(part.perMetre, lift);
      }
    });
  }

  // Box around the levels as they are at explode `amount` (or around one level only)
  levelsBox(amount, onlyIndex = null) {
    const box = new THREE.Box3();
    this.levels.forEach((level, index) => {
      if (onlyIndex !== null && index !== onlyIndex) return;
      box.union(level.box.clone().translate(new THREE.Vector3(0, index * this.gap * amount, 0)));
    });
    return box;
  }

  // A camera that keeps the current viewing direction but fits `box` on screen
  cameraFor(box, margin = 1.15) {
    const center = box.getCenter(new THREE.Vector3());
    const radius = box.getSize(new THREE.Vector3()).length() / 2;
    const halfFov = THREE.MathUtils.degToRad(this.camera.fov / 2);
    const halfFovX = Math.atan(Math.tan(halfFov) * this.camera.aspect);
    const distance = (radius / Math.sin(Math.min(halfFov, halfFovX))) * margin * 0.85;
    const direction = this.camera.position.clone().sub(this.controls.target).normalize();
    return { position: center.clone().add(direction.multiplyScalar(distance)), target: center };
  }

  setFloorsState(exploded) {
    this.exploded = exploded;
    this.setMeasurementsVisible(!exploded); // their points are in "together" positions
    this.callbacks.onFloorsChange?.({ exploded, focusedLevel: this.focusedLevel });
  }

  // Pull the floors apart (true) or put them back together (false)
  setExploded(on) {
    if (!this.levels.length || on === this.exploded || this.flight) return;
    this.stopIntro();
    if (!on) this.focusLevel(null, { moveCamera: false });
    this.clearPending();
    this.setFloorsState(on);
    const camera = this.cameraFor(this.levelsBox(on ? 1 : 0), on ? 1.3 : 1.0); // room for the toolbar
    this.startTween({ explodeTo: on ? 1 : 0, camera });
  }

  // Show one level: hide the levels above it (so its rooms are clear), fade the ones below to 15%,
  // and frame it. index null = all levels again.
  focusLevel(index, { moveCamera = true } = {}) {
    if (!this.levels.length) return;
    if (index !== null) this.ensureOwnMaterials();
    this.focusedLevel = index;
    this.levels.forEach((level, i) => {
      level.hidden = index !== null && i > index;
      level.dimmed = index !== null && i < index;
      for (const part of level.parts) {
        part.object.visible = !level.hidden;
        part.object.traverse((child) => {
          const original = child.userData.levelMaterial;
          if (!child.isMesh || !original) return;
          child.material.opacity = level.dimmed
            ? FADED_OPACITY * original.opacity
            : original.opacity;
          setTransparent(child.material, level.dimmed || original.transparent);
          child.material.depthWrite = level.dimmed ? false : original.depthWrite;
        });
      }
    });
    if (moveCamera) {
      const box = this.levelsBox(this.explode, index);
      this.startTween({ camera: this.cameraFor(box, index === null ? 1.15 : 1.35) });
    }
    this.callbacks.onFloorsChange?.({ exploded: this.exploded, focusedLevel: index });
  }

  // Models often share one material between many parts and levels. Fading one level must not
  // fade the others, so each mesh gets its own copy the first time a level is focused.
  ensureOwnMaterials() {
    if (this.ownMaterials.length) return;
    for (const level of this.levels) {
      for (const part of level.parts) {
        part.object.traverse((child) => {
          if (!child.isMesh || child.userData.levelMaterial || Array.isArray(child.material)) {
            return; // (multi-material meshes are rare in scans; they just don't fade)
          }
          const source = child.material;
          child.userData.levelMaterial = {
            source,
            opacity: source.opacity,
            transparent: source.transparent,
            depthWrite: source.depthWrite,
          };
          child.material = source.clone();
          this.ownMaterials.push(child.material);
        });
      }
    }
  }

  // One animation at a time: the explode amount and/or the camera, eased over EXPLODE_MS.
  // With "reduce motion" switched on it jumps straight to the end.
  startTween({ explodeTo = this.explode, camera = null }) {
    this.tween = {
      start: performance.now(),
      duration: reducedMotion() ? 0 : EXPLODE_MS,
      explodeFrom: this.explode,
      explodeTo,
      cameraFrom: { position: this.camera.position.clone(), target: this.controls.target.clone() },
      cameraTo: camera,
    };
    this.controls.enabled = false; // a drag would fight the animation
    this.stepTween(performance.now());
  }

  stepTween(now) {
    const t = this.tween;
    if (!t) return;
    const k = t.duration === 0 ? 1 : Math.min(1, (now - t.start) / t.duration);
    const e = easeInOutCubic(k);
    this.applyExplode(t.explodeFrom + (t.explodeTo - t.explodeFrom) * e);
    if (t.cameraTo) {
      this.camera.position.lerpVectors(t.cameraFrom.position, t.cameraTo.position, e);
      this.controls.target.lerpVectors(t.cameraFrom.target, t.cameraTo.target, e);
    }
    if (k >= 1) {
      this.tween = null;
      this.controls.enabled = true;
    }
  }

  // Labels follow their level on screen each frame, only while the floors are apart
  updateLevelLabels(rect) {
    const show = this.explode > 0.5;
    this.levels.forEach((level, index) => {
      const { el } = level.label;
      if (!show || level.hidden) {
        el.style.display = "none";
        return;
      }
      const ownHeight = Math.min(level.height, level.box.max.y - level.box.min.y);
      const anchor = new THREE.Vector3(
        level.box.max.x,
        level.box.min.y + ownHeight / 2 + index * this.gap * this.explode,
        (level.box.min.z + level.box.max.z) / 2,
      ).project(this.camera);
      if (anchor.z > 1) {
        el.style.display = "none";
        return;
      }
      const x = ((anchor.x + 1) / 2) * rect.width;
      const y = ((1 - anchor.y) / 2) * rect.height;
      el.style.display = "flex";
      el.style.opacity = String(Math.min(1, (this.explode - 0.5) * 2) * (level.dimmed ? 0.4 : 1));
      // Near the right edge, put the label on the left of its point so it stays readable
      const flip = x + 190 > rect.width;
      el.style.flexDirection = flip ? "row-reverse" : "row";
      el.style.left = flip ? "auto" : `${x}px`;
      el.style.right = flip ? `${rect.width - x}px` : "auto";
      el.style.top = `${Math.min(rect.height - 40, Math.max(40, y))}px`;
    });
  }

  // ----- walk view -----

  // Floors back together with every level showing, measuring off (Tour.jsx), the orbit camera
  // remembered, then first person at the ground-floor start point.
  enterWalk(key) {
    if (!this.walk || this.walk.walking || this.flight) return;
    this.stopIntro();
    this.tween = null;
    if (this.levels.length) {
      this.focusLevel(null, { moveCamera: false });
      this.applyExplode(0);
      this.setFloorsState(false);
    }
    this.clearPending();
    this.setMeasuring(false);
    this.controls.autoRotate = false;
    this.orbitBeforeWalk = {
      position: this.camera.position.clone(),
      quaternion: this.camera.quaternion.clone(),
      target: this.controls.target.clone(),
    };
    this.controls.enabled = false;
    this.walk.enter(key);
  }

  walkTo(key) {
    if (this.walk?.walking) this.walk.teleport(key);
  }

  // Guided walk-through: into the walk view if needed, then along the model's path from its start
  startGuide() {
    if (!this.walk?.route || this.flight) return;
    this.enterWalk();
    this.walk.startGuide();
  }

  // To the next room (1) or back to the one before (-1): the walk-through moves only when asked
  guideStep(direction) {
    this.walk?.guideStep(direction);
  }

  stopGuide() {
    this.walk?.stopGuide();
  }

  // ----- 360° walkthrough -----

  // Like the walk view: floors together, measuring off, the orbit camera remembered, then the
  // camera flies down to the first spot (outside, or the one named)
  enterPanoTour(name) {
    if (!this.panoTour || this.panoTour.active || this.flight) return;
    const wasWalking = this.walk?.walking;
    if (wasWalking) this.exitWalk();
    this.stopIntro();
    this.tween = null;
    if (this.levels.length) {
      this.focusLevel(null, { moveCamera: false });
      this.applyExplode(0);
      this.setFloorsState(false);
    }
    this.clearPending();
    this.setMeasuring(false);
    this.controls.autoRotate = false;
    this.orbitBeforeWalk = {
      position: this.camera.position.clone(),
      quaternion: this.camera.quaternion.clone(),
      target: this.controls.target.clone(),
    };
    this.controls.enabled = false;
    this.setMeasurementsVisible(false);
    const spot = this.panoTour.startSpot(name);
    if (reducedMotion() || wasWalking) {
      this.panoTour.enter(spot.name);
      return;
    }
    this.panoTour.approach(spot); // its picture loads while the camera is on its way
    this.fly({
      position: this.panoTour.eye(spot),
      quaternion: new THREE.Quaternion().setFromEuler(EYE_LOOK.set(0, spot.yaw ?? 0, 0)),
      fov: this.panoTour.startFov,
      inside: this.panoTour.eye(spot),
      done: () => this.panoTour.enter(spot.name),
    });
  }

  panoTourRoom(room) {
    this.panoTour?.jumpToRoom(room);
  }

  panoTourGo(name) {
    this.panoTour?.goToSpot(name);
  }

  panoTourTurn(radians) {
    this.panoTour?.turn(radians);
  }

  // Back up to the whole house, where the orbit camera was (fly: false goes there at once, for the
  // walk view and the guided tour, which take over the camera next)
  exitPanoTour({ fly = true } = {}) {
    if (!this.panoTour?.active || this.flight) return;
    const eye = this.camera.position.clone();
    const look = this.camera.quaternion.clone();
    const zoom = this.camera.fov;
    this.panoTour.exit();
    this.setMeasurementsVisible(true);
    const saved = this.orbitBeforeWalk;
    const land = () => {
      if (saved) {
        this.camera.position.copy(saved.position);
        this.camera.quaternion.copy(saved.quaternion);
        this.controls.target.copy(saved.target);
      }
      this.controls.enabled = true;
      this.controls.update();
    };
    if (!fly || !saved || reducedMotion()) {
      land();
      return;
    }
    const fov = this.camera.fov;
    this.camera.position.copy(eye);
    this.camera.quaternion.copy(look);
    this.camera.fov = zoom;
    this.fly({ ...saved, fov, inside: eye, leaving: true, done: land });
  }

  // ----- flying into and out of the house -----

  // The opening: the whole house turns slowly for a moment, then the camera flies in
  startIntro() {
    if (reducedMotion()) return;
    this.introUntil = performance.now() + INTRO_MS;
    this.controls.autoRotate = true;
    this.introSpeed = this.controls.autoRotateSpeed;
    this.controls.autoRotateSpeed = INTRO_TURN;
  }

  stopIntro() {
    if (!this.introUntil) return;
    this.introUntil = 0;
    this.controls.autoRotate = false;
    this.controls.autoRotateSpeed = this.introSpeed;
  }

  // Moves the camera along a curve to { position, quaternion, fov }. inside: the end that is in the
  // house; when there is a ceiling over it, the levels above fade out of the way and the camera comes
  // down from above (leaving: goes up, and they come back).
  fly({ position, quaternion, fov, inside, leaving = false, done }) {
    // (only the house's own levels: a tree or a power line above does not count)
    this.raycaster.set(inside, new THREE.Vector3(0, 1, 0));
    const house = this.levels.length ? this.levels.flatMap(({ objects }) => objects) : [this.model];
    const covered = this.raycaster.intersectObjects(house, true).length > 0;
    let level = -1;
    this.levels.forEach(({ box }, i) => (level = box.min.y <= inside.y ? i : level));
    const from = this.camera.position.clone();
    const far = leaving ? position : from;
    const over = covered
      ? new THREE.Vector3(inside.x, inside.y + Math.max(4, (far.y - inside.y) * 0.55), inside.z)
      : far
          .clone()
          .lerp(inside, 0.6)
          .setY(inside.y + 2.5);
    this.flight = {
      start: performance.now(),
      from,
      over,
      to: position.clone(),
      lookFrom: this.camera.quaternion.clone(),
      lookTo: quaternion.clone(),
      fovFrom: this.camera.fov,
      fovTo: fov,
      level: covered && this.levels.length > level + 1 ? level : null,
      leaving,
      done,
    };
    this.controls.enabled = false;
  }

  stepFlight(now) {
    const f = this.flight;
    const k = Math.min(1, (now - f.start) / FLY_MS);
    const e = easeInOutCubic(k);
    const a = f.from.clone().lerp(f.over, e);
    this.camera.position.copy(a.lerp(f.over.clone().lerp(f.to, e), e));
    // Coming in, the look levels out late (first down into the rooms); going out, early
    const turn = f.leaving ? Math.min(1, e * 1.4) : Math.max(0, (e - 0.25) / 0.75);
    this.camera.quaternion.slerpQuaternions(f.lookFrom, f.lookTo, turn);
    this.camera.fov = THREE.MathUtils.lerp(f.fovFrom, f.fovTo, e);
    this.camera.updateProjectionMatrix();
    if (f.level !== null) {
      const away = f.leaving ? 1 - k : k;
      this.fadeLevelsAbove(f.level, 1 - THREE.MathUtils.smoothstep(away, 0.12, 0.42));
    }
    if (k < 1) return;
    if (f.level !== null) this.fadeLevelsAbove(f.level, 1);
    this.flight = null;
    f.done();
  }

  // amount: 1 = as built, 0 = gone
  fadeLevelsAbove(index, amount) {
    this.ensureOwnMaterials();
    this.levels.forEach((level, i) => {
      if (i <= index) return;
      for (const part of level.parts) {
        part.object.visible = amount > 0.01;
        part.object.traverse((child) => {
          const original = child.userData.levelMaterial;
          if (!child.isMesh || !original) return;
          child.material.opacity = original.opacity * amount;
          setTransparent(child.material, amount < 1 || original.transparent);
        });
      }
    });
  }

  exitWalk() {
    if (!this.walk?.walking) return;
    this.walk.exit();
    const saved = this.orbitBeforeWalk;
    if (saved) {
      this.camera.position.copy(saved.position);
      this.camera.quaternion.copy(saved.quaternion);
      this.controls.target.copy(saved.target);
    }
    this.controls.enabled = true;
    this.controls.update();
  }

  // Once the orbit camera is as close as it goes, more scrolling in moves camera and target
  // forward together, towards the pointer: you can zoom through a roof or a wall into the rooms.
  handleWheel(event) {
    this.stopIntro();
    if (this.walk?.walking || !this.controls.enabled || event.deltaY >= 0) return;
    if (this.controls.getDistance() > this.controls.minDistance + 0.01) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const step = this.raycaster.ray.direction.multiplyScalar(PUSH_THROUGH_M);
    this.camera.position.add(step);
    this.controls.target.add(step);
  }

  setAutoRotate(on) {
    this.stopIntro();
    this.controls.autoRotate = on;
  }

  setMeasuring(on) {
    this.stopIntro();
    this.measuring = on;
    this.renderer.domElement.style.cursor = on ? "crosshair" : "";
    if (!on) this.clearPending();
  }

  // ----- measuring -----

  handlePointerDown(event) {
    this.stopIntro();
    this.downAt = { x: event.clientX, y: event.clientY };
  }

  handlePointerUp(event) {
    if (!this.measuring || !this.model || !this.downAt) return;
    const moved = Math.hypot(event.clientX - this.downAt.x, event.clientY - this.downAt.y);
    if (moved > CLICK_TOLERANCE_PX) return; // that was a drag to look around

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hit = this.raycaster.intersectObject(this.model, true)[0];
    if (!hit) return;

    if (!this.pendingPoint) {
      this.pendingPoint = { point: hit.point.clone(), dot: this.makeDot(hit.point) };
      this.callbacks.onMeasure?.(this.summary(), true);
      return;
    }
    this.addMeasurement(this.pendingPoint.point, hit.point.clone(), this.pendingPoint.dot);
    this.pendingPoint = null;
  }

  handleKey(event) {
    if (event.key === "Escape") this.clearPending();
  }

  // Measurements were taken with the floors together; hide them while the floors are apart
  setMeasurementsVisible(visible) {
    this.measurementsHidden = !visible;
    for (const m of this.measurements) {
      m.line.visible = visible;
      m.dots.forEach((dot) => (dot.visible = visible));
      if (!visible) m.label.style.display = "none";
    }
  }

  makeDot(position) {
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 20, 20),
      new THREE.MeshBasicMaterial({ color: GOLD, depthTest: false }),
    );
    dot.renderOrder = 10;
    dot.position.copy(position);
    this.scene.add(dot);
    return dot;
  }

  addMeasurement(a, b, firstDot) {
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([a, b]),
      new THREE.LineBasicMaterial({ color: GOLD, depthTest: false }),
    );
    line.renderOrder = 9;
    this.scene.add(line);
    const secondDot = this.makeDot(b);

    const meters = a.distanceTo(b);
    const label = document.createElement("div");
    label.style.cssText =
      "position:absolute;transform:translate(-50%,-50%);padding:4px 10px;border-radius:999px;" +
      "background:#fff;color:#0e2a23;font:600 13px Inter,system-ui,sans-serif;white-space:nowrap;" +
      "box-shadow:0 6px 18px rgba(0,0,0,.35)";
    label.textContent = formatLength(meters);
    this.labelLayer.appendChild(label);

    this.measurements.push({
      id: this.nextId++,
      a,
      b,
      meters,
      line,
      dots: [firstDot, secondDot],
      label,
    });
    this.callbacks.onMeasure?.(this.summary(), false);
  }

  clearPending() {
    if (!this.pendingPoint) return;
    this.disposeObject(this.pendingPoint.dot);
    this.pendingPoint = null;
    this.callbacks.onMeasure?.(this.summary(), false);
  }

  removeMeasurement(id) {
    const index = this.measurements.findIndex((m) => m.id === id);
    if (index === -1) return;
    const [m] = this.measurements.splice(index, 1);
    this.disposeObject(m.line);
    m.dots.forEach((dot) => this.disposeObject(dot));
    m.label.remove();
    this.callbacks.onMeasure?.(this.summary(), Boolean(this.pendingPoint));
  }

  clearMeasurements() {
    [...this.measurements].forEach((m) => this.removeMeasurement(m.id));
    this.clearPending();
  }

  summary() {
    return this.measurements.map(({ id, meters }) => ({ id, meters }));
  }

  // ----- frame loop & housekeeping -----

  render() {
    const now = performance.now();
    const dt = (now - this.lastFrame) / 1000;
    this.lastFrame = now;
    if (this.introUntil && now > this.introUntil) this.enterPanoTour();
    if (this.flight) {
      this.stepFlight(now);
    } else if (this.panoTour?.active) {
      this.panoTour.update(dt);
    } else if (this.walk?.walking) {
      this.walk.update(dt);
    } else {
      this.stepTween(now);
      this.controls.update();
    }
    if (!this.panoTour?.active) this.panoramas?.update(dt, this.walk?.walking ?? false);
    if (this.model) this.model.visible = !this.panoTour?.covering;
    // Coming in, the view behind the windows appears once the camera is nearly down in the room
    const inside = this.flight
      ? !this.flight.leaving && now - this.flight.start > FLY_MS * 0.6
      : this.panoTour?.active || this.walk?.walking;
    this.surroundings?.update(dt, this.camera, Boolean(inside));
    this.renderer.render(this.scene, this.camera);

    const rect = this.renderer.domElement.getBoundingClientRect();
    if (this.levels.length) this.updateLevelLabels(rect);

    // Keep each distance label at the middle of its line
    if (this.measurementsHidden) return;
    for (const m of this.measurements) {
      const mid = m.a.clone().add(m.b).multiplyScalar(0.5).project(this.camera);
      const visible = mid.z < 1;
      m.label.style.display = visible ? "block" : "none";
      if (visible) {
        m.label.style.left = `${((mid.x + 1) / 2) * rect.width}px`;
        m.label.style.top = `${((1 - mid.y) / 2) * rect.height}px`;
      }
    }
  }

  handleResize() {
    const { clientWidth: width, clientHeight: height } = this.container;
    if (!width || !height) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  disposeObject(object) {
    this.scene.remove(object);
    object.geometry?.dispose();
    object.material?.dispose();
  }

  destroy() {
    this.renderer.setAnimationLoop(null);
    window.removeEventListener("resize", this.handleResize);
    window.removeEventListener("keydown", this.handleKey);
    this.renderer.domElement.removeEventListener("wheel", this.handleWheel);
    this.walk?.dispose();
    this.walk = null;
    this.panoramas?.dispose();
    this.panoramas = null;
    this.panoTour?.dispose();
    this.panoTour = null;
    this.surroundings?.dispose();
    this.surroundings = null;
    this.ktx2Loader?.dispose(); // stops its decoder workers
    this.ktx2Loader = null;
    this.controls.dispose();
    this.environment.dispose();
    this.scene.traverse((object) => {
      object.geometry?.dispose();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach((material) => {
        if (!material) return;
        Object.values(material).forEach((value) => value?.isTexture && value.dispose());
        material.dispose();
      });
    });
    // Materials swapped out for per-level copies are no longer in the scene: dispose them too
    for (const level of this.levels) {
      for (const part of level.parts) {
        part.object.traverse((child) => child.userData.levelMaterial?.source.dispose());
      }
    }
    this.levels = [];
    this.ownMaterials = [];
    this.tween = null;
    this.renderer.dispose();
    this.renderer.domElement.remove();
    this.labelLayer.remove();
  }
}

// 4.8263 -> "4.83 m · 15′ 10″"
export function formatLength(meters) {
  const totalInches = Math.round(meters * 39.3701);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return `${meters.toFixed(2)} m · ${feet}′ ${inches}″`;
}
