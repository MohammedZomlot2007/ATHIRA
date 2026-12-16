import { useEffect, useRef } from "react";
import { CirclePlay, Pause, Play, X } from "lucide-react";
import { gsap } from "gsap";
import type { Playhead } from "./motion";

// Seconds of screen time per shot. Never intercept a wheel or touch gesture.
const story = [
  [0, 1.5],
  [0.039, 1.94],
  [0.046, 0.67],
  [0.084, 1.86],
  [0.099, 1.25],
  [0.143, 1.69],
  [0.174, 1.28],
  [0.214, 1.45],
  [0.258, 2],
  [0.284, 2.02],
  [0.389, 5.92],
  [0.422, 1.58],
  [0.476, 2.11],
  [0.513, 2.75],
  [0.585, 3.11],
  [0.655, 2.72],
  [0.688, 2.45],
  [0.75, 2.46],
  [0.81, 2.18],
  [0.849, 2.36],
  [0.91, 2.6],
  [0.947, 1.18],
  [1, 2.9],
  [1, 3],
];
export function Cinema({
  head,
  arabic,
  playing,
  setPlaying,
  holding,
  hold,
}: {
  head: Playhead;
  arabic: boolean;
  playing: boolean;
  setPlaying: (v: boolean) => void;
  holding: boolean;
  hold: (v: boolean) => void;
}) {
  const film = useRef<gsap.core.Timeline | null>(null);
  const launch = useRef<HTMLButtonElement>(null),
    toggleButton = useRef<HTMLButtonElement>(null),
    gauge = useRef<HTMLDivElement>(null);
  const own = useRef(false);
  const words = arabic
    ? ["شاهد الفيلم", "إيقاف مؤقت", "متابعة", "الخروج من العرض"]
    : ["Play film", "Pause film", "Resume film", "Exit film"];
  function toggle() {
    const tl = film.current;
    if (tl) {
      const next = !tl.paused();
      tl.paused(next);
      hold(next);
    }
  }
  function start() {
    head.movie = 0;
    head.dx = head.dy = 0;
    setPlaying(true);
    hold(false);
    if (document.fullscreenEnabled && !document.fullscreenElement) {
      own.current = true;
      void document.documentElement.requestFullscreen().catch(() => {
        own.current = false;
      });
    }
  }
  useEffect(() => {
    if (!playing) return;
    const end = () => setPlaying(false);
    const clock = { time: 0 };
    const tl = gsap.timeline({
      paused: true,
      onUpdate: () => {
        head.movie = clock.time;
        head.seek?.(clock.time);
        if (gauge.current)
          gauge.current.style.transform = "scaleX(" + tl.progress() + ")";
      },
      onComplete: end,
    });
    film.current = tl;
    for (const [time, duration] of story)
      tl.to(clock, { time, duration, ease: "none" });
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") end();
      if (
        e.key === " " &&
        !e.repeat &&
        !(e.target instanceof HTMLButtonElement)
      ) {
        e.preventDefault();
        toggle();
      }
      if (
        ["ArrowDown", "ArrowUp", "Home", "End", "PageUp", "PageDown"].includes(
          e.key,
        )
      )
        end();
    };
    const stopHidden = () => {
      if (document.hidden) {
        tl.pause();
        hold(true);
      }
    };
    const full = () => {
      if (own.current && !document.fullscreenElement) end();
    };
    document.addEventListener("fullscreenchange", full);
    document.addEventListener("visibilitychange", stopHidden);
    window.addEventListener("wheel", end, { passive: true });
    window.addEventListener("touchmove", end, { passive: true });
    window.addEventListener("keydown", key);
    toggleButton.current?.focus({ preventScroll: true });
    head.seek?.(0);
    tl.play();
    return () => {
      tl.kill();
      film.current = null;
      window.removeEventListener("keydown", key);
      window.removeEventListener("wheel", end);
      window.removeEventListener("touchmove", end);
      document.removeEventListener("fullscreenchange", full);
      document.removeEventListener("visibilitychange", stopHidden);
      const last = clock.time;
      delete head.movie;
      const align = () => head.resume?.(last);
      if (own.current && document.fullscreenElement)
        void document.exitFullscreen().then(align, align);
      own.current = false;
      align();
      requestAnimationFrame(() =>
        launch.current?.focus({ preventScroll: true }),
      );
    };
  }, [playing, head, setPlaying]);
  if (!playing)
    return (
      <button
        className="cinema"
        onClick={start}
        aria-label={words[0]}
        title={words[0]}
        ref={launch}
      >
        <CirclePlay size={19} strokeWidth={1.35} />
        <span>{words[0]}</span>
      </button>
    );
  return (
    <div className="cinema-controls">
      <button
        className="film-pause"
        ref={toggleButton}
        aria-label={words[holding ? 2 : 1]}
        title={words[holding ? 2 : 1]}
        onClick={toggle}
      >
        {holding ? <Play size={18} /> : <Pause size={18} />}
      </button>
      <button
        className="film-exit"
        aria-label={words[3]}
        title={words[3]}
        onClick={() => setPlaying(false)}
      >
        <X size={22} />
      </button>
      <div className="film-meter" ref={gauge} />
    </div>
  );
}
