import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import type { Playhead } from "./motion";
import { impact, focusHold } from "./flight";

// A quiet, locally synthesised air bed. No audio context before opt-in.
function ambience(head: Playhead) {
  const ctx = new AudioContext();
  const master = ctx.createGain(),
    wind = ctx.createGain(),
    air = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter();
  const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  air.buffer = noise;
  air.loop = true;
  filter.type = "lowpass";
  filter.frequency.value = 360;
  master.gain.value = 0;
  wind.gain.value = 0.06;
  air.connect(filter).connect(wind).connect(master).connect(ctx.destination);
  air.start();
  [110, 164.81, 220.4, 329.63].forEach((f, i) => {
    const osc = ctx.createOscillator(),
      gain = ctx.createGain();
    gain.gain.value = [0.033, 0.014, 0.021, 0.007][i];
    osc.frequency.value = f;
    osc.connect(gain).connect(master);
    osc.start();
  });
  let previous = head.view / 7;
  head.sound = (t) => {
    const now = ctx.currentTime;
    const level = focusHold(t)
      ? 0
      : Math.min(0.54, Math.abs(t - previous) * 30);
    filter.frequency.setTargetAtTime(310 + level * 1200, now, 0.06);
    wind.gain.cancelScheduledValues(now);
    wind.gain.setTargetAtTime(0.06 + level, now, 0.07);
    wind.gain.setTargetAtTime(0.052, now + 0.125, 0.24);
    if (t >= impact && previous < impact) {
      const bass = ctx.createOscillator(),
        volume = ctx.createGain();
      bass.frequency.setValueAtTime(138, now);
      bass.frequency.exponentialRampToValueAtTime(48, now + 0.48);
      volume.gain.value = 0.0001;
      volume.gain.exponentialRampToValueAtTime(0.1, now + 0.026);
      volume.gain.exponentialRampToValueAtTime(0.0001, now + 1.22);
      bass.connect(volume).connect(master);
      bass.start();
      bass.stop(now + 1.3);
    }
    previous = t;
  };
  const visibility = () =>
    document.hidden ? void ctx.suspend() : void ctx.resume();
  document.addEventListener("visibilitychange", visibility);
  master.gain.setTargetAtTime(0.54, ctx.currentTime, 0.3);
  visibility();
  return () => {
    delete head.sound;
    document.removeEventListener("visibilitychange", visibility);
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.025);
    window.setTimeout(() => void ctx.close(), 145);
  };
}
export function Sound({
  arabic,
  playhead,
}: {
  arabic: boolean;
  playhead: Playhead;
}) {
  const [on, set] = useState(false),
    finish = useRef<(() => void) | null>(null);
  useEffect(() => () => finish.current?.(), []);
  const label = arabic
    ? on
      ? "إيقاف الصوت"
      : "تشغيل الصوت"
    : on
      ? "Mute sound"
      : "Enable sound";
  if (typeof AudioContext === "undefined") return null;
  return (
    <button
      className="audio"
      title={label}
      aria-label={label}
      aria-pressed={on}
      onClick={() => {
        if (on) {
          finish.current?.();
          finish.current = null;
        } else {
          finish.current = ambience(playhead);
        }
        set(!on);
      }}
    >
      {on ? <Volume2 size={17} /> : <VolumeX size={17} />}
    </button>
  );
}
