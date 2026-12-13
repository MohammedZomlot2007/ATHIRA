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
 float ridge=finish==1.? .5+.5*sin(a*112.):.6;
 vec3 c=finish==2.?vec3(1.,.79,.46)*(.57+band+.21*sin(x*15.)):
 vec3(.045+ridge*.08+band*(.08+.29*ridge));
 if(abs(nrm.y)>.5)c=finish==2.?vec3(.94,.78,.52):vec3(.22+.12*pos.x);
 gl_FragColor=vec4(c,1.);}`;
function label() {
  const c = document.createElement("canvas");
  c.width = 1092;
  c.height = 912;
  const g = c.getContext("2d")!;
  g.fillStyle = "#f8f4e9";
  g.fillRect(0, 0, 1092, 912);
  g.strokeStyle = "#ac8547";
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
  g.font = '191px "Cormorant Garamond"';
  g.letterSpacing = "12px";
  g.fillText("ATHIRA", 552, 510);
  g.font = "40px Inter";
  g.letterSpacing = "10px";
  g.fillText("EAU DE PARFUM", 551, 638);
  g.fillStyle = "#997236";
  g.fillRect(487, 750, 118, 4);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
type Props = {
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
// Yaw, roll, pitch, scale, vertical offset, horizontal offset in world space.

const shots = [
  [0, -0.175, 0.025, 0.97, 0.04, 0],
  [0.76, 0.22, -0.24, 0.81, 0.03, -0.15],
  [-0.43, -0.255, 0.12, 0.82, 0.08, 0.18],
  [0.43, 0.15, -0.19, 0.84, 0, 0],
  [-0.38, -0.12, 0.22, 2.28, -3.04, -0.39],
  [-0.62, 0.13, -0.22, 1.98, 2.86, -1.38],
  [0.235, 0, -0.095, 2.12, 1, 0],
  [-0.18, 0.08, 0.02, 0.82, -0.18, 0.13],
];
function sample(p: number) {
  const k = Math.min(6, Math.floor(p)),
    f = p - k;
  const w = f * f * (3 - 2 * f);
  return shots[k].map((v, i) => v + (shots[k + 1][i] - v) * w);
}
function Bottle({ angle, zoom, ready, playhead, burst, paused }: Props) {
  const texture = useMemo(label, []);
  const body = useMemo(
    () => new RoundedBoxGeometry(2.74, 2.94, 1.22, 8, 0.155),
    [],
  );
  const first = useRef(true);
  const rig = useRef<T.Group>(null),
    container = useRef<T.Group>(null);
  const spray = useRef<T.ShaderMaterial>(null);
  const motion = useRef({ last: 0, burst: 0, t: 1, started: -1 });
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
      lite: { value: lite },
      travelling: { value: false },
    }),
    [],
  );
  useEffect(
    () => () => {
      playhead.invalidate = undefined;
    },
    [playhead],
  );
  useFrame(({ clock, invalidate }) => {
    playhead.invalidate = invalidate;
    const progress = playhead.position;
    const [yaw, roll, pitch, size, y, x] = sample(progress);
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
    const intro =
      paused || progress > 0 || angle !== -0.235 || zoom !== 1
        ? 0
        : Math.pow(Math.max(0, 1 - (now - anim.started) / 1.48), 3);
    const t = anim.t,
      open =
        T.MathUtils.smoothstep(t, 0, 0.28) *
        (1 - T.MathUtils.smoothstep(t, 0.72, 1));
    const spin = Math.sin(t * Math.PI) ** 2;
    const a = angle + yaw - 0.57 * intro + spin * 0.12;
    const scale = zoom * size * (1 - 0.19 * open - 0.06 * intro);
    rig.current!.rotation.set(
      pitch + 0.13 * intro,
      a,
      roll - 0.19 * intro + 0.085 * spin,
      "ZXY",
    );
    rig.current!.scale.setScalar(scale);
    rig.current!.position.set(
      x * zoom,
      y * zoom - 0.22 * intro - 0.37 * open,
      0,
    );
    container.current!.position.set(0.48 * open, 1.12 * open, 0);
    container.current!.rotation.z = -0.42 * open;
    collar.current!.position.y =
      -0.06 * Math.sin(T.MathUtils.clamp((t - 0.28) * 8, 0, 1) * Math.PI);
    spray.current!.uniforms.phase.value = t;
    uniforms.angle.value = a;
    uniforms.lite.value = lite;
    uniforms.travelling.value = playhead.moving;
    if (first.current) {
      first.current = false;
      requestAnimationFrame(ready);
    }
    if ((intro > 0 || t < 1) && !document.hidden) invalidate();
  });
  return (
    <>
      <Accents playhead={playhead} />
      <group ref={rig}>
        <group position-y={-0.55}>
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
              uniforms={uniforms}
              vertexShader={vertex}
              fragmentShader={glass}
            />
          </mesh>
          <mesh position={[0, 0.075, 0.612]}>
            <planeGeometry args={[1.82, 1.52]} />
            <meshBasicMaterial toneMapped={false} map={texture} />
          </mesh>
          <mesh position-y={1.585}>
            <cylinderGeometry args={[0.46, 0.46, 0.24, 128]} />
            <shaderMaterial
              vertexShader={vertex}
              fragmentShader={metal}
              uniforms={{ finish: { value: 2 } }}
            />
          </mesh>
          <group ref={container}>
            {[
              [1.7, 1.77, 0.71, 0],
              [1.77, 1.81, 0.716, 2],
              [1.81, 2.5, 0.71, 1],
              [2.5, 2.55, 0.702, 0],
              [2.55, 2.56, 0.68, 0],
            ].map(([a, b, r, f]) => (
              <mesh key={a} position-y={(a + b) / 2}>
                <cylinderGeometry args={[r, r, b - a, 128]} />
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
      dpr={[1, lite ? 1.12 : 1.4]}
      camera={{ position: [0, 2.45, 26], fov: 11.2 }}
      onCreated={({ gl, setDpr }) => {
        if (softwareGL(gl.getContext() as WebGL2RenderingContext)) {
          lite = true;
          setDpr(Math.min(0.9, 420 / Math.max(320, gl.domElement.clientWidth)));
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
