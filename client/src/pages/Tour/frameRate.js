// Watches how many pictures per second a tour reaches and says when it is too slow, so that the
// viewer can lower its quality a step at a time.
//   const rate = new FrameRate({ wanted: 45, onSlow: () => ... });   rate.tick(dt) every frame
const FRAMES = 60; // looked at together
const IN_A_ROW = 2; // slow twice: one hitch (a file that loads, a first picture) does not count
const PAUSE_S = 0.25; // longer than this between two pictures: the tab was hidden, or a file loaded

export class FrameRate {
  constructor({ wanted, onSlow }) {
    this.longest = 1.05 / wanted;
    this.onSlow = onSlow;
    this.slow = 0;
    this.reset();
  }

  reset() {
    this.total = 0;
    this.count = 0;
  }

  // dt: seconds since the last picture
  tick(dt) {
    if (dt > PAUSE_S) {
      this.reset();
      return;
    }
    this.total += dt;
    this.count += 1;
    if (this.count < FRAMES) return;
    const average = this.total / this.count;
    this.reset();
    this.slow = average > this.longest ? this.slow + 1 : 0;
    if (this.slow < IN_A_ROW) return;
    this.slow = 0;
    this.onSlow();
  }
}
