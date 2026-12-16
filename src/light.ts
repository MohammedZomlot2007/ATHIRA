import { smooth, clamp } from "./flight";
import { gsap } from "gsap";

// The intro is released by the actual plate, font and hero image decodes.
// A failed request or an early gesture must never block navigation.
export function reveal(el: HTMLElement, arabic: boolean) {
  const curtain = el.querySelector<HTMLElement>(".prelude")!;
  const progress = curtain.querySelector("i")!;
  let gone = false,
    finished = 0;
  const little = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const end = (instant = false) => {
    if (gone) return;
    gone = true;
    if (instant || little) curtain.hidden = true;
    else
      gsap.to(curtain, {
        opacity: 0,
        duration: 0.58,
        ease: "power2.inOut",
        onComplete() {
          curtain.hidden = true;
        },
      });
  };
  const skip = () => end(true);
  const watch = ["pointerdown", "wheel", "keydown", "touchstart"];
  watch.forEach((e) => window.addEventListener(e, skip, { passive: true }));
  if (location.hash || scrollY !== 0) skip();
  const ready = [
    document.fonts.load(
      arabic ? '48px "IBM Plex Sans Arabic"' : '48px "Cormorant Garamond"',
      arabic ? "أثيرة" : "ATHIRA",
    ),
    el.querySelector<HTMLImageElement>(".p0 img")!.decode(),
    el.querySelector<HTMLImageElement>(".poster")!.decode(),
  ];
  const count = () => {
    progress.style.transform = "scaleX(" + ++finished / ready.length + ")";
  };
  Promise.all(ready.map((p) => p.then(count, count))).then(() => end());
  const rescue = window.setTimeout(skip, 2900);
  return () => {
    clearTimeout(rescue);
    watch.forEach((e) => window.removeEventListener(e, skip));
    gsap.killTweensOf(curtain);
    skip();
  };
}

// Generate point samples of the actual headline in its local script.
// Arabic text is shaped as one connected run, never as isolated letters.
export function dust(
  canvas: HTMLCanvasElement,
  titles: HTMLElement[],
  rtl: boolean,
  head: import("./motion").Playhead,
) {
  const g = canvas.getContext("2d");
  const ink = document.createElement("canvas"),
    c = ink.getContext("2d", { willReadFrequently: true });
  let drawn = false;
  const cache = new Map<number, number[][]>();
  function resize() {
    const ratio = Math.min(1.3, (head.quality ? 600 : 1120) / innerWidth);
    canvas.width = Math.round(innerWidth * ratio);
    canvas.height = Math.round(innerHeight * 0.6 * ratio);
    cache.clear();
  }
  resize();
  function points(index: number) {
    if (cache.has(index)) return cache.get(index)!;
    const title = titles[index],
      h = title.querySelector<HTMLElement>("h1,h2")!,
      style = getComputedStyle(h);
    const scale = canvas.width / innerWidth;
    const font = parseFloat(style.fontSize) * scale;
    const samples: number[][] = [];
    if (!font || !c || !h.offsetWidth) return samples;
    ink.width = canvas.width;
    ink.height = Math.ceil(font * 1.7);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "400 " + font + "px " + style.fontFamily;
    c.direction = rtl ? "rtl" : "ltr";
    c.letterSpacing = (parseFloat(style.letterSpacing) || 0) * scale + "px";
    const letters = h.querySelectorAll<HTMLElement>(".letter");
    if (letters.length) {
      for (const l of letters)
        c.fillText(
          l.textContent || "",
          (l.offsetLeft + l.offsetWidth * 0.5) * scale,
          ink.height * 0.5,
        );
    } else c.fillText(h.textContent || "", ink.width * 0.5, ink.height * 0.5);
    const pixels = c.getImageData(0, 0, ink.width, ink.height).data;
    const step = Math.max(2, Math.round(font * 0.022));
    const start =
      (title.offsetTop + h.offsetTop + h.offsetHeight * 0.5) * scale -
      ink.height / 2;
    for (let x = 0; x < ink.width; x += step)
      for (let y = 1; y < ink.height; y += step) {
        if (pixels[(x + y * ink.width) * 4 + 3] < 118) continue;
        const seed = Math.abs(Math.sin(x * 124.27 + y * 47.86) * 9837) % 1;
        samples.push([x, y + start, seed]);
      }
    cache.set(index, samples);
    return samples;
  }
  document.fonts.ready.then(() => cache.clear());
  function draw(chapter: number) {
    if (!g) return;
    if (drawn) {
      g.clearRect(0, 0, canvas.width, canvas.height);
      drawn = false;
    }
    const index = Math.floor(chapter),
      d = chapter - index;
    if (d < 0.082 || d > 0.53 || index >= 5) return;
    const s = points(index),
      w = canvas.width,
      h = canvas.height;
    const p = smooth(d, 0.08, 0.525);
    g.fillStyle = "#ffda94";
    for (
      let j = 0;
      j < s.length;
      j += Math.max(1, Math.floor(s.length / (head.quality ? 230 : 910)))
    ) {
      const [x, y, n] = s[j];
      const f = clamp(p * (1.19 + n * 0.7) - n * 0.22);
      const u = x / w;
      const drift =
        f * w * (0.15 * Math.sin(u * 13 + n * 3.5 + f * 2) + 0.11 * (n - 0.45));
      const X = x + (x - 0.5 * w) * p * 0.31 + drift;
      const Y =
        y -
        h * (0.12 * d + 0.31 * f * (0.18 + n)) +
        0.12 * h * f * Math.sin(n * 6.28 + u * 7.1);
      const r = 0.58 + 1.37 * n;
      g.globalAlpha = Math.min(0.91, Math.sin(f * Math.PI) * (0.56 + 0.4 * n));
      g.fillRect(X, Y, r, r);
    }
    drawn = true;
  }
  return { draw, resize };
}
