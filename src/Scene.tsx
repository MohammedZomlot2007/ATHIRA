import { atelier } from "./cuts";
import { Atomizer } from "./Atomizer";
import { memo, Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as T from "three";
import glb from "../art/flacon.glb?url";
import atlas from "../art/lightcards.webp";
import light from "../art/studio.bin?url";
import glass from "./glass.glsl?raw";
import {
  sample,
  altitude,
  impact,
  focusHold,
  worldTime,
  smooth,
} from "./flight";
import { editions, journey } from "./collection";
import { Garden } from "./Garden";
import type { Playhead } from "./motion";
import { softwareGL } from "./quality";

const vertex = `
#ifdef CRYSTAL
attribute vec3 reservoir;
#endif
varying vec3 eye, P,N; varying vec2 screenUV;
void main(){
 P=position;N=normal;
 #ifdef CRYSTAL
 P=reservoir;
 #endif
 eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); screenUV=.5+.5*gl_Position.xy/max(.0001,gl_Position.w);
}`;
const finish = `
varying vec3 eye,P,N;
uniform float tone,shine,printing,world; uniform vec3 metal,lacquer;
uniform sampler2D studio;
void main(){
 vec3 n=normalize(N);vec3 v=normalize(P-eye);vec3 r=reflect(v,n);
 float x=sin(atan(r.x,r.z)+shine*4.);
 vec2 uv=vec2(atan(r.z,r.x)*.15915494+.5+shine,asin(clamp(r.y,-1.,1.))*.31831+.5);
 float env=clamp((exp2(texture2D(studio,uv).g*15.)-1.)/16.,0.,2.);
 float a=atan(P.x,P.z)-atan(eye.x,eye.z);
 float k=sin(a);
 float key=exp(-pow(abs(k+.55)*4.2,2.))+.35*exp(-pow(abs(k-.75)*7.,2.));
 float card=exp(-pow(abs(k-.46)*14.,2.))+.8*exp(-pow(abs(k+.86)*12.,2.));
 float twinkle=pow(max(0.,sin(x*9.+P.y*19.+P.x*6.)),9.);
 vec3 c;
 if(tone<.5) {
  float line=.42+.36*key+.15*sin(13.*k)+.15*env+card*.43;
  c=metal*line+.34*card+.15*key;
 }else if(tone<1.5) {

  float foil=sin(P.x*5.+P.y*2.+r.x*6.+shine*12.);
  float polish=pow(max(0.,foil),10.);
  c=metal+.105*foil+.19*polish+.095*twinkle-.1*abs(n.x);
  if(P.y>2.09) c+=vec3(1.,.76,.3)*(.08+.29*cos(8.*a+2.)+.16*key);
  c+=.036*sin(380.*P.y+4.*P.x);

 }else{
  float ridge=.44+.42*sin(96.*atan(P.x,P.z));
  float ramp=.026+(.048+.23*key+.08*card+.045*env)*ridge+.053*abs(n.y)+.018*twinkle+card*.035;
  
  float rad=length(P.xz);
  float brush=.012*sin(421.*rad)*smoothstep(.2,.58,rad);
  if(n.y>.92 && P.y>2.08) ramp=.040+.064*key+.092*card+.018*env+brush;
  float etching=1.-smoothstep(.012,.03,abs(fract((P.y-1.345)*1.615)-.49));
  float bars=step(.92,cos(atan(P.x,P.z)*24.));
  float inlay=step(1.37,P.y)*step(P.y,1.974)*(1.-step(1.1,abs(P.y-1.65)));
  c=lacquer*ramp+card*.025;
  if(world>.5&&world<1.5) c+=metal*(.47+.3*key)*inlay*(1.-smoothstep(.008,.019,abs(P.y-1.54-.056*sin(6.*a))));
  if(world>1.5&&world<2.5)c+=metal*inlay*etching*(.42+.38*key);
  if(world>2.5&&world<3.5)c+=inlay*metal*.31*bars;
  if(world>3.5)c+=metal*inlay*(1.-smoothstep(.045,.055,abs(P.y-1.69)))*(.43+.37*key);

 }
 gl_FragColor=vec4(c,(tone>.5&&tone<1.5)?printing:1.);
}`;
export type BottleProps = {
  playhead: Playhead;
  inspect?: boolean;
  paused: boolean;
  ready: () => void;
};
const resolution = 4 / 3;
export function Bottle({
  playhead: head,
  inspect = false,
  paused,
  ready,
}: BottleProps) {
  const file = useLoader(GLTFLoader, glb);
  const gallery = useLoader(T.TextureLoader, atlas);
  const binary = useLoader(T.FileLoader, light, (loader) =>
    loader.setResponseType("arraybuffer"),
  ) as ArrayBuffer;
  const rig = useRef<T.Group>(null);
  const mounted = useRef(false);
  const data = useMemo(() => {
    const tex = new T.DataTexture(
      new Uint8Array(binary),
      512,
      256,
      T.RGBAFormat,
      T.UnsignedByteType,
    );
    tex.magFilter = tex.minFilter = T.LinearFilter;
    tex.wrapS = T.RepeatWrapping;
    tex.needsUpdate = true;
    const uniforms = {
      printing: { value: 1 },
      dew: { value: 0 },
      lean: { value: new T.Vector2() },
      studio: { value: tex },
      gallery: { value: gallery },
      clockTime: { value: 0 },
      swell: { value: 0 },
      shine: { value: 0 },
      tincture: { value: new T.Vector3(1, 0.46, 0.07) },
      extinction: { value: new T.Vector3(0.12, 0.69, 2.2) },
      world: { value: 0 },
      metal: { value: new T.Vector3() },
      lacquer: { value: new T.Vector3() },
    };
    const make = (tone: number) =>
      new T.ShaderMaterial({
        vertexShader: vertex,
        defines: tone < 0 ? { CRYSTAL: 1 } : {},
        fragmentShader: tone < 0 ? glass : finish,
        uniforms: { ...uniforms, tone: { value: tone } },
        transparent: tone < 0 || tone === 1,
        depthWrite: true,
        side: tone === 1 ? T.DoubleSide : T.FrontSide,
      });
    const parts = [make(-1), make(0), make(1), make(2)];
    const model = file.scene.clone(true);
    model.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      if (/Nectar|Notes/.test(o.name)) {
        o.visible = false;
        return;
      }
      const slot =
        o.name === "Crystal"
          ? 0
          : /Belt|Neck|Rim|Seal|Fine/.test(o.name)
            ? 1
            : /Monogram|Signature|Edition|Notes|Origin|Makers|Fillet|Wind/.test(
                  o.name,
                )
              ? 2
              : 3;
      o.material = parts[slot];
      if (slot === 2) o.renderOrder = 2;
    });
    // Fine foil is printed on the two exterior faces. Depth testing
    // keeps the reverse inscription out of the front lettering.
    function engrave(back: boolean) {
      const canvas = document.createElement("canvas");
      canvas.width = 1024;
      canvas.height = 128;
      const ctx = canvas.getContext("2d")!;
      const map = new T.CanvasTexture(canvas);
      map.anisotropy = 4;
      const mesh = new T.Mesh(
        new T.PlaneGeometry(back ? 2.12 : 1.56, back ? 0.265 : 0.195),
        new T.MeshBasicMaterial({
          map,
          transparent: true,
          depthWrite: false,
          toneMapped: false,
        }),
      );
      mesh.position.set(0, back ? -0.858 : -1.125, back ? -0.727 : 0.727);
      mesh.rotation.y = back ? Math.PI : 0;
      mesh.name = "Inscription";
      mesh.renderOrder = 3;
      model.add(mesh);
      return {
        fade(amount: number) {
          mesh.material.opacity = amount;
        },
        dispose() {
          map.dispose();
          mesh.geometry.dispose();
          mesh.material.dispose();
        },
        write(index: number) {
          const e = editions[index];
          ctx.clearRect(0, 0, 1024, 128);
          ctx.fillStyle = e.ink;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.font = back ? "500 49px Inter,Arial" : "500 78px Inter,Arial";
          ctx.letterSpacing = back ? "4px" : "26px";
          ctx.fillText(
            (back ? e.notes : e.name).toUpperCase(),
            back ? 512 : 525,
            67,
            1016,
          );
          map.needsUpdate = true;
        },
      };
    }
    const letters = [engrave(false), engrave(true)];
    return {
      letters,
      cuts: atelier(model),
      elapsed: 0,
      batch: -1,
      model,
      uniforms,
      tex,
      parts,
      track: new Float64Array(7),
      pointer: new T.Vector2(),
    };
  }, [file, binary, gallery]);
  const timer = useRef(0);
  useEffect(
    () => () => {
      data.letters.forEach((l) => l.dispose());
      data.parts.forEach((p) => p.dispose());
      data.cuts.dispose();
      data.tex.dispose();
      clearTimeout(timer.current);
      delete head.invalidate;
    },
    [head, data],
  );
  useFrame(({ camera, invalidate, clock }, dt) => {
    clearTimeout(timer.current);
    head.invalidate = invalidate;
    const t = head.view,
      w = worldTime(t),
      u = data.uniforms,
      sky = inspect ? 0 : altitude(t);
    const [yaw, pitch, range, x, y, bank, lens] = sample(
      t,
      data.track,
      head.portrait,
    );
    const printAlpha = inspect
      ? 1
      : 1 - smooth(t, 0.102, 0.127) * (1 - smooth(range, 4.7, 9.75));
    u.printing.value = printAlpha;
    data.parts[2].visible = printAlpha > 0.001;
    data.letters.forEach((letter) => letter.fade(printAlpha));
    const still = inspect || paused || head.paused || focusHold(t);
    const live = !still && !head.moving && head.visible && !document.hidden;
    const sway = live ? 1 - smooth(t, 0.83, 0.93) : 0;
    const seconds = clock.elapsedTime;
    const alpha = 1 - Math.exp(-Math.min(0.05, dt) * 7);
    data.pointer.x += ((live ? head.dx || 0 : 0) - data.pointer.x) * alpha;
    data.pointer.y += ((live ? head.dy || 0 : 0) - data.pointer.y) * alpha;
    if (!inspect) {
      const bearing =
        yaw + data.pointer.x * 0.211 + sway * 0.016 * Math.sin(seconds * 0.97);
      const tilt = pitch + data.pointer.y * 0.115;
      const d = range * Math.cos(tilt);
      const shake =
        t > impact
          ? Math.sin((t - impact) * 440) * Math.exp(-114 * (t - impact)) * 0.032
          : 0;
      camera.position.set(
        x + d * Math.sin(bearing),
        sky + y + range * Math.sin(tilt) + shake,
        d * Math.cos(bearing),
      );
      camera.lookAt(x, sky + y, 0);
      camera.rotateZ(bank + shake * 0.29);
      const cam = camera as T.PerspectiveCamera;
      const vfov =
        (2 * Math.atan(Math.tan((lens * Math.PI) / 360) * resolution) * 180) /
        Math.PI;
      if (cam.fov !== vfov) {
        cam.fov = vfov;
        cam.updateProjectionMatrix();
      }
    }
    rig.current!.position.y = sky + sway * Math.sin(seconds * 1.24) * 0.028;
    u.clockTime.value = w;
    u.shine.value =
      0.09 * data.pointer.x +
      0.036 * data.pointer.y +
      0.047 * Math.sin(w * 15) +
      0.009 * sway * Math.sin(seconds);
    u.swell.value =
      0.145 *
        (Math.sin(w * 38) + 0.3 * Math.sin(w * 62)) *
        smooth(t, 0.24, 0.332) *
        (1 - smooth(t, 0.841, 0.936)) +
      (t >= impact
        ? 0.154 * Math.sin(287 * (t - impact)) * Math.exp(-53 * (t - impact))
        : 0);
    const world = head.edition ?? journey(t),
      index = Math.round(world);
    if (index !== data.batch) {
      data.batch = index;
      data.cuts.apply(index);
      data.letters.forEach((l) => l.write(index));
    }
    u.world.value = world;
    // Inverse tilt keeps the free surface level in world space. A damped
    // wake and the rebound add a small departure from the equilibrium plane.
    const inFlight = smooth(t, 0.101, 0.126) * (1 - smooth(t, 0.233, 0.265));
    const roll = inspect
      ? (head.slosh || 0) * 0.27
      : inFlight * 0.23 * Math.sin((t - 0.099) * 35) - data.pointer.x * 0.091;
    const tilt = inspect
      ? 0
      : inFlight * 0.164 * Math.cos((t - 0.117) * 33) + data.pointer.y * 0.086;
    rig.current!.rotation.set(tilt, 0, roll);
    u.lean.value.set(-Math.tan(roll) + (head.slosh || 0), Math.tan(tilt));
    if (!head.still && !head.baking && !head.paused && (live || inspect))
      data.elapsed += Math.min(dt, 0.09);
    u.dew.value = w * 3.7 + 0.055 * data.elapsed;
    const a = editions[Math.floor(world)],
      b = editions[Math.ceil(world)],
      k = world % 1;
    const mix = (v: T.Vector3, p: number[], q: number[]) =>
      v.set(
        p[0] + (q[0] - p[0]) * k,
        p[1] + (q[1] - p[1]) * k,
        p[2] + (q[2] - p[2]) * k,
      );
    mix(u.tincture.value, a.dye, b.dye);
    mix(u.extinction.value, a.loss, b.loss);
    mix(u.metal.value, a.metal, b.metal);
    mix(u.lacquer.value, a.cap, b.cap);
    if (!mounted.current) {
      mounted.current = true;
      requestAnimationFrame(ready);
    }
    if (
      (live && t < 0.93) ||
      (inspect && !head.still && (index === 1 || index === 3))
    )
      timer.current = window.setTimeout(invalidate, inspect ? 64 : 24);
  }, -2);
  return (
    <>
      <group ref={rig}>
        <primitive object={data.model} dispose={null} />
        {inspect && <Atomizer head={head} model={data.model} />}
      </group>
      {!inspect && <Garden head={head} />}
    </>
  );
}
// Sample only consecutive renders during scroll. Idle demand frames and
// a hidden tab are not evidence of a slow device.
function FrameBudget({
  head,
  compact,
}: {
  head: Playhead;
  compact: () => void;
}) {
  const health = useRef({ moving: false, score: 0, step: 0 });
  useFrame(({ gl, setDpr }, dt) => {
    const state = health.current;
    const moving =
      !!head.visible && head.moving && !head.paused && !document.hidden;
    if (moving && state.moving && dt > 0 && dt < 0.55 && state.step < 2) {
      state.score = Math.max(
        0,
        state.score + (dt > (state.step === 0 ? 0.028 : 0.048) ? 1 : -0.55),
      );
      if (state.score >= (state.step === 0 ? 9 : 15)) {
        state.score = 0;
        if (state.step === 0 && gl.getPixelRatio() > 0.72) {
          state.step = 1;
          head.quality = 1;
          setDpr(Math.max(0.67, gl.getPixelRatio() * 0.68));
        } else {
          state.step = 2;
          requestAnimationFrame(compact);
        }
      }
    }
    state.moving = moving;
  });
  return null;
}
export default memo(function StoryScene({
  head,
  ready,
  compact,
  fail,
}: {
  head: Playhead;
  ready: () => void;
  compact: () => void;
  fail: () => void;
}) {
  return (
    <Canvas
      frameloop="demand"
      camera={{ fov: 28, position: [0, 0, 15], near: 0.18, far: 95 }}
      dpr={Math.min(
        devicePixelRatio,
        matchMedia("(pointer:coarse)").matches ? 1.1 : 1.4,
        1650 / Math.max(650, innerHeight * 1.34),
      )}
      onCreated={({ gl, setDpr }) => {
        const context = gl.getContext() as WebGL2RenderingContext;
        if (softwareGL(context))
          setDpr(Math.min(1, 820 / Math.max(320, gl.domElement.clientWidth)));
        gl.domElement.addEventListener("webglcontextlost", fail, {
          once: true,
        });
        gl.debug.onShaderError = fail;
      }}
    >
      <Suspense>
        <FrameBudget head={head} compact={compact} />
        <Bottle playhead={head} paused={false} ready={ready} />
      </Suspense>
    </Canvas>
  );
});
