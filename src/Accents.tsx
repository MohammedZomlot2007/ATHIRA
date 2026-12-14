import { useFrame } from "@react-three/fiber";
import { altitude, sampleFlight, distance, smooth, sceneTime } from "./flight";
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

// Cross-section of a ripe bergamot. Model the cut rind separately so that
// the pith and the rind are visible as the camera passes by the slice.
function Slice() {
  return (
    <group>
      <mesh rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.83, 0.83, 0.151, 64, 1, true]} />
        <meshStandardMaterial
          color="#b5aa3b"
          roughness={0.48}
          side={T.DoubleSide}
        />
      </mesh>
      {[1, -1].map((side) => (
        <mesh
          key={side}
          position-z={0.075 * side}
          rotation-y={side === 1 ? 0 : Math.PI}
        >
          <circleGeometry args={[0.83, 64]} />
          <shaderMaterial
            vertexShader={`varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
            fragmentShader={`varying vec2 q;
   void main(){
    float r=length(q),a=atan(q.y,q.x);
    float cell=abs(sin(5.*a+.2*sin(a*2.)+.04*sin(r*9.)));
    float fiber=sin(67.*r+3.*cos(a*43.))*sin(a*114.+.4*sin(14.*r));
    float grain=fract(sin(dot(q,vec2(291.,611.)))*2381.);
    vec3 rind=vec3(.53,.58,.1),pith=vec3(1.,.966,.737);
    vec3 pulp=mix(vec3(.72,.65,.18),vec3(1.,.926,.43),.32+.22*grain+.23*fiber+.25*cell);
    vec3 color=mix(pith,pulp,smoothstep(.01,.047,cell*r)*smoothstep(.074,.115,r)*(1.-smoothstep(.82,.86,r)));
    color=mix(color,rind,smoothstep(.90,.954,r));
    gl_FragColor=vec4(color*(.9+q.y*.17+grain*.09),1.);
   }`}
          />
        </mesh>
      ))}
    </group>
  );
}
const pearl = new T.SphereGeometry(1, 20, 14);
const beadVertex = `varying vec3 n,v;
void main(){
 vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
 n=normalMatrix*mat3(instanceMatrix)*normal;
 v=p.xyz;gl_Position=projectionMatrix*p;
}`;
const beadFragment = `varying vec3 n,v; uniform float honey,fade;
void main(){
 vec3 N=normalize(n),V=normalize(-v);float f=1.-max(0.,dot(N,V));
 vec3 r=reflect(-V,N);
 float rim=pow(f,1.7),spark=pow(max(0.,dot(r,normalize(vec3(-.5,.74,.58)))),22.);
 float strip=pow(max(0.,dot(r,normalize(vec3(.5,-.76,.5)))),5.);
 vec3 base=mix(vec3(.73,.8,.85),vec3(.94,.294,.025),honey);
 vec3 c=base*(.31+1.9*rim+.76*strip)+vec3(spark*2.)+vec3(.72,.46,.18)*strip;
 gl_FragColor=vec4(c,fade*clamp(.16+.31*honey+.8*rim+strip*.59+spark,0.,1.));
}`;
const orbitPoint = (time: number, x: number, y: number, depth: number) => {
  const [az, el, size, tx, ty] = sampleFlight(7 * time, new Float64Array(8));
  const v = new T.Vector3(x, y, distance / size - depth);
  return v
    .applyEuler(new T.Euler(-el, az, 0, "YXZ"))
    .add(new T.Vector3(tx, altitude(time * 7) + ty, 0));
};
// These banks occupy fixed positions in the world. The eye passes the
// foreground petals first, then the flowers and beads behind the bottle.
const banks = [0.505, 0.54, 0.569, 0.594, 0.618].flatMap((time, k) =>
  Array.from({ length: 5 }, (_, j) => {
    const a = j * 2.4 + k * 0.96,
      z = 3.1 + ((j * 3 + k) % 6) * 1.12;
    return {
      time,
      position: orbitPoint(
        time,
        0.255 * z * Math.sin(a),
        0.151 * z * Math.cos(a),
        z,
      ),
    };
  }),
);
export function Accents({ playhead }: { playhead: Playhead }) {
  const pose = useMemo(() => new Float64Array(8), []);
  const citrusRig = useRef<T.Group>(null),
    flowerRig = useRef<T.Group>(null),
    garden = useRef<T.Group>(null),
    near = useRef<T.Group>(null);
  const drops = useRef<T.InstancedMesh>(null);
  const object = useMemo(() => new T.Object3D(), []);
  const uniforms = useMemo(
    () => ({ honey: { value: 0 }, fade: { value: 0 } }),
    [],
  );
  useFrame(({ camera }) => {
    const p = playhead.view,
      u = p / 7,
      world = sceneTime(u);
    const [az, el] = sampleFlight(p, pose);
    const sky = altitude(p);
    const fruit = citrusRig.current!;
    fruit.visible = u > 0.191 && u < 0.502;
    if (fruit.visible) {
      const f = smooth(u, 0.191, 0.287) * (1 - smooth(u, 0.36, 0.502));
      fruit.position.y = sky + (u - 0.3) * 6;
      fruit.rotation.y = 6.63 + (u - 0.292) * 1.4;
      fruit.children.forEach((part, i) => {
        part.scale.setScalar(f * [0.74, 0.5, 0.94, 0.67][i]);
        part.rotation.set(
          0.39 * Math.cos(i * 3 + u * 12),
          0.48 * (i % 2 ? 1 : -1) + 2.7 * (u - 0.292),
          u * 5 + i,
          "YXZ",
        );
      });
    }
    const field = flowerRig.current!;
    field.visible = u > 0.422 && u < 0.656;
    if (field.visible) {
      const f = smooth(u, 0.422, 0.528) * (1 - smooth(u, 0.575, 0.656));
      field.position.y = sky + (u - 0.54) * 7;
      field.rotation.y = 9.94 + (u - 0.535) * 3;
      field.children.forEach((part, i) => {
        part.scale.setScalar(f * [0.85, 0.52, 0.43][i]);
        part.rotation.set(
          0.22 * Math.cos(i * 3),
          0.37 * (i % 2 ? 1 : -1) + 2.6 * (u - 0.53),
          u * 8 + i,
          "YXZ",
        );
      });
    }
    near.current!.visible = u > 0.46 && u < 0.652;
    if (near.current!.visible)
      near.current!.children.forEach((petal, i) => {
        const { position, time } = banks[i];
        const r = u - time;
        const f = 1 - smooth(Math.abs(r), 0.012, 0.042);
        petal.visible = f > 0.001;
        if (!petal.visible) return;
        petal.position.copy(position);
        petal.position.y -= r * 5;
        const depth = camera.position.distanceTo(petal.position);
        petal.scale.setScalar(
          f * (0.19 + 0.074 * (i % 5)) * smooth(depth, 1.4, 3.5),
        );
        petal.rotation.set(i * 0.41 + r * 3, i * 1.8 + r * 7, i * 6.68 + r * 8);
      });
    const still = garden.current!;
    still.visible = u > 0.578 && u < 0.766;
    const intensity = smooth(u, 0.578, 0.642) * (1 - smooth(u, 0.736, 0.766));
    if (still.visible) {
      still.position.y = sky;
      still.children.forEach((part, i) => {
        const a = i * 2.4 + 0.35 + world * 4;
        part.scale.setScalar(
          intensity * (i % 4 === 0 ? 0.39 : 0.18 + 0.22 * (i % 3)),
        );
        part.position.set(
          (2.2 + 0.38 * (i % 4)) * Math.sin(a),
          1.96 * Math.cos(i * 1.81 + 0.6) + 5 * (world - 0.642),
          2.6 * Math.cos(a),
        );
        part.rotation.set(i + world * 5, i * 0.51, i * 1.82 + world * 3, "YXZ");
      });
    }
    const beads = drops.current!;
    beads.visible = u > 0.212 && u < 0.76;
    if (!beads.visible) return;
    const actual = (beads.material as T.ShaderMaterial).uniforms;
    actual.fade.value = smooth(u, 0.212, 0.288) * (1 - smooth(u, 0.736, 0.76));
    actual.honey.value = smooth(u, 0.556, 0.644);
    for (let i = 0; i < beads.count; i++) {
      const a = i * 2.39996 + world * 2.6;
      const r = 2.03 + 3.35 * ((i * 0.72632) % 1);
      const y = 3.1 * Math.sin(i * 1.347 + world * 4);
      const b = 0.017 + 0.112 * Math.pow((i * 0.618) % 1, 4);
      object.position.set(Math.cos(a) * r, sky + y, Math.sin(a) * r);
      object.scale.set(b, b * (1.1 + 0.31 * Math.sin(i)), b);
      object.updateMatrix();
      beads.setMatrixAt(i, object.matrix);
    }
    beads.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <ambientLight intensity={1.16} />
      <directionalLight
        color="#fff1d6"
        position={[-4, 7, 4]}
        intensity={2.75}
      />
      <directionalLight color="#ffdd9a" position={[3, 2, -3]} intensity={3.7} />
      <group ref={citrusRig}>
        <group position={[-2.57, 0.96, 0.4]}>
          <Slice />
        </group>
        <group position={[2.36, -1.3, 0.65]}>
          <Slice />
        </group>
        <mesh position={[1.82, 0.94, -0.53]} geometry={foliage}>
          <meshStandardMaterial side={T.DoubleSide} color="#3b6e21" />
        </mesh>
        <mesh position={[-2.12, -0.87, 1.6]} geometry={foliage}>
          <meshStandardMaterial side={T.DoubleSide} color="#666f24" />
        </mesh>
      </group>
      <group ref={flowerRig}>
        {[
          [2.42, 0.96, 0.81],
          [-2.34, -0.97, 0.62],
          [-2.96, 1.2, -0.42],
        ].map(([x, y, z]) => (
          <group key={x} position={[x, y, z]}>
            <Jasmine />
          </group>
        ))}
      </group>
      <group ref={near}>
        {banks.map((_, i) => (
          <mesh key={i} geometry={petal}>
            <meshStandardMaterial
              side={T.DoubleSide}
              color={i % 3 ? "#fff8ee" : "#f5e0cb"}
            />
          </mesh>
        ))}
      </group>
      <group ref={garden}>
        {Array.from({ length: 18 }, (_, i) =>
          i % 4 === 0 ? (
            <group key={i}>
              <Amber />
            </group>
          ) : (
            <mesh key={i} geometry={petal}>
              <meshStandardMaterial side={T.DoubleSide} color="#fff3cc" />
            </mesh>
          ),
        )}
      </group>
      <instancedMesh
        ref={drops}
        args={[pearl, undefined, 74]}
        frustumCulled={false}
      >
        <shaderMaterial
          transparent
          depthWrite={false}
          uniforms={uniforms}
          vertexShader={beadVertex}
          fragmentShader={beadFragment}
        />
      </instancedMesh>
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
