// Photo-real 360° pictures at fixed spots of a tour, shown the way Matterport does it: when the
// walking visitor stands still on a spot, its picture fades in over the 3D model (looking around
// still works, it is all around them); as soon as they move on, it fades out again.
//
// A spot is any node of the model whose glTF extras have "panorama": the path of an
// equirectangular JPEG (2:1, its centre facing -Z, taken at eye height above the node),
// relative to the tour file. "panoramaDetailed" (optional) is a sharper copy for computers.
// The guided walk-through stops are the natural spots (docs/3D-PIPELINE.md).
import * as THREE from "three";

const SPOT_RADIUS_M = 0.3; // how close across the floor the eye has to be to a spot
const SPOT_HEIGHT_M = 2.5; // ...and at most this far above it (the eye is 1.6 m up)
const STILL_S = 0.25; // standing still this long on a spot shows its picture
const STILL_MOVE_M = 0.002; // moving less than this in a frame counts as standing still
const FADE_S = 0.5;
const PRELOAD_M = 6; // pictures of spots this close are loaded ahead, one at a time
const KEEP = 3; // pictures kept in memory (a 4096 px one takes about 45 MB of graphics memory)
const SPHERE_RADIUS = 10;

// [{ position: Vector3 (the node), url }] for every node with a panorama in its extras
export function findPanoramaSpots(model, tourUrl, detailed) {
  const base = new URL(tourUrl, window.location.href);
  const spots = [];
  model.updateMatrixWorld(true);
  model.traverse((node) => {
    const { panorama, panoramaDetailed } = node.userData;
    if (typeof panorama !== "string") return;
    const file = detailed && typeof panoramaDetailed === "string" ? panoramaDetailed : panorama;
    spots.push({
      position: node.getWorldPosition(new THREE.Vector3()),
      url: new URL(file, base).href,
    });
  });
  return spots;
}

export class PanoramaView {
  constructor({ scene, camera, renderer, spots }) {
    this.scene = scene;
    this.camera = camera;
    this.spots = spots;
    this.anisotropy = renderer.capabilities.getMaxAnisotropy();
    this.loader = new THREE.TextureLoader();
    this.cache = new Map(); // url -> { texture, loading, failed, used }
    this.loading = false;
    this.shown = null; // spot whose picture is on the sphere
    this.opacity = 0;
    this.still = 0;
    this.lastEye = new THREE.Vector3(Infinity, 0, 0);
    this.preloadIn = 0;

    // Seen from inside: mirrored so the picture is not back to front, turned so its centre
    // faces -Z. Drawn last and over everything, so walls never cut into it.
    const geometry = new THREE.SphereGeometry(SPHERE_RADIUS, 96, 48);
    geometry.scale(-1, 1, 1);
    this.material = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthTest: false,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    });
    this.sphere = new THREE.Mesh(geometry, this.material);
    this.sphere.rotation.y = -Math.PI / 2;
    this.sphere.renderOrder = 1000;
    this.sphere.frustumCulled = false;
    this.sphere.visible = false;
    scene.add(this.sphere);
  }

  // Once per frame. walking: the first-person view is on (pictures are never shown in orbit view).
  update(dt, walking) {
    const eye = this.camera.position;
    this.still = eye.distanceTo(this.lastEye) < STILL_MOVE_M ? this.still + dt : 0;
    this.lastEye.copy(eye);

    const spot = walking ? this.spotAt(eye) : null;
    const target = spot && this.still >= STILL_S ? spot : null;
    const entry = target && this.request(target.url);
    const ready = entry?.texture && !entry.loading;

    // Fade out first when the picture on the sphere is not the one wanted, then swap
    if (this.shown && this.shown !== target) {
      this.fade(-dt);
      if (this.opacity === 0) this.shown = null;
    } else if (target && ready) {
      if (this.shown !== target) {
        this.material.map = entry.texture;
        this.material.needsUpdate = true;
        this.shown = target;
      }
      entry.used = performance.now();
      this.fade(dt);
    } else {
      this.fade(-dt);
    }
    this.sphere.visible = this.opacity > 0;
    this.sphere.position.copy(eye);

    if (walking) this.preload(dt, eye);
  }

  fade(dt) {
    this.opacity = THREE.MathUtils.clamp(this.opacity + dt / FADE_S, 0, 1);
    this.material.opacity = this.opacity;
  }

  spotAt(eye) {
    return this.spots.find((spot) => {
      const above = eye.y - spot.position.y;
      const across = Math.hypot(eye.x - spot.position.x, eye.z - spot.position.z);
      return across < SPOT_RADIUS_M && above > 0 && above < SPOT_HEIGHT_M;
    });
  }

  // Load the pictures of spots nearby before the visitor gets there
  preload(dt, eye) {
    this.preloadIn -= dt;
    if (this.preloadIn > 0 || this.loading) return;
    this.preloadIn = 0.5;
    const next = this.spots
      .filter((spot) => !this.cache.has(spot.url))
      .map((spot) => ({ spot, distance: spot.position.distanceTo(eye) }))
      .filter(({ distance }) => distance < PRELOAD_M)
      .sort((a, b) => a.distance - b.distance)[0];
    if (next) this.request(next.spot.url);
  }

  request(url) {
    const cached = this.cache.get(url);
    if (cached || this.loading) return cached;
    const entry = { texture: null, loading: true, failed: false, used: performance.now() };
    this.cache.set(url, entry);
    this.loading = true;
    this.loader.load(
      url,
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = this.anisotropy;
        entry.texture = texture;
        entry.loading = false;
        this.loading = false;
        this.evict();
      },
      undefined,
      () => {
        entry.loading = false;
        entry.failed = true; // left in the cache, so it is not asked for again
        this.loading = false;
      },
    );
    return entry;
  }

  // Keep only the pictures used last (never the one on screen)
  evict() {
    const loaded = [...this.cache.entries()].filter(([, entry]) => entry.texture);
    loaded.sort((a, b) => b[1].used - a[1].used);
    for (const [url, entry] of loaded.slice(KEEP)) {
      if (entry.texture === this.material.map) continue;
      entry.texture.dispose();
      this.cache.delete(url);
    }
  }

  dispose() {
    this.scene.remove(this.sphere);
    this.sphere.geometry.dispose();
    this.material.dispose();
    for (const entry of this.cache.values()) entry.texture?.dispose();
    this.cache.clear();
  }
}
