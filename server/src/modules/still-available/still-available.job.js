// Runs the availability check when the server starts and then every hour (called by src/index.js).
// Nothing is lost while the server is off: what became due in the meantime is found by the next run.
import { STILL_AVAILABLE } from "@realestate/shared";
import { runAvailabilityCheck } from "./still-available.service.js";

export function startAvailabilityChecks() {
  let running = false;
  async function check() {
    if (running) return;
    running = true;
    try {
      const { first, second, hidden } = await runAvailabilityCheck();
      if (first + second + hidden > 0) {
        console.log(
          `Availability check: ${first} first and ${second} second reminders, ${hidden} hidden`,
        );
      }
    } catch (err) {
      console.error("Availability check failed, trying again in an hour:", err.message);
    } finally {
      running = false;
    }
  }
  check();
  // unref: this timer alone must not keep the process alive
  setInterval(check, STILL_AVAILABLE.CHECK_EVERY_MINUTES * 60_000).unref();
}
