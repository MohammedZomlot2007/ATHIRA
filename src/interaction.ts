import { useEffect, useState, type RefObject } from "react";
import type { Playhead } from "./motion";
import { clamp } from "./flight";

export function useTilt(
  head: Playhead,
  root: RefObject<HTMLElement | null>,
  paused: boolean,
) {
  const [status, set] = useState<"off" | "on" | "blocked" | "waiting">("off");
  const available =
    typeof DeviceOrientationEvent !== "undefined" &&
    window.isSecureContext &&
    navigator.maxTouchPoints > 0;
  async function toggle() {
    if (status === "on" || status === "waiting") {
      set("off");
      return;
    }
    if (!available || paused) return;
    try {
      const API = DeviceOrientationEvent as typeof DeviceOrientationEvent & {
        requestPermission?: () => Promise<string>;
      };
      if (
        API.requestPermission &&
        (await API.requestPermission()) !== "granted"
      ) {
        set("blocked");
        return;
      }
      set("waiting");
    } catch {
      set("blocked");
    }
  }
  const enabled = status === "on" || status === "waiting";
  useEffect(() => {
    if (paused) {
      set("off");
      return;
    }
    if (!enabled) return;
    let base: [number, number] | undefined,
      raf = 0,
      x = 0,
      y = 0,
      angle = 0;
    const timer = window.setTimeout(() => {
      if (!base) set("blocked");
    }, 4500);
    const stage = root.current!.querySelector<HTMLElement>(".stage")!;
    function apply() {
      raf = 0;
      if (
        head.paused ||
        head.moving ||
        head.movie !== undefined ||
        document.hidden
      )
        return;
      head.dx = x;
      head.dy = y;
      stage.style.setProperty("--mx", x.toFixed(3));
      stage.style.setProperty("--my", y.toFixed(3));
      head.invalidate?.();
    }
    function orientation(e: DeviceOrientationEvent) {
      if (e.gamma === null || e.beta === null || document.hidden) return;
      const rotation = ((screen.orientation?.angle || 0) * Math.PI) / 180;
      if (!base || rotation !== angle) {
        base = [e.gamma, e.beta];
        angle = rotation;
        set("on");
        clearTimeout(timer);
      }
      const a = e.gamma - base[0],
        b = e.beta - base[1];
      x = clamp((a * Math.cos(angle) + b * Math.sin(angle)) / 48, -0.5, 0.5);
      y = clamp((b * Math.cos(angle) - a * Math.sin(angle)) / 48, -0.5, 0.5);
      if (!raf) raf = requestAnimationFrame(apply);
    }
    window.addEventListener("deviceorientation", orientation, {
      passive: true,
    });
    return () => {
      window.removeEventListener("deviceorientation", orientation);
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      head.dx = head.dy = 0;
      stage.style.setProperty("--mx", "0");
      stage.style.setProperty("--my", "0");
      head.invalidate?.();
    };
  }, [enabled, paused, head, root]);
  return { status, toggle, available };
}

// The native pointer remains available for high-contrast and reduced motion.
// Only the visible control gets a transform and the hit box stays accessible.
export function magnet(root: HTMLElement) {
  if (
    !matchMedia(
      "(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference) and (forced-colors:none)",
    ).matches
  )
    return;
  let target: HTMLElement | null = null,
    raf = 0,
    x = 0,
    y = 0;
  const clear = () => {
    if (target) target.style.removeProperty("translate");
    target = null;
    cancelAnimationFrame(raf);
    raf = 0;
  };
  function draw() {
    raf = 0;
    if (!target) return;
    const r = target.getBoundingClientRect();
    target.style.translate =
      clamp((x - r.x - r.width / 2) * 0.18, -6, 6).toFixed(1) +
      "px " +
      clamp((y - r.y - r.height / 2) * 0.18, -4, 4).toFixed(1) +
      "px";
  }
  function move(e: PointerEvent) {
    const button = (e.target as HTMLElement).closest<HTMLElement>(
      ".utilities button,.explore,.scroll,.brand,.flacons button",
    );
    if (button !== target) clear();
    target = button;
    x = e.clientX;
    y = e.clientY;
    if (button && !raf) raf = requestAnimationFrame(draw);
  }
  root.addEventListener("pointermove", move, { passive: true });
  root.addEventListener("pointerleave", clear);
  return () => {
    clear();
    root.removeEventListener("pointermove", move);
    root.removeEventListener("pointerleave", clear);
  };
}
