import { editionAt } from "./collection";
import { useEffect, useRef, useState } from "react";

import type { Playhead } from "./motion";
import { impact, splash, focusHold, sample } from "./flight";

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
  const surround = ctx.createStereoPanner(),
    pose = new Float64Array(7);
  air
    .connect(filter)
    .connect(wind)
    .connect(surround)
    .connect(master)
    .connect(ctx.destination);
  air.start();
  const harmonies = [
    [110, 164.81, 220.4, 329.63],
    [98, 146.83, 220, 293.66],
    [130.81, 164.81, 196, 329.63],
    [87.31, 130.81, 174.61, 261.63],
    [73.42, 110, 146.83, 220],
  ];
  let key = editionAt(head.view);
  // Five independently modulated bands. A slow envelope swells like surf
  // in Ocean, while the other beds suggest wind, petals, leaves or low air.
  const beds = [
    [530, 0.67, 0.081, 0.12],
    [760, 0.38, 0.19, 0.163],
    [1970, 0.86, 0.023, 0.26],
    [3420, 1.36, 0.043, 0.39],
    [162, 1.19, 0.093, 0.065],
  ].map(([frequency, resonance, level, speed], i) => {
    const channel = ctx.createBiquadFilter(),
      pulse = ctx.createOscillator(),
      depth = ctx.createGain(),
      breath = ctx.createGain(),
      leveler = ctx.createGain(),
      space = ctx.createStereoPanner();
    channel.type = "bandpass";
    channel.frequency.value = frequency;
    channel.Q.value = resonance;
    pulse.frequency.value = speed;
    depth.gain.value = 0.41;
    breath.gain.value = 0.57;
    leveler.gain.value = i === key ? level : 0;
    air
      .connect(channel)
      .connect(breath)
      .connect(leveler)
      .connect(space)
      .connect(master);
    pulse.connect(depth).connect(breath.gain);
    pulse.start();
    return { leveler, space, level };
  });
  const voicesPan = ctx.createStereoPanner();
  voicesPan.connect(master);
  const voices = harmonies[key].map((f, i) => {
    const osc = ctx.createOscillator(),
      gain = ctx.createGain();
    gain.gain.value = [0.033, 0.014, 0.021, 0.007][i];
    osc.frequency.value = f;
    osc.connect(gain).connect(voicesPan);
    osc.start();
    return osc;
  });
  // Soft partials of the metal cap at the seal, freeze and blossom.
  const chime = (hz: number, pan: number, volume: number) => {
    const source = ctx.createOscillator(),
      envelope = ctx.createGain(),
      space = ctx.createStereoPanner();
    const start = ctx.currentTime;
    source.type = "sine";
    source.frequency.setValueAtTime(hz, start);
    space.pan.setValueAtTime(pan, start);
    space.pan.linearRampToValueAtTime(-pan * 0.65, start + 2);
    envelope.gain.value = 0.00001;
    envelope.gain.exponentialRampToValueAtTime(volume, start + 0.038);
    envelope.gain.exponentialRampToValueAtTime(0.00001, start + 2.9);
    source.connect(envelope).connect(space).connect(master);
    source.start(start);
    source.stop(start + 3);
  };
  let previous = head.view;
  head.sound = (t) => {
    const now = ctx.currentTime;
    const yaw = sample(t, pose, head.portrait)[0];
    voicesPan.pan.setTargetAtTime(-0.28 * Math.sin(yaw), now, 0.14);
    const next = editionAt(t);
    if (key !== next) {
      key = next;
      beds.forEach((bed, i) =>
        bed.leveler.gain.setTargetAtTime(i === key ? bed.level : 0, now, 0.41),
      );
      voices.forEach((osc, i) =>
        osc.frequency.setTargetAtTime(harmonies[key][i], now, 0.19),
      );
      chime(harmonies[key][3] * 2, 0.48 * Math.cos(key * 3), 0.028);
    }
    if (t > 0.084 && previous <= 0.084) {
      chime(880, -0.41, 0.041);
      chime(1318.5, 0.42, 0.025);
    }
    if (t > 0.287 && previous <= 0.287) chime(493.88, 0.66, 0.027);
    if (t > 0.654 && previous <= 0.654) chime(659.25, -0.69, 0.034);
    beds[key].space.pan.setTargetAtTime(
      0.61 * Math.sin(yaw + key * 0.72),
      now,
      0.14,
    );
    const submerged = t > splash && t < 0.411;
    filter.Q.setTargetAtTime(submerged ? 2 : 0.4, now, 0.08);
    surround.pan.setTargetAtTime(Math.sin(yaw) * 0.74, now, 0.08);
    if (t > splash && previous <= splash) {
      const mist = ctx.createBufferSource(),
        g = ctx.createGain(),
        f = ctx.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.setValueAtTime(2100, now);
      f.frequency.exponentialRampToValueAtTime(240, now + 0.69);
      mist.buffer = noise;
      mist.connect(f).connect(g).connect(surround);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.18, now + 0.034);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
      mist.start();
      mist.stop(now + 0.87);
    }
    const level = focusHold(t)
      ? 0
      : Math.min(0.54, Math.abs(t - previous) * 30);
    filter.frequency.setTargetAtTime(
      (submerged ? 135 : 310) + level * (submerged ? 340 : 1200),
      now,
      0.06,
    );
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
  head.chink = (opening) => {
    const hz = opening ? 1670 : 1145;
    chime(hz, opening ? 0.3 : -0.1, 0.032);
    chime(hz * 1.413, -0.23, 0.015);
  };
  head.ripple = (x) => chime(370 + 210 * x, 1.4 * x - 0.7, 0.019);
  head.puff = () => {
    const spray = ctx.createBufferSource(),
      g = ctx.createGain(),
      f = ctx.createBiquadFilter(),
      now = ctx.currentTime;
    spray.buffer = noise;
    f.type = "highpass";
    f.frequency.value = 3300;
    g.gain.value = 0.12;
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    const direction = ctx.createStereoPanner();
    direction.pan.value = 0.06;
    direction.pan.linearRampToValueAtTime(0.72, now + 0.46);
    spray.connect(f).connect(g).connect(direction).connect(master);
    spray.start();
    spray.stop(now + 0.49);
  };
  const visibility = () =>
    document.hidden || head.quiet ? void ctx.suspend() : void ctx.resume();
  head.monitor = visibility;
  document.addEventListener("visibilitychange", visibility);
  master.gain.setTargetAtTime(0.54, ctx.currentTime, 0.3);
  visibility();
  return () => {
    delete head.sound;
    delete head.puff;
    delete head.chink;
    delete head.ripple;
    delete head.monitor;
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
      <span className="soundbars" aria-hidden>
        {[3, 8, 13, 19, 10, 15, 7, 3].map((h, i) => (
          <i key={i} style={{ height: h, animationDelay: -0.117 * i + "s" }} />
        ))}
      </span>
    </button>
  );
}
