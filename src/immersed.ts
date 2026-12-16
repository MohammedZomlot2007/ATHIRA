import { crossings, journey, editions } from "./collection";
import { smooth } from "./flight";

// A camera-space volume covers the frame as the lens crosses the glass.
// All positions are evaluated from depth, so a reverse scroll retraces them.
export function submerged(
  canvas: HTMLCanvasElement,
  head: import("./motion").Playhead,
) {
  const plates = Array.from(
    canvas.closest(".stage")!.querySelectorAll<HTMLImageElement>(".place img"),
  );
  const g = canvas.getContext("2d", { alpha: false });
  const droplets = Array.from({ length: 140 }, (_, i) => [
    i * 2.39996,
    (i * 0.803677) % 1,
    (i * 0.403731) % 1,
    (i * 0.13141) % 1,
  ]);
  let previous = -1;
  return function draw(t: number) {
    const pivot = crossings.find((x) => Math.abs(t - x) < 0.034);
    if (!pivot || !g) {
      canvas.hidden = true;
      previous = -1;
      return;
    }
    const phase = (t - pivot) / 0.034,
      depth = 1 - Math.abs(phase);
    const amount = smooth(depth, 0.12, 0.605);
    if (!amount) {
      canvas.hidden = true;
      previous = -1;
      return;
    }
    canvas.hidden = false;
    canvas.style.opacity = String(amount);
    const w = Math.round(
        Math.min(
          innerWidth,
          head.quality ? 360 : 760,
          (innerWidth / innerHeight) * (head.quality ? 520 : 940),
        ),
      ),
      h = Math.round((w * innerHeight) / innerWidth);
    if (t === previous && canvas.width === w && canvas.height === h) return;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    previous = t;
    const world = journey(t),
      a = editions[Math.floor(world)].dye,
      b = editions[Math.ceil(world)].dye;
    const rgb = a.map((x, i) =>
      Math.round(255 * Math.sqrt(x + (b[i] - x) * (world % 1))),
    );
    const ink = (alpha: number) => "rgba(" + rgb.join(",") + "," + alpha + ")";
    const centerX = w * (0.48 + 0.135 * Math.sin(phase * 2.6)),
      centerY = h * (0.48 - 0.145 * Math.cos(phase * 3.2)),
      size = Math.hypot(w, h);
    const light = g.createRadialGradient(
      centerX,
      centerY,
      0,
      centerX,
      centerY,
      size * 0.71,
    );
    light.addColorStop(0, "#fff5e1");
    light.addColorStop(0.056, ink(1));
    light.addColorStop(0.46, ink(0.38));
    light.addColorStop(1, "#04030a");
    g.globalCompositeOperation = "source-over";
    g.fillStyle = "#080711";
    g.fillRect(0, 0, w, h);
    g.fillStyle = light;
    g.fillRect(0, 0, w, h);
    // A magnified, rotating image of the incoming or outgoing world
    // keeps the in-glass shot continuous even in the non-WebGL renderer.
    for (const i of [Math.floor(world), Math.ceil(world)]) {
      const plate = plates[i];
      if (!plate?.naturalWidth || !plate.complete) continue;
      g.save();
      g.translate(centerX, centerY);
      g.rotate(phase * 0.66);
      const blend = 1 - Math.abs(i - world);
      const span = (1.27 + 0.36 * Math.abs(phase)) * size;
      g.globalCompositeOperation = "overlay";
      g.globalAlpha = 0.82 * blend;
      g.drawImage(plate, -span * 0.85, -span * 0.5, span * 1.72, span);
      g.restore();
      if (Number.isInteger(world)) break;
    }
    g.globalCompositeOperation = "lighter";
    for (let j = 0; j < (head.quality ? 9 : 27); j++) {
      const angle = j * 0.197 + phase * 0.64,
        radius =
          size * (0.12 + 0.46 * (0.5 + 0.5 * Math.sin(2.14 * j + phase * 4)));
      const dx = Math.cos(angle) * radius,
        dy = Math.sin(angle) * radius;
      g.beginPath();
      g.moveTo(centerX, centerY);
      g.bezierCurveTo(
        centerX + dx * 0.32 - dy * 0.37,
        centerY + dy * 0.32 + dx * 0.37,
        centerX + dx * 0.74 + dy * 0.16,
        centerY + dy * 0.74 - dx * 0.16,
        centerX + dx,
        centerY + dy,
      );
      const streak = g.createLinearGradient(
        centerX,
        centerY,
        centerX + dx,
        centerY + dy,
      );
      streak.addColorStop(0, ink(0.016));
      streak.addColorStop(0.42, ink(0.038));
      streak.addColorStop(1, ink(0));
      g.strokeStyle = streak;
      g.lineWidth = size * (0.001 + 0.006 * (j % 5));
      g.stroke();
    }
    for (let i = 0; i < (head.quality ? 48 : droplets.length); i++) {
      const [angle, r, s, l] = droplets[i];
      const z = 0.09 + ((s + 2.6 - 0.55 * phase) % 1);
      const theta = angle + 0.19 * phase;
      const distance = (size * (0.016 + 0.365 * r)) / z;
      const x = centerX + Math.cos(theta) * distance,
        y = centerY + Math.sin(theta) * distance;
      const radius = (0.65 + l ** 5 * 9) / z;
      if (x < -radius || x > w + radius || y < -radius || y > h + radius)
        continue;
      const opacity = Math.sin((z - 0.09) * Math.PI) * 0.6;
      g.beginPath();
      g.arc(x, y, radius, 0, Math.PI * 2);
      g.strokeStyle = ink(opacity * 0.53);
      g.lineWidth = 0.7 + radius * 0.089;
      g.stroke();
      g.beginPath();
      g.arc(x, y, radius * 0.86, theta + 2.28, theta + 3.2);
      g.strokeStyle = "rgba(255,251,237," + opacity + ")";
      g.stroke();
    }
  };
}
