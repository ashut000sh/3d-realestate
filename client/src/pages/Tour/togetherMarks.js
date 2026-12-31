// "Walk together" inside the 3D scene: the other person as a round marker with a name and a small arrow
// for where they look, and the points that one shows the other ("look here").
//   const marks = new TogetherMarks(scene, camera);
//   marks.setPartner({ name, p: [x, y, z], d: [x, y, z] }) or null, marks.showPoint([x, y, z], own)
//   marks.update(dt) before every picture, marks.dispose()
import * as THREE from "three";

const SUN = "#ffb01f";
const DARK = "#08110f";
const POINT_S = 14; // so long a point stays
const EASE = 9; // how fast the marker follows: messages come a few times a second, pictures 60 times
const NEAR_M = 0.75; // closer than this the marker would fill the picture
// Everything here is drawn after the 360° pictures (panoramaTour.js: 1000 and 1001)

// A circle with the first letter and the name below it
function drawName(name) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 384;
  const c = canvas.getContext("2d");
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.beginPath();
  c.arc(256, 134, 112, 0, Math.PI * 2);
  c.fillStyle = SUN;
  c.fill();
  c.lineWidth = 14;
  c.strokeStyle = "#ffffff";
  c.stroke();
  c.fillStyle = DARK;
  c.font = "600 124px Geist, system-ui, sans-serif";
  c.fillText([...name][0]?.toUpperCase() ?? "", 256, 142);
  c.font = "600 54px Geist, system-ui, sans-serif";
  const wide = Math.min(492, c.measureText(name).width + 64);
  c.beginPath();
  c.roundRect(256 - wide / 2, 278, wide, 88, 44);
  c.fillStyle = "rgb(8 17 15 / 0.9)";
  c.fill();
  c.fillStyle = "#ffffff";
  c.fillText(name, 256, 325, 440);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export class TogetherMarks {
  constructor(scene, camera) {
    this.scene = scene;
    this.camera = camera;
    this.partner = null;
    this.points = []; // { group, ring, left }
    this.goal = new THREE.Vector3();
    this.look = new THREE.Vector3(0, 0, -1);
    this.lookNow = new THREE.Vector3(0, 0, -1);
  }

  setPartner(pose) {
    if (!pose) return this.removePartner();
    if (this.partner?.name !== pose.name) {
      this.removePartner();
      this.makePartner(pose.name);
      this.partner.group.position.fromArray(pose.p);
    }
    this.goal.fromArray(pose.p);
    this.look.fromArray(pose.d);
    if (this.look.lengthSq() > 0) this.look.normalize();
    // Far jumps (into another room, from outside to inside) are not a slow flight through the walls
    if (this.partner.group.position.distanceTo(this.goal) > 6)
      this.partner.group.position.copy(this.goal);
    return undefined;
  }

  makePartner(name) {
    const map = drawName(name);
    // Twice: clear where one can see it, faint through walls, so that nobody gets lost
    const sprite = (depthTest, opacity, order) => {
      const made = new THREE.Sprite(
        new THREE.SpriteMaterial({ map, depthTest, depthWrite: false, transparent: true, opacity }),
      );
      made.material.toneMapped = false;
      made.material.fog = false;
      made.renderOrder = order;
      return made;
    };
    const arrow = new THREE.Mesh(
      new THREE.ConeGeometry(0.075, 0.2, 20),
      new THREE.MeshBasicMaterial({
        color: SUN,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        fog: false,
      }),
    );
    arrow.renderOrder = 1009; // behind the circle, so that it never covers the letter
    const group = new THREE.Group();
    const faces = [sprite(false, 0.35, 1010), sprite(true, 1, 1012)];
    group.add(...faces, arrow);
    this.scene.add(group);
    this.partner = { name, group, faces, arrow, map };
  }

  removePartner() {
    if (!this.partner) return;
    const { group, faces, arrow, map } = this.partner;
    this.scene.remove(group);
    faces.forEach((face) => face.material.dispose());
    arrow.geometry.dispose();
    arrow.material.dispose();
    map.dispose();
    this.partner = null;
  }

  showPoint(place, own = false) {
    if (this.points.length > 3) this.removePoint(this.points[0]);
    const color = own ? "#ffffff" : SUN;
    const flat = { color, depthTest: false, transparent: true, toneMapped: false, fog: false };
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 20, 16),
      new THREE.MeshBasicMaterial(flat),
    );
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.085, 0.105, 40),
      new THREE.MeshBasicMaterial({ ...flat, side: THREE.DoubleSide }),
    );
    dot.renderOrder = 1013;
    ring.renderOrder = 1013;
    const group = new THREE.Group();
    group.position.fromArray(place);
    group.add(dot, ring);
    this.scene.add(group);
    this.points.push({ group, dot, ring, left: POINT_S });
  }

  removePoint(point) {
    this.scene.remove(point.group);
    for (const mesh of [point.dot, point.ring]) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    this.points = this.points.filter((other) => other !== point);
  }

  // faint: the other person is behind a wall that this picture does not know (360° pictures)
  setFaint(faint) {
    if (!this.partner) return;
    this.partner.faces[1].visible = !faint;
    this.partner.arrow.visible = !faint;
  }

  update(dt) {
    const { partner, camera } = this;
    if (partner) {
      const { group, faces, arrow } = partner;
      const part = 1 - Math.exp(-EASE * Math.min(dt, 0.2));
      group.position.lerp(this.goal, part);
      this.lookNow.lerp(this.look, part).normalize();
      const far = group.position.distanceTo(camera.position);
      group.visible = far > NEAR_M;
      // Life-size in the rooms, but never too small to be found from outside
      const size = Math.min(9, Math.max(0.5, far * 0.075));
      faces.forEach((face) => face.scale.set(size * 1.33, size, 1));
      arrow.position.copy(this.lookNow).multiplyScalar(size * 0.55);
      arrow.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, this.lookNow);
      arrow.scale.setScalar(size * 1.4);
    }
    for (const point of [...this.points]) {
      point.left -= dt;
      if (point.left <= 0) {
        this.removePoint(point);
        continue;
      }
      const far = point.group.position.distanceTo(camera.position);
      const beat = (point.left * 0.8) % 1; // the ring runs outwards again and again
      point.group.scale.setScalar(Math.max(0.6, far * 0.16));
      point.group.quaternion.copy(camera.quaternion);
      point.ring.scale.setScalar(2.4 - 1.4 * beat);
      point.ring.material.opacity = beat * Math.min(1, point.left);
      point.dot.material.opacity = Math.min(1, point.left);
    }
  }

  dispose() {
    this.removePartner();
    [...this.points].forEach((point) => this.removePoint(point));
  }
}
