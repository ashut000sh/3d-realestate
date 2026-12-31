// The sky around a 3D tour: colours from the horizon up, the sun or the moon, and stars.
// It stays centred on the camera and lies behind everything. Below the horizon it is a plain,
// calm ground colour, because the camera mostly looks down on the model.
//
//   const sky = new TourSky(scene);
//   sky.set(look, sunDirection, moonDirection);   // a look from timeOfDay.js
//   sky.follow(camera);                           // every frame
import * as THREE from "three";

const RADIUS = 100;
const STARS = 1100;
const SKY_ORDER = -1000; // drawn first

const vertexShader = /* glsl */ `
  varying vec3 vDirection;
  void main() {
    vDirection = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 top;
  uniform vec3 middle;
  uniform vec3 horizon;
  uniform vec3 ground;
  uniform vec3 glowColor;
  uniform float glowStrength;
  uniform vec3 sunDirection;
  uniform float sunDisc;
  uniform vec3 moonDirection;
  uniform float moonDisc;
  varying vec3 vDirection;

  void main() {
    vec3 direction = normalize(vDirection);
    float up = direction.y;
    vec3 color = mix(horizon, middle, smoothstep(0.0, 0.26, up));
    color = mix(color, top, smoothstep(0.16, 0.85, up));

    float toSun = max(dot(direction, sunDirection), 0.0);
    color += glowColor * glowStrength * (0.22 * pow(toSun, 6.0) + 0.5 * pow(toSun, 90.0));
    color = mix(color, vec3(1.0, 0.98, 0.92), sunDisc * smoothstep(0.99965, 0.99985, toSun));

    float toMoon = max(dot(direction, moonDirection), 0.0);
    color += vec3(0.35, 0.45, 0.7) * moonDisc * (0.05 * pow(toMoon, 30.0) + 0.3 * pow(toMoon, 1500.0));
    color = mix(color, vec3(0.86, 0.89, 0.94), moonDisc * smoothstep(0.99978, 0.99986, toMoon));

    color = mix(color, ground, smoothstep(0.0, -0.2, up));
    // A trace of noise, so that dark skies show no bands
    float noise = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
    gl_FragColor.rgb += (noise - 0.5) / 255.0;
  }
`;

// Evenly spread over the upper half of the sky, in a few sizes. The same ones every time.
function makeStars() {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const positions = [];
  const colors = [];
  for (let i = 0; i < STARS; i++) {
    const y = 0.04 + 0.96 * random();
    const angle = 2 * Math.PI * random();
    const flat = Math.sqrt(1 - y * y);
    positions.push(Math.cos(angle) * flat, y, Math.sin(angle) * flat);
    // Most are faint. Close to the horizon they drown in the haze.
    const light = (0.18 + 0.82 * random() ** 4) * Math.min(1, y * 4);
    colors.push(light, light, Math.min(1, light * 1.08));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.scale(RADIUS * 0.98, RADIUS * 0.98, RADIUS * 0.98);
  return new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      size: 2 * Math.min(window.devicePixelRatio, 2),
      sizeAttenuation: false,
      vertexColors: true,
      // (not "transparent": then they would be drawn after the model, and so in front of it)
      blending: THREE.AdditiveBlending,
      depthTest: false,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    }),
  );
}

export class TourSky {
  constructor(scene) {
    this.scene = scene;
    this.material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        top: { value: new THREE.Color() },
        middle: { value: new THREE.Color() },
        horizon: { value: new THREE.Color() },
        ground: { value: new THREE.Color() },
        glowColor: { value: new THREE.Color() },
        glowStrength: { value: 0 },
        sunDirection: { value: new THREE.Vector3(0, 1, 0) },
        sunDisc: { value: 0 },
        moonDirection: { value: new THREE.Vector3(0, 1, 0) },
        moonDisc: { value: 0 },
      },
      side: THREE.BackSide,
      depthTest: false,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(RADIUS, 48, 32), this.material);
    this.stars = makeStars();
    this.group = new THREE.Group();
    this.group.add(this.dome, this.stars);
    [this.dome, this.stars].forEach((object, i) => {
      object.renderOrder = SKY_ORDER + i;
      object.frustumCulled = false;
    });
    scene.add(this.group);
  }

  set(look, sunDirection, moonDirection) {
    const u = this.material.uniforms;
    for (const part of ["top", "middle", "horizon", "ground"]) u[part].value.copy(look.sky[part]);
    u.glowColor.value.copy(look.glow.color);
    u.glowStrength.value = look.glow.strength;
    u.sunDirection.value.copy(sunDirection);
    u.sunDisc.value = look.sunDisc;
    u.moonDirection.value.copy(moonDirection);
    u.moonDisc.value = look.moonDisc;
    this.stars.material.opacity = look.stars;
    this.stars.visible = look.stars > 0.01;
  }

  follow(camera) {
    this.group.position.copy(camera.position);
  }
}
