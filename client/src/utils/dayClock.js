// A day that runs by itself: it rests a moment at each time of day and goes on softly to the next.
// Seconds on the clock <-> time of day (0 morning, 1 day, 2 evening, 3 night, 3 to 4 back to morning).
//   timeAt(0.85) -> 0.5      secondsAt(0.5) -> 0.85      DAY_SECONDS: a whole round
// From the first morning to the night it takes 4 seconds.
import { DAYTIMES } from "./daytime.js";

const PART = 4 / (DAYTIMES.length - 1);
const REST = 0.38;
const MOVE = PART - REST;
export const DAY_SECONDS = DAYTIMES.length * PART;

const soft = (x) => x * x * (3 - 2 * x);
const softBack = (y) => 0.5 - Math.sin(Math.asin(1 - 2 * y) / 3);

export function timeAt(seconds) {
  const passed = seconds % DAY_SECONDS;
  const part = Math.floor(passed / PART);
  return part + soft(Math.max(0, passed - part * PART - REST) / MOVE);
}

export function secondsAt(time) {
  const part = Math.floor(time);
  const way = time - part;
  return part * PART + (way === 0 ? 0 : REST + softBack(way) * MOVE);
}
