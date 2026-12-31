// The landscape far around a model (meadows, a lake, mountains), as one long picture on the sky.
// Only for models that bring one: any node whose glTF extras have
//
//   farView: {
//     center: [0, 0],        // where the picture was taken: x and z, in metres of the model
//     from: -30, to: 22,     // the picture's lower and upper edge, degrees above the horizon
//     pictures: { day: "…webp", evening: "…webp" },   // full circle, its middle faces -Z
//     detailed: { day: "…webp" },                     // optional: sharper ones for computers
//     light: { evening: { light: { color: "#ffe2bd" } } }   // optional: the light of the pictures,
//   }                                                 // instead of the usual one (timeOfDay.js)
//
// Paths are relative to the tour file. The picture stands as a wide ring around the plot, so what is
// near moves a little while the visitor walks, and the horizon stays level at any height.
// It is shown while walking. Around the model seen from outside, the plain background stays.
import { TOUR_TIME } from "@realestate/shared";
import * as THREE from "three";

const RADIUS = 100; // of the drawn sphere, it moves with the camera
const ORDER = -990; // after the sky and its stars (tourSky.js), before the model
const RING_M = 80; // radius of that ring: about where the first trees behind the plot stand
const FADE_S = 0.8;
const CHANGE_S = 1.5; // as long as the light takes (tourLight.js)
const TOP_FADE_DEG = 7; // the upper edge melts into the sky of the viewer

const vertexShader = /* glsl */ `
  varying vec3 vDirection;
  void main() {
    vDirection = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D before;
  uniform sampler2D now;
  uniform float change;
  uniform float amount;
  uniform vec2 eye; // the camera, seen from the place where the picture was taken
  uniform vec2 edges; // lower and upper edge of the picture (radians)
  uniform float topFade;
  uniform float ring;
  varying vec3 vDirection;

  void main() {
    vec3 direction = normalize(vDirection);
    // Where does the look meet the ring?
    float level = max(length(direction.xz), 1e-4);
    float along = dot(eye, direction.xz / level);
    float reach = sqrt(max(ring * ring - dot(eye, eye) + along * along, 1.0)) - along;
    vec3 look = normalize(vec3(eye.x, 0.0, eye.y) + direction * (reach / level));

    float height = asin(clamp(look.y, -1.0, 1.0));
    vec2 uv = vec2(
      atan(look.x, -look.z) / 6.283185307 + 0.5,
      (height - edges.x) / (edges.y - edges.x)
    );
    // No mipmaps: where the circle closes the slope of uv.x jumps, and a line would be seen
    vec3 color = mix(texture2D(before, uv).rgb, texture2D(now, uv).rgb, change);
    float seen = amount * (1.0 - smoothstep(edges.y - topFade, edges.y, height));
    gl_FragColor = vec4(color, seen);
    #include <colorspace_fragment>
  }
`;

// The first node with a far view: { center, from, to, urls, light }, or null
export function findFarView(model, tourUrl, detailed) {
  const base = new URL(tourUrl, window.location.href);
  let found = null;
  model.traverse((node) => {
    const view = node.userData.farView;
    if (found || !view?.pictures) return;
    const urls = {};
    for (const time of Object.values(TOUR_TIME)) {
      const file = (detailed && view.detailed?.[time]) || view.pictures[time];
      if (typeof file === "string") urls[time] = new URL(file, base).href;
    }
    if (Object.keys(urls).length) found = { ...view, urls };
  });
  return found;
}

export class FarView {
  constructor({ scene, renderer, light, view }) {
    this.view = view;
    this.light = light;
    this.renderer = renderer;
    this.center = new THREE.Vector2(...view.center);
    this.loader = new THREE.TextureLoader();
    this.textures = new Map(); // time -> texture, or null while it is loading
    this.wanted = null;
    this.shown = null;
    this.amount = 0;
    this.material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        before: { value: null },
        now: { value: null },
        change: { value: 1 },
        amount: { value: 0 },
        eye: { value: new THREE.Vector2() },
        ring: { value: RING_M },
        edges: {
          value: new THREE.Vector2(
            THREE.MathUtils.degToRad(view.from),
            THREE.MathUtils.degToRad(view.to),
          ),
        },
        topFade: { value: THREE.MathUtils.degToRad(TOP_FADE_DEG) },
      },
      side: THREE.BackSide,
      // Blended, but not "transparent": those are drawn after the model, and so in front of it
      blending: THREE.CustomBlending,
      depthTest: false,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(RADIUS, 48, 32), this.material);
    this.dome.renderOrder = ORDER;
    this.dome.frustumCulled = false;
    this.dome.visible = false;
    scene.add(this.dome);
  }

  // The picture of this time; at a time without one the plain sky stays
  setTime(time) {
    this.wanted = time;
    if (this.asked) this.load(time);
  }

  load(time) {
    const url = this.view.urls[time];
    if (!url || this.textures.has(time)) return;
    this.textures.set(time, null);
    this.loader.load(url, (texture) => {
      if (this.disposed) return texture.dispose();
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.wrapS = THREE.RepeatWrapping;
      texture.minFilter = THREE.LinearFilter;
      texture.generateMipmaps = false;
      this.textures.set(time, texture);
    });
  }

  // Every frame. active: the visitor is walking (the pictures are only loaded then)
  step(dt, camera, active) {
    if (active && !this.asked) {
      this.asked = true;
      this.load(this.wanted ?? TOUR_TIME.DAY);
    }
    if (!this.asked) return;
    const u = this.material.uniforms;
    const texture = this.textures.get(this.wanted);
    if (texture && this.shown !== texture) {
      u.before.value = this.amount > 0 && this.shown ? this.shown : texture;
      u.now.value = texture;
      u.change.value = u.before.value === texture ? 1 : 0;
      this.shown = texture;
    }
    u.change.value = Math.min(1, u.change.value + dt / CHANGE_S);
    const none = !this.shown || !this.view.urls[this.wanted];
    const goal = active && !none ? 1 : 0;
    if (this.view.light) this.light?.setOwn(goal ? this.view.light : null);
    const stepSize = dt / FADE_S;
    this.amount += THREE.MathUtils.clamp(goal - this.amount, -stepSize, stepSize);
    u.amount.value = this.amount;
    this.dome.visible = this.amount > 0.001;
    if (!this.dome.visible) return;
    this.dome.position.copy(camera.position);
    u.eye.value.set(camera.position.x, camera.position.z).sub(this.center);
  }

  dispose() {
    this.disposed = true;
    this.textures.forEach((texture) => texture?.dispose());
    this.textures.clear();
    this.dome.removeFromParent();
    this.dome.geometry.dispose();
    this.material.dispose();
  }
}
