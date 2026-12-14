import type { Playhead } from "./motion";
import { softwareGL } from "./quality";
import {
  Component,
  lazy,
  Suspense,
  useEffect,
  useRef,
  useCallback,
  useState,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import {
  Box,
  Globe,
  Menu,
  X,
  Undo2,
  Redo2,
  Minus,
  Plus,
  RotateCcw,
  Play,
  Pause,
  Orbit,
  SlidersHorizontal,
  ArrowDown,
  ChevronDown,
} from "lucide-react";
import "@fontsource/inter/latin-400.css";
import "@fontsource/cormorant-garamond/latin-400.css";
import "@fontsource/cormorant-garamond/latin-400-italic.css";
import "@fontsource/ibm-plex-sans-arabic/arabic-400.css";
import { ar, en, links } from "./data";
import "./style.css";
import { Atmosphere } from "./Atmosphere";
const url = (file: string) => import.meta.env.BASE_URL + file;
let hardware = true;
const Inspect = lazy(() => import("./Inspect"));
const Silk = lazy(() => import("./Silk"));
const Scene = lazy(async () => {
  const [module] = await Promise.all([
    import("./Scene"),
    document.fonts.load('100px "Cormorant Garamond"'),
    document.fonts.load("40px Inter"),
    document.fonts.load('124px "IBM Plex Sans Arabic"', "أثيرة"),
  ]);
  return module;
});
class Boundary extends Component<{ children: ReactNode; fail: () => void }> {
  state = { bad: false };
  static getDerivedStateFromError() {
    return { bad: true };
  }
  componentDidCatch() {
    this.props.fail();
  }
  render() {
    return this.state.bad ? null : this.props.children;
  }
}
const start = -0.235;
function Viewer({
  playhead,
  t,
  progress,
  paused,
  enable,
  burst,
}: {
  playhead: Playhead;
  burst: number;
  enable: (on: boolean) => void;
  t: typeof en;
  progress: number;
  paused: boolean;
}) {
  const [toolsOpen, setToolsOpen] = useState(false);
  const toolsButton = useRef<HTMLButtonElement>(null);
  const [inspecting, inspect] = useState(false);
  const film = useRef<HTMLCanvasElement>(null);
  const [status, set] = useState("load"),
    [angle, turn] = useState(start),
    [zoom, scale] = useState(1);
  const [auto, run] = useState(false),
    [visible, show] = useState(false);
  const box = useRef<HTMLDivElement>(null),
    last = useRef(0);
  useEffect(() => {
    run(false);
    turn(start);
    scale(1);
  }, [Math.round(progress), paused]);
  useEffect(() => enable(status === "ready"), [status, enable]);
  const ok = status === "ready",
    fail = useCallback(() => {
      hardware = false;
      set("still");
    }, []);
  const ready = useCallback(() => set((s) => (s === "init" ? "ready" : s)), []);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => show(e.isIntersecting));
    obs.observe(box.current!);
    const m = matchMedia("(prefers-reduced-motion:reduce)"),
      pause = () => run(false);
    m.addEventListener("change", pause);
    const probe = document.createElement("canvas").getContext("webgl2");
    if (!probe) fail();
    else {
      hardware = !softwareGL(probe);
      probe.getExtension("WEBGL_lose_context")?.loseContext();
      set("init");
    }
    return () => {
      obs.disconnect();
      m.removeEventListener("change", pause);
    };
  }, []);
  useEffect(() => {
    if (status !== "init") return;
    const id = setTimeout(fail, 45000);
    return () => clearTimeout(id);
  }, [status]);
  useEffect(() => {
    if (!auto || !visible || !ok) return;
    let prev = performance.now(),
      id = 0;
    const tick = (now: number) => {
      const dt = Math.min(60, now - prev);
      prev = now;
      turn((a) => a + dt * 0.00028);
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [auto, visible, ok]);
  useEffect(() => {
    const offlineView = status === "still";
    if ((!ok && !offlineView) || hardware || paused) return;
    const canvas = film.current!,
      // Keep this small frame buffer in software when GPU rendering is unavailable.
      context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return;
    const atlas = new Image();
    const clip = box.current!;
    let disposed = false;
    atlas.src = url("flight.webp");
    atlas
      .decode()
      .then(() => {
        if (disposed) return;
        clip.dataset.frames = "ready";
        let previous = -1;
        playhead.preview = (p) => {
          if (offlineView && p === undefined) p = playhead.view;
          if (p === undefined || (offlineView && p === 0)) {
            previous = -1;
            clip.removeAttribute("data-preview");
            return false;
          }
          const n = Math.max(0, Math.min(168, Math.round(24 * p)));
          if (n === previous) return true;
          previous = n;
          context.clearRect(0, 0, 272, 272);
          context.drawImage(
            atlas,
            (n % 13) * 272,
            Math.floor(n / 13) * 272,
            272,
            272,
            0,
            0,
            272,
            272,
          );
          clip.setAttribute("data-preview", "");
          return true;
        };
        if (offlineView) playhead.preview(playhead.view);
      })
      .catch(() => {
        /* Keep drawing the live model when offline assets are unavailable. */
      });
    return () => {
      disposed = true;
      delete clip.dataset.frames;
      delete playhead.preview;
      clip.removeAttribute("data-preview");
    };
  }, [ok, paused, playhead, status]);
  useEffect(() => {
    playhead.custom = ok && (angle !== start || zoom !== 1 || auto);
    if (playhead.custom) playhead.preview?.();
  }, [ok, angle, zoom, auto, playhead]);
  function action(i: number) {
    if (i < 2) {
      run(false);
      turn((a) => a + ((2 * i - 1) * Math.PI) / 8);
    }
    if (i === 2 || i === 3)
      scale((z) =>
        Math.max(0.72, Math.min(1.43, z + (i === 2 ? -0.12 : 0.12))),
      );
    if (i === 4) {
      turn(start);
      scale(1);
      run(false);
    }
    if (i === 5) run((a) => !a);
  }
  const buttons = [Undo2, Redo2, Minus, Plus, RotateCcw, auto ? Pause : Play];
  return (
    <div className="viewer">
      <div
        className="surface"
        id="viewer"
        ref={box}
        role="group"
        aria-label={t.alt}
        aria-describedby={ok ? "keys" : undefined}
        tabIndex={0}
        data-angle={angle}
        data-zoom={zoom}
        data-ready={ok}
        onKeyDown={(e) => {
          const i = ["ArrowLeft", "ArrowRight", "-", "+", "Home", " "].indexOf(
            e.key === "=" ? "+" : e.key,
          );
          if (ok && i >= 0) {
            e.preventDefault();
            action(i);
          }
        }}
        onPointerDown={(e) => {
          if (ok && e.isPrimary && e.button === 0) {
            run(false);
            e.currentTarget.setPointerCapture(e.pointerId);
            last.current = e.clientX;
          }
        }}
        onPointerMove={(e) => {
          if (e.isPrimary && e.currentTarget.hasPointerCapture(e.pointerId)) {
            const d = e.clientX - last.current;
            turn((a) => a + d * 0.013);
            last.current = e.clientX;
          }
        }}
      >
        <div aria-hidden className="orbit">
          <b />
          <b />
        </div>
        <div
          className="shadow"
          style={{
            top: 50 + 39.7 * (ok ? zoom : 1) + "%",
            width:
              (ok ? zoom * (28 + 29 * Math.abs(Math.cos(angle))) : 57) + "%",
          }}
        />

        {!ok && (
          <img
            className="poster"
            src={url(
              Math.round(progress) < 4 || Math.round(progress) === 7
                ? "bottle.webp"
                : "detail" + (Math.round(progress) - 4) + ".webp",
            )}
            alt=""
            draggable={false}
          />
        )}
        {(status === "init" || ok) && (
          <div className="canvas" aria-hidden style={{ opacity: +ok }}>
            <Boundary fail={fail}>
              <Suspense>
                <Scene
                  burst={burst}
                  paused={paused || inspecting}
                  playhead={playhead}
                  angle={angle}
                  zoom={zoom}
                  ready={ready}
                  fail={fail}
                />
              </Suspense>
            </Boundary>
          </div>
        )}
        <canvas
          className="flight-preview"
          ref={film}
          width={272}
          height={272}
          aria-hidden="true"
        />
      </div>
      <div
        className="tools"
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setToolsOpen(false);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape" && toolsOpen) {
            setToolsOpen(false);
            toolsButton.current?.focus();
          }
        }}
      >
        {ok ? (
          <>
            <button
              className="inspect-trigger"
              aria-haspopup="dialog"
              aria-label={t.inspect + " 360°"}
              onClick={() => {
                run(false);
                setToolsOpen(false);
                inspect(true);
              }}
              title={
                t === ar
                  ? "اسحب بأي اتجاه لرؤية الزجاجة"
                  : "Drag in any direction to inspect the bottle"
              }
            >
              <Orbit size={19} aria-hidden />
              <span>{t.inspect}</span> <b dir="ltr">360°</b>
            </button>
            {inspecting && (
              <Suspense>
                <Inspect
                  arabic={t === ar}
                  paused={paused}
                  close={() => inspect(false)}
                />
              </Suspense>
            )}
            <span className="keys" id="keys">
              {t.keys}
            </span>
            <button
              ref={toolsButton}
              title={t.tools}
              className="tool-toggle"
              aria-label={t.tools}
              aria-controls="camera-tools"
              aria-expanded={toolsOpen}
              onClick={() => setToolsOpen(!toolsOpen)}
            >
              {toolsOpen ? <X size={19} /> : <SlidersHorizontal size={18} />}
            </button>
            <div
              className="bar"
              id="camera-tools"
              hidden={!toolsOpen}
              dir="ltr"
            >
              {buttons.map((Icon, i) => {
                const label = t.controls[i === 5 && auto ? 6 : i];
                return (
                  <button
                    key={i}
                    title={label}
                    aria-label={label}
                    onClick={() => action(i)}
                  >
                    <Icon size={19} strokeWidth={1.55} />
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <span role="status">{status === "still" ? t.still : t.load}</span>
        )}
      </div>
    </div>
  );
}
const mark = <img width="32" height="32" src={url("mark.svg")} alt="" />;
function App() {
  const [arabic, toggle] = useState(() => {
    try {
      return localStorage.athira === "ar";
    } catch {
      return false;
    }
  });
  const [open, menu] = useState(false);
  const t = arabic ? ar : en;
  document.documentElement.dir = arabic ? "rtl" : "ltr";
  document.documentElement.lang = arabic ? "ar" : "en";
  const brand = (
    <a className="brand" href="#fragrance" dir="ltr">
      {mark}ATHIRA
    </a>
  );
  const header = (
    <header
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) menu(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          menu(false);
          document.getElementById("menu")?.focus();
        }
      }}
    >
      {brand}
      <button
        className="lang"
        lang={arabic ? "en" : "ar"}
        onClick={() => {
          toggle(!arabic);
          menu(false);
          try {
            localStorage.athira = arabic ? "en" : "ar";
          } catch {}
        }}
      >
        <Globe size={17} />
        {arabic ? "English" : "العربية"}
      </button>
      <button
        id="menu"
        aria-label={t.menu}
        aria-controls="nav"
        aria-expanded={open}
        onClick={() => menu(!open)}
      >
        {open ? <X /> : <Menu />}
      </button>
      <nav id="nav" data-open={open}>
        {["fragrance", "notes", "design"].map((id, i) => (
          <a key={id} href={"#" + id} onClick={() => menu(false)}>
            {t.nav[i]}
          </a>
        ))}
      </nav>
    </header>
  );
  return (
    <main>
      <Story t={t} header={header} />
      <footer id="info">
        {brand}
        <p>
          © {new Date().getFullYear()} · {t.about}
        </p>
        {links.github && (
          <a target="_blank" rel="noopener noreferrer" href={links.github}>
            {t.repo}
          </a>
        )}
        <a target="_blank" rel="noopener noreferrer" href={links.portfolio}>
          {t.back}
        </a>
      </footer>
    </main>
  );
}
const ids = [
  "fragrance",
  "notes",
  "jasmine",
  "amber",
  "design",
  "glass",
  "label",
  "mist",
];
function Story({ t, header }: { t: typeof en; header: ReactNode }) {
  const playhead = useRef<Playhead>({
    position: 0,
    view: 0,
    moving: false,
  }).current;
  const [i, setChapter] = useState(0),
    [paused, pause] = useState(
      () => matchMedia("(prefers-reduced-motion:reduce)").matches,
    );
  const [burst, trigger] = useState(0);
  const [live, enable] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = container.current!,
      m = matchMedia("(prefers-reduced-motion:reduce)");
    const motion = () => pause(m.matches);

    const stage = el.querySelector<HTMLElement>(".stage")!;
    const meter = el.querySelector<HTMLElement>(".track div")!;
    const ring = el.querySelector<HTMLElement>(".orbit")!;
    const shadow = el.querySelector<HTMLElement>(".shadow")!;
    const type = Array.from(el.querySelectorAll<HTMLElement>(".words"));
    const captions = Array.from(el.querySelectorAll<HTMLElement>(".caption"));
    const controls = el.querySelector<HTMLElement>(".chapter-controls")!;
    // Both text planes are driven by the same fractional position as the
    // camera. Moving backwards retraces every frame without a timed restart.
    function typeset(p: number) {
      for (let n = 0; n < type.length; n++) {
        const delta = p - n,
          dist = Math.abs(delta);
        const title = type[n],
          caption = captions[n];
        if (dist >= 0.72) {
          if (!title.parentElement!.hidden) title.parentElement!.hidden = true;
          continue;
        }
        if (title.parentElement!.hidden) title.parentElement!.hidden = false;
        title.style.visibility = caption.style.visibility = "visible";
        const fade = (v: number) => {
          const f = Math.max(0, Math.min(1, v));
          return 1 - f * f * (3 - 2 * f);
        };
        const exiting = delta >= 0;
        const opacity = fade(
          (dist - (exiting ? 0.12 : 0.27)) / (exiting ? 0.45 : 0.43),
        );
        title.style.opacity = String(opacity);
        title.style.transform =
          "perspective(950px) translate3d(0," +
          -delta * (exiting ? 145 : 98) +
          "%," +
          delta * 335 +
          "px) rotateX(" +
          delta * 33 +
          "deg)";
        caption.style.opacity = String(
          fade((dist - (exiting ? 0.16 : 0.25)) / (exiting ? 0.45 : 0.41)),
        );
        caption.style.transform =
          "translate3d(0," +
          -delta * 120 +
          "%,0) scale(" +
          (1 - dist * 0.17) +
          ")";
      }
      const u = p - Math.round(p);
      controls.style.opacity = String(
        1 - 0.48 * Math.min(1, Math.abs(u) * 2) ** 4,
      );
      controls.style.transform = "translateY(" + -u * 15 + "%)";
    }
    let step = 1,
      origin = 0,
      frame = 0,
      last = -1,
      lastDraw = 0,
      previous = 0;
    const stop = () => {
      playhead.moving = false;
      stage.removeAttribute("data-scrolling");
      playhead.invalidate?.();
      if (playhead.preview)
        requestAnimationFrame(() => {
          if (!playhead.moving) playhead.preview?.();
        });
    };
    // Read the native scroll position directly. Ease only the camera, never
    // the scroll container. Cap the gap on long swipes or anchor jumps.
    const paint = (now: number) => {
      frame = 0;
      const position = Math.max(0, Math.min(7, (scrollY - origin) / step));
      const target = paused ? Math.round(position) : position;
      const first = last === -1;
      if (!first && target === last && !playhead.moving) return;
      if (target !== last) {
        playhead.position = target;
        meter.style.setProperty("--fraction", String((target + 1) / 8));
        last = target;
      }
      const gap = target - playhead.view;
      const elapsed = Math.min(64, Math.max(1, now - previous));
      previous = now;
      const immediate = paused || first || (!hardware && !playhead.preview);
      const follow = immediate ? 0 : Math.exp(-elapsed / 46);
      const residual = Math.max(-0.16, Math.min(0.16, gap * follow));
      const settled = immediate || Math.abs(residual) < 0.001;
      const p = (playhead.view = settled ? target : target - residual);
      const chapter = Math.round(p);
      typeset(p);
      setChapter(chapter);
      playhead.mix?.(p);
      ring.style.setProperty("--rotation", p * 26 + "deg");

      const depth = Math.min(
        1,
        Math.max(0, p * 2.5),
        Math.max(0, (7 - p) * 2.5),
      );
      shadow.style.opacity = String(0.84 * (1 - depth));
      if (paused || first) {
        stop();
        return;
      }
      if (!playhead.moving) stage.setAttribute("data-scrolling", "");
      playhead.moving = true;
      if (!hardware) {
        // Pace expensive CPU WebGL draws without losing intermediate views.
        clearTimeout(settle);
        if (!playhead.custom && playhead.preview?.(p)) {
          if (!settled) frame = requestAnimationFrame(paint);
          else settle = window.setTimeout(stop, 150);
          return;
        }
        settle = window.setTimeout(stop, 150);
        if (now - lastDraw < 95) return;
      } else if (settled) {
        stop();
        return;
      } else frame = requestAnimationFrame(paint);
      lastDraw = now;
      playhead.invalidate?.();
    };
    let settle = 0;
    const update = () => {
      if (!frame) {
        if (!playhead.moving) previous = performance.now() - 12;
        frame = requestAnimationFrame(paint);
      }
    };
    // Only measure at layout changes. Scroll events consume the latest position.
    const measure = () => {
      cancelAnimationFrame(frame);
      origin = el.getBoundingClientRect().top + scrollY;
      step = Math.max(1, (el.offsetHeight - stage.offsetHeight) / 7);
      paint(performance.now());
    };
    const size = new ResizeObserver(measure);
    size.observe(el);
    size.observe(stage);
    const obs = new IntersectionObserver(([e]) => {
      el.classList.toggle("hidden", !e.isIntersecting);
      playhead.visible = e.isIntersecting;
      if (e.isIntersecting) playhead.invalidate?.();
    });
    obs.observe(el);
    measure();
    window.addEventListener("scroll", update, { passive: true });
    m.addEventListener("change", motion);
    return () => {
      clearTimeout(settle);
      cancelAnimationFrame(frame);
      size.disconnect();
      obs.disconnect();
      stop();
      window.removeEventListener("scroll", update);
      m.removeEventListener("change", motion);
    };
  }, [paused, playhead]);
  useEffect(() => {
    const hash = document.getElementById(location.hash.slice(1));
    if (hash && scrollY === 0) hash.scrollIntoView({ behavior: "instant" });
  }, []);
  const note = i > 0 && i < 4;
  useEffect(() => {
    if (i !== 7 || !live || paused) return;
    let id = 0;
    const finish = () => {
      clearTimeout(id);
      if (playhead.position >= 6.82)
        id = window.setTimeout(() => trigger((x) => x + 1), 260);
    };
    finish();
    window.addEventListener("scrollend", finish);
    return () => {
      clearTimeout(id);
      window.removeEventListener("scrollend", finish);
    };
  }, [i, live, paused, playhead]);
  const chapters = [
    [t.type, t.name, t.line],
    ...t.layers.map(([kind, title, desc]) => [
      t.proposal + " · " + kind,
      title,
      desc,
    ]),
    ...t.details.map(([title, desc]) => [t.design, title, desc]),
    [t.type, t.finish, t.finishText],
  ];
  return (
    <div
      className="timeline"
      data-lite={live && !hardware}
      ref={container}
      data-paused={paused}
    >
      {ids.map((id, k) => (
        <div
          key={id}
          className="anchor"
          id={id}
          style={{ top: "calc(" + k + " * var(--step))" }}
        />
      ))}
      <div
        className="stage"
        data-step={i}
        onPointerMove={(e) => {
          if (
            playhead.moving ||
            paused ||
            !hardware ||
            e.pointerType !== "mouse"
          )
            return;
          e.currentTarget.style.setProperty(
            "--dx",
            String(e.clientX / innerWidth - 0.5),
          );
          e.currentTarget.style.setProperty(
            "--dy",
            String(e.clientY / innerHeight - 0.5),
          );
        }}
        style={{ "--p": i } as React.CSSProperties}
      >
        <div className="world" aria-hidden="true">
          <div className="silk">
            {live &&
              hardware &&
              !paused &&
              !matchMedia("(pointer:coarse)").matches &&
              navigator.hardwareConcurrency > 4 && (
                <Boundary fail={() => {}}>
                  <Suspense>
                    <Silk />
                  </Suspense>
                </Boundary>
              )}
          </div>
          <Atmosphere head={playhead} asset={url} />
          <div className="light" />
          {Array.from({ length: 21 }, (_, k) => (
            <b
              key={k}
              style={{
                left: ((k * 41.74) % 100) + "%",
                top: ((k * 18.34) % 100) + "%",
                animationDelay: -k * 0.81 + "s",
                animationDuration: 6 + (k % 10) + "s",
              }}
            />
          ))}
        </div>
        {header}
        <svg
          className="stream"
          aria-hidden="true"
          viewBox="0 0 1440 800"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="glow">
              <stop stopColor="#c97933" stopOpacity="0" />
              <stop offset=".62" stopColor="#ffc073" />
              <stop offset=".93" stopColor="#ffdca4" />
              <stop offset="1" stopColor="#bd8b34" stopOpacity="0" />
            </linearGradient>
          </defs>
          {Array.from({ length: 3 }, (_, j) => (
            <path
              key={j}
              pathLength="1"
              d={`M-90 ${670 + j * 13} C390 ${860 - j * 22},580 ${380 + j * 55},980 625 S1430 ${270 - j * 16},1560 300`}
              style={{ animationDelay: -j * 0.33 + "s" }}
            />
          ))}
        </svg>
        <div className="hero">
          <div className="copy">
            {chapters.map(([kicker, title, description], index) => (
              <div
                className="chapter"
                key={ids[index]}
                aria-hidden={index !== i}
              >
                <div className="words">
                  <div className="eyebrow">{kicker}</div>
                  {index === 0 ? <h1>{title}</h1> : <h2>{title}</h2>}
                </div>
                <p className="caption">{description}</p>
              </div>
            ))}
            <span aria-live="polite" className="keys">
              {chapters[i].slice(1).join(" · ")}
            </span>
            <div className="chapter-controls">
              {i === 7 ? (
                <div className="actions">
                  {live && !paused && (
                    <button onClick={() => trigger((x) => x + 1)}>
                      {t.spray}
                    </button>
                  )}
                  <a href="#fragrance">{t.again}</a>
                </div>
              ) : !i ? (
                <div className="actions">
                  <button
                    onClick={() => {
                      if (!live || paused) {
                        window.location.hash = "design";
                        return;
                      }
                      document
                        .getElementById("viewer")!
                        .focus({ preventScroll: true });
                      trigger((x) => x + 1);
                    }}
                  >
                    <Box size={18} strokeWidth={1.5} />
                    {t.explore}
                  </button>
                  <a href="#notes">
                    {t.notes}
                    <ArrowDown size={15} />
                  </a>
                </div>
              ) : (
                <div className="choices">
                  {(note ? t.layers : t.details).map((item, k) => (
                    <a
                      key={k}
                      href={"#" + ids[k + (note ? 1 : 4)]}
                      aria-current={
                        i === k + (note ? 1 : 4) ? "step" : undefined
                      }
                    >
                      {note ? (
                        item[1]
                      ) : (
                        <img src={url("detail" + k + ".webp")} alt={item[0]} />
                      )}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
          <Viewer
            burst={burst}
            enable={enable}
            t={t}
            progress={i}
            playhead={playhead}
            paused={paused}
          />
        </div>
        <div className="rail">
          {ids.map((id, k) => (
            <a
              key={id}
              href={"#" + id}
              aria-label={
                !k
                  ? t.nav[0]
                  : k === 7
                    ? t.finish
                    : k < 4
                      ? t.layers[k - 1][1]
                      : t.details[k - 4][0]
              }
              aria-current={i === k ? "step" : undefined}
            />
          ))}
        </div>
        <div className="track">
          <a href={"#" + (ids[i + 1] || "info")}>
            <ChevronDown size={17} />
            <span>{i === 7 ? t.info : t.scroll}</span>
          </a>
          <div />
          <button
            title={paused ? t.resume : t.pause}
            aria-label={paused ? t.resume : t.pause}
            onClick={() => pause(!paused)}
          >
            {paused ? <Play size={14} /> : <Pause size={14} />}
          </button>
        </div>
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
