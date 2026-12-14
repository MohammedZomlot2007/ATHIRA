import { phaseOf } from "./flight";
import { memo, useLayoutEffect, useRef, type CSSProperties } from "react";
import type { Playhead } from "./motion";
import "./atmosphere.css";

const scenes = ["bergamot", "jasmine", "amber"] as const;
const locations = [
  [86, 32],
  [47, 53],
  [96, 67],
  [59, 84],
  [42, 15],
  [74, 74],
  [55, 30],
  [91, 89],
  [33, 72],
  [14, 81],
  [84, 51],
  [67, 19],
];
const smooth = (v: number) => {
  const u = Math.max(0, Math.min(1, (v - 0.12) / 0.76));
  return u * u * (3 - 2 * u);
};

// Blend the new photograph over one opaque frame. Removing the outgoing
// photograph only after coverage is complete prevents a dark flash between notes.
export const Atmosphere = memo(function Atmosphere({
  head,
  asset,
}: {
  head: Playhead;
  asset: (file: string) => string;
}) {
  const host = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = host.current!;
    const layers = Array.from(el.querySelectorAll<HTMLElement>(".note-scene"));
    const images = layers.map((layer) =>
      layer.querySelector<HTMLElement>(".scenery")!,
    );
    const silk = el.parentElement!.querySelector<HTMLElement>(".silk")!;
    const mix = (position: number) => {
      const fade = smooth(position - Math.floor(position));
      let visible = false;
      layers.forEach((layer, k) => {
        const n = k + 1;
        const amount =
          position < n - 1 || position >= n + 1
            ? 0
            : position < n
              ? fade
              : k === 2
                ? 1 - fade
                : fade >= 1
                  ? 0
                  : 1;
        const value = amount.toFixed(3);
        if (layer.style.opacity !== String(Number(value))) {
          layer.style.opacity = value;
        }
        layer.toggleAttribute("data-visible", amount > 0);
        if (amount > 0) {
          // The landscape rises past the tracking camera, behind the dust.
          const offset = position - n;
          images[k].style.translate =
            String(1.7 * Math.sin(position * 2.12)) +
            "% " +
            -offset * 5.4 +
            "%";
        }
        if (amount === 1) visible = true;
      });
      silk.toggleAttribute("data-covered", visible);
    };
    head.mix = mix;
    mix(phaseOf(head.view));
    return () => {
      delete head.mix;
      silk.removeAttribute("data-covered");
    };
  }, [head]);
  return (
    <div className="notes-world" ref={host}>
      {scenes.map((name, k) => (
        <div className={"note-scene " + name} key={name}>
          <img
            className="scenery"
            src={asset(name + ".webp")}
            decoding="async"
            fetchPriority="low"
            alt=""
            draggable={false}
          />
          <div className="aura" />
          {locations.slice(0, k === 1 ? 8 : 12).map(([x, y], j) => (
            <span
              key={j}
              style={
                {
                  left: x + "%",
                  top: y + "%",
                  "--size": 0.5 + ((j * 7) % 10) / 10,
                  "--wind": (j % 2 === 0 ? -1 : 1) * (25 + 7 * j) + "px",
                  animationDuration:
                    (k === 1
                      ? 9 + j * 0.8
                      : k === 0
                        ? 5 + j * 0.38
                        : 4 + j * 0.37) + "s",
                  animationDelay: -(0.72 + j * 1.83) + "s",
                } as CSSProperties
              }
            />
          ))}
        </div>
      ))}
    </div>
  );
});
