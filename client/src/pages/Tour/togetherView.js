// "Walk together" in the viewer: tells where the visitor stands, shows the other person, goes along with
// them ("Follow") and points at places. TourViewer.js makes one and calls update() before every picture.
//   together.setLive(true)            from now on callbacks.onPose({ p, d, mode, spot }) a few times a second
//   together.setPartner(name)         the other person, or null; setPose(pose) where they are now
//   together.setFollowing(true)       my camera goes where they are; callbacks.onFollow(false) when I move myself
//   together.setPointing(true)        the next click is a point; callbacks.onPoint(place), or null after Escape
//   together.showPoint(place)
import * as THREE from "three";
import { TOGETHER_MODE as MODE } from "@realestate/shared";
import { TogetherMarks } from "./togetherMarks.js";

const SEND_MS = 125; // 8 times a second
const STILL_MS = 2000; // so often also without a move, for somebody who has just come in
const EASE = 6; // how softly my camera follows
const JUMP_M = 6; // farther than this it does not fly, it is there
const EYE_M = 1.6; // the same as in walkMode.js
const CLICK_PX = 8;
const STAY_KEYS = new Set(["Tab", "Shift", "Control", "Alt", "Meta", "t", "T"]);

const round = (vector, step) => vector.toArray().map((n) => Math.round(n / step) * step);
const yawOf = (d) => Math.atan2(-d.x, -d.z);

export class TogetherView {
  constructor(viewer) {
    this.viewer = viewer;
    this.marks = new TogetherMarks(viewer.scene, viewer.camera);
    this.live = false;
    this.partner = null; // the name
    this.pose = null; // { p, d, mode, spot }
    this.following = false;
    this.pointing = false;
    this.sentAt = 0;
    this.sent = "";
    this.position = new THREE.Vector3();
    this.direction = new THREE.Vector3();
    this.goal = new THREE.Vector3();
    this.goalLook = new THREE.Vector3();
    this.euler = new THREE.Euler(0, 0, 0, "YXZ");

    this.handleDown = this.handleDown.bind(this);
    this.handleUp = this.handleUp.bind(this);
    this.handleKey = this.handleKey.bind(this);
    this.keep = (event) => this.pointing && event.stopPropagation();
    // Before the tour's own listeners on the picture get them
    viewer.container.addEventListener("pointerdown", this.handleDown, true);
    viewer.container.addEventListener("pointermove", this.keep, true);
    viewer.container.addEventListener("pointerup", this.handleUp, true);
    window.addEventListener("pointerdown", this.handleAnywhere, true);
    window.addEventListener("wheel", this.handleAnywhere, { capture: true, passive: true });
    window.addEventListener("keydown", this.handleKey, true);
  }

  // ----- from outside -----

  setLive(live) {
    this.live = live;
    this.sent = "";
    if (live) return;
    this.setPartner(null);
  }

  setPartner(name) {
    if (name === this.partner) return;
    this.partner = name;
    this.sent = ""; // tell the newcomer at once where I am
    if (name) return;
    this.pose = null;
    this.marks.setPartner(null);
    this.setFollowing(false);
    if (this.pointing) this.finishPoint(null);
  }

  setPose(pose) {
    this.pose = pose;
  }

  setFollowing(on) {
    if (on === this.following || (on && !this.pose)) return;
    this.following = on;
    if (on) this.position.copy(this.viewer.camera.position);
    this.viewer.callbacks.onFollow?.(on);
  }

  setPointing(on) {
    this.pointing = on;
    this.downAt = null;
    this.viewer.container.style.cursor = on ? "crosshair" : "";
    this.viewer.renderer.domElement.style.cursor = on ? "crosshair" : "";
  }

  showPoint(place) {
    this.marks.showPoint(place);
  }

  // ----- mouse, touch and keys -----

  // Whoever moves or presses something of the tour goes on by themselves. The panel itself does not count.
  handleAnywhere = (event) => {
    if (!this.following || event.target.closest?.("[data-together]")) return;
    this.setFollowing(false);
  };

  handleKey(event) {
    if (event.target.closest?.("input, textarea, [data-together]")) return;
    if (this.pointing && event.key === "Escape") {
      event.stopPropagation();
      this.finishPoint(null);
    } else if (this.following && !STAY_KEYS.has(event.key)) this.setFollowing(false);
  }

  handleDown(event) {
    if (!this.pointing) return;
    event.stopPropagation();
    this.downAt = { x: event.clientX, y: event.clientY };
  }

  handleUp(event) {
    if (!this.pointing || !this.downAt) return;
    event.stopPropagation();
    const moved = Math.hypot(event.clientX - this.downAt.x, event.clientY - this.downAt.y);
    this.downAt = null;
    if (moved > CLICK_PX) return;
    const place = this.placeAt(event);
    if (place) this.finishPoint(place);
  }

  finishPoint(place) {
    this.setPointing(false);
    if (place) this.marks.showPoint(place, true);
    this.viewer.callbacks.onPoint?.(place);
  }

  // The place on the model under the mouse
  placeAt(event) {
    const { viewer } = this;
    if (!viewer.model) return null;
    const box = viewer.renderer.domElement.getBoundingClientRect();
    viewer.pointer.set(
      ((event.clientX - box.left) / box.width) * 2 - 1,
      -((event.clientY - box.top) / box.height) * 2 + 1,
    );
    viewer.raycaster.setFromCamera(viewer.pointer, viewer.camera);
    const hits = viewer.raycaster.intersectObject(viewer.model, true);
    // The model itself is switched off behind a 360° picture; levels and ceilings that are hidden do not count
    const shown = (object) => {
      for (let node = object; node && node !== viewer.model; node = node.parent)
        if (!node.visible) return false;
      return true;
    };
    const hit = viewer.panoTour?.active ? hits[0] : hits.find(({ object }) => shown(object));
    // Into the sky, or out of a window: a few metres away in that direction
    const away = this.mode === MODE.OUTSIDE ? viewer.controls.getDistance() : 5;
    return round(hit ? hit.point : viewer.raycaster.ray.at(away, this.goal), 0.001);
  }

  // ----- every picture -----

  get mode() {
    if (this.viewer.panoTour?.active) return MODE.PANO;
    return this.viewer.walk?.walking ? MODE.WALK : MODE.OUTSIDE;
  }

  update(dt) {
    if (this.following && this.pose) this.follow(Math.min(dt, 0.1));
    if (this.live) this.tell();
    if (this.partner && this.pose) {
      this.marks.setPartner({ name: this.partner, p: this.pose.p, d: this.pose.d });
      this.marks.setFaint(this.behindWall());
    }
    this.marks.update(dt);
  }

  // In a 360° picture there are no walls that could hide somebody: only the next spots are in sight
  behindWall() {
    const here = this.viewer.panoTour?.covering ? this.viewer.panoTour.current : null;
    if (!here) return false;
    if (this.pose.spot) return !here.links.includes(this.pose.spot) && here.name !== this.pose.spot;
    return this.goal.fromArray(this.pose.p).distanceTo(this.viewer.camera.position) > 4;
  }

  tell() {
    const now = performance.now();
    if (now - this.sentAt < SEND_MS) return;
    const { camera, panoTour } = this.viewer;
    const mode = this.mode;
    const pose = {
      p: round(camera.position, 0.001),
      d: round(camera.getWorldDirection(this.direction), 0.0001),
      mode,
      spot: mode === MODE.PANO ? (panoTour.current?.name ?? null) : null,
    };
    const text = JSON.stringify(pose);
    if (text === this.sent && now - this.sentAt < STILL_MS) return;
    this.sent = text;
    this.sentAt = now;
    this.viewer.callbacks.onPose?.(pose);
  }

  follow(dt) {
    const { viewer, pose } = this;
    const wanted = pose.mode === MODE.PANO && !viewer.panoTour ? MODE.WALK : pose.mode;
    if (this.mode !== wanted) {
      if (this.mode === MODE.PANO) viewer.exitPanoTour();
      if (this.mode === MODE.WALK) viewer.exitWalk();
      if (wanted === MODE.PANO) viewer.enterPanoTour(pose.spot ?? undefined);
      if (wanted === MODE.WALK) viewer.enterWalk();
      if (this.mode !== wanted) return; // the walk is not ready yet
      this.position.fromArray(pose.p);
    }
    const part = 1 - Math.exp(-EASE * dt);
    this.goal.fromArray(pose.p);
    this.goalLook.fromArray(pose.d).normalize();
    viewer.camera.getWorldDirection(this.direction).lerp(this.goalLook, part);
    if (this.direction.lengthSq() < 0.01) this.direction.copy(this.goalLook);
    this.direction.normalize();

    if (wanted === MODE.PANO) {
      const tour = viewer.panoTour;
      if (pose.spot && tour.current?.name !== pose.spot) tour.goToSpot(pose.spot);
      tour.yaw = yawOf(this.direction);
      tour.pitch = Math.asin(THREE.MathUtils.clamp(this.direction.y, -1, 1));
      return;
    }
    if (this.position.distanceTo(this.goal) > JUMP_M) this.position.copy(this.goal);
    else this.position.lerp(this.goal, part);
    viewer.camera.position.copy(this.position);
    if (wanted === MODE.WALK) {
      const { walk } = viewer;
      if (walk.guide) walk.stopGuide();
      walk.feet.set(this.position.x, this.position.y - EYE_M, this.position.z);
      walk.eyeY = this.position.y;
      walk.fallSpeed = 0;
      this.euler.set(Math.asin(this.direction.y), yawOf(this.direction), 0);
      viewer.camera.quaternion.setFromEuler(this.euler);
      return;
    }
    viewer.tween = null;
    viewer.controls.autoRotate = false;
    const away = Math.max(1, viewer.controls.target.distanceTo(viewer.camera.position));
    viewer.controls.target.copy(this.position).addScaledVector(this.direction, away);
    viewer.camera.lookAt(viewer.controls.target);
  }

  dispose() {
    const { container } = this.viewer;
    container.removeEventListener("pointerdown", this.handleDown, true);
    container.removeEventListener("pointermove", this.keep, true);
    container.removeEventListener("pointerup", this.handleUp, true);
    window.removeEventListener("pointerdown", this.handleAnywhere, true);
    window.removeEventListener("wheel", this.handleAnywhere, { capture: true });
    window.removeEventListener("keydown", this.handleKey, true);
    this.marks.dispose();
  }
}
