// The 3D "dollhouse" of a photo walkthrough (tour.json "model", docs/3D-PIPELINE.md): a simple
// model of the floor and plot (floors, walls with their doors and windows, furniture blocks) with
// textures cut from the tour's own photos, and a disc on the floor wherever photos were taken.
// photoTour.js shows it as the Dollhouse and Floor plan views and flies through it between stops,
// the way a scanned tour moves through its scan.
//
// model: { height, eye, center: [x, y], size: [w, h], textures: { name: { image, size } },
//   (size: plan units one picture covers, or [width, height]),
//   floors: [{ r: [x0, y0, x1, y1], m }], boxes: [{ b: [x0, y0, z0, x1, y1, z1], m, c? }],
//   ceilings: [[x0, y0, x1, y1]], labels: [{ text, at: [x, y] }] }
// Ceilings face down only, so they close the rooms for the moves at eye level but never hide the
// rooms from the Dollhouse view above.
// Plan units (the tour's map units, feet): x to the right, y down the plan; z is height.
// In 3D: X = x, Y = z (up), Z = y.
import * as THREE from "three";

// Flat colours for materials without a photo texture
const COLORS = {
  plaster: 0xeee6d8,
  timber: 0x4a2c18,
  wood: 0x5d3b22,
  fabric: 0xe6dfd2,
  linen: 0xf3f0ea,
  cushion: 0xb68a5c,
  stair: 0x8a6748,
  runner: 0xa1392b,
  brass: 0xc29a45,
  marigold: 0xe08a1e,
  porcelain: 0xf5f5f2,
  granite: 0x1c1c1c,
  cupboard: 0xe9e2d3,
  screen: 0x1a1c1e,
  steel: 0xb8bbbe,
  plant: 0x4f7a3a,
  pot: 0x9a5a3a,
  iron: 0x2b2b2b,
  concrete: 0xb9b3a8,
};
const DISC = 1.1; // radius of a stop's disc, plan units

export class Dollhouse {
  constructor(model, base) {
    this.model = model;
    this.scene = new THREE.Scene();
    this.night = new THREE.Color(0x0e1714); // behind the Dollhouse and Floor plan views
    this.sky = new THREE.Color(0xc9d8e4); // at eye level
    this.scene.background = this.night.clone();
    this.center = new THREE.Vector3(model.center[0], 0, model.center[1]);
    this.textures = [];
    this.materials = new Map();

    const loader = new THREE.TextureLoader();
    this.maps = {};
    for (const [name, tex] of Object.entries(model.textures ?? {})) {
      const copies = []; // the same picture in other sizes (material()), drawn once it is loaded
      const map = loader.load(base + tex.image, () => {
        for (const copy of copies) copy.needsUpdate = true;
      });
      map.colorSpace = THREE.SRGBColorSpace;
      map.wrapS = map.wrapT = THREE.MirroredRepeatWrapping;
      map.anisotropy = 8;
      this.textures.push(map);
      this.maps[name] = { map, size: tex.size, copies };
    }

    // Soft daylight from the front-left, a bright sky
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xb9a688, 1.5));
    const sun = new THREE.DirectionalLight(0xfff2dd, 2.2);
    sun.position.set(this.center.x - 30, 60, this.center.z + 35);
    sun.target.position.copy(this.center);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const reach = Math.max(...model.size) * 0.75;
    Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach });
    sun.shadow.camera.far = 200;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.05;
    this.scene.add(sun, sun.target);

    this.group = new THREE.Group();
    this.scene.add(this.group);
    this.buildFloors();
    this.buildBoxes();
    this.buildCeilings();
    this.discs = [];
    this.discGroup = new THREE.Group();
    this.scene.add(this.discGroup);
  }

  material(name, repeatW = 1, repeatH = 1) {
    const tex = this.maps[name];
    const key = tex ? `${name}:${repeatW.toFixed(2)}:${repeatH.toFixed(2)}` : name;
    if (this.materials.has(key)) return this.materials.get(key);
    let material;
    if (name === "glass") {
      material = new THREE.MeshStandardMaterial({
        color: 0xbfd8e6,
        transparent: true,
        opacity: 0.28,
        roughness: 0.05,
        depthWrite: false,
      });
    } else if (tex) {
      const map = tex.map.clone();
      const [sw, sh] = Array.isArray(tex.size) ? tex.size : [tex.size, tex.size];
      map.repeat.set(repeatW / sw, repeatH / sh);
      if (!tex.map.image) {
        map.version = 0; // clone() asks for the picture at once: wait until it is there
        tex.copies.push(map);
      }
      this.textures.push(map);
      material = new THREE.MeshStandardMaterial({ map, roughness: 0.85 });
    } else {
      material = new THREE.MeshStandardMaterial({
        color: COLORS[name] ?? 0xcccccc,
        roughness: name === "granite" || name === "steel" || name === "screen" ? 0.35 : 0.85,
      });
    }
    this.materials.set(key, material);
    return material;
  }

  buildFloors() {
    for (const floor of this.model.floors ?? []) {
      const [x0, y0, x1, y1] = floor.r;
      const w = x1 - x0;
      const h = y1 - y0;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), this.material(floor.m, w, h));
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(x0 + w / 2, 0, y0 + h / 2);
      mesh.receiveShadow = true;
      this.group.add(mesh);
    }
  }

  buildCeilings() {
    const material = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.9 });
    this.materials.set("ceiling", material);
    for (const [x0, y0, x1, y1] of this.model.ceilings ?? []) {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), material);
      mesh.rotation.x = Math.PI / 2; // facing down
      mesh.position.set((x0 + x1) / 2, this.model.height - 0.02, (y0 + y1) / 2);
      this.group.add(mesh);
    }
  }

  // Sky at eye level, the dark backdrop for the views from above
  eyeLevel(on) {
    this.scene.background.copy(on ? this.sky : this.night);
  }

  buildBoxes() {
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    this.geometry = geometry;
    for (const item of this.model.boxes ?? []) {
      const [x0, y0, z0, x1, y1, z1] = item.b;
      const w = Math.max(0.02, x1 - x0);
      const d = Math.max(0.02, y1 - y0);
      const h = Math.max(0.02, z1 - z0);
      // Textured boxes (brick) repeat by their longest side and their height
      const mesh = new THREE.Mesh(geometry, this.material(item.m, Math.max(w, d), h));
      mesh.scale.set(w, h, d);
      mesh.position.set(x0 + w / 2, z0 + h / 2, y0 + d / 2);
      mesh.castShadow = item.c !== 0 && item.m !== "glass";
      mesh.receiveShadow = item.m !== "glass";
      this.group.add(mesh);
    }
  }

  // A disc on the floor for each place photos were taken: [{ key, x, y, h, views }]
  setSpots(spots) {
    const ring = new THREE.RingGeometry(DISC * 0.72, DISC, 40);
    const fill = new THREE.CircleGeometry(DISC * 0.72, 40);
    this.discGeometry = [ring, fill];
    for (const spot of spots) {
      const group = new THREE.Group();
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.95,
      });
      const fillMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.3,
      });
      const a = new THREE.Mesh(ring, ringMat);
      const b = new THREE.Mesh(fill, fillMat);
      for (const mesh of [a, b]) {
        mesh.rotation.x = -Math.PI / 2;
        mesh.renderOrder = 2;
        mesh.userData.spot = spot;
        group.add(mesh);
      }
      group.position.set(spot.x, spot.ground + 0.08, spot.y);
      this.discGroup.add(group);
      this.discs.push({ spot, group, ringMat, fillMat });
    }
  }

  // Gold for where you are, brighter when the pointer is over it
  highlight(currentKey, hoverKey) {
    for (const disc of this.discs) {
      const here = disc.spot.key === currentKey;
      const hover = disc.spot.key === hoverKey;
      disc.ringMat.color.set(here ? 0xc39a4b : 0xffffff);
      disc.fillMat.color.set(here ? 0xc39a4b : 0xffffff);
      disc.fillMat.opacity = hover ? 0.75 : here ? 0.55 : 0.3;
      disc.group.scale.setScalar(hover ? 1.2 : 1);
    }
  }

  showDiscs(visible) {
    this.discGroup.visible = visible;
  }

  // The disc under a pointer ray, if any
  pick(raycaster) {
    const hit = raycaster.intersectObjects(this.discGroup.children, true)[0];
    return hit?.object.userData.spot ?? null;
  }

  dispose() {
    this.geometry?.dispose();
    for (const geometry of this.discGeometry ?? []) geometry.dispose();
    for (const material of this.materials.values()) material.dispose();
    for (const disc of this.discs) {
      disc.ringMat.dispose();
      disc.fillMat.dispose();
    }
    for (const texture of this.textures) texture.dispose();
    this.group.traverse((object) => object.geometry?.dispose?.());
  }
}
