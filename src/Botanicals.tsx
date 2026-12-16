import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { altitude, smooth, worldTime } from "./flight";
import type { Playhead } from "./motion";

// A whole group shares one draw call. The lens sees different faces as it
// passes the rim of a slice or the folded edge of a jasmine petal.
const vertex = `
varying vec3 vLocal,vWorld,vNormal;
varying vec2 st;
varying float seed,depth;
uniform float seconds,kind;
void main(){
 vec3 p=position;
 st=uv;
 seed=instanceMatrix[0][3];
 if(kind>.5){
  float s=uv.y, u=uv.x*2.-1.;
  float shape=pow(max(0.,sin(3.14159*s)),.54)*(.85+.24*s);
  p=vec3(u*.456*shape,1.28*s-.64,.16*sin(3.14159*s)+.115*u*u*shape+.127*sin(7.*s+seed*3.)*s*s);
  if(kind>1.5){
    p.x*=.72*(1.+.068*sin(s*51.)*u*u);
    p.z+=.126*abs(u)*shape+.065*sin(u*3.1+seconds*31.);
  }
  p.z+=.08*u*sin(s*4.+seed)+.012*cos(u*7.+seed);
 }
 vLocal=p;
 vec4 real=instanceMatrix*vec4(p,1.);
 vWorld=(modelMatrix*vec4(real.xyz,1.)).xyz;
 vNormal=mat3(modelMatrix)*mat3(instanceMatrix)*normal;
 vec4 cam=viewMatrix*vec4(vWorld,1.);
 depth=-cam.z;
 gl_Position=projectionMatrix*cam;
}`;
const fragment = `
varying vec3 vLocal,vWorld,vNormal;varying vec2 st;
varying float seed,depth;
uniform float kind,fade;
float noise(vec2 p){return fract(sin(dot(floor(p),vec2(12.9898,78.233)))*4158.5453);}
void main(){
 vec3 N=normalize(cross(dFdx(vWorld),dFdy(vWorld)));
 vec3 V=normalize(cameraPosition-vWorld);
 vec3 L=normalize(vec3(-.55,.86,.36));
 float lit=abs(dot(L,N)),rim=pow(1.-abs(dot(V,N)),2.);
 float spec=pow(max(dot(N,normalize(L+V)),0.),28.);
 float soft=smoothstep(2.6,6.8,abs(depth-14.));
 vec3 color; float alpha=1.;
 if(kind<.5){
  vec2 q=vLocal.xz;
  float r=length(q),a=atan(q.y,q.x);
  float grain=noise(q*75.+vLocal.y*27.);
  float segment=a*5.+.06*sin(a*7.+seed)+seed*4.;
  float pith=1.-smoothstep(.015,.045,abs(sin(segment))*r);
  float vesicle=.5+.5*sin(a*124.+2.1*sin(r*23.+seed)+2.*grain);
  vec3 flesh=mix(vec3(.35,.46,.095),vec3(.83,.86,.34),.25+vesicle*.21+grain*.11);
  flesh=mix(flesh,vec3(.996,.955,.724),.72*max(pith,1.-smoothstep(.07,.17,r)));
  color=mix(flesh,vec3(.90,.89,.618),smoothstep(.822,.847,r+.009*grain));
  color=mix(color,mix(vec3(.094,.172,.021),vec3(.358,.487,.041),grain),smoothstep(.93,.95,r));
  color=color*(.49+.43*lit)*(.86+.14*sin(a+seed*3.))+.25*spec+.16*rim+.035*pow(vesicle,8.);
  alpha=.79;
 }else{
  float veins=sin((st.x-.5)*66.+sin(st.y*5.+seed*4.)*2.);
  color=mix(vec3(.49,.025,.055),vec3(.995,.507,.608),smoothstep(.0,.34,st.y));
  color*=.56+.46*lit+.20*rim+.028*veins;
  color+=vec3(.044,.074,.128)*seed+.14*spec;
  alpha=.96;
  if(kind>1.5){
    float across=abs(st.x-.5)*2.;
    float rib=1.-smoothstep(.001,.029,across);
    float vein=pow(.5+.5*cos(55.*st.y-5.*across),13.);
    color=mix(vec3(.014,.105,.064),vec3(.47,.674,.154),.41*lit+.29*seed+.22*rim);
    color+=vec3(.42,.53,.25)*(rib*.8+vein*.2)+spec*.44+.14*smoothstep(.95,1.,across);
    vec2 cell=fract(st*vec2(5.,8.))-.5;
    color+=.65*(1.-smoothstep(.008,.084,length(cell)))*step(.8,noise(st*vec2(5.,8.)));
  }
 }
 color=mix(color,vec3(.82,.771,.624),soft*.33);
 gl_FragColor=vec4(color,alpha*fade*(1.-soft*.54));
}`;

function Cluster({
  head,
  flower,
  leaf = false,
}: {
  head: Playhead;
  flower: boolean;
  leaf?: boolean;
}) {
  const mesh = useRef<T.InstancedMesh>(null);
  const count = leaf ? 12 : flower ? 17 : 3;
  const { temp, uniforms } = useMemo(
    () => ({
      temp: new T.Object3D(),
      uniforms: {
        fade: { value: 0 },
        kind: { value: leaf ? 2 : Number(flower) },
        seconds: { value: 0 },
      },
    }),
    [flower, leaf],
  );
  const breeze = useRef(0);
  useFrame((_, dt) => {
    if (!head.paused && head.visible && !head.moving && !head.baking)
      breeze.current += Math.min(0.05, dt);
    const t = head.view,
      w = worldTime(t),
      obj = mesh.current!;
    const fade =
      flower && !leaf
        ? smooth(t, 0.437, 0.485) * (1 - smooth(t, 0.524, 0.576))
        : smooth(t, 0.598, 0.65) * (1 - smooth(t, 0.707, 0.74));
    obj.visible = fade > 0.002;
    if (!obj.visible) return;
    obj.position.y = altitude(t);
    const mat = obj.material as T.ShaderMaterial;
    mat.uniforms.fade.value = fade;
    mat.uniforms.seconds.value = w;
    for (let i = 0; i < count; i++) {
      const a = i * 2.399963;
      const f = (i * 0.75488 + 0.252) % 1;
      const radius = flower ? 2.33 + f * 2.88 : 3.34 + f * 1.42;
      const spin =
        (leaf
          ? (w - 0.569) * 11
          : flower
            ? (w - 0.392) * 17
            : (w - 0.564) * 4.62) +
        Math.sin(breeze.current * 0.49 + i) * 0.13;
      const turn = a + spin + (flower ? 0.42 : 0.12);
      const y = flower
        ? (f - 0.5) * 6.1 +
          Math.sin(a + spin) * 0.85 +
          (w - (leaf ? 0.569 : 0.39)) * 11
        : ((i % 3) - 1) * 1.95 +
          0.48 * Math.sin(a + spin * 3) +
          (w - 0.566) * 6.2;
      let x = radius * Math.cos(turn),
        z = radius * Math.sin(turn);
      // Leave space around the collar as a slice passes behind it.
      if (!flower)
        x += 1.6 * Math.tanh(x * 4) * (1 - smooth(Math.abs(x), 0.4, 1.86));
      temp.position.set(x, y, z);
      temp.rotation.set(
        (flower ? 0.75 : 1.06) + 0.41 * Math.cos(a + spin * 3),
        a * 0.57 + spin * (flower ? 1.6 : 1),
        Math.sin(turn) * 1.5 + f,
      );
      const size = flower ? 0.42 + 0.55 * f : 0.39 + 0.38 * f;
      // Keep the perfume name legible when a foreground prop passes the lens.
      const face = 1 - smooth(Math.abs(x), 0.5, 1.89);
      const cover =
        (1 - smooth(Math.abs(y), 0.97, 2)) * face * smooth(z, 0.55, 1.5);
      temp.scale.setScalar(size * (1 - cover * 0.84));
      temp.updateMatrix();
      temp.matrix.elements[3] = f;
      obj.setMatrixAt(i, temp.matrix);
    }
    obj.instanceMatrix.needsUpdate = true;
  }, -1);
  return (
    <instancedMesh
      args={[undefined, undefined, count]}
      ref={mesh}
      frustumCulled={false}
      renderOrder={5}
    >
      {flower ? (
        <planeGeometry args={[1, 1, 14, 21]} />
      ) : (
        <cylinderGeometry args={[1, 1, 0.206, 64, 1]} />
      )}
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={vertex}
        fragmentShader={fragment}
        transparent
        depthWrite={false}
        side={flower ? T.DoubleSide : T.FrontSide}
      />
    </instancedMesh>
  );
}
export function Botanicals({ head }: { head: Playhead }) {
  return (
    <>
      <Cluster head={head} flower={false} />
      <Cluster head={head} flower />
      <Cluster head={head} flower leaf />
    </>
  );
}
