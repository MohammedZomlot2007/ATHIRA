import { useFrame } from "@react-three/fiber";
import { altitude, sampleFlight } from "./flight";
import type { Playhead } from "./motion";
import { useRef, useMemo } from "react";
import * as T from "three";

// The petals and leaves share a bent, tapered surface. Ridges catch the key light.
function leaf(length: number, width: number, arch: number, point: number) {
  const positions: number[] = [],
    indices: number[] = [];
  for (let j = 0; j <= 24; j++)
    for (let k = 0; k <= 10; k++) {
      const u = j / 24,
        v = k / 5 - 1,
        span = Math.sin(u * Math.PI) ** point;
      positions.push(
        length * u,
        width * v * span,
        arch * (0.48 * u + Math.sin(4.6 * u) * 0.48 + 0.33 * (v * v) * span) +
          0.007 * Math.sin(k * 3.1) * span,
      );
      const a = j * 11 + k;
      if (j && k) indices.push(a - 12, a - 1, a, a - 12, a, a - 11);
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}
const petal = leaf(0.92, 0.31, 0.46, 0.66),
  foliage = leaf(1.35, 0.34, 0.44, 1.12);
const stone = new T.IcosahedronGeometry(0.85, 0);
const facets = stone.getAttribute("position");
for (let i = 0; i < facets.count; i++) {
  const v = new T.Vector3().fromBufferAttribute(facets, i);
  v.multiplyScalar(0.97 + 0.18 * Math.sin(v.x * 6 + v.y * 4 + v.z * 2)).toArray(
    facets.array,
    i * 3,
  );
}
stone.computeVertexNormals();
const citrus = new T.SphereGeometry(0.78, 52, 36);
const skin = citrus.getAttribute("position");
for (let i = 0; i < skin.count; i++) {
  const v = new T.Vector3().fromBufferAttribute(skin, i);
  v.multiplyScalar(
    1 + 0.009 * Math.cos(43 * v.y) * Math.sin(36 * v.x + 65 * v.z),
  );
  v.y *= 1.07 + v.y * 0.06;
  v.toArray(skin.array, i * 3);
}
citrus.computeVertexNormals();
function Jasmine() {
  return (
    <group>
      {Array.from({ length: 8 }, (_, j) => (
        <mesh
          key={j}
          geometry={petal}
          rotation={[0.28, -0.09 - 0.09 * (j % 2), (Math.PI * j) / 4, "ZYX"]}
        >
          <meshStandardMaterial
            color={j % 2 ? "#fff9dc" : "#fffdf7"}
            side={T.DoubleSide}
            roughness={0.59}
          />
        </mesh>
      ))}
      {Array.from({ length: 9 }, (_, i) => (
        <mesh
          key={i}
          position={[
            0.093 * Math.cos(i * 2.4),
            0.093 * Math.sin(i * 2.4),
            0.14 + 0.007 * i,
          ]}
        >
          <sphereGeometry args={[0.06, 8, 6]} />
          <meshStandardMaterial color="#ebac33" />
        </mesh>
      ))}
    </group>
  );
}
function Bergamot() {
  return (
    <group rotation-z={-0.46}>
      <mesh geometry={citrus}>
        <meshStandardMaterial color="#dcc733" roughness={0.57} />
      </mesh>
      {[0.5, 2.61].map((a) => (
        <mesh
          key={a}
          geometry={foliage}
          rotation={[0.5, -0.32, a, "ZYX"]}
          position={[0, 0.73, 0]}
        >
          <meshStandardMaterial
            color="#48752b"
            side={T.DoubleSide}
            roughness={0.47}
          />
        </mesh>
      ))}
    </group>
  );
}
function Amber() {
  return (
    <group>
      {[
        [0, 0, 0, 1],
        [0.49, -0.57, 0.14, 0.49],
        [-0.82, 0.42, 0.07, 0.28],
      ].map(([x, y, z, s]) => (
        <mesh
          key={x}
          position={[x, y, z]}
          rotation={[x + 0.32, 1.1, y]}
          scale={[s, 0.82 * s, 0.7 * s]}
          geometry={stone}
        >
          <meshPhysicalMaterial
            color="#db5d09"
            roughness={0.17}
            clearcoat={1}
            metalness={0.17}
            emissive="#621e01"
            flatShading
          />
        </mesh>
      ))}
    </group>
  );
}

export function Accents({ playhead }: { playhead: Playhead }) {
  const pose = useMemo(() => new Float64Array(8), []);
  const groups = useRef<Array<T.Group | null>>([]);
  useFrame(() => {
    const [az, el] = sampleFlight(playhead.view, pose);
    groups.current.forEach((group, index) => {
      if (!group) return;
      const phase = playhead.view - index - 1;
      const duration = index === 2 && phase > 0 ? 0.47 : 0.77;
      group.visible = Math.abs(phase) < duration;
      if (!group.visible) return;
      group.position.y = altitude(playhead.view) + phase * 0.83;
      group.rotation.set(-el, az, phase * 0.92, "YXZ");
      const strength = 1 - (phase / duration) ** 2;
      group.children.forEach((child, k) => {
        const side = k === 0 ? 1 : -1;
        child.scale.setScalar(strength * (side === 1 ? 0.56 : 0.42));
        child.rotation.set(
          0.3 + phase * 0.8,
          side * 0.33 + phase * 2.3,
          phase + side * 0.5,
          "ZYX",
        );
      });
    });
  });
  return (
    <>
      <ambientLight intensity={1.2} />
      <directionalLight
        color="#fff0cb"
        position={[-4, 7, 4]}
        intensity={2.55}
      />
      <directionalLight color="#ffcd82" position={[3, 2, -3]} intensity={4.5} />
      {[1, 2, 3].map((k) => {
        const Model = k === 1 ? Bergamot : k === 2 ? Jasmine : Amber;
        return (
          <group
            key={k}
            ref={(el) => {
              groups.current[k - 1] = el;
            }}
          >
            {[1, -1].map((side) => (
              <group
                key={side}
                position={[1.78 * side, 1.03 * side, side * 0.49]}
              >
                <Model />
              </group>
            ))}
          </group>
        );
      })}
    </>
  );
}
const sprayVertex = `
uniform float phase;
varying float alpha;
void main(){
 float t=clamp((phase-.24-position.z*.24)*1.8,0.,1.);
 float x=position.x,y=position.y;
 vec3 offset=vec3(t*(x*.8-1.2),y*t*.65+.26*t-.31*t*t,1.95*t);
 vec4 mv=modelViewMatrix*vec4(offset,1.);
 gl_Position=projectionMatrix*mv;
 gl_PointSize=(1.2+position.z*3.6)*(1.-.34*t);
 alpha=smoothstep(0.,.09,t)*(1.-smoothstep(.36,1.,t));
}`;
export function Mist({
  materialRef,
}: {
  materialRef: React.RefObject<T.ShaderMaterial | null>;
}) {
  const points = useMemo(() => {
    const a = [];
    for (let i = 1; i <= 690; i++) {
      const r = Math.sqrt(i / 690);
      a.push(r * Math.cos(i * 2.4), r * Math.sin(i * 2.4), (i * 0.618034) % 1);
    }
    return new T.Float32BufferAttribute(a, 3);
  }, []);
  const uniforms = useMemo(() => ({ phase: { value: 1 } }), []);
  return (
    <points position={[0, 1.938, 0.24]} frustumCulled={false}>
      <bufferGeometry>
        <primitive attach="attributes-position" object={points} />
      </bufferGeometry>
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        vertexShader={sprayVertex}
        transparent
        depthWrite={false}
        blending={T.AdditiveBlending}
        fragmentShader={`
 varying float alpha;
 void main(){gl_FragColor=vec4(1.,.83,.49,alpha*(1.-smoothstep(.08,.49,length(gl_PointCoord-.5))));}`}
      />
    </points>
  );
}
