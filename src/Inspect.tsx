import { editions } from "./collection";
import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Canvas, useFrame } from "@react-three/fiber";
import { MathUtils } from "three";
import { X, Play, Pause, Plus, Minus, RotateCcw, Move } from "lucide-react";
import { Bottle } from "./Scene";
import { fov } from "./flight";
import type { Playhead } from "./motion";
import { softwareGL } from "./quality";
import "./inspect.css";

type Pose = {
  yaw: number;
  tilt: number;
  zoom: number;
  auto: boolean;
  draw?: () => void;
};
const limit = Math.PI / 2 - 0.0001;
const angles = [
  [0, 0],
  [Math.PI / 2, 0],
  [Math.PI, 0],
  [-Math.PI / 2, 0],
  [0, limit],
  [0, -limit],
];
const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
function Camera({
  pose,
  paused,
  head,
}: {
  pose: Pose;
  paused: boolean;
  head: Playhead;
}) {
  const current = useRef({ yaw: 0.025, tilt: 0.02, zoom: 1 });
  const wave = useRef({ speed: 0, previous: 0 });
  useFrame(({ camera, invalidate }, delta) => {
    pose.draw = invalidate;
    const dt = Math.min(delta, 0.05);
    if (pose.auto) pose.yaw += dt * 0.52;
    const cur = current.current;
    const blend = paused ? 1 : 1 - Math.exp(-13 * dt);
    const gap = wrap(pose.yaw - cur.yaw);
    if (!paused && dt > 0) {
      // The free surface trails changes in orbit speed and settles after a flick.
      const w = wave.current,
        angle = head.slosh ?? 0;
      const motion = MathUtils.clamp((gap * blend) / dt, -5, 5);
      w.speed +=
        0.16 * (motion - w.previous) - dt * (51 * angle + 6.8 * w.speed);
      w.previous = motion;
      head.slosh = MathUtils.clamp(angle + dt * w.speed, -0.145, 0.145);
      if (Math.abs(head.slosh) + Math.abs(w.speed) > 0.001) invalidate();
    }
    cur.yaw += gap * blend;
    cur.tilt += (pose.tilt - cur.tilt) * blend;
    cur.zoom += (pose.zoom - cur.zoom) * blend;
    const r = (14.1 - 3.65 * Math.sin(cur.tilt) ** 10) / cur.zoom;
    const d = r * Math.cos(cur.tilt);
    camera.position.set(
      d * Math.sin(cur.yaw),
      r * Math.sin(cur.tilt),
      d * Math.cos(cur.yaw),
    );
    camera.lookAt(0, 0, 0);
    if (
      !document.hidden &&
      (pose.auto ||
        Math.abs(gap) +
          Math.abs(cur.tilt - pose.tilt) +
          Math.abs(cur.zoom - pose.zoom) >
          0.0004)
    )
      invalidate();
  });
  return null;
}

type Props = {
  edition: number;
  plate: string;
  puff?: () => void;
  chink?: (open: boolean) => void;
  arabic: boolean;
  paused: boolean;
  close: () => void;
};
export default function Inspect({
  edition,
  plate,
  puff,
  chink,
  arabic,
  paused,
  close,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const pose = useRef<Pose>({ yaw: 0, tilt: 0, zoom: 1, auto: false }).current;
  const head = useRef<Playhead>({
    edition,
    still: paused,
    position: 0,
    view: 0,
    moving: false,
  }).current;
  const [opened, setOpen] = useState(false);
  const grip = useRef<{
    id: number;
    target: "cap" | "spray";
    x: number;
    y: number;
    travel: number;
  } | null>(null);
  const pump = useRef(0);
  const stopPump = () => {
    clearInterval(pump.current);
    pump.current = 0;
  };
  const repeat = () => {
    stopPump();
    pump.current = window.setInterval(() => {
      if (!document.hidden) spray();
    }, 430);
  };
  function lift(next = !head.opened) {
    spin(false);
    delete head.lift;
    stopPump();
    if (!!head.opened !== next) chink?.(next);
    head.opened = next;
    setOpen(head.opened);
    pose.zoom = head.opened ? 0.81 : 1;
    pose.tilt = 0.03;
    pose.yaw = head.opened ? 0.32 : 0;
    select(0);
    pose.draw?.();
  }
  function spray() {
    if (!head.opened) return;
    head.sprayAt = performance.now();
    head.invalidate?.();
    puff?.();
  }
  function endGrip(e: React.PointerEvent<HTMLDivElement>, cancel = false) {
    fingers.delete(e.pointerId);
    const action = grip.current;
    if (!action || e.pointerId !== action.id) return;
    stopPump();
    grip.current = null;
    if (action.target === "cap") {
      if (cancel || fingers.size > 0) {
        delete head.lift;
        pose.draw?.();
        return;
      }
      lift(action.travel < 6 ? !head.opened : (head.lift ?? 0) > 0.5);
    }
  }
  function beginGrip(e: React.PointerEvent<HTMLDivElement>) {
    if (fingers.size) {
      grip.current = null;
      delete head.lift;
      stopPump();
      return;
    }
    const bounds = viewport
      .current!.querySelector("canvas")
      ?.getBoundingClientRect();
    if (!bounds) return;
    const target = head.hit?.(
      ((e.clientX - bounds.left) / bounds.width) * 2 - 1,
      1 - (2 * (e.clientY - bounds.top)) / bounds.height,
    );
    if (target)
      grip.current = {
        id: e.pointerId,
        target,
        x: e.clientX,
        y: e.clientY,
        travel: 0,
      };
    if (target === "spray") {
      spray();
      repeat();
    }
  }
  const fingers = useRef(new Map<number, { x: number; y: number }>()).current;
  const [selected, select] = useState(0);
  const [auto, run] = useState(false);
  const [ready, loaded] = useState(false);
  const pick = (en: string, ar: string) => (arabic ? ar : en);
  const names = arabic
    ? ["الأمام", "اليمين", "الخلف", "اليسار", "الغطاء", "القاعدة"]
    : ["Front", "Right", "Back", "Left", "Top", "Base"];
  const details = arabic
    ? [
        "حروف معدنية منقوشة على الزجاج.",
        "حافة مشطوفة تكسر الضوء عند كل زاوية.",
        "أسماء النوتات الثلاث فوق توقيع المصمّم.",
        "خيط من الضوء يفصل الزجاج عن السائل.",
        "نجمة بثمانية أطراف تتوّج الغطاء المخدّد.",
        "قاعدة زجاجية سميكة تعكس لون العطر.",
      ]
    : [
        "Metallic lettering sits directly on the glass.",
        "The polished bevel bends a narrow line of light.",
        "Three notes sit above the maker’s initials.",
        "A sliver of light separates glass from perfume.",
        "An eight-pointed star crowns the fluted cap.",
        "The thick glass base catches the colour of the perfume.",
      ];
  function spin(enabled: boolean) {
    if (enabled && Math.abs(pose.tilt) > 1.3) pose.tilt = 0.24;
    pose.auto = enabled;
    run(enabled);
    if (enabled) select(-1);
    pose.draw?.();
  }
  function focus(i: number) {
    spin(false);
    select(i);
    [pose.yaw, pose.tilt] = angles[i];
    pose.zoom = head.opened ? 0.81 : 1;
    pose.draw?.();
  }
  function drag(x: number, y: number) {
    if (pose.auto) spin(false);
    select(-1);
    pose.yaw -= x;
    pose.tilt = MathUtils.clamp(pose.tilt + y, -limit, limit);
    pose.draw?.();
  }
  function zoom(ratio: number) {
    pose.zoom = MathUtils.clamp(pose.zoom * ratio, 0.75, 1.95);
    pose.draw?.();
  }
  useLayoutEffect(() => {
    const d = dialog.current!,
      v = viewport.current!;
    const overflow = document.documentElement.style.overflow;
    d.showModal();
    document.documentElement.style.overflow = "hidden";
    v.focus({ preventScroll: true });
    const reset = () => {
      stopPump();
      grip.current = null;
      delete head.lift;
      fingers.clear();
      pose.draw?.();
    };
    window.addEventListener("blur", reset);
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      zoom(Math.exp(-e.deltaY * 0.0015));
    };
    v.addEventListener("wheel", wheel, { passive: false });
    return () => {
      stopPump();
      d.close();
      document.documentElement.style.overflow = overflow;
      v.removeEventListener("wheel", wheel);
      window.removeEventListener("blur", reset);
    };
  }, []);
  const separation = () => {
    const [a, b] = Array.from(fingers.values());
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  const headline = pick("Explore every angle", "اكتشف كل الزوايا");
  const hint = pick(
    opened
      ? "Hold the nozzle to spray · Drag the cap back"
      : "Drag to rotate · Lift the cap · Pinch or scroll to zoom",
    opened
      ? "اضغط مطوّلًا للرشّ · اسحب الغطاء لإعادته"
      : "اسحب للتدوير · ارفع الغطاء · قرّب بإصبعين أو بالعجلة",
  );
  return createPortal(
    <dialog
      ref={dialog}
      className="inspect"
      style={
        {
          "--metal": editions[edition].ink,
          "--shine": editions[edition].hex,
          "--plate": "url(" + plate + ")",
        } as React.CSSProperties
      }
      aria-label={headline}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onKeyDown={(e) => {
        const actions: Record<string, () => void> = {
          ArrowRight: () => drag(-0.2, 0),
          ArrowLeft: () => drag(0.2, 0),
          ArrowUp: () => drag(0, 0.17),
          ArrowDown: () => drag(0, -0.17),
          Home: () => focus(0),
          "+": () => zoom(1.12),
          "=": () => zoom(1.12),
          "-": () => zoom(1 / 1.12),
        };
        if (actions[e.key]) {
          e.preventDefault();
          actions[e.key]();
        }
      }}
    >
      <div className="inspect-head">
        <div>
          <span dir="ltr">✦ ATHIRA</span>
          <small>
            {arabic ? editions[edition].ar : editions[edition].name}
          </small>
        </div>
        <button autoFocus aria-label={pick("Close", "إغلاق")} onClick={close}>
          <X size={22} />
        </button>
      </div>
      <div
        className="inspect-view"
        ref={viewport}
        tabIndex={0}
        role="group"
        aria-label={hint}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          beginGrip(e);
          e.currentTarget.setPointerCapture(e.pointerId);
          fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
          spin(false);
        }}
        onPointerMove={(e) => {
          const last = fingers.get(e.pointerId);
          if (!last) return;
          const before = separation();
          fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (fingers.size > 1) {
            if (before > 1) zoom(separation() / before);
            return;
          }
          const action = grip.current;
          if (action && action.id === e.pointerId) {
            const dx = e.clientX - action.x,
              dy = e.clientY - action.y;
            action.travel = Math.max(action.travel, Math.hypot(dx, dy));
            if (action.target === "cap" && action.travel > 5) {
              const size = Math.max(
                96,
                Math.min(
                  e.currentTarget.clientWidth,
                  e.currentTarget.clientHeight,
                ) * 0.32,
              );
              const horizontal = dx * (Math.cos(pose.yaw) < 0 ? -1 : 1);
              const delta = head.opened
                ? Math.min(dy * -1, horizontal)
                : Math.max(-dy, horizontal);
              head.lift = MathUtils.clamp(
                Number(!!head.opened) + delta / size,
                0,
                1,
              );
              pose.draw?.();
            }
            return;
          }
          const factor =
            4 /
            Math.max(
              245,
              Math.min(
                e.currentTarget.clientHeight,
                e.currentTarget.clientWidth,
              ),
            );
          drag((e.clientX - last.x) * factor, (e.clientY - last.y) * factor);
        }}
        onLostPointerCapture={(e) => endGrip(e, true)}
        onPointerUp={(e) => endGrip(e)}
        onPointerCancel={(e) => endGrip(e, true)}
      >
        <div className="inspect-canvas">
          <Canvas
            frameloop="demand"
            dpr={[1, 1.65]}
            camera={{ position: [0, 0, 13.42], fov }}
            onCreated={({ gl, setDpr }) => {
              if (softwareGL(gl.getContext() as WebGL2RenderingContext))
                setDpr(Math.min(1, 520 / gl.domElement.clientWidth));
              gl.domElement.addEventListener("webglcontextlost", close, {
                once: true,
              });
            }}
          >
            <ambientLight intensity={1.5} />
            <directionalLight position={[3, 6, 4]} intensity={2.3} />
            <Bottle inspect paused playhead={head} ready={() => loaded(true)} />
            <Camera pose={pose} paused={paused} head={head} />
          </Canvas>
        </div>
        {!ready && (
          <span role="status">{pick("Loading…", "جارٍ التحميل…")}</span>
        )}
      </div>
      <div className="inspect-panel">
        <div className="pump-tools">
          <button
            className="cap-toggle"
            disabled={!ready}
            onClick={() => lift()}
            aria-pressed={opened}
          >
            {opened
              ? pick("Replace cap", "إغلاق الغطاء")
              : pick("Lift cap", "افتح الغطاء")}
          </button>
          {opened && (
            <button
              className="atomize"
              onPointerDown={(e) => {
                if (e.button === 0) {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  spray();
                  repeat();
                }
              }}
              onPointerCancel={stopPump}
              onLostPointerCapture={stopPump}
              onPointerUp={stopPump}
              onClick={(e) => {
                if (!e.detail) spray();
              }}
            >
              {pick("Spray", "رشّ العطر")}
            </button>
          )}
        </div>
        <div className="detail" aria-live="polite">
          {details[selected] || " "}
        </div>
        <p>
          <Move size={15} />
          {hint}
        </p>
        <div className="views">
          {names.map((label, i) => (
            <button
              key={i}
              aria-pressed={selected === i}
              onClick={() => focus(i)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="lens-controls" dir="ltr">
          <button
            aria-label={pick("Zoom out", "تصغير")}
            onClick={() => zoom(1 / 1.16)}
          >
            <Minus size={18} />
          </button>
          <button
            aria-label={pick("Reset", "إعادة ضبط")}
            onClick={() => focus(0)}
          >
            <RotateCcw size={17} />
          </button>
          <button
            aria-label={
              auto
                ? pick("Stop rotation", "أوقف الدوران")
                : pick("Auto rotate", "دوران تلقائي")
            }
            aria-pressed={auto}
            onClick={() => spin(!auto)}
          >
            {auto ? <Pause size={16} /> : <Play size={16} />} 360°
          </button>
          <button
            aria-label={pick("Zoom in", "تكبير")}
            onClick={() => zoom(1.16)}
          >
            <Plus size={18} />
          </button>
        </div>
      </div>
    </dialog>,
    document.body,
  );
}
