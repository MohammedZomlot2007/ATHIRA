import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { X, ArrowUpRight } from "lucide-react";
import { editions } from "./collection";
const stills = import.meta.glob("../art/edition*.webp", {
  eager: true,
  import: "default",
  query: "?url",
}) as Record<string, string>;
export const picture = (i: number) => stills["../art/edition" + i + ".webp"];
export const compareText = (arabic: boolean) =>
  arabic ? "قارن العطور" : "Compare scents";
type Props = { arabic: boolean; open: (n: number) => void };
export function Lineup({
  arabic,
  open,
  playing,
  compare,
}: Props & { playing: boolean; compare: () => void }) {
  return (
    <div className="lineup">
      <div className="flacons">
        {editions.map((e, n) => (
          <button
            type="button"
            key={e.name}
            style={{ "--shine": e.hex, "--offset": n - 2 } as CSSProperties}
            onClick={() => open(n)}
            disabled={playing}
          >
            <img src={picture(n)} alt="" draggable={false} decoding="async" />
            <span>{arabic ? e.ar : e.name}</span>
          </button>
        ))}
      </div>
      {!playing && (
        <button type="button" className="compare-link" onClick={compare}>
          {compareText(arabic)} <ArrowUpRight size={16} />
        </button>
      )}
    </div>
  );
}
export function Compare({
  arabic,
  open,
  close,
}: Props & { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [pair, choose] = useState([0, 1]);
  useLayoutEffect(() => {
    const d = ref.current!,
      root = document.documentElement,
      old = root.style.overflow;
    root.style.overflow = "hidden";
    d.showModal();
    return () => {
      d.close();
      root.style.overflow = old;
    };
  }, []);
  const notes = arabic
    ? ["الافتتاحية", "قلب العطر", "القاعدة"]
    : ["Top note", "Heart", "Base"];
  return (
    <dialog
      className="compare"
      ref={ref}
      onCancel={close}
      aria-label={compareText(arabic)}
    >
      <div className="compare-head">
        <span>{compareText(arabic)}</span>
        <button
          autoFocus
          onClick={close}
          aria-label={arabic ? "إغلاق" : "Close"}
        >
          <X />
        </button>
      </div>
      <div className="comparison">
        {pair.map((n, j) => {
          const e = editions[n];
          return (
            <section
              key={j}
              style={{ "--shine": e.hex, "--accent": e.ink } as CSSProperties}
            >
              <button
                className="compare-img"
                onClick={() => open(n)}
                aria-label={
                  (arabic ? "استكشف " : "Explore ") + (arabic ? e.ar : e.name)
                }
              >
                <img alt="" src={picture(n)} />
              </button>
              <select
                aria-label={
                  arabic
                    ? j
                      ? "العطر الثاني"
                      : "العطر الأول"
                    : j
                      ? "Second fragrance"
                      : "First fragrance"
                }
                value={n}
                onChange={(event) => {
                  const other = pair[1 - j],
                    value = Number(event.target.value);
                  if (other === value) choose([pair[1], pair[0]]);
                  else choose(j ? [other, value] : [value, other]);
                }}
              >
                {editions.map((v, i) => (
                  <option key={i} value={i}>
                    {arabic ? v.ar : v.name}
                  </option>
                ))}
              </select>
              <dl aria-live="polite">
                {(arabic ? e.arabic : e.notes).split(" · ").map((note, i) => (
                  <div key={i}>
                    <dt>{notes[i]}</dt>
                    <dd>{note}</dd>
                  </div>
                ))}
              </dl>
            </section>
          );
        })}
      </div>
    </dialog>
  );
}
