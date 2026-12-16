import { useTilt, magnet } from "./interaction";
import { Finder, finderLabel } from "./Finder";
import { Lineup, Compare } from "./Compare";
import { submerged } from "./immersed";
import { editionAt, editions, journey } from "./collection";
import { Cinema } from "./Cinema";
import { reveal, dust } from "./light";
import { gsap } from "gsap";
import {
  Component,
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  X,
  Orbit,
  Scan,
  Sparkles,
  Smartphone,
  Eye,
} from "lucide-react";
import "@fontsource/cormorant-garamond/latin-400.css";
import "@fontsource/cormorant-garamond/latin-400-italic.css";
import "@fontsource/inter/latin-400.css";
import "@fontsource/ibm-plex-sans-arabic/arabic-400.css";
import "@fontsource/ibm-plex-sans-arabic/arabic-300.css";
import "@fontsource/ibm-plex-sans-arabic/arabic-500.css";
import { en, ar, links } from "./data";
import { ids, stops, phase, smooth, clamp, focusHold, impact } from "./flight";
import { still, sequence } from "./film";
import { Sound } from "./Sound";
import { atmosphere } from "./atmosphere";
import type { Playhead } from "./motion";
import { softwareGL } from "./quality";
import dawn from "../art/dawn.webp";
import ocean from "../art/ocean.webp";
import rose from "../art/rose.webp";
import emerald from "../art/emerald.webp";
import noir from "../art/noir.webp";
import marble from "../art/marble.webp";
import "./style.css";
import "./cinema.css";
import "./collection.css";
import "./finder.css";
import "./experience.css";
const Scene = lazy(() => import("./Scene"));
const Inspect = lazy(() => import("./Inspect"));
const places = [dawn, ocean, rose, emerald, noir, marble];
class Guard extends Component<{ children: ReactNode; fail: () => void }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.fail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
function useLanguage() {
  const [arabic, set] = useState(() => {
    try {
      return localStorage.athira === "ar";
    } catch {
      return false;
    }
  });
  useLayoutEffect(() => {
    const html = document.documentElement;
    html.lang = arabic ? "ar" : "en";
    html.dir = arabic ? "rtl" : "ltr";
    try {
      localStorage.athira = html.lang;
    } catch {}
  }, [arabic]);
  return { arabic, t: arabic ? ar : en, toggle: () => set(!arabic) };
}
const arcFocus = (t: number) =>
  smooth(t, 0.019, 0.036) * (1 - smooth(t, 0.048, 0.064));
const two = (n: number) => String(n).padStart(2, "0");
function Star() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden>
      <path
        fill="currentColor"
        d="M32 0 36 22 52 12 42 28 64 32 42 36 52 52 36 42 32 64 28 42 12 52 22 36 0 32 22 28 12 12 28 22Z"
      />
    </svg>
  );
}
function Brand() {
  return (
    <a className="brand" aria-label="ATHIRA" dir="ltr" href="#fragrance">
      <Star />
      ATHIRA
    </a>
  );
}
function MapMenu({
  arMode,
  find,
  clean,
  tilt,
  t,
  index,
  paused,
  pause,
  close,
}: {
  t: typeof en;
  arMode: boolean;
  find: () => void;
  clean: () => void;
  tilt: ReturnType<typeof useTilt>;
  index: number;
  paused: boolean;
  pause: () => void;
  close: () => void;
}) {
  const d = useRef<HTMLDialogElement>(null);
  const [pick, set] = useState(index);
  useLayoutEffect(() => {
    const dialog = d.current!,
      root = document.documentElement,
      old = root.style.overflow;
    dialog.showModal();
    const rows = dialog.querySelectorAll("nav a");
    const enter = paused
      ? null
      : gsap.from(rows, {
          duration: 0.63,
          yPercent: 25,
          opacity: 0,
          stagger: 0.052,
          delay: 0.14,
          ease: "power3.out",
          clearProps: "opacity,transform",
        });
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = old;
      enter?.kill();
      dialog.close();
    };
  }, []);
  return (
    <dialog
      className="map"
      ref={d}
      aria-label={t.key}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div
        className="mapart"
        style={{
          backgroundImage: places[pick] ? "url(" + places[pick] + ")" : "none",
        }}
      />
      <header>
        <span onClick={close}>
          <Brand />
        </span>
        <button autoFocus onClick={close}>
          {t.close}
          <X size={22} />
        </button>
      </header>
      <div className="map-content">
        <nav>
          {t.chapters.map((c, j) => (
            <a
              key={ids[j]}
              href={"#" + ids[j]}
              onPointerEnter={() => set(j)}
              onFocus={() => set(j)}
              data-active={pick === j}
              aria-current={j === index ? "step" : undefined}
              onClick={close}
            >
              <small>{two(j + 1)}</small>
              {c[3]}
              <ArrowUpRight strokeWidth={1} />
            </a>
          ))}
        </nav>
        <div className="map-modes">
          <button onClick={find}>
            <Sparkles size={17} />
            {finderLabel(arMode)}
          </button>
          <button onClick={clean}>
            <Scan size={18} />
            {arMode ? "وضع السينما" : "Cinema mode"}
          </button>
          {tilt.available && (
            <button
              disabled={paused}
              aria-pressed={tilt.status === "on"}
              onClick={tilt.toggle}
            >
              <Smartphone size={17} />
              {paused
                ? arMode
                  ? "الإمالة متوقفة مع تقليل الحركة"
                  : "Tilt requires motion"
                : tilt.status === "on"
                  ? arMode
                    ? "إيقاف الإمالة"
                    : "Disable tilt"
                  : tilt.status === "blocked"
                    ? arMode
                      ? "الإمالة غير متاحة · أعد المحاولة"
                      : "Tilt unavailable · Retry"
                    : tilt.status === "waiting"
                      ? arMode
                        ? "بانتظار المستشعر…"
                        : "Waiting for sensor…"
                      : arMode
                        ? "تفعيل إمالة الهاتف"
                        : "Enable device tilt"}
            </button>
          )}
        </div>
      </div>
      <div className="mapfoot">
        <button onClick={pause}>
          {paused ? <Play size={16} /> : <Pause size={16} />}
          {paused ? t.play : t.pause}
        </button>
        <a onClick={close} href="#info">
          {t.about}
          <ArrowDown size={16} />
        </a>
      </div>
    </dialog>
  );
}
function StaticGallery({
  t,
  close,
  chosen,
}: {
  chosen: number;
  t: typeof en;
  close: () => void;
}) {
  const d = useRef<HTMLDialogElement>(null),
    [i, set] = useState(chosen);
  useLayoutEffect(() => {
    const el = d.current!,
      root = document.documentElement,
      old = root.style.overflow;
    root.style.overflow = "hidden";
    el.showModal();
    return () => {
      el.close();
      root.style.overflow = old;
    };
  }, []);
  return (
    <dialog
      className="gallery"
      ref={d}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") set((i + 5) % 6);
        if (e.key === "ArrowRight") set((i + 1) % 6);
      }}
      aria-label={t.views}
      onCancel={close}
    >
      <button aria-label={t.close} onClick={close}>
        <X />
      </button>
      <img src={still(i)} alt={t.alt} />
      <div dir="ltr">
        <button
          onClick={() => set((i + 5) % 6)}
          aria-label={t.chapters[(i + 5) % 6][3]}
        >
          <ChevronLeft />
        </button>
        <span>{two(i + 1)} / 06</span>
        <button
          onClick={() => set((i + 1) % 6)}
          aria-label={t.chapters[(i + 1) % 6][3]}
        >
          <ChevronRight />
        </button>
      </div>
    </dialog>
  );
}
function App() {
  const { arabic, t, toggle } = useLanguage();
  const root = useRef<HTMLDivElement>(null),
    movie = useRef<HTMLCanvasElement>(null),
    poster = useRef<HTMLImageElement>(null);
  const [playing, setPlaying] = useState(false);
  const [holding, hold] = useState(false);
  const [i, select] = useState(0),
    [mode, setMode] = useState<
      "pending" | "accelerated" | "live" | "film" | "offline"
    >("pending");
  const [panel, show] = useState<
    "menu" | "inspect" | "compare" | "finder" | null
  >(null);
  const [clean, setClean] = useState(false);
  const exitCinema = useRef<HTMLButtonElement>(null);
  const languageChange = () => {
    toggle();
    if (!paused) {
      const stage = root.current?.querySelector<HTMLElement>(".stage");
      stage
        ?.querySelectorAll<HTMLElement>(".title-plane,.captions,header,.dock")
        .forEach((n) =>
          n.animate(
            [
              { opacity: 0, transform: "translateY(7px)" },
              { opacity: 1, transform: "translateY(0)" },
            ],
            { duration: 490, easing: "cubic-bezier(.22,.72,.25,1)" },
          ),
        );
    }
  };
  const [paused, pause] = useState(
    () => matchMedia("(prefers-reduced-motion:reduce)").matches,
  );
  const head = useRef<Playhead>({
    view: 0,
    position: 0,
    moving: false,
    visible: true,
  }).current;
  const tilt = useTilt(head, root, paused);
  useEffect(() => {
    if (!clean) return;
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") setClean(false);
    };
    window.addEventListener("keydown", key);
    exitCinema.current?.focus({ preventScroll: true });
    return () => window.removeEventListener("keydown", key);
  }, [clean]);
  useEffect(() => {
    if (!paused && !playing && !panel && !clean) return magnet(root.current!);
  }, [paused, playing, panel, clean]);
  const ready = useCallback(
    () => setMode((m) => (m === "accelerated" ? "live" : m)),
    [],
  );
  const compact = useCallback(
    () => setMode((current) => (current === "live" ? "film" : current)),
    [],
  );
  const lost = useCallback(
    () => setMode((current) => (current === "film" ? current : "offline")),
    [],
  );
  const fail = useCallback(() => setMode("offline"), []);
  const close = useCallback(() => show(null), []);
  const [chosen, choose] = useState(0);
  const inspect = (n = editionAt(head.view)) => {
    choose(n);
    show("inspect");
  };
  useEffect(
    () => reveal(root.current!, document.documentElement.lang === "ar"),
    [],
  );
  const fallback = mode === "film" || mode === "offline";
  useLayoutEffect(() => {
    const media = matchMedia("(prefers-reduced-motion:reduce)");
    const change = () => pause(media.matches);
    media.addEventListener("change", change);
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) fail();
    else {
      setMode(softwareGL(gl) ? "film" : "accelerated");
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    }
    return () => media.removeEventListener("change", change);
  }, []);
  useEffect(() => {
    if (mode !== "accelerated") return;
    const timer = setTimeout(fail, 22000);
    return () => clearTimeout(timer);
  }, [mode]);
  useEffect(() => {
    head.quiet = playing && holding;
    head.monitor?.();
    head.paused = (paused && !playing) || (playing && holding) || !!panel;
    head.invalidate?.();
  }, [panel, paused, head, mode, playing, holding]);
  useEffect(
    () =>
      atmosphere(root.current!.querySelector<HTMLCanvasElement>(".air")!, head),
    [head],
  );
  useLayoutEffect(() => {
    const el = root.current!,
      stage = el.querySelector<HTMLElement>(".stage")!,
      model = el.querySelector<HTMLElement>(".vessel")!;
    const plates = Array.from(el.querySelectorAll<HTMLElement>(".place"));
    const words = Array.from(el.querySelectorAll<HTMLElement>(".heading"));
    const captions = Array.from(el.querySelectorAll<HTMLElement>(".line"));
    const glyphs = words.map((title) =>
      Array.from(title.querySelectorAll<HTMLElement>(".letter")),
    );
    const bar = el.querySelector<HTMLElement>(".meter")!;
    const flecks = dust(
      el.querySelector<HTMLCanvasElement>(".dust")!,
      words,
      arabic,
      head,
    );
    const trail = el.querySelector<HTMLElement>(".glint")!;
    const closeUp = el.querySelector<HTMLElement>(".seal-note")!;
    const holdNote = el.querySelector<HTMLElement>(".hold-note")!;
    const immerse = submerged(
      el.querySelector<HTMLCanvasElement>(".submerged")!,
      head,
    );
    const seq = fallback ? sequence(movie.current!, poster.current!) : null;
    let origin = 0,
      length = 1,
      raf = 0,
      last = 0,
      previous = -1,
      lastIndex = -1;
    let pressure = 0,
      prevTime = 0,
      healthy = 0,
      lite = false;
    function compose(t: number) {
      const clock = performance.now(),
        interval = clock - prevTime;
      if (
        head.moving &&
        !document.hidden &&
        prevTime &&
        interval > 0 &&
        interval < 650
      ) {
        pressure = Math.max(0, pressure + (interval > 34 ? 1 : -0.42));
        healthy = interval < 24 ? healthy + 1 : 0;
        if ((!lite && pressure >= 5) || (lite && healthy > 150)) {
          lite = !lite;
          pressure = 0;
          healthy = 0;
          stage.toggleAttribute("data-lite", lite);
          head.quality = lite ? 2 : 0;
          flecks.resize();
        }
      }
      prevTime = head.moving ? clock : 0;
      const chapter = phase(t),
        active = Math.round(chapter);
      if (active !== lastIndex) {
        select(active);
        lastIndex = active;
      }
      const held = focusHold(t);
      const finish = smooth(t, 0.948, 0.986);
      stage.style.setProperty("--finish", String(finish));
      stage.toggleAttribute("data-display", finish >= 0.5);
      if (stage.dataset.tone !== String(active)) {
        stage.dataset.tone = String(active);
        stage.style.setProperty(
          "--accent",
          active === 5 ? "#f4d59e" : editions[active].ink,
        );
        // Fetch the next backdrop before the dissolve starts, in either direction.
        if (lastIndex >= 0)
          for (const j of [active + 1, active - 1]) {
            const next = plates[j]
              ?.firstElementChild as HTMLImageElement | null;
            if (next && !next.hasAttribute("src")) {
              next.src = places[j];
              void next.decode().catch(() => {});
            }
          }
      }
      const soft = paused && head.movie === undefined;
      immerse(soft ? 0 : t);
      const crest = smooth(t, 0.059, 0.08) * (1 - smooth(t, 0.1, 0.125));
      closeUp.style.opacity = String(crest);
      holdNote.style.opacity = String(
        smooth(t, 0.289, 0.316) * (1 - smooth(t, 0.362, 0.393)),
      );
      const flash = smooth(t, 0.203, 0.214) * (1 - smooth(t, 0.215, 0.232));
      stage.style.setProperty("--flash", String(flash));
      const starT = smooth(t, 0.022, 0.08),
        drift = smooth(t, 0.107, 0.953);
      const pathX =
        50 +
        -0.57 * (1 - starT) +
        Math.sin(drift * 19.8) * Math.sin(drift * Math.PI) * 22;
      const pathY = 49.32 - 1.0 * starT + 32.95 * drift;
      const glint = soft
        ? 0
        : 0.46 * (1 - smooth(t, 0.006, 0.048)) +
          crest * 0.82 +
          0.75 * smooth(t, 0.949, 0.99) +
          0.6 * Math.pow(Math.abs(Math.sin(drift * 20)), 7);
      trail.style.top = pathY + "%";
      trail.style.left = pathX + "%";
      trail.style.opacity = String(glint);
      trail.style.rotate = (starT + drift) * 205 + "deg";
      if (!soft && !lite) flecks.draw(chapter);
      else flecks.draw(0);
      stage.toggleAttribute("data-held", held);
      stage.style.setProperty(
        "--sun",
        String(1 - smooth(t, 0.093, 0.238) + smooth(t, 0.862, 0.963)),
      );
      stage.style.setProperty(
        "--depth",
        String(smooth(t, 0.15, 0.289) * (1 - smooth(t, 0.36, 0.44))),
      );
      stage.style.setProperty("--land", String(smooth(t, 0.94, 0.957)));
      stage.style.setProperty(
        "--halo",
        String(smooth(t, 0.187, 0.22) * (1 - smooth(t, 0.389, 0.429))),
      );
      const macro =
        smooth(t, 0.04, 0.073) * (1 - smooth(t, 0.107, 0.13)) +
        smooth(t, 0.846, 0.876) * (1 - smooth(t, 0.901, 0.929));
      // Keep the complete engraving in frame on narrow phones, including the image sequence.
      const logo = arcFocus(t);
      model.style.setProperty("--macro", String(Math.max(macro, logo)));
      model.style.transform =
        head.portrait && logo > 0.001
          ? "scale(" + (1 - 0.29 * logo).toFixed(3) + ")"
          : "";
      stage.style.setProperty(
        "--focus",
        lite || fallback ? "0" : Math.max(macro, logo).toFixed(2),
      );
      const hit =
        Math.sin((t - impact) * 329) * Math.exp(-Math.abs(t - impact) * 133);
      // Shift the framing with the chase camera. Pull it back to the
      // neutral optical centre at the landing. Emerald has a higher crown.
      const arc = (a: number, b: number, c: number) =>
        smooth(t, a, b) * (1 - smooth(t, b, c));
      const lead =
        (head.portrait || arabic ? 0 : 2.12 * arc(0.619, 0.67, 0.718)) +
        (head.portrait ? 0.77 : 1) *
          (-2 * arc(0.053, 0.069, 0.099) -
            4.8 * arc(0.105, 0.128, 0.159) +
            4.5 * arc(0.19, 0.217, 0.252) -
            5.75 * arc(0.897, 0.926, impact));
      model.style.translate =
        "-50% calc(" +
        (-50 + lead).toFixed(3) +
        "% + " +
        (hit * 5).toFixed(2) +
        "px)";
      const velocity = Math.abs(head.velocity || 0);
      const blur =
        paused || fallback || lite
          ? 0
          : clamp((velocity - 0.16) * 3.7, 0, 1.75);
      model.style.filter =
        blur > 0.2 ? "blur(" + blur.toFixed(2) + "px)" : "none";
      bar.style.transform = "scaleX(" + (0.025 + 0.975 * t) + ")";
      const bg = journey(t) + smooth(t, 0.876, 0.948);
      for (let j = 0; j < 6; j++) {
        const delta = chapter - j,
          dist = Math.abs(delta),
          title = words[j],
          caption = captions[j];
        const shown = dist < 0.7;
        if (title.hidden === shown) {
          title.hidden = !shown;
          caption.hidden = !shown;
        }
        if (shown) {
          const leaving = delta > 0;
          if (!lite && !soft)
            glyphs[j].forEach((g, n) => {
              const offset =
                Math.sin(n * 1.02 + j * 0.34) * Math.min(0.57, dist);
              g.style.transform =
                "translateY(" +
                (offset * 41).toFixed(2) +
                "%) rotate(" +
                (offset * 9).toFixed(2) +
                "deg)";
            });
          else glyphs[j].forEach((g) => g.style.removeProperty("transform"));
          const alpha =
            1 - smooth(dist, leaving ? 0.085 : 0.21, leaving ? 0.492 : 0.66);
          const gap =
            (1 - smooth(t, 0.019, 0.034) * (1 - smooth(t, 0.1, 0.215))) *
            (1 - smooth(t, 0.282, 0.312) * (1 - smooth(t, 0.371, 0.453)));
          title.style.opacity = String(alpha * gap);
          title.style.transform =
            "perspective(1100px) translate3d(0," +
            -delta * (leaving ? 159 : 123) +
            "%," +
            delta * 620 +
            "px) rotateX(" +
            delta * 35 +
            "deg)";
          caption.style.opacity = String(
            gap *
              (1 -
                smooth(dist, leaving ? 0.078 : 0.135, leaving ? 0.346 : 0.5)),
          );
          caption.style.transform =
            "translateY(" + -delta * 63 + "%) scale(" + (1 - dist * 0.26) + ")";
        }
        const plate = plates[j];
        const backdrop = bg;
        const placeDelta = backdrop - j,
          D = Math.abs(placeDelta);
        const f = 1 - smooth(D, 0.155, 0.835);
        if (f === 0) {
          if (!plate.hidden) plate.hidden = true;
          continue;
        }
        if (plate.hidden) plate.hidden = false;
        const img = plate.firstElementChild as HTMLImageElement | null;
        if (img && !img.hasAttribute("src")) img.src = places[j];

        plate.style.opacity = String(
          j === 0 || placeDelta < 0 ? f : 1 - smooth(D, 0.67, 0.835),
        );
        // On constrained devices the plate stays cached throughout the
        // dissolve. Retain depth motion in the camera and foreground.
        if (lite) {
          plate.style.transform = j === 5 ? "none" : "scale(1.061)";
          continue;
        }
        const rise = 1 + 0.11 * D;
        if (j === 5) {
          plate.style.transform = "scale(" + (1 + dist * 0.075) + ")";
          continue;
        }
        plate.style.transform =
          "translate3d(" +
          -3 * placeDelta +
          "%," +
          -placeDelta * 6 +
          "%,0) scale(" +
          (1.061 + 0.064 * D) * rise +
          ") rotate(" +
          -placeDelta * 2.5 +
          "deg)";
      }
      seq?.draw(t, soft);
      head.sound?.(t);
      head.invalidate?.();
    }
    head.seek = (value) => {
      cancelAnimationFrame(raf);
      raf = 0;
      head.moving = true;
      head.position = head.view = value;
      head.velocity = 0;
      stage.toggleAttribute("data-moving", true);
      compose(value);
    };
    head.resume = (value) => {
      previous = -1;
      head.moving = false;
      head.velocity = 0;
      window.scrollTo({ top: origin + value * length, behavior: "instant" });
      measure();
    };
    const paint = (now: number) => {
      raf = 0;
      if (head.movie !== undefined) {
        head.seek?.(head.movie);
        return;
      }
      const raw = clamp((scrollY - origin) / length),
        target = paused ? stops[Math.round(phase(raw))] : raw;
      const dt = Math.max(1, Math.min(now - last, 62));
      const first = previous < 0;
      if (!first && target === previous && !head.moving) return;
      last = now;
      previous = target;
      head.position = target;
      const gap = target - head.view;
      const residue =
        paused || first
          ? 0
          : clamp(gap * Math.exp(-dt / (lite ? 21 : 45)), -0.018, 0.018);
      const moving = Math.abs(residue) > 0.00006;
      const next = target - (moving ? residue : 0);
      head.velocity = moving ? ((next - head.view) * 1000) / dt : 0;
      head.view = next;
      head.moving = moving;
      stage.toggleAttribute("data-moving", moving);
      if (!moving) stage.dataset.position = next.toFixed(5);
      compose(next);
      if (moving) raf = requestAnimationFrame(paint);
    };
    const update = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };
    const measure = () => {
      origin = el.getBoundingClientRect().top + scrollY;
      head.portrait = innerHeight > innerWidth;
      flecks.resize();
      previous = -1;
      length = Math.max(1, el.offsetHeight - stage.offsetHeight);
      cancelAnimationFrame(raf);
      paint(performance.now());
    };
    const resize = new ResizeObserver(measure);
    resize.observe(el);
    resize.observe(stage);
    const io = new IntersectionObserver(([e]) => {
      head.visible = e.isIntersecting;
      head.invalidate?.();
    });
    io.observe(stage);
    document.documentElement.style.scrollBehavior = paused ? "auto" : "smooth";
    measure();
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      resize.disconnect();
      io.disconnect();
      window.removeEventListener("scroll", update);
      cancelAnimationFrame(raf);
      stage.removeAttribute("data-lite");
      head.quality = 0;
      seq?.dispose();
      delete head.seek;
      delete head.resume;
    };
  }, [head, fallback, paused, arabic]);
  useLayoutEffect(() => {
    if (location.hash && scrollY === 0)
      document
        .getElementById(
          (
            {
              fall: "ocean",
              notes: "rose",
              bloom: "emerald",
              amber: "noir",
            } as Record<string, string>
          )[location.hash.slice(1)] || location.hash.slice(1),
        )
        ?.scrollIntoView({ behavior: "instant" });
  }, []);
  const isLast = i === 5;

  const viewLabel = mode === "offline" ? t.views : t.inspect;
  return (
    <main>
      <div
        className="journey"
        ref={root}
        data-pause={(paused && !playing) || (playing && holding) || !!panel}
        data-cinema={playing}
        data-clean={clean}
      >
        {ids.map((id, j) => (
          <div
            aria-hidden
            key={id}
            className="anchor"
            id={id}
            style={{ top: "calc(var(--length) * " + stops[j] + ")" }}
          />
        ))}
        <section
          className="stage"
          data-scene={i}
          data-mode={mode}
          aria-label={t.key}
          onPointerMove={(e) => {
            if (paused || playing || e.pointerType !== "mouse" || head.moving)
              return;
            head.dx = e.clientX / innerWidth - 0.5;
            head.dy = e.clientY / innerHeight - 0.5;
            const s = e.currentTarget.style;
            s.setProperty("--mx", head.dx.toFixed(3));
            s.setProperty("--my", head.dy.toFixed(3));
            if (!head.moving) head.invalidate?.();
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === "mouse") {
              head.dx = head.dy = 0;
              e.currentTarget.style.setProperty("--mx", "0");
              e.currentTarget.style.setProperty("--my", "0");
            }
          }}
        >
          <div aria-hidden className="prelude">
            <Star />
            <strong dir="ltr">ATHIRA</strong>
            <span>
              <i />
            </span>
          </div>
          <div className="set" aria-hidden>
            {places.map((src, j) => (
              <div key={j} className={"place p" + j}>
                {src && (
                  <img
                    alt=""
                    src={j === 0 ? src : undefined}
                    decoding="async"
                    fetchPriority={j === 0 ? "high" : "low"}
                  />
                )}
              </div>
            ))}
            <div className="mist" />
            <div className="shaft" />
            <div className="shade" />
            <canvas className="air" />
          </div>
          <header>
            <Brand />
            <div className="utilities">
              <button className="finder-launch" onClick={() => show("finder")}>
                <Sparkles size={16} strokeWidth={1.35} />
                {finderLabel(arabic)}
              </button>
              <Cinema
                head={head}
                arabic={arabic}
                playing={playing}
                setPlaying={setPlaying}
                holding={holding}
                hold={hold}
              />
              <Sound playhead={head} arabic={arabic} />
              <button
                className="lang"
                lang={arabic ? "en" : "ar"}
                onClick={languageChange}
              >
                {arabic ? "English" : "العربية"}
              </button>
              <button
                className="menu-trigger"
                aria-expanded={panel === "menu"}
                onClick={() => show("menu")}
                aria-haspopup="dialog"
                aria-label={t.menu}
              >
                <span>{t.menu}</span>
                <i />
              </button>
            </div>
          </header>
          {clean && (
            <button
              ref={exitCinema}
              className="restore"
              onClick={() => setClean(false)}
              aria-label={arabic ? "إظهار الواجهة" : "Show controls"}
              title={arabic ? "إظهار الواجهة" : "Show controls"}
            >
              <Eye size={20} />
            </button>
          )}
          <div className="title-plane">
            {t.chapters.map(([k, title], j) => (
              <div className={"heading h" + j} aria-hidden={j !== i} key={j}>
                <div className="eyebrow">{k}</div>
                {j === 0 ? (
                  <h1 aria-label={title}>
                    {arabic
                      ? title
                      : [...title].map((s, n) => (
                          <span aria-hidden key={n} className="letter">
                            {s}
                          </span>
                        ))}
                  </h1>
                ) : (
                  <h2 aria-label={title}>
                    {!arabic
                      ? [...title].map((s, n) => (
                          <span aria-hidden key={n} className="letter">
                            {s}
                          </span>
                        ))
                      : title}
                  </h2>
                )}
              </div>
            ))}
          </div>
          <canvas className="dust" aria-hidden />
          <div className="reflection" aria-hidden>
            <img src={still(5)} alt="" />
          </div>
          <div
            className="vessel"
            role="img"
            aria-label={
              i === 5 ? t.chapters[5][3] : t.chapters[i][3] + " · " + t.alt
            }
          >
            <div className="float">
              <img
                className="poster"
                src={still(0)}
                ref={poster}
                alt=""
                fetchPriority="high"
                draggable={false}
              />
              <canvas
                className="film"
                ref={movie}
                width="480"
                height="320"
                hidden
              />
              {(mode === "live" || mode === "accelerated") && (
                <div className="model">
                  <Guard fail={fail}>
                    <Suspense>
                      <Scene
                        head={head}
                        ready={ready}
                        fail={lost}
                        compact={compact}
                      />
                    </Suspense>
                  </Guard>
                </div>
              )}
            </div>
          </div>
          <div className="guidestar" aria-hidden>
            <span className="glint">
              <Star />
            </span>
          </div>
          <div className="seal-note intertitle" aria-hidden>
            {arabic ? "نجمة بثمانية أطراف" : "The eight-pointed seal"}
          </div>
          <div className="hold-note intertitle" aria-hidden>
            {arabic
              ? "بين قطرتين، يسكن الوقت."
              : "Between drops, time stands still."}
          </div>
          <button
            className="touch"
            disabled={playing || clean}
            tabIndex={-1}
            aria-label={viewLabel}
            onClick={() => inspect()}
            onPointerMove={(e) => {
              if (!paused && e.pointerType === "mouse") {
                e.currentTarget.style.setProperty(
                  "--x",
                  e.nativeEvent.offsetX + "px",
                );
                e.currentTarget.style.setProperty(
                  "--y",
                  e.nativeEvent.offsetY + "px",
                );
              }
            }}
          >
            <span aria-hidden>
              <Orbit size={17} /> 360°
            </span>
          </button>
          <div className="captions">
            {t.chapters.map((c, j) => (
              <p aria-hidden={j !== i} key={j} className="line">
                {c[2]}
              </p>
            ))}
          </div>
          <canvas className="submerged" hidden aria-hidden />
          {isLast && (
            <Lineup
              arabic={arabic}
              open={inspect}
              compare={() => show("compare")}
              playing={playing || clean}
            />
          )}
          <div className="dock" inert={clean}>
            <div className="counter" dir="ltr" aria-label={t.key}>
              <span>{two(i + 1)}</span>
              <nav aria-label={t.key}>
                <div className="meter" />
                {ids.map((id, n) => (
                  <a
                    key={id}
                    href={"#" + id}
                    aria-label={t.chapters[n][3]}
                    aria-current={i === n ? "step" : undefined}
                  />
                ))}
              </nav>
              <span>06</span>
            </div>
            <a
              className="scroll"
              href={"#" + ids[(i + 1) % 6]}
              aria-label={isLast ? t.start : t.discover}
            >
              <span>{isLast ? t.start : t.discover}</span>
              {isLast ? <ArrowUp /> : <ArrowDown />}
            </a>
            <button
              className="explore"
              aria-label={isLast ? finderLabel(arabic) : viewLabel}
              onClick={() => (isLast ? show("finder") : inspect())}
              aria-haspopup="dialog"
            >
              {isLast ? (
                <Sparkles strokeWidth={1.35} />
              ) : (
                <Orbit strokeWidth={1.35} />
              )}
              <span>{isLast ? finderLabel(arabic) : viewLabel}</span>
              {mode !== "offline" && !isLast && <b dir="ltr">360°</b>}
            </button>
          </div>
          <div className="sr" role="status">
            {t.chapters[i].slice(1, 3).join(" · ")}
          </div>
        </section>
      </div>
      <footer id="info">
        <Brand />
        <p>{t.credit}</p>
        <a href={links.source} target="_blank" rel="noreferrer">
          {t.source}
          <ArrowUpRight size={16} />
        </a>
        <a href={links.portfolio} target="_blank" rel="noreferrer">
          {t.back}
          <ArrowUpRight size={16} />
        </a>
        <small>© {new Date().getFullYear()}</small>
      </footer>
      {panel === "finder" && (
        <Finder
          places={places}
          open={inspect}
          ar={arabic}
          close={close}
          paused={paused}
        />
      )}
      {panel === "compare" && (
        <Compare arabic={arabic} open={inspect} close={close} />
      )}
      {panel === "menu" && (
        <MapMenu
          arMode={arabic}
          find={() => show("finder")}
          clean={() => {
            close();
            setClean(true);
          }}
          tilt={tilt}
          index={i}
          t={t}
          paused={paused}
          pause={() => pause((v) => !v)}
          close={close}
        />
      )}
      {panel === "inspect" &&
        (mode === "offline" ? (
          <StaticGallery chosen={chosen} t={t} close={close} />
        ) : (
          <Guard fail={fail}>
            <Suspense
              fallback={
                <button className="loading" onClick={close}>
                  {arabic ? "جارٍ التحميل…" : "Loading…"}
                </button>
              }
            >
              <Inspect
                edition={chosen}
                plate={places[chosen]}
                puff={head.puff}
                chink={head.chink}
                arabic={arabic}
                paused={paused}
                close={close}
              />
            </Suspense>
          </Guard>
        ))}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
