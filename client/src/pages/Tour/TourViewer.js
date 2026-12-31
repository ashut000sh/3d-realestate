// The 3D part of the Tour screen, written with plain three.js (no React inside).
// Tour.jsx creates one TourViewer, and calls destroy() when the screen closes.
//
//   const viewer = new TourViewer(containerElement, { onProgress, onLoaded, onError, onMeasure,
//                                                     onLevels, onFloorsChange, onWalkChange,
//                                                     onWalkSpawns, onWalkRoute, onPanoTour, onLight });
//   viewer.load({ url, detailedUrl, litUrl, litDetailedUrl });  viewer.resetView();  viewer.destroy();
//   viewer.setMeasuring(true);
//   viewer.setExploded(true);  viewer.focusLevel(1);  viewer.focusLevel(null)   // "Floors" view
//   viewer.enterWalk();  viewer.walkTo("upstairs");  viewer.exitWalk()          // "Walk" view
//   viewer.startGuide();  viewer.guideStep(1);  viewer.stopGuide()            // guided walk-through
//   viewer.enterPanoTour();  viewer.panoTourRoom("Kitchen");  viewer.exitPanoTour() // 360° walkthrough
//   viewer.setTime("evening");  viewer.setNorth(40)                           // time of day
//   viewer.enterDirection();  viewer.fitDirection(320);  viewer.exitDirection() // the seller's compass
//   viewer.showListed("floor");  viewer.showListed("building");  viewer.pulseListed()   // see below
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
// 360° walkthrough (panoramaTour.js): when the spots also say which spots are next to them, the
// visitor can tour the home photo by photo, Matterport style (onPanoTour: its state, or null when
// the model has none).
//
// One floor of a building (listedFloor.js): a model with a level that has the extras { listed: true }
// opens with the whole building and this floor highlighted. "floor" flies to a view into its rooms from
// above, with the name of every room (Room_* nodes); "building" flies back. onListed tells which of the
// two is on screen. No other model has any of this, and such a model has no Floors view.
//
// Time of day (tourLight.js): morning, day, evening or night. The camera never moves with it. A scan
// whose light is painted into its pictures can come with a second, "lit" file of the same model with
// plain colours: it is loaded the first time another time than day is chosen, and shown instead.
// Walking and measuring keep using the first one (they are the same house).
import * as THREE from "three";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { KTX2Loader } from "three/addons/loaders/KTX2Loader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { TOUR_TIME } from "@realestate/shared";
import { FarView, findFarView } from "./farView.js";
import { FrameRate } from "./frameRate.js";
import { ListedFloor } from "./listedFloor.js";
import { makeShadowGround } from "./shadowGround.js";
import { TogetherView } from "./togetherView.js";
import { findLevels } from "./tourLevels.js";
import { TourLight } from "./tourLight.js";
import { WalkController } from "./walkMode.js";
import { PanoramaView, findPanoramaSpots } from "./panoramas.js";
import { PanoramaTour, findTourPlans, findTourSpots } from "./panoramaTour.js";

const GOLD = 0xc39a4b;
const CLICK_TOLERANCE_PX = 5; // a drag shorter than this still counts as a click
const EXPLODE_MS = 600;
const EXPLODE_GAP = 0.6; // gap between lifted levels, as a share of a level's height
const FADED_OPACITY = 0.15; // levels below the one in focus
const WANTED_FPS = 45; // slower than this on a computer lowers the quality of the shadows...
const WANTED_FPS_TOUCH = 30; // ...and this on a phone
const SWAP_FADE_MS = 500; // from the scan to its lit file and back
const COMPASS_INSIDE = 0.68; // share of the compass ring's width that the house may fill
// Decoder for compressed (KTX2 / Basis) textures, fetched only when a tour has them. A copy of
// three's examples/jsm/libs/basis, kept in client/public/basis: update it when three is upgraded.
const BASIS_TRANSCODER_PATH = "/basis/";
const DRACO_DECODER_PATH = "/draco/"; // the same for packed shapes
const MIN_ZOOM_M = 0.5; // closest the orbit camera gets to its target
const PUSH_THROUGH_M = 0.35; // per wheel notch once at MIN_ZOOM_M: keep going (through a roof)

// One floor of a building
const LISTED_FLIGHT_MS = 1400;
const LISTED_AZIMUTH = THREE.MathUtils.degToRad(36); // from the street front towards the right side
const LISTED_ROOMS_AZIMUTH = THREE.MathUtils.degToRad(24);
const LISTED_ROOMS_HEIGHT = THREE.MathUtils.degToRad(56); // how steeply it looks down into the rooms
const LISTED_ROOMS_HEIGHT_TALL = THREE.MathUtils.degToRad(66); // on a phone held upright
const OTHER_LEVELS_SHADE = 0.8; // the levels beside it are a little darker
const CEILING = /__ceiling/; // materials of the ceilings and beams of a flat, see hideCeilings()
const ROOM_NODE = /^Room_(.+)$/;
const ROOM_LABEL_M = 1.1; // above the floor

const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// "Ground floor", "1st floor", "2nd floor"... (British / Nepali usage: level 1 = ground)
function floorName(number) {
  if (number === 1) return "Ground floor";
  const n = number - 1;
  const teen = n % 100 >= 11 && n % 100 <= 13;
  const suffix = teen ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th");
  return `${n}${suffix} floor`;
}

// The points of a model that stick out furthest in every direction: enough to fit it on the screen
function outermost(objects) {
  const directions = [];
  for (let i = 0; i < 64; i++) {
    const y = 1 - (2 * i + 1) / 64;
    const flat = Math.sqrt(1 - y * y);
    const turn = i * 2.39996; // evenly spread over a ball
    directions.push([Math.cos(turn) * flat, y, Math.sin(turn) * flat]);
  }
  const best = directions.map(() => -Infinity);
  const points = directions.map(() => new THREE.Vector3());
  const v = new THREE.Vector3();
  for (const object of objects) {
    object.traverse((mesh) => {
      if (!mesh.isMesh) return;
      const { position } = mesh.geometry.attributes;
      for (let i = 0; i < position.count; i += 3) {
        v.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
        for (let k = 0; k < directions.length; k++) {
          const [x, y, z] = directions[k];
          const far = v.x * x + v.y * y + v.z * z;
          if (far > best[k]) {
            best[k] = far;
            points[k].copy(v);
          }
        }
      }
    });
  }
  return points;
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
    this.scene.fog = new THREE.Fog(0xffffff, 30, 90); // coloured like the horizon (tourLight.js)

    this.camera = new THREE.PerspectiveCamera(55, 1, 0.05, 500);
    this.camera.position.set(6, 5, 8);

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    container.appendChild(this.renderer.domElement);

    // Soft studio-like reflections and fill light for PBR materials (glass, metal, marble)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    this.scene.environment = this.environment;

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

    const touch = window.matchMedia("(pointer: coarse)").matches;
    this.light = new TourLight({
      scene: this.scene,
      renderer: this.renderer,
      camera: this.camera,
      touch,
    });
    this.light.onSettled = () => this.leaveLit();
    this.time = TOUR_TIME.DAY;
    this.litUrl = null;
    this.lit = null; // { model, shown } once the lit file is loaded
    this.ceilings = null; // { meshes, top, shown } of a flat without a roof
    this.litLoading = null; // per cent, while it is
    this.frameRate = new FrameRate({
      wanted: touch ? WANTED_FPS_TOUCH : WANTED_FPS,
      onSlow: () => this.lowerQuality(),
    });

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

    // One floor of a building: { level, index, floor, rooms, view: "building" | "floor", ... } or null
    this.listed = null;
    this.listedLabel = null; // its label on the screen (ListedLabel.jsx)

    // Walk view and 360° photos (created once the model is loaded)
    this.walk = null;
    this.panoramas = null;
    this.panoTour = null;
    this.farView = null; // the landscape around the plot, if the model brings one (farView.js)
    this.orbitBeforeWalk = null; // { position, target } to restore on the way out
    this.together = new TogetherView(this); // the other person of "Walk together" (togetherView.js)
    this.lastFrame = performance.now();

    this.handleResize = this.handleResize.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handlePointerUp = this.handlePointerUp.bind(this);
    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handleKey = this.handleKey.bind(this);
    this.handleWheel = this.handleWheel.bind(this);
    window.addEventListener("resize", this.handleResize);
    window.addEventListener("keydown", this.handleKey);
    this.renderer.domElement.addEventListener("pointerdown", this.handlePointerDown);
    this.renderer.domElement.addEventListener("pointerup", this.handlePointerUp);
    this.renderer.domElement.addEventListener("pointermove", this.handlePointerMove);
    this.renderer.domElement.addEventListener("wheel", this.handleWheel, { passive: true });
    this.handleResize();

    this.renderer.setAnimationLoop(() => this.render());
  }

  // Tours may use compressed textures (KHR_texture_basisu: about 4-6 times less graphics memory
  // than JPEG once loaded) and compressed geometry (KHR_draco_mesh_compression, as packed by
  // scripts/pack-tour.mjs, or EXT_meshopt_compression); others load as before.
  makeLoader() {
    this.ktx2Loader ??= new KTX2Loader()
      .setTranscoderPath(BASIS_TRANSCODER_PATH)
      .detectSupport(this.renderer);
    this.dracoLoader ??= new DRACOLoader().setDecoderPath(DRACO_DECODER_PATH);
    const loader = new GLTFLoader();
    loader.setKTX2Loader(this.ktx2Loader);
    loader.setDRACOLoader(this.dracoLoader);
    loader.setMeshoptDecoder(MeshoptDecoder);
    return loader;
  }

  // detailedUrl (optional): a full-detail version of the same tour for computers. It is loaded
  // instead when this device can take it (canShowDetailed); if it fails, the normal one is loaded.
  // litUrl (optional): the same model with plain colours, for the other times of day; it can have a
  // full-detail version too.
  load({ url, detailedUrl = null, litUrl = null, litDetailedUrl = null }) {
    this.litUrl = (this.canShowDetailed() && litDetailedUrl) || litUrl;
    const file = detailedUrl && this.canShowDetailed() ? detailedUrl : url;
    this.makeLoader().load(
      file,
      (gltf) => {
        if (this.destroyed) return;
        this.model = gltf.scene;
        this.prepareMaterials(this.model);
        this.scene.add(this.model);
        this.addGround();
        this.fitCamera();
        this.setupLevels();
        this.setupListed();
        this.walk = new WalkController({
          camera: this.camera,
          domElement: this.renderer.domElement,
          model: this.model,
          listed: this.listed?.level,
          onChange: (state) => this.callbacks.onWalkChange?.(state),
        });
        this.callbacks.onWalkSpawns?.(this.walk.spawns);
        this.callbacks.onWalkRoute?.(this.walk.route?.stops.length ?? 0);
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
        }
        const view = findFarView(this.model, file, file === detailedUrl);
        if (view) {
          const { scene, renderer, light } = this;
          this.farView = new FarView({ scene, renderer, light, view });
        }
        this.light.setModel(this.model, { levels: this.levels, grid: this.walk.grid });
        this.shadeOthers();
        this.setTime(this.time, { instant: true });
        this.callbacks.onLoaded?.();
      },
      (event) => {
        if (event.total)
          this.callbacks.onProgress?.(Math.round((event.loaded / event.total) * 100));
      },
      (error) => {
        if (this.destroyed) return;
        if (file !== url) this.load({ url, litUrl });
        else this.callbacks.onError?.(error);
      },
    );
  }

  // Full-detail tours have 4096 px textures (about 1.2 GB of graphics memory as JPEG, about 0.3 GB
  // as KTX2) and weigh up to 95 MB: only for computers with a mouse, enough memory and no data saver.
  canShowDetailed() {
    const touch = window.matchMedia("(pointer: coarse)").matches;
    const saveData = navigator.connection?.saveData === true;
    const memoryGb = navigator.deviceMemory ?? 8; // Chrome and Edge only (and capped at 8)
    const bigTextures = this.renderer.capabilities.maxTextureSize >= 4096;
    return !touch && !saveData && memoryGb >= 8 && bigTextures;
  }

  // Sharp textures at low angles (floors seen while walking). The shadows are in tourLight.js.
  // Baked scans use unlit materials (KHR_materials_unlit) whose textures already hold the light and
  // shadows: tone mapping would wash them out.
  prepareMaterials(model) {
    const maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();
    model.traverse((child) => {
      if (!child.isMesh) return;
      for (const material of [child.material].flat()) {
        if (material.isMeshBasicMaterial) material.toneMapped = false;
        if (material.map) material.map.anisotropy = maxAnisotropy;
      }
      if (!CEILING.test(child.material.name)) return;
      const { max } = new THREE.Box3().setFromObject(child);
      this.ceilings ??= { meshes: [], top: -Infinity, shown: true };
      this.ceilings.meshes.push(child);
      this.ceilings.top = Math.max(this.ceilings.top, max.y);
      child.visible = this.ceilings.shown;
    });
  }

  // A flat has no roof to lift: from above one looks into its rooms, inside they have their ceilings
  hideCeilings() {
    const shown = this.camera.position.y < this.ceilings.top;
    if (shown === this.ceilings.shown) return;
    this.ceilings.shown = shown;
    for (const mesh of this.ceilings.meshes) mesh.visible = shown;
    this.light.moved();
  }

  addGround() {
    const ground = makeShadowGround(new THREE.Box3().setFromObject(this.model));
    this.scene.add(ground);
    this.light.setGround(ground);
  }

  fitCamera() {
    const box = new THREE.Box3().setFromObject(this.model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const radius = size.length() / 2;
    const distance = radius / Math.sin(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const direction = new THREE.Vector3(0.9, 0.75, 1).normalize();
    this.home = this.ceilings
      ? this.roomsCamera(outermost([this.model]))
      : {
          position: center.clone().add(direction.multiplyScalar(distance * 0.85)),
          target: center.clone(),
        };
    this.controls.maxDistance = distance * 3;
    this.controls.minDistance = Math.min(MIN_ZOOM_M, Math.max(0.3, radius * 0.05));
    this.scene.fog.near = distance * 2;
    this.scene.fog.far = distance * 6;
    this.resetView();
  }

  // Back to the default camera, with the floors together and every level showing
  // While walking, Reset leaves the walk and puts the orbit camera back where it was.
  resetView() {
    if (!this.home) return;
    if (this.panoTour?.active) {
      this.exitPanoTour();
      return;
    }
    if (this.walk?.walking) {
      this.exitWalk();
      return;
    }
    if (this.listed) {
      this.showListed("building");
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

  // A 1 m world-space lift, expressed in the parent's space (scans can have scaled or rotated
  // parent nodes)
  levelPart(object) {
    const a = object.parent.worldToLocal(new THREE.Vector3(0, 0, 0));
    const b = object.parent.worldToLocal(new THREE.Vector3(0, 1, 0));
    return { object, base: object.position.clone(), perMetre: b.sub(a) };
  }

  // Finds the levels and remembers where every part starts, so lifting is always relative to
  // the model as it was built (no drift after many toggles).
  setupLevels() {
    this.levels = findLevels(this.model).map((level) => ({
      ...level,
      dimmed: false,
      hidden: false,
      parts: level.objects.map((object) => this.levelPart(object)),
      label: this.makeLevelLabel(level),
    }));
    // One gap for the whole house: 60% of a typical (median) level height
    const heights = this.levels.map((l) => l.height).sort((x, y) => x - y);
    this.gap = EXPLODE_GAP * (heights[Math.floor(heights.length / 2)] ?? 3);
    const oneFloor = this.levels.some((level) => level.listed);
    this.callbacks.onLevels?.(
      this.levels.map(({ number, summary, isRoof, listed }) => ({
        number,
        summary,
        isRoof,
        listed: Boolean(listed),
        // Beside the floor of a listing the others are counted the same way: "Level 3"
        name: isRoof ? "Roof" : oneFloor ? `Level ${number}` : floorName(number),
      })),
    );
  }

  // ----- one floor of a building -----

  // Only when a level of the model is marked as listed: the highlight around it, the names of its
  // rooms, and the whole building from its front corner as the first view
  setupListed() {
    const index = this.levels.findIndex((level) => level.listed);
    if (index < 0) return;
    const level = this.levels[index];
    this.ensureOwnMaterials();
    const rooms = [];
    this.model.traverse((node) => {
      const match = ROOM_NODE.exec(node.name);
      if (!match) return;
      const el = document.createElement("span");
      el.className = "tour-room";
      el.textContent = match[1].replace(/_/g, " ");
      this.labelLayer.appendChild(el);
      const position = node.getWorldPosition(new THREE.Vector3());
      position.y += ROOM_LABEL_M;
      rooms.push({ el, position });
    });
    this.listed = {
      level,
      index,
      rooms,
      floor: new ListedFloor({ scene: this.scene, level }),
      // What has to fit on the screen: the corners of the building, and of this floor alone
      building: outermost(this.levels.flatMap((l) => l.objects)),
      own: outermost(level.objects),
      view: "building",
      open: 0, // 0 = the whole building, 1 = only this floor (animated in between)
    };
    this.placeListed(0);
    const camera = this.listedCamera("building");
    this.camera.position.copy(camera.position);
    this.controls.target.copy(camera.target);
    this.controls.maxDistance = camera.position.distanceTo(camera.target) * 3;
    this.controls.addEventListener("start", () => (this.listed.moved = true));
    this.controls.update();
    this.reportListed();
  }

  reportListed() {
    this.callbacks.onListed?.({ view: this.listed.view });
  }

  // The highlight, three times brighter: once the visitor sees the building
  pulseListed() {
    this.listed?.floor.pulse();
  }

  // The levels beside the floor are a little darker, in the scan and in its lit file. Not for a visitor
  // inside: the ceiling of the rooms belongs to the level above.
  shadeOthers(shade = OTHER_LEVELS_SHADE) {
    if (!this.listed) return;
    const { level: own } = this.listed;
    for (const level of this.levels) {
      if (level === own) continue;
      for (const { object } of level.parts) {
        object.traverse((child) => {
          if (!child.isMesh) return;
          [child.material].flat().forEach((m) => (m.userData.shade = shade));
        });
      }
    }
    this.light.paint();
  }

  // A camera that has `points` on the screen, on any screen: what lies over the picture (edge, in
  // pixels) stays free. azimuth: from the front (+Z) towards the right side (+X). Either rise (how
  // steeply it looks down) or height (of the camera above the ground) says where it stands.
  fitted(points, { azimuth, rise = 0, height = null, edge }) {
    const { clientWidth: width, clientHeight: tall } = this.container;
    const box = new THREE.Box3().setFromPoints(points);
    const center = box.getCenter(new THREE.Vector3());
    const slopeY = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const slopeX = (slopeY * width) / tall;
    const freeX = slopeX * Math.max(0.3, (width - edge.left - edge.right) / width);
    const freeY = slopeY * Math.max(0.3, (tall - edge.top - edge.bottom) / tall);
    const back = new THREE.Vector3();
    const right = new THREE.Vector3();
    const up = new THREE.Vector3();
    const from = new THREE.Vector3();
    let distance = 50;
    let sine = Math.sin(rise);
    for (let i = 0; i < 12; i++) {
      if (height !== null) sine = THREE.MathUtils.clamp((height - center.y) / distance, -0.3, 0.9);
      const flat = Math.sqrt(1 - sine * sine);
      back.set(Math.sin(azimuth) * flat, sine, Math.cos(azimuth) * flat);
      right.set(Math.cos(azimuth), 0, -Math.sin(azimuth));
      up.crossVectors(back, right);
      distance = 0;
      for (const point of points) {
        from.subVectors(point, center);
        const near = from.dot(back);
        distance = Math.max(
          distance,
          Math.abs(from.dot(right)) / freeX + near,
          Math.abs(from.dot(up)) / freeY + near,
        );
      }
    }
    // The middle of what is free is not always the middle of the screen
    const metres = (2 * slopeY * distance) / tall;
    const target = center
      .clone()
      .addScaledVector(up, ((edge.top - edge.bottom) / 2) * metres)
      .addScaledVector(right, ((edge.right - edge.left) / 2) * metres);
    return { position: target.clone().addScaledVector(back, distance), target };
  }

  // "building": from the front corner, about as high as the floor. "floor": into its rooms from above
  listedCamera(view) {
    const { level } = this.listed;
    const { clientWidth: width } = this.container;
    const small = width < 640;
    const tools = this.toolsHeight() || (small ? 64 : 58); // the row of tools at the bottom, higher with a menu
    if (view === "building") {
      return this.fitted(this.listed.building, {
        azimuth: LISTED_AZIMUTH,
        height: (level.box.min.y + level.box.max.y) / 2,
        edge: small
          ? { top: 84, bottom: tools + 124, left: 18, right: 18 }
          : { top: 96, bottom: tools + 42, left: 40, right: width < 1024 ? 40 : 200 },
      });
    }
    return this.roomsCamera(this.listed.own);
  }

  // Into the rooms of one floor, steeply from above
  roomsCamera(points) {
    const { clientWidth: width, clientHeight: tall } = this.container;
    const small = width < 640;
    const upright = width < tall;
    const tools = this.toolsHeight() || (small ? 64 : 58);
    return this.fitted(points, {
      azimuth: upright ? 0 : LISTED_ROOMS_AZIMUTH,
      rise: upright ? LISTED_ROOMS_HEIGHT_TALL : LISTED_ROOMS_HEIGHT,
      edge: small
        ? { top: 84, bottom: tools + 28, left: 10, right: 10 }
        : { top: 92, bottom: tools + 38, left: 24, right: 24 },
    });
  }

  // TourToolbar.jsx keeps its height here
  toolsHeight() {
    return parseFloat(this.container.parentElement?.style.getPropertyValue("--tour-tools")) || 0;
  }

  // Everything in the look of the building for one moment of the flight (0 = whole, 1 = the floor only)
  placeListed(open) {
    const { index } = this.listed;
    this.listed.open = open;
    this.levels.forEach((level, i) => {
      if (i === index) return;
      const away = i > index;
      level.hidden = away && open >= 1;
      level.dimmed = !away && open >= 1;
      const share = away ? 1 - open : 1 + (FADED_OPACITY - 1) * open;
      for (const part of level.parts) {
        part.object.visible = !level.hidden;
        part.object.traverse((child) => {
          const original = child.userData.levelMaterial;
          if (!child.isMesh || !original) return;
          child.material.opacity = original.opacity * share;
          child.material.transparent = open > 0 || original.transparent;
          child.material.depthWrite = away ? open < 0.5 && original.depthWrite : open === 0;
        });
      }
    });
    if (open === 0 || open === 1) this.light.moved();
  }

  // The whole building, or a look into the rooms of the floor from above
  showListed(view, { instant = false } = {}) {
    if (!this.listed) return;
    const { floor } = this.listed;
    this.listed.view = view;
    this.listed.moved = false;
    this.focusedLevel = view === "floor" ? this.listed.index : null;
    floor.show(view === "building");
    this.setMeasurementsVisible(true);
    this.controls.autoRotate = false;
    this.startTween({
      camera: this.listedCamera(view),
      openTo: view === "floor" ? 1 : 0,
      duration: instant ? 0 : LISTED_FLIGHT_MS,
    });
    this.reportListed();
  }

  // { root, panel, line, dot }: the elements of ListedLabel.jsx, or null
  setListedLabel(elements) {
    this.listedLabel = elements;
  }

  // The label follows the floor: to the right of it where there is room, else at the bottom
  updateListed(rect, dt) {
    const { floor, rooms, open } = this.listed;
    floor.update(dt);
    const inside = this.walk?.walking || this.panoTour?.active;
    // A menu opened above the tools, or closed: the building moves into the space that is free
    const tools = this.toolsHeight();
    if (tools && tools !== this.listed.tools && !this.tween) {
      const known = this.listed.tools !== undefined;
      this.listed.tools = tools;
      if (!inside && !this.listed.moved) {
        const { view } = this.listed;
        this.startTween({
          camera: this.listedCamera(view),
          openTo: open,
          duration: known ? EXPLODE_MS : 0,
        });
      }
    }
    const point = new THREE.Vector3();
    for (const { el } of rooms) el.style.opacity = inside || open < 1 ? "0" : "1";
    if (!inside && open >= 1) this.placeRooms(rect);
    const label = this.listedLabel;
    if (!label || inside || open > 0) return;
    const seen = floor.corners.map((corner) => {
      point.copy(corner).project(this.camera);
      return { x: ((point.x + 1) / 2) * rect.width, y: ((1 - point.y) / 2) * rect.height };
    });
    const right = seen.reduce((best, p) => (p.x > best.x ? p : best));
    const { offsetWidth: wide, offsetHeight: high } = label.panel;
    const beside = right.x + 56 + wide + 16 <= rect.width;
    label.root.dataset.side = beside ? "right" : "bottom";
    let from = right;
    let to;
    if (beside) {
      const x = right.x + 56;
      const y = Math.min(rect.height - high - 90, Math.max(90, right.y - high / 2));
      label.panel.style.transform = `translate(${x}px, ${y}px)`;
      to = { x, y: Math.min(y + high - 14, Math.max(y + 14, right.y)) };
    } else {
      label.panel.style.transform = "";
      const near = floor.corners.reduce(
        (best, corner, i) =>
          corner.distanceToSquared(this.camera.position) <
          floor.corners[best].distanceToSquared(this.camera.position)
            ? i
            : best,
        0,
      );
      point.copy(floor.corners[near]).setY(floor.bottom).project(this.camera);
      from = { x: seen[near].x, y: ((1 - point.y) / 2) * rect.height };
      to = { x: Math.min(rect.width - 40, Math.max(40, from.x)), y: label.panel.offsetTop };
    }
    label.line.setAttribute("x1", from.x);
    label.line.setAttribute("y1", from.y);
    label.line.setAttribute("x2", to.x);
    label.line.setAttribute("y2", to.y);
    label.dot.setAttribute("cx", from.x);
    label.dot.setAttribute("cy", from.y);
  }

  // The names of the rooms, each over its room. Small rooms beside each other: the names move apart.
  placeRooms(rect) {
    const point = new THREE.Vector3();
    const names = this.listed.rooms.map(({ el, position }) => {
      point.copy(position).project(this.camera);
      return {
        el,
        x: ((point.x + 1) / 2) * rect.width,
        y: ((1 - point.y) / 2) * rect.height,
        wide: el.offsetWidth + 4,
        high: el.offsetHeight + 4,
      };
    });
    for (let round = 0; round < 6; round++) {
      names.forEach((a, i) => {
        for (const b of names.slice(i + 1)) {
          const overX = (a.wide + b.wide) / 2 - Math.abs(a.x - b.x);
          const overY = (a.high + b.high) / 2 - Math.abs(a.y - b.y);
          if (overX <= 0 || overY <= 0) continue;
          const [axis, over] = overX < overY ? ["x", overX] : ["y", overY];
          const way = a[axis] < b[axis] ? -1 : 1;
          a[axis] += (way * over) / 2;
          b[axis] -= (way * over) / 2;
        }
      });
    }
    for (const { el, x, y } of names) {
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
    }
  }

  // The camera may look up at a tall building, but never from below the ground
  keepAboveGround() {
    const distance = this.controls.getDistance();
    const lowest = this.levels[0].box.min.y + 0.6 - this.controls.target.y;
    const least = Math.max(-1, Math.min(1, lowest / distance));
    this.controls.maxPolarAngle = Math.max(
      0.49 * Math.PI,
      Math.min(0.62 * Math.PI, Math.acos(least)),
    );
  }

  // Is the pointer on the highlighted floor? Nothing of the building may stand in front of it.
  isOnListed(event) {
    if (this.listed?.view !== "building" || this.listed.open > 0) return false;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(this.pointer, this.camera);
    return this.listed.floor.isHit(this.raycaster);
  }

  // Label beside a level: "Level 2", what is on it, and a thin line to the level.
  // The look is in index.css (.tour-level).
  makeLevelLabel(level) {
    const el = document.createElement("div");
    el.className = "tour-level";
    const line = document.createElement("span");
    line.className = "tour-level-line";
    const text = document.createElement("span");
    text.className = "tour-level-text tour-panel";
    const title = document.createElement("strong");
    title.textContent = level.isRoof ? "Roof" : `Level ${level.number}`;
    const sub = document.createElement("span");
    sub.textContent = level.summary || (level.isRoof ? "" : floorName(level.number));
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
    this.light.moved();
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
    if (!this.levels.length || on === this.exploded) return;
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
          child.material.transparent = level.dimmed || original.transparent;
          child.material.depthWrite = level.dimmed ? false : original.depthWrite;
        });
      }
    });
    this.light.moved();
    if (moveCamera) {
      const box = this.levelsBox(this.explode, index);
      this.startTween({ camera: this.cameraFor(box, index === null ? 1.15 : 1.35) });
    }
    this.callbacks.onFloorsChange?.({ exploded: this.exploded, focusedLevel: index });
  }

  // Models often share one material between many parts and levels. Fading one level must not
  // fade the others, so each mesh gets its own copy the first time a level is focused.
  ensureOwnMaterials() {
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
          child.material.onBeforeCompile = source.onBeforeCompile; // clone() leaves this out
          this.ownMaterials.push(child.material);
        });
      }
    }
  }

  // One animation at a time: the explode amount and/or the camera, eased over EXPLODE_MS.
  // With "reduce motion" switched on it jumps straight to the end.
  startTween({ explodeTo = this.explode, camera = null, openTo = null, duration = EXPLODE_MS }) {
    this.tween = {
      start: performance.now(),
      duration: reducedMotion() ? 0 : duration,
      openFrom: this.listed?.open ?? 0,
      openTo,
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
    if (t.openTo === null) this.applyExplode(t.explodeFrom + (t.explodeTo - t.explodeFrom) * e);
    else this.placeListed(k >= 1 ? t.openTo : t.openFrom + (t.openTo - t.openFrom) * e);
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

  // ----- time of day -----

  // time: TOUR_TIME. The light changes smoothly (at once with { instant }), the camera stays put.
  // Before the model is there: the time it will start with.
  setTime(time, { instant = false } = {}) {
    this.time = time;
    if (!this.model) return;
    this.light.setTime(time, { instant });
    this.panoramas?.setTime(time);
    this.panoTour?.setTime(time);
    this.farView?.setTime(time);
    if (time !== TOUR_TIME.DAY && this.litUrl && !this.lit?.shown) {
      if (this.lit) this.showLit(true);
      else if (this.litLoading === null) this.loadLit();
    }
    this.reportLight();
  }

  // Which way the house stands: the listing's northOffsetDegrees, null = nobody said
  setNorth(degrees) {
    this.light.setNorth(degrees);
  }

  reportLight() {
    this.callbacks.onLight?.({
      time: this.time,
      loading: this.litLoading,
      // Neither sun nor shadows: the light is painted into the scan and there is no lit file
      fixed: this.light.fixed && !this.litUrl,
    });
  }

  // Until the lit file is there (and for good if it fails) the scan itself takes on the colours
  loadLit() {
    this.litLoading = 0;
    this.makeLoader().load(
      this.litUrl,
      (gltf) => {
        if (this.destroyed) return;
        this.litLoading = null;
        const model = gltf.scene;
        this.prepareMaterials(model);
        model.visible = false;
        this.scene.add(model);
        model.updateMatrixWorld(true);
        // Its floors move and hide together with those of the scan
        const levels = findLevels(model);
        for (const level of this.levels) {
          const same = levels.find((l) => l.number === level.number);
          same?.objects.forEach((object) => level.parts.push(this.levelPart(object)));
        }
        this.lit = { model, shown: false };
        if (this.listed) {
          this.ensureOwnMaterials();
          this.placeListed(this.listed.open);
          this.shadeOthers(this.walk?.walking || this.panoTour?.active ? 1 : undefined);
        } else {
          this.applyExplode(this.explode);
          if (this.focusedLevel !== null) {
            this.focusLevel(this.focusedLevel, { moveCamera: false });
          }
        }
        if (this.time !== TOUR_TIME.DAY) this.showLit(true);
        this.reportLight();
      },
      (event) => {
        if (this.destroyed || !event.total) return;
        this.litLoading = Math.round((event.loaded / event.total) * 100);
        this.reportLight();
      },
      () => {
        if (this.destroyed) return;
        this.litLoading = null;
        this.litUrl = null;
        this.reportLight();
      },
    );
  }

  showLit(shown) {
    this.fadeFromHere();
    this.lit.shown = shown;
    this.light.setModel(shown ? this.lit.model : this.model, {
      levels: this.levels,
      grid: this.walk?.grid,
    });
    this.reportLight();
  }

  // Back at day, with the sun where it was: the scan's own pictures are the best view of the day
  leaveLit() {
    if (this.lit?.shown && this.time === TOUR_TIME.DAY) this.showLit(false);
  }

  // What is on screen now fades away over what comes next
  fadeFromHere() {
    if (reducedMotion()) return;
    const { domElement } = this.renderer;
    this.renderer.render(this.scene, this.camera);
    const picture = document.createElement("canvas");
    picture.width = domElement.width;
    picture.height = domElement.height;
    picture.getContext("2d").drawImage(domElement, 0, 0);
    picture.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
    domElement.after(picture);
    picture
      .animate([{ opacity: 1 }, { opacity: 0 }], { duration: SWAP_FADE_MS, easing: "ease-in-out" })
      .finished.finally(() => picture.remove());
  }

  // One step at a time while the pictures come too slowly: coarser shadows, then fewer pixels
  lowerQuality() {
    if (!this.model || this.light.lowerShadows()) return;
    const ratio = this.renderer.getPixelRatio();
    if (ratio <= 1) return;
    this.renderer.setPixelRatio(Math.max(1, ratio * 0.75));
    this.handleResize();
  }

  // The seller's compass: straight down on the house, with the model's -Z axis up on the screen.
  // fitDirection() makes the house fit into the ring. exitDirection() puts the camera back.
  enterDirection() {
    if (!this.model || this.beforeDirection) return;
    this.resetView();
    this.setMeasuring(false);
    this.controls.autoRotate = false;
    this.beforeDirection = {
      position: this.camera.position.clone(),
      target: this.controls.target.clone(),
      maxDistance: this.controls.maxDistance,
    };
    this.controls.enabled = false;
    this.fitDirection(Math.min(this.container.clientWidth, this.container.clientHeight));
  }

  // ring: the width of the compass in pixels
  fitDirection(ring) {
    if (!this.beforeDirection || !ring) return;
    const box = new THREE.Box3().setFromObject(this.model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const metresPerPixel = Math.hypot(size.x, size.z) / (ring * COMPASS_INSIDE);
    const slope = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const above = (metresPerPixel * this.container.clientHeight) / 2 / slope;
    this.controls.maxDistance = Infinity;
    this.camera.position.set(center.x, box.max.y + above, center.z + 0.001);
    this.controls.target.copy(center);
    this.controls.update();
  }

  exitDirection() {
    const before = this.beforeDirection;
    if (!before) return;
    this.beforeDirection = null;
    this.controls.maxDistance = before.maxDistance;
    this.camera.position.copy(before.position);
    this.controls.target.copy(before.target);
    this.controls.enabled = true;
    this.controls.update();
  }

  // ----- walk view -----

  // Floors back together with every level showing, measuring off (Tour.jsx), the orbit camera
  // remembered, then first person at the ground-floor start point.
  enterWalk(key) {
    if (!this.walk || this.walk.walking) return;
    this.tween = null;
    if (this.listed) this.leaveListed();
    else if (this.levels.length) {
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

  // Into the rooms: the building is whole again (its ceiling and its walls are needed), without the
  // highlight. backToListed() puts back what was on screen before.
  leaveListed() {
    this.placeListed(0);
    this.shadeOthers(1);
    this.listed.floor.show(false);
  }

  backToListed() {
    if (!this.listed) return;
    this.placeListed(this.listed.view === "floor" ? 1 : 0);
    this.shadeOthers();
    this.listed.floor.show(this.listed.view === "building");
  }

  walkTo(key) {
    if (this.walk?.walking) this.walk.teleport(key);
  }

  // Guided walk-through: into the walk view if needed, then along the model's path from its start
  startGuide() {
    if (!this.walk?.route) return;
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
  // first spot (outside, or the one named)
  enterPanoTour(name) {
    if (!this.panoTour || this.panoTour.active) return;
    if (this.walk?.walking) this.exitWalk();
    this.tween = null;
    if (this.listed) this.leaveListed();
    else if (this.levels.length) {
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
    this.panoTour.enter(name);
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

  exitPanoTour() {
    if (!this.panoTour?.active) return;
    this.panoTour.exit();
    this.setMeasurementsVisible(true);
    this.backToListed();
    const saved = this.orbitBeforeWalk;
    if (saved) {
      this.camera.position.copy(saved.position);
      this.camera.quaternion.copy(saved.quaternion);
      this.controls.target.copy(saved.target);
    }
    this.controls.enabled = true;
    this.controls.update();
  }

  exitWalk() {
    if (!this.walk?.walking) return;
    this.walk.exit();
    this.backToListed();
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
    this.controls.autoRotate = on;
  }

  setMeasuring(on) {
    this.measuring = on;
    this.renderer.domElement.style.cursor = on ? "crosshair" : "";
    if (!on) this.clearPending();
  }

  // ----- measuring -----

  handlePointerDown(event) {
    this.downAt = { x: event.clientX, y: event.clientY };
  }

  handlePointerUp(event) {
    if (this.listed && !this.measuring && this.downAt && this.controls.enabled) {
      const drag = Math.hypot(event.clientX - this.downAt.x, event.clientY - this.downAt.y);
      if (drag <= CLICK_TOLERANCE_PX && this.isOnListed(event)) this.showListed("floor");
    }
    if (!this.measuring || !this.model || !this.downAt) return;
    const moved = Math.hypot(event.clientX - this.downAt.x, event.clientY - this.downAt.y);
    if (moved > CLICK_TOLERANCE_PX) return; // that was a drag to look around

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObject(this.model, true);
    // Of a listed floor seen from above, the hidden levels are still there for the ray
    const hit = this.listed?.open ? hits.find(({ object }) => this.isShown(object)) : hits[0];
    if (!hit) return;

    if (!this.pendingPoint) {
      this.pendingPoint = { point: hit.point.clone(), dot: this.makeDot(hit.point) };
      this.callbacks.onMeasure?.(this.summary(), true);
      return;
    }
    this.addMeasurement(this.pendingPoint.point, hit.point.clone(), this.pendingPoint.dot);
    this.pendingPoint = null;
  }

  isShown(object) {
    for (let node = object; node; node = node.parent) {
      if (!node.visible && node !== this.model) return false;
    }
    return !(this.listed.open > 0 && object.material.opacity <= FADED_OPACITY);
  }

  // A hand over the floor that can be pressed
  handlePointerMove(event) {
    if (!this.listed || this.measuring || event.buttons || this.walk?.walking) return;
    if (this.panoTour?.active) return;
    this.renderer.domElement.style.cursor = this.isOnListed(event) ? "pointer" : "";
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
    label.className = "tour-length tour-panel";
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
    if (this.panoTour?.active) {
      this.panoTour.update(dt);
    } else if (this.walk?.walking) {
      this.walk.update(dt);
    } else {
      this.stepTween(now);
      if (this.listed) this.keepAboveGround();
      this.controls.update();
    }
    // On the way back to day the picture waits until the scan itself is back
    const photos = this.walk?.walking && !(this.time === TOUR_TIME.DAY && this.lit?.shown);
    if (!this.panoTour?.active) this.panoramas?.update(dt, Boolean(photos));
    if (this.ceilings) this.hideCeilings();
    if (this.model) {
      const covered = this.panoTour?.covering;
      this.model.visible = !covered && !this.lit?.shown;
      if (this.lit) this.lit.model.visible = !covered && this.lit.shown;
      this.frameRate.tick(dt);
    }
    this.light.step(dt);
    this.farView?.step(dt, this.camera, Boolean(this.walk?.walking));
    this.together.update(dt);
    this.renderer.render(this.scene, this.camera);

    const rect = this.renderer.domElement.getBoundingClientRect();
    if (this.listed) this.updateListed(rect, dt);
    else if (this.levels.length) this.updateLevelLabels(rect);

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
    // A turned phone or another window size: the building fits again, unless the visitor moved it
    if (this.listed && !this.listed.moved && !this.tween && !this.walk?.walking) {
      if (this.panoTour?.active) return;
      const camera = this.listedCamera(this.listed.view);
      this.camera.position.copy(camera.position);
      this.controls.target.copy(camera.target);
    }
  }

  disposeObject(object) {
    this.scene.remove(object);
    object.geometry?.dispose();
    object.material?.dispose();
  }

  destroy() {
    this.destroyed = true;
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
    this.together.dispose();
    this.farView?.dispose();
    this.farView = null;
    this.ktx2Loader?.dispose(); // stops its decoder workers
    this.ktx2Loader = null;
    this.dracoLoader?.dispose();
    this.dracoLoader = null;
    this.listed?.floor.dispose();
    this.listed = null;
    this.controls.dispose();
    this.light.dispose();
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
