// All the light of a 3D tour: the sun (or moon) and its shadows, the light of the sky, the house
// lamps and the sky itself. It changes smoothly from one time of day to another.
//
//   const light = new TourLight({ scene, renderer, camera, touch });
//   light.setModel(model, { levels, grid });   // once it is loaded; again for another model
//   light.setNorth(40);                        // which way the house stands (degrees)
//   light.setTime("evening");                  // { instant: true } jumps there
//   light.step(dt);                            // every frame
//   light.moved();                             // the model changed shape (Floors): new shadows
//
// Models with their light painted in (unlit materials) have no sun or shadows of their own:
// `fixed` is true, and only their overall colour and the sky change.
import * as THREE from "three";
import { TOUR_TIME } from "@realestate/shared";
import { HouseLights } from "./houseLights.js";
import { MOON, blendLooks, copyLook, directionTo, lookAt, lookWith } from "./timeOfDay.js";
import { TourSky } from "./tourSky.js";

const CHANGE_SECONDS = 1.5;
// No picture moves the light further than this. The first one with the lamps can take a moment.
const LONGEST_STEP = 0.06;
const SHADOW_SIZE = 4096;
const SHADOW_SIZE_TOUCH = 2048;
const SHADOW_SIZE_MIN = 1024;
const GROUND_SHADOW = 0.4; // how dark the shadow on the plain ground is at noon
const GLASS_GLOW = 0xffb066;
const PAINTED_LAMPS = 2.4; // brightness of lamps whose light is in the model's own pictures
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// A "lit" file can hold the light of its lamps in a picture (docs/3D-PIPELINE.md): red is the light
// of the lamps that are on in the evening and at night, green of those that are on at night only.
// Here both are mixed by their brightness and coloured by the lamps and by the surface.
const lampColor = { value: new THREE.Color() };
function lampLight(shader) {
  shader.uniforms.lampColor = lampColor;
  shader.fragmentShader = `uniform vec3 lampColor;\n${shader.fragmentShader}`.replace(
    "#include <emissivemap_fragment>",
    `#include <emissivemap_fragment>
    totalEmissiveRadiance = (totalEmissiveRadiance.r + totalEmissiveRadiance.g)
      * lampColor * diffuseColor.rgb;`,
  );
}
const hasPaintedLamps = (material) => Boolean(material.emissiveMap && material.userData.lamps);

const isGlass = (material) =>
  !material.isMeshBasicMaterial &&
  ((material.transparent && material.opacity < 0.7) || material.transmission > 0);

export class TourLight {
  constructor({ scene, renderer, camera, touch }) {
    this.scene = scene;
    this.renderer = renderer;
    this.camera = camera;
    this.touch = touch;
    this.north = 0;
    this.time = TOUR_TIME.DAY;
    this.look = lookAt(this.time);
    this.change = null; // { from, to, passed } (seconds)
    this.own = null; // { evening: {...} }: values that a model brings itself (setOwn)
    this.model = null;
    this.fixed = false;
    this.lamps = null;
    this.painted = false; // the lamps' light is in the model's own pictures
    this.onSettled = null; // called when a change of time is complete

    this.sky = new TourSky(scene);
    this.ambient = new THREE.HemisphereLight();
    scene.add(this.ambient);
    this.sun = new THREE.DirectionalLight();
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.setScalar(touch ? SHADOW_SIZE_TOUCH : SHADOW_SIZE);
    scene.add(this.sun, this.sun.target);
    // Nothing in a tour moves by itself: the shadows are drawn again only when something changed
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    this.toSun = new THREE.Vector3();
    this.toMoon = new THREE.Vector3();
    this.toLight = new THREE.Vector3();
    this.box = new THREE.Box3();
    this.apply();
  }

  // levels: the storeys (tourLevels.js), grid: its solid parts (walkMode.js) to find the rooms
  setModel(model, { levels = [], grid = null } = {}) {
    this.lamps?.dispose();
    this.lamps = null;
    this.model = model;
    this.levels = levels;
    this.grid = grid;
    this.fixed = true;
    this.painted = false;
    model.traverse((child) => {
      if (!child.isMesh) return;
      const materials = [child.material].flat();
      if (materials.every((material) => material.isMeshBasicMaterial)) {
        child.castShadow = child.receiveShadow = false;
        return;
      }
      this.fixed = false;
      child.receiveShadow = true;
      child.castShadow = !materials.every(isGlass); // the sun shines through windows
      for (const material of materials) {
        // Both sides: thin walls and corners let no light through
        material.shadowSide = THREE.DoubleSide;
        if (hasPaintedLamps(material)) {
          this.painted = true;
          material.onBeforeCompile = lampLight;
        }
      }
    });
    this.sun.castShadow = !this.fixed;
    this.moved();
    this.apply();
  }

  // The plain ground around the model, on which its shadow falls
  setGround(ground) {
    this.ground = ground;
    this.apply();
  }

  setNorth(degrees) {
    this.north = degrees ?? 0;
    this.moved();
    this.apply();
  }

  setTime(time, { instant = false } = {}) {
    if (time === this.time && !this.change) return;
    this.time = time;
    this.change = { from: copyLook(this.look), to: lookWith(time, this.own?.[time]), passed: 0 };
    if (instant || reducedMotion()) this.finish();
  }

  // The light that belongs to a model's own landscape (farView.js), by time of day. null: the usual
  setOwn(own) {
    if (own === this.own) return;
    this.own = own;
    const { time } = this;
    this.change = { from: copyLook(this.look), to: lookWith(time, own?.[time]), passed: 0 };
    if (reducedMotion()) this.finish();
  }

  finish() {
    if (!this.change) return;
    this.look = copyLook(this.change.to);
    this.change = null;
    this.moved();
    this.apply();
    this.onSettled?.();
  }

  // The shadows no longer fit the model (floors apart, other model, other light)
  moved() {
    this.stale = true;
  }

  step(dt) {
    if (this.change) {
      this.change.passed += Math.min(dt, LONGEST_STEP);
      const k = Math.min(1, this.change.passed / CHANGE_SECONDS);
      this.look = blendLooks(this.change.from, this.change.to, easeInOut(k));
      this.moved();
      this.apply();
      if (k >= 1) {
        this.change = null;
        this.onSettled?.();
      }
    }
    this.glowFromOutside(dt);
    this.lamps?.update(dt, this.camera);
    this.sky.follow(this.camera);
    if (this.stale) {
      this.stale = false;
      this.fitShadow();
    }
  }

  // ----- putting a look into the scene -----

  apply() {
    const { look } = this;
    directionTo(look.sun.azimuth, look.sun.altitude, this.north, this.toSun);
    directionTo(MOON.azimuth, MOON.altitude, this.north, this.toMoon);
    directionTo(look.light.azimuth, look.light.altitude, this.north, this.toLight);
    this.sky.set(look, this.toSun, this.toMoon);
    this.scene.fog?.color.copy(look.sky.horizon).lerp(look.sky.ground, 0.5);

    this.sun.color.copy(look.light.color);
    this.sun.intensity = look.light.intensity;
    this.ambient.color.copy(look.ambient.sky);
    this.ambient.groundColor.copy(look.ambient.ground);
    this.ambient.intensity = look.ambient.intensity;
    this.scene.environmentIntensity = look.environment;
    this.renderer.toneMappingExposure = look.exposure;
    lampColor.value.copy(look.lampColor);
    if (this.ground) {
      // A low sun throws the shadow of the whole plot far out: pale then, or it looks like a hole
      const { intensity, altitude } = look.light;
      this.ground.material.opacity =
        GROUND_SHADOW * Math.min(1, intensity / 3) * Math.min(1, altitude / 45);
    }
    if (!this.model) return;
    if (!this.fixed && !this.painted && !this.lamps && look.lamps > 0) this.addLamps();
    this.lamps?.set(look.lamps, look.lampShare);
    this.paint();
  }

  addLamps() {
    const { scene, model, levels, grid, touch } = this;
    this.lamps = new HouseLights({ scene, model, levels, grid, touch });
  }

  // What changes on the materials themselves. The Floors view gives every part its own copy of its
  // material, so both are kept up to date.
  paint() {
    const { look, fixed } = this;
    const paintOne = (material) => {
      if (!material) return;
      const { shade } = material.userData; // the levels beside a listed floor are a little darker
      if (fixed || shade !== undefined) {
        material.userData.ownColor ??= material.color.getHex(THREE.LinearSRGBColorSpace);
        material.color
          .setHex(material.userData.ownColor, THREE.LinearSRGBColorSpace)
          .multiplyScalar(shade ?? 1);
      }
      if (fixed) {
        material.color.multiply(look.fixedTint);
      } else if (hasPaintedLamps(material)) {
        const others = Math.max(0, look.lampShare * 2 - 1);
        material.emissive.setRGB(1, others, 0, THREE.LinearSRGBColorSpace);
        material.emissiveIntensity = look.lamps * PAINTED_LAMPS;
        material.aoMapIntensity = look.skyShade;
      } else if (isGlass(material) && material.emissive) {
        material.emissive.setHex(GLASS_GLOW);
        material.emissiveIntensity = look.windows * (this.outside ?? 1);
      }
    };
    this.model.traverse((child) => {
      if (!child.isMesh) return;
      [child.material].flat().forEach(paintOne);
      paintOne(child.userData.levelMaterial?.source);
    });
  }

  // Windows glow when seen from outside. From a room they are dark, like the night behind them.
  glowFromOutside(dt) {
    if (!this.model || this.fixed || this.look.windows <= 0) return;
    const target = this.box.containsPoint(this.camera.position) ? 0 : 1;
    const now = this.outside ?? target;
    const next = now + Math.max(-dt * 3, Math.min(dt * 3, target - now));
    if (next === this.outside) return;
    this.outside = next;
    this.paint();
  }

  // The shadow picture covers exactly the model as the sun sees it, so that no detail is wasted.
  // Whatever stands in a shadow on the ground is, seen from the sun, behind the model.
  fitShadow() {
    if (!this.model || this.fixed) return;
    this.model.updateMatrixWorld(true);
    this.box.setFromObject(this.model);
    const center = this.box.getCenter(new THREE.Vector3());
    const radius = this.box.getSize(new THREE.Vector3()).length() / 2;
    const right = new THREE.Vector3(0, 1, 0).cross(this.toLight).normalize();
    const up = this.toLight.clone().cross(right);
    let halfWidth = 0;
    let halfHeight = 0;
    const corner = new THREE.Vector3();
    for (let i = 0; i < 8; i++) {
      corner
        .set(
          i & 1 ? this.box.max.x : this.box.min.x,
          i & 2 ? this.box.max.y : this.box.min.y,
          i & 4 ? this.box.max.z : this.box.min.z,
        )
        .sub(center);
      halfWidth = Math.max(halfWidth, Math.abs(corner.dot(right)));
      halfHeight = Math.max(halfHeight, Math.abs(corner.dot(up)));
    }
    halfWidth *= 1.02;
    halfHeight *= 1.02;
    this.sun.target.position.copy(center);
    this.sun.position.copy(center).addScaledVector(this.toLight, radius * 2);
    const { shadow } = this.sun;
    Object.assign(shadow.camera, {
      left: -halfWidth,
      right: halfWidth,
      top: halfHeight,
      bottom: -halfHeight,
      near: radius * 0.5,
      far: radius * 12, // the shadow on the ground is long when the sun is low
    });
    shadow.camera.updateProjectionMatrix();
    // Compare a little away from the surface, by the size of one dot of the shadow picture:
    // without it flat ground shows stripes, with more of it light would creep round corners
    const dot = (2 * Math.max(halfWidth, halfHeight)) / shadow.mapSize.x;
    shadow.normalBias = dot * 2;
    shadow.bias = -0.00006;
    this.renderer.shadowMap.needsUpdate = true;
  }

  // Coarser shadows for a slow device. False: they are at their coarsest already.
  lowerShadows() {
    const { shadow } = this.sun;
    if (this.fixed || shadow.mapSize.x <= SHADOW_SIZE_MIN) return false;
    shadow.mapSize.multiplyScalar(0.5);
    shadow.map?.dispose();
    shadow.map = null;
    this.moved();
    return true;
  }

  dispose() {
    this.lamps?.dispose();
    this.lamps = null;
    this.sun.shadow.map?.dispose();
    this.sun.dispose();
  }
}
