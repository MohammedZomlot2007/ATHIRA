import { stops, phase } from "./flight";
const sheets = import.meta.glob("../art/flight*.webp", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;
const stills = import.meta.glob("../art/still*.webp", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;
export const still = (i: number) => stills["../art/still" + i + ".webp"];
export function sequence(canvas: HTMLCanvasElement, poster: HTMLImageElement) {
  const ctx = canvas.getContext("2d", {
    alpha: true,
    desynchronized: true,
  });
  // Feather the 480px frame here so the browser doesn't need to mask a
  // full-screen layer on every scroll event. Reuse both ramps.
  function feather(span: number) {
    const mask = ctx?.createLinearGradient(0, 0, 0, 320);
    if (!mask) return;
    mask.addColorStop(0, "transparent");
    mask.addColorStop(span, "black");
    mask.addColorStop(1 - span, "black");
    mask.addColorStop(1, "transparent");
    return mask;
  }
  const normal = feather(0.095),
    macro = feather(0.18);
  const images = new Map<number, HTMLImageElement>(),
    ready = new Set<number>();
  let last = -1,
    chosen = -1,
    disposed = false,
    current = 0,
    quiet = false;
  const swap = (i: number) => {
    if (chosen !== i) {
      poster.src = still(i);
      chosen = i;
    }
    last = -1;
    canvas.hidden = true;
    poster.hidden = false;
  };
  const load = (i: number) => {
    if (i < 0 || i > 19 || images.has(i) || disposed) return;
    const picture = new Image();
    images.set(i, picture);
    picture.decoding = "async";
    picture.src = sheets["../art/flight" + i + ".webp"];
    picture
      .decode()
      .then(() => {
        if (disposed || images.get(i) !== picture) return;
        ready.add(i);
        draw(current, quiet);
      })
      .catch(() => {
        if (!disposed && images.get(i) === picture) images.delete(i);
      });
  };
  function draw(t: number, paused = false) {
    const forward = t >= current;
    current = t;
    quiet = paused;
    const chapter = Math.round(phase(t)),
      n = Math.round(t * 319),
      i = Math.floor(n / 16),
      tile = n % 16;
    if (paused || !ctx) {
      swap(chapter);
      return;
    }
    load(i);
    if (forward || tile > 10) load(i + 1);
    if (!forward || tile < 5) load(i - 1);
    // Decode just the active and adjacent pages of the sequence.
    for (const k of images.keys())
      if (Math.abs(k - i) > 1) {
        images.delete(k);
        ready.delete(k);
      }
    if (!ready.has(i) && last >= 0 && Math.abs(last - n) < 14) return;
    if (Math.abs(t - stops[chapter]) < 0.0015 || !ready.has(i)) {
      swap(chapter);
      return;
    }
    if (n === last) return;
    ctx.clearRect(0, 0, 480, 320);
    ctx.drawImage(
      images.get(i)!,
      (n % 4) * 480,
      Math.floor(tile / 4) * 320,
      480,
      320,
      0,
      0,
      480,
      320,
    );
    const mask =
      (t > 0.027 && t < 0.115) || (t > 0.86 && t < 0.92) ? macro : normal;
    if (mask) {
      ctx.globalCompositeOperation = "destination-in";
      ctx.fillStyle = mask;
      ctx.fillRect(0, 0, 480, 320);
      ctx.globalCompositeOperation = "source-over";
    }
    last = n;
    canvas.hidden = false;
    poster.hidden = true;
  }
  return {
    draw,
    dispose() {
      disposed = true;
      images.clear();
      ready.clear();
    },
  };
}
