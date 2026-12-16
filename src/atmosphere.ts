import { editionAt, editions } from "./collection";
import { focusHold, smooth, worldTime, impact } from "./flight";
import type { Playhead } from "./motion";

// Full-viewport atmosphere. The particles have independent world depths.
// Project and blur the nearer dust before composing it over the background.
export function atmosphere(canvas: HTMLCanvasElement, head: Playhead) {
  const g = canvas.getContext("2d");
  if (!g) return () => {};
  let raf = 0,
    last = 0,
    tick = 0,
    prior = -1;
  const particles = Array.from({ length: 182 }, (_, i) => ({
    id: i,
    a: Math.sin(i * 31.411) * 3.14,
    x: (i * 0.6180339) % 1,
    y: (i * 0.8127983) % 1,
    z: 0.15 + ((i * 0.7162) % 1),
    r: Math.pow((i * 0.54356) % 1, 4),
    bright: 0.5 + 0.5 * Math.cos(i * 8.339),
  }));
  const wakes: { time: number; x: number; y: number }[] = [];
  const touch = (event: PointerEvent) => {
    if (
      head.paused ||
      head.movie !== undefined ||
      editionAt(head.view) !== 1 ||
      (event.target as HTMLElement).closest("button,a,dialog") ||
      !head.visible
    )
      return;
    const x = event.clientX / innerWidth;
    wakes.push({ time: performance.now(), x, y: event.clientY / innerHeight });
    if (wakes.length > 4) wakes.shift();
    head.ripple?.(x);
  };
  canvas
    .closest(".stage")!
    .addEventListener("pointerdown", touch as EventListener, { passive: true });
  const resize = () => {
    const scale = Math.min(1, 850 / innerWidth, 860 / innerHeight);
    canvas.width = Math.round(innerWidth * scale);
    canvas.height = Math.round(innerHeight * scale);
    prior = -1;
  };
  resize();
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    if (head.quality === 2 && head.moving && now - last < 94) return;
    const t = head.view,
      quiet = head.paused || !head.visible || document.hidden;
    if ((quiet || focusHold(t)) && t === prior && !wakes.length) return;
    if ((t === prior || head.quality) && now - last < (head.quality ? 61 : 36))
      return;
    const w = canvas.width,
      h = canvas.height,
      u = worldTime(t);
    if (!quiet && !focusHold(t)) tick += Math.min(48, now - last) * 0.001;
    last = now;
    prior = t;
    g.clearRect(0, 0, w, h);
    const fall = smooth(t, 0.059, 0.123) * (1 - smooth(t, 0.158, 0.208));
    const flash = smooth(t, 0.19, 0.213) * (1 - smooth(t, 0.217, 0.247));

    const rose = smooth(t, 0.443, 0.495) * (1 - smooth(t, 0.522, 0.572));
    const gold = smooth(t, 0.771, 0.833) * (1 - smooth(t, 0.84, 0.928));
    g.globalCompositeOperation = "lighter";
    const scene = editionAt(t);
    const bright = t > 0.918 ? "#ffce8f" : editions[scene].ink;
    const velocity = Math.min(1, Math.abs(head.velocity || 0) * 4);
    // Low relief sand crests in projection. The nearest ridge travels
    // faster than the horizon as the camera descends.
    if (scene === 0) {
      const reveal = 1 - smooth(t, 0.08, 0.148);
      for (let k = 0; k < 3; k++) {
        const off =
          k * 0.92 +
          u * (6 + k * 5) +
          tick * (0.057 + 0.02 * k) +
          (head.dx || 0) * 0.22;
        g.beginPath();
        for (let j = 0; j <= 52; j++) {
          const s = j / 52;
          const y =
            0.7 +
            0.061 * k +
            0.092 * Math.sin(s * 4.9 + off) +
            0.023 * Math.cos(11 * s + off * 0.45) -
            u * 0.43;
          g.lineTo(w * s, h * y);
        }
        g.strokeStyle = "#ffc375";
        g.lineWidth = 0.75;
        g.globalAlpha = reveal * 0.22;
        g.stroke();
        g.lineTo(w, h);
        g.lineTo(0, h);
        const sand = g.createLinearGradient(
          0,
          h * (0.55 + k * 0.06),
          0,
          h * 0.95,
        );
        sand.addColorStop(0, "#f5ac5b");
        sand.addColorStop(1, "#2a1104");
        g.globalAlpha = reveal * 0.11;
        g.fillStyle = sand;
        g.fill();
      }
    }
    if (scene === 3 || scene === 4) {
      const night = scene === 4;
      for (let k = 0; k < (head.quality ? 2 : 5); k++) {
        const phase = tick * 0.125 + k * 4.07 + u * 17;
        const x = w * (0.5 + 0.35 * Math.sin(phase) + (head.dx || 0) * 0.041);
        const y =
          h * ((night ? 0.6 : 0.73) + 0.15 * Math.cos(phase * 0.74 + k));
        g.save();
        g.translate(x, y);
        g.rotate(0.19 * Math.sin(phase));
        g.scale(w * 0.48, h * (0.064 + 0.043 * Math.cos(phase)));
        const veil = g.createRadialGradient(0, 0, 0, 0, 0, 1);
        veil.addColorStop(0, night ? "#d0adff" : "#b9e6cb");
        veil.addColorStop(1, "#0000");
        g.globalAlpha = (night ? 0.106 : 0.086) * (1 - smooth(t, 0.868, 0.934));
        g.fillStyle = veil;
        g.fillRect(-1, -1, 2, 2);
        g.restore();
      }
    }
    if (scene !== 1 || quiet) wakes.length = 0;
    for (let j = wakes.length - 1; j >= 0; j--) {
      const wake = wakes[j],
        age = (now - wake.time) / 1250;
      if (age >= 1) {
        wakes.splice(j, 1);
        continue;
      }
      for (let k = 0; k < 3; k++) {
        const r = Math.max(0, age - 0.068 * k) ** 0.72 * Math.min(w, h) * 0.4;
        g.beginPath();
        g.ellipse(wake.x * w, wake.y * h, r, 0.6 * r, 0, 0, 2 * Math.PI);
        g.globalAlpha = 0.58 * (1 - age) ** 2;
        g.lineWidth = 1 + 0.45 * k;
        g.strokeStyle = "#b7efff";
        g.stroke();
      }
    }
    for (const p of particles) {
      if (
        (head.quality && p.id > 42) ||
        (p.id > 60 && fall + flash + gold < 0.06)
      )
        break;
      let x =
        (p.x +
          Math.sin(tick * 0.34 + p.a + u * 7) * 0.018 +
          (head.dx || 0) * 0.026 * p.z) *
        w;
      let y =
        ((((p.y - tick * 0.012 * p.z - u * (1 + p.z * 3.15)) % 1) + 1) % 1) * h;
      let size = (0.65 + 2.12 * p.r) * p.z,
        amp = 0.29 + p.bright * 0.3;
      if (p.id > 60) {
        amp *= Math.min(1, (fall + flash + gold) * 1.4);
      }
      const distanceToPointer =
        (x / w - 0.5 - (head.dx || 0)) ** 2 +
        (y / h - 0.5 - (head.dy || 0)) ** 2;
      if (distanceToPointer < 0.036) {
        const push = (0.036 - distanceToPointer) * p.z;
        x += Math.sin(p.a) * w * push;
        y += Math.cos(p.a) * h * push;
        amp += push * 10;
      }
      if (scene === 1 && p.id % 4 === 0) {
        const r = (1.1 + 9 * p.r) * p.z;
        g.globalAlpha = 0.56 * amp;
        g.lineWidth = 0.84;
        g.strokeStyle = "#b5f6ff";
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.stroke();
        g.globalAlpha = amp;
        g.beginPath();
        g.arc(x, y, 0.77 * r, 3.62, 4.65);
        g.stroke();
        continue;
      }
      const jump = t - impact;
      if (jump >= 0 && p.id < 44) {
        const dt = jump / 0.064;
        x = w * 0.5 + Math.cos(p.a) * (h * 0.113 + dt * h * p.z * 0.25);
        y = h * 0.755 + (dt * dt * 0.5 - dt * 0.49 * p.z) * h;
        amp = 1 - smooth(dt, 0.33, 0.81);
      }
      const distance = Math.hypot((x / w - 0.5) * 1.4, y / h - 0.48);
      amp *=
        smooth(distance, 0.14, 0.31) *
        (0.65 + 0.32 * Math.sin(p.id + tick * p.z));
      if (amp <= 0.015) continue;
      const trail =
        (fall + 0.18 * velocity) *
        (0.006 + Math.min(0.05, Math.abs(head.velocity || 0) * 0.12)) *
        h *
        p.z;
      g.globalAlpha = Math.min(1, amp);
      if (p.r > 0.78) {
        size *= 2.9 + Math.abs(0.35 - rose) * 1.65;
        const glow = g.createRadialGradient(x, y, 0, x, y, size);
        glow.addColorStop(0, bright + "82");
        glow.addColorStop(0.7, bright + "28");
        glow.addColorStop(1, bright + "00");
        g.fillStyle = glow;
        g.fillRect(x - size, y - size, 2 * size, 2 * size);
      } else {
        g.strokeStyle = bright;
        g.lineWidth = Math.max(0.84, size);
        g.lineCap = "round";
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + trail * 0.18, y + size + trail);
        g.stroke();
      }
    }
    g.globalAlpha = 1;
  };
  const change = () => {
    cancelAnimationFrame(raf);
    if (!document.hidden) {
      prior = -1;
      raf = requestAnimationFrame(frame);
    }
  };
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", change);
  change();
  return () => {
    cancelAnimationFrame(raf);
    canvas
      .closest(".stage")
      ?.removeEventListener("pointerdown", touch as EventListener);
    window.removeEventListener("resize", resize);
    document.removeEventListener("visibilitychange", change);
  };
}
