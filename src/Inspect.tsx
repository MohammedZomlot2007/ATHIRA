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
function Camera({ pose, paused }: { pose: Pose; paused: boolean }) {
  const current = useRef({ yaw: 0.025, tilt: 0.02, zoom: 1 });
  useFrame(({ camera, invalidate }, delta) => {
    pose.draw = invalidate;
    const dt = Math.min(delta, 0.05);
    if (pose.auto) pose.yaw += dt * 0.52;
    const cur = current.current;
    const blend = paused ? 1 : 1 - Math.exp(-13 * dt);
    const gap = wrap(pose.yaw - cur.yaw);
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

type Props = { arabic: boolean; paused: boolean; close: () => void };
export default function Inspect({ arabic, paused, close }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const pose = useRef<Pose>({ yaw: 0, tilt: 0, zoom: 1, auto: false }).current;
  const head = useRef<Playhead>({
    position: 0,
    view: 0,
    moving: false,
  }).current;
  const fingers = useRef(new Map<number, { x: number; y: number }>()).current;
  const [selected, select] = useState(0);
  const [auto, run] = useState(false);
  const [ready, loaded] = useState(false);
  const pick = (en: string, ar: string) => (arabic ? ar : en);
  const names = arabic
    ? ["الأمام", "اليمين", "الخلف", "اليسار", "الغطاء", "القاعدة"]
    : ["Front", "Right", "Back", "Left", "Top", "Base"];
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
    pose.zoom = 1;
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
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      zoom(Math.exp(-e.deltaY * 0.0015));
    };
    v.addEventListener("wheel", wheel, { passive: false });
    return () => {
      d.close();
      document.documentElement.style.overflow = overflow;
      v.removeEventListener("wheel", wheel);
    };
  }, []);
  const separation = () => {
    const [a, b] = Array.from(fingers.values());
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  const headline = pick("Explore every angle", "اكتشف كل الزوايا");
  const hint = pick(
    "Drag in any direction · Pinch or scroll to zoom",
    "اسحب بأي اتجاه · قرّب بإصبعين أو بعجلة الفأرة",
  );
  return createPortal(
    <dialog
      ref={dialog}
      className="inspect"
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
          <small>{headline}</small>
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
        onLostPointerCapture={(e) => fingers.delete(e.pointerId)}
        onPointerUp={(e) => fingers.delete(e.pointerId)}
        onPointerCancel={(e) => fingers.delete(e.pointerId)}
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
            <Bottle
              inspect
              burst={0}
              angle={0}
              zoom={1}
              paused
              playhead={head}
              ready={() => loaded(true)}
              fail={close}
            />
            <Camera pose={pose} paused={paused} />
          </Canvas>
        </div>
        {!ready && (
          <span role="status">{pick("Loading…", "جارٍ التحميل…")}</span>
        )}
      </div>
      <div className="inspect-panel">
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
