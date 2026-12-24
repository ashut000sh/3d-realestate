// On-screen joystick for walking on touch screens. onMove(x, y): -1..1, y = forward.
import { useState } from "react";

const RADIUS = 44; // px the knob can travel

export default function Joystick({ onMove }) {
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  function follow(event) {
    const rect = event.currentTarget.getBoundingClientRect();
    let dx = event.clientX - (rect.left + rect.width / 2);
    let dy = event.clientY - (rect.top + rect.height / 2);
    const length = Math.hypot(dx, dy);
    if (length > RADIUS) {
      dx *= RADIUS / length;
      dy *= RADIUS / length;
    }
    setKnob({ x: dx, y: dy });
    onMove(dx / RADIUS, -dy / RADIUS);
  }

  function stop() {
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  }

  return (
    <div
      role="img"
      aria-label="Joystick: drag to walk"
      className="absolute bottom-[calc(8rem+var(--spacing-safe-b))] left-edge-4 max-sm:bottom-[calc(var(--tour-tools,8rem)+1rem)] z-20 flex h-32 w-32 touch-none items-center justify-center rounded-full border border-white/50 bg-ink/40 select-none"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        follow(event);
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) follow(event);
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
    >
      <span
        className="h-14 w-14 rounded-full border border-control bg-surface"
        style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
      />
    </div>
  );
}
