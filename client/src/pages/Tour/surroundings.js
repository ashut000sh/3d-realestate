// What lies around the house (hills, trees, the neighbours, the sky), seen through its windows while a
// visitor is inside. Optional: a node of the model with extras { "surroundings": "<folder>/view.jpg" },
// an equirectangular picture (2:1, its centre facing -Z, like the 360° photos) taken with the house
// itself left out. It is drawn behind everything, far away, and only while someone is inside: seen
// from above, the whole house stands on a plain light sky.
import * as THREE from "three";

const RADIUS_M = 300;
const FADE_S = 0.8;

export function findSurroundings(model, tourUrl) {
  let url = null;
  model.traverse((node) => {
    const file = node.userData.surroundings;
    if (!url && typeof file === "string")
      url = new URL(file, new URL(tourUrl, window.location.href)).href;
  });
  return url;
}

export class Surroundings {
  constructor({ scene, url }) {
    this.scene = scene;
    const geometry = new THREE.SphereGeometry(RADIUS_M, 64, 32);
    geometry.scale(-1, 1, 1); // seen from inside
    // Not "transparent": three.js draws transparent things after the house, and this has to be drawn
    // first, behind everything. Custom blending still lets it fade.
    this.material = new THREE.MeshBasicMaterial({
      blending: THREE.CustomBlending,
      opacity: 0,
      depthTest: false,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    });
    this.mesh = new THREE.Mesh(geometry, this.material);
    this.mesh.rotation.y = -Math.PI / 2; // the picture's centre faces -Z
    this.mesh.renderOrder = -1000;
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    scene.add(this.mesh);
    this.disposed = false;
    new THREE.TextureLoader().load(url, (texture) => {
      if (this.disposed) {
        texture.dispose();
        return;
      }
      texture.colorSpace = THREE.SRGBColorSpace;
      this.material.map = texture;
      this.material.needsUpdate = true;
      this.ready = true;
    });
  }

  // Every frame: around the camera, fading in while a visitor is inside
  update(dt, camera, inside) {
    if (!this.ready) return;
    const step = dt / FADE_S;
    const opacity = this.material.opacity + (inside ? step : -step);
    this.material.opacity = Math.min(1, Math.max(0, opacity));
    this.mesh.visible = this.material.opacity > 0;
    this.mesh.position.copy(camera.position);
  }

  dispose() {
    this.disposed = true;
    this.scene.remove(this.mesh);
    this.mesh.geometry.dispose();
    this.material.map?.dispose();
    this.material.dispose();
  }
}
