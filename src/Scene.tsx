import { Insignia } from "./Insignia";
import {
  altitude,
  sampleFlight,
  distance,
  stageFov,
  focusHold,
  phaseOf,
  smooth,
  impact,
  sceneTime,
} from "./flight";
import { Depth } from "./Depth";
import { softwareGL } from "./quality";
import { Accents, Mist } from "./Accents";
import { Canvas, useFrame } from "@react-three/fiber";
import type { Playhead } from "./motion";
import { memo, useEffect, useMemo, useRef } from "react";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import glass from "./glass.glsl?raw";
const vertex = `varying vec3 pos,nrm,eye;
void main(){pos=position;nrm=normal;eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const metal = `varying vec3 pos,nrm,eye;uniform float finish;
void main(){
 float a=atan(pos.x,pos.z),x=sin(a-atan(eye.x,eye.z));
 float band=exp(-pow(abs(x+.48)*4.,2.))+.65*exp(-pow(abs(x-.83)*9.,2.));
 float ridge=finish==1.? .44+.40*sin(a*112.)*(1.-smoothstep(.018,.065,fwidth(a)))+.10*sin(a*224.):.6;
 band+=.6*exp(-pow(abs(x+.78)*20.,2.));
 vec3 c=finish==2.?vec3(1.,.79,.46)*(.57+band+.21*sin(x*15.)):
 vec3(.033+ridge*.058+band*(.07+.27*ridge))*vec3(1.,.97,.918);
 if(abs(nrm.y)>.5)c=finish==2.?vec3(.94,.78,.52):vec3(.22+.12*pos.x);
 gl_FragColor=vec4(c,1.);}`;
function label() {
  const c = document.createElement("canvas");
  c.width = 1092;
  c.height = 912;
  const g = c.getContext("2d")!;
  g.fillStyle = "#f4ebd8";
  g.fillRect(0, 0, 1092, 912);
  g.strokeStyle = "#aa8849";
  // Slightly fibrous cotton stock, printed with a fine double foil rule.
  let seed = 81;
  for (let i = 0; i < 82000; i++) {
    seed = (seed * 16807) % 2147483647;
    const x = seed % 1092;
    seed = (seed * 16807) % 2147483647;
    g.fillStyle = i % 2 ? "rgba(97,62,39,.065)" : "rgba(255,255,255,.42)";
    g.fillRect(x, seed % 912, 1.8, 1.3);
  }
  g.lineWidth = 5;
  g.strokeRect(29, 29, 1034, 854);
  g.lineWidth = 2;
  g.strokeRect(41, 41, 1010, 830);
  g.translate(546, 217);
  g.scale(2.3, 2.3);
  g.fillStyle = "#997236";
  g.fill(new Path2D("M0-32 Q2-3 24 0 Q2 3 0 32 Q-2 3-24 0 Q-2-3 0-32"));
  g.lineWidth = 1.5;
  g.stroke(new Path2D("M-17-17Q0-5 17-17Q5 0 17 17Q0 5-17 17Q-5 0-17-17"));
  g.resetTransform();
  g.textAlign = "center";
  g.direction = "ltr";
  g.fillStyle = "#201c17";
  g.font = '198px "Cormorant Garamond"';
  g.letterSpacing = "12px";
  g.fillText("ATHIRA", 552, 510);
  g.font = "43px Inter";
  g.letterSpacing = "10px";
  g.fillText("EAU DE PARFUM", 551, 638);
  g.fillStyle = "#997236";
  g.fillRect(487, 750, 118, 4);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
export type Props = {
  inspect?: boolean;
  burst: number;
  paused: boolean;
  playhead: Playhead;
  angle: number;
  zoom: number;
  ready: () => void;
  fail: () => void;
};
let lite =
  matchMedia("(pointer:coarse)").matches || navigator.hardwareConcurrency <= 4;
export function Bottle({
  angle,
  zoom,
  ready,
  playhead,
  burst,
  paused,
  inspect = false,
}: Props) {
  const texture = useMemo(label, []);
  const frame = useMemo(() => new Float64Array(8), []);

  const body = useMemo(
    () => new RoundedBoxGeometry(2.74, 2.94, 1.22, lite ? 4 : 8, 0.155),
    [],
  );
  const first = useRef(true);
  const nextFrame = useRef(0);
  const rig = useRef<T.Group>(null),
    container = useRef<T.Group>(null);
  const spray = useRef<T.ShaderMaterial>(null);
  const motion = useRef({
    last: 0,
    burst: 0,
    t: 1,
    started: -1,
    intro: true,
    pointerX: 0,
    pointerY: 0,
  });
  const sprayer = useMemo(
    () =>
      new T.MeshStandardMaterial({
        color: "#d69e51",
        metalness: 0.52,
        roughness: 0.22,
      }),
    [],
  );
  const collar = useRef<T.Group>(null);
  const uniforms = useMemo(
    () => ({
      angle: { value: 0 },
      wave: { value: 0 },
      mirror: { value: 0 },
      vertical: { value: new T.Vector3(0, 1, 0) },
      tint: { value: new T.Vector3(1, 0.868, 0.655) },
      lite: { value: lite },
      travelling: { value: false },
    }),
    [],
  );
  const bottleShader = useRef<T.ShaderMaterial>(null),
    mirrorShader = useRef<T.ShaderMaterial>(null);
  const reflection = useRef<T.Mesh>(null);
  const reflected = useMemo(
    () => ({ ...uniforms, mirror: { value: 0 } }),
    [uniforms],
  );
  useEffect(
    () => () => {
      window.clearTimeout(nextFrame.current);
      playhead.invalidate = undefined;
    },
    [playhead],
  );
  useFrame(({ clock, invalidate, camera }, dt) => {
    playhead.invalidate = invalidate;
    const progress = playhead.view,
      u = progress / 7,
      chapter = phaseOf(progress),
      frozen = focusHold(u);
    const [azimuth, elevation, size, x, y, bank] = sampleFlight(
      progress,
      frame,
    );
    const anim = motion.current,
      now = clock.elapsedTime;
    if (anim.started < 0) anim.started = now;
    if (burst !== anim.burst) {
      anim.burst = burst;
      anim.t = 0;
      anim.last = now;
    }
    anim.t =
      paused || !burst || anim.t === 1 || (progress > 0.15 && progress < 6.82)
        ? 1
        : Math.min(1, (now - anim.last) / 2.65);
    if (
      paused ||
      inspect ||
      angle !== -0.235 ||
      zoom !== 1 ||
      burst !== 0 ||
      u > 0.04
    )
      anim.intro = false;
    const intro = anim.intro
      ? (1 - smooth(now - anim.started, 0, 1.85)) * (1 - smooth(u, 0, 0.04))
      : 0;
    const t = anim.t,
      open =
        T.MathUtils.smoothstep(t, 0, 0.28) *
        (1 - T.MathUtils.smoothstep(t, 0.72, 1));
    const spin = Math.sin(t * Math.PI) ** 2;
    // A small, slow suspension only on visible, accelerated displays.
    // Fade it out before touchdown, during inspection, and during the spray.
    window.clearTimeout(nextFrame.current);
    const idle =
      !lite &&
      !paused &&
      !inspect &&
      !frozen &&
      playhead.visible &&
      angle === -0.235 &&
      zoom === 1 &&
      t === 1 &&
      !playhead.moving;
    const drift = idle ? 1 - smooth(u, 0.06, 0.21) : 0;
    const sway = drift * Math.sin(now * 0.83);
    const sky = inspect ? 0 : altitude(progress);
    const scale = zoom * (1 - 0.21 * open);
    const orbit =
      azimuth - (angle + 0.235) + 0.56 * intro + sway * 0.028 - spin * 0.12;
    const tilt = elevation + 0.54 * intro;
    const follow = 1 - Math.exp(-9 * Math.min(0.06, dt));
    const canFloat = idle && u < 0.63;
    anim.pointerX +=
      ((canFloat ? playhead.dx || 0 : 0) - anim.pointerX) * follow;
    anim.pointerY +=
      ((canFloat ? playhead.dy || 0 : 0) - anim.pointerY) * follow;
    const radius = distance / (size + intro * 1.68);
    const horizontal = radius * Math.cos(tilt + anim.pointerY * 0.098);
    if (!inspect) {
      const tx = x * zoom,
        ty = sky + y * zoom + intro * 1.66 + 0.245 * open;
      const bearing = orbit + anim.pointerX * 0.19;
      camera.position.set(
        tx + horizontal * Math.sin(bearing),
        ty + radius * Math.sin(tilt + anim.pointerY * 0.098),
        horizontal * Math.cos(bearing),
      );
      camera.lookAt(tx, ty, 0);
      camera.rotateZ(-bank + 0.07 * intro - 0.035 * spin);
    }
    const bottle = rig.current!;
    bottle.position.set(0, sky + drift * 0.044 * Math.sin(now * 1.26), 0);
    bottle.scale.setScalar(scale);
    const world = sceneTime(u),
      landing = Math.max(0, u - impact);
    const splash =
      u >= impact ? Math.exp(-54 * landing) * Math.sin(274 * landing) : 0;
    const slosh =
      Math.sin(world * 42) *
      smooth(world, 0, 0.17) *
      (1 - smooth(u, 0.9, 0.945));
    uniforms.vertical.value
      .set(0.049 * slosh + 0.088 * splash, 1, 0.041 * slosh - 0.052 * splash)
      .normalize();
    uniforms.wave.value = slosh * 0.021 + 0.033 * splash;
    uniforms.angle.value = 0.29 * Math.sin(world * 12) + intro * 0.7;
    if (reflection.current) {
      reflection.current.visible = u > 0.923;
      reflection.current.position.y = -4.052 - sky + 0.55 * scale;
      reflection.current.scale.set(scale, -scale, scale);
      mirrorShader.current!.uniforms.mirror.value = smooth(u, 0.923, 0.945);
    }
    const citrus = Math.max(0, 1 - Math.abs(chapter - 1));
    const jasmine = Math.max(0, 1 - Math.abs(chapter - 2));
    const amber = Math.max(0, 1 - Math.abs(chapter - 3));
    uniforms.tint.value.set(
      1 - 0.1 * citrus - 0.15 * jasmine,
      0.868 + 0.1 * citrus - 0.1 * amber,
      0.655 + 0.36 * jasmine - 0.17 * amber,
    );
    container.current!.position.set(0.48 * open, 1.12 * open, 0);
    container.current!.rotation.z = -0.42 * open;
    collar.current!.position.y =
      -0.06 * Math.sin(T.MathUtils.clamp((t - 0.28) * 8, 0, 1) * Math.PI);
    spray.current!.uniforms.phase.value = t;

    uniforms.lite.value = lite;
    uniforms.travelling.value = playhead.moving;
    for (const mat of [bottleShader.current, mirrorShader.current])
      if (mat) {
        mat.uniforms.wave.value = uniforms.wave.value;
        mat.uniforms.angle.value = uniforms.angle.value;
        mat.uniforms.lite.value = uniforms.lite.value;
        mat.uniforms.travelling.value = uniforms.travelling.value;
        mat.uniforms.vertical.value.copy(uniforms.vertical.value);
        mat.uniforms.tint.value.copy(uniforms.tint.value);
      }
    if (first.current) {
      first.current = false;
      requestAnimationFrame(ready);
    }
    if ((intro > 0 || t < 1) && !document.hidden) invalidate();
    else if (
      (canFloat || Math.abs(anim.pointerX) + Math.abs(anim.pointerY) > 0.001) &&
      !document.hidden
    )
      nextFrame.current = window.setTimeout(() => invalidate(), 26);
  });
  return (
    <>
      {!inspect && <Depth playhead={playhead} />}
      {!inspect && <Accents playhead={playhead} />}
      {!inspect && (
        <mesh ref={reflection} geometry={body} visible={false}>
          <shaderMaterial
            ref={mirrorShader}
            uniforms={reflected}
            vertexShader={vertex}
            fragmentShader={glass}
            transparent
            depthWrite={false}
          />
        </mesh>
      )}
      <group ref={rig}>
        <group position-y={-0.55}>
          <Insignia side="body" />
          <group ref={collar}>
            <mesh position-y={1.86} material={sprayer}>
              <cylinderGeometry args={[0.26, 0.26, 0.43, 48]} />
            </mesh>
            <mesh position={[0, 1.936, 0.257]}>
              <circleGeometry args={[0.055, 24]} />
              <meshBasicMaterial color="#261608" />
            </mesh>
            <Mist materialRef={spray} />
          </group>
          <mesh geometry={body}>
            <shaderMaterial
              ref={bottleShader}
              uniforms={uniforms}
              vertexShader={vertex}
              fragmentShader={glass}
            />
          </mesh>
          <mesh position={[0, 0.075, 0.612]}>
            <planeGeometry args={[1.82, 1.52]} />
            <meshStandardMaterial
              map={texture}
              roughness={0.72}
              metalness={0.035}
              side={T.FrontSide}
              emissive="#584524"
              emissiveIntensity={0.05}
            />
          </mesh>
          <mesh position-y={1.585}>
            <cylinderGeometry args={[0.46, 0.46, 0.24, lite ? 64 : 128]} />
            <shaderMaterial
              vertexShader={vertex}
              fragmentShader={metal}
              uniforms={{ finish: { value: 2 } }}
            />
          </mesh>
          <group ref={container}>
            <Insignia side="lid" />
            {[
              [1.7, 1.77, 0.71, 0],
              [1.77, 1.81, 0.716, 2],
              [1.81, 2.5, 0.71, 1],
              [2.5, 2.55, 0.702, 0],
              [2.55, 2.56, 0.68, 0],
            ].map(([a, b, r, f]) => (
              <mesh key={a} position-y={(a + b) / 2}>
                <cylinderGeometry args={[r, r, b - a, lite ? 64 : 128]} />
                <shaderMaterial
                  vertexShader={vertex}
                  fragmentShader={metal}
                  uniforms={{ finish: { value: f } }}
                />
              </mesh>
            ))}
          </group>
        </group>
      </group>
    </>
  );
}
function Scene(p: Props) {
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, lite ? 1.15 : 1.5]}
      camera={{ position: [0, 0, distance], fov: stageFov }}
      onCreated={({ gl, setDpr }) => {
        if (softwareGL(gl.getContext() as WebGL2RenderingContext)) {
          lite = true;
          setDpr(
            Math.min(0.94, 760 / Math.max(320, gl.domElement.clientWidth)),
          );
        }
        gl.domElement.addEventListener("webglcontextlost", p.fail, {
          once: true,
        });
        gl.debug.onShaderError = p.fail;
      }}
    >
      <Bottle {...p} />
    </Canvas>
  );
}

export default memo(Scene);
