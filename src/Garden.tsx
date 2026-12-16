import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { Botanicals } from "./Botanicals";
import { splash, altitude, smooth, worldTime, impact } from "./flight";
import type { Playhead } from "./motion";

// The same ballistic trajectories are evaluable in either scroll direction.
// In the suspension scene, world time stops while the lens is free to turn.
const moteVS = `
uniform float u,age,sky,px,wind;
varying vec4 color;
varying float mode,blur;
void main(){
 float a=position.x,r=position.y,s=position.z;
 float k=fract(s*291.1);float h=fract(s*47.108);
 vec3 p=vec3(r*cos(a),-3.+s*40.,r*sin(a));
 mode=0.;
 float gain=(.11+.89*smoothstep(.04,.125,u))*(1.-smoothstep(.149,.178,u));
 float size=.018+.021*k;
 color=vec4(1.,.79,.41,gain*(.48+.48*h));
 if(k>.58){
  float fall=clamp((age-.194-h*.035)/.098,0.,1.);
  float arc=fall*(1.-fall);
  float t=age*4.+a;
  float R=1.16+r*.177+3.24*fall;
  p=vec3(R*cos(t),sky-1.08+arc*(7.+9.*s)+.65*h,R*sin(t));
  mode=1.;size=.04+.16*pow(h,3.);
  color=vec4(.86,1.,.936,smoothstep(0.,.10,fall)*(1.-smoothstep(.54,1.,fall)));
  if(u>.264){
   float angle=a+age*.88;
   p=vec3(r*cos(angle),sky+3.23*sin(43.*s+age*3.),r*sin(angle));
   color=vec4(mix(vec3(.62,.88,1.),vec3(1.,.53,.117),smoothstep(.703,.788,u)),smoothstep(.264,.287,u)*(1.-smoothstep(.38,.42,u)));
   size=.049+.372*pow(h,4.);
  }
 }
 if(u<.145&&k<.58){
   float phase=a+age*12.+wind*.09;
   p.x+=.68*sin(phase+age*9.);
   p.y+=.27*sin(1.1*p.x+phase);
   color.a+=.32*(1.-smoothstep(.053,.105,u));
 }
 vec4 q=modelViewMatrix*vec4(p,1.);
 float depth=max(.1,-q.z);
 gl_Position=projectionMatrix*q;
 float edge=length(gl_Position.xy/gl_Position.w);
 float defocus=smoothstep(1.5,6.7,abs(depth-14.55));
 blur=defocus*defocus;
 color.a*=smoothstep(.43,.63,edge)*(1.-smoothstep(.83,1.16,edge));
 float diameter=size*px/(depth*.495);
 gl_PointSize=clamp(diameter+blur*.028*px,1.35,70.);
 color.a*=clamp((diameter+.12)/gl_PointSize,.32,1.);
}
`;
const moteFS = `
varying vec4 color;varying float mode,blur;
void main(){
 vec2 p=(gl_PointCoord-.5)*2.;float r=length(p);
 if(r>1.)discard;
 float star=1.-smoothstep(.02,.97,r);
 float bead=.08+pow(r,4.)*.74+.57*exp(-9.*length(p-vec2(.34,.51)))+1.42*exp(-10.*length(p+vec2(.36,.55)));
 float alpha=mix(mix(star,bead,mode),.41+.23*r,blur)*(1.-smoothstep(.91-.48*blur,1.,r));
 gl_FragColor=vec4(color.rgb,alpha*color.a);
}
`;
// Parametric annulus. The travelling wave packet uses the cylindrical
// spreading term and capillary harmonics. A second sheet forms its crest.
const waveVS = `
uniform float age,kind;
varying vec3 point;varying vec2 st;
void main(){
 st=uv;float a=uv.x*6.283185;float v=uv.y;
 float travel=age*3.79;
 float r=.42+v*5.35;
 r+=.083*sin(a*5.+age)+.078*cos(6.*a+4.*v);
 float dist=r-travel-1.47;
 float ripple=sin(dist*8.8)*.078*cos(dist*3.1)*exp(-1.6*abs(dist))/sqrt(r);
 float y=ripple+.008*cos(r*9.+3.*sin(3.*a)+travel*4.);
 if(kind>0.5){
  float f=pow(.5+.5*sin(a*11.+sin(7.*a)+age*4.),3.);
  float g=.42+.39*sin(a*4.+age)+.29*cos(a*7.)+.46*f;
  r=1.3+travel*.47+v*v*(.82+g*.33);
  y=v*(1.42+g)*sin(clamp(age*1.52+.21,0.,1.)*3.14159)+.02;
 }
 point=vec3(r*cos(a),y,r*sin(a));
 gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
}
`;
const waveFS = `
uniform float age,kind,opacity,landing;
varying vec3 point;varying vec2 st;
void main(){
 vec3 n=normalize(cross(dFdx(point),dFdy(point)));
 vec3 v=normalize(vec3(.3,1.,.4));
 float edge=pow(1.-abs(dot(normalize(vec3(0.,.19,1.)),n)),3.);
 float filament=pow(abs(dot(v,n)),18.);
 float r=length(point.xz);
 float ring=abs(r-1.1-age*3.79);
 float glint=exp(-ring*16.)+.4*exp(-abs(ring-.25)*18.)+.24*exp(-abs(ring-.51)*11.);
 float fade=smoothstep(0.,.09,st.y)*(1.-smoothstep(.67,1.,st.y));
 float shimmer=.57+.36*sin(22.*point.x+2.*cos(7.*point.z))+.14*sin(point.z*11.+age*4.);
 float k=.017+(filament*.18+edge*.08)*exp(-1.5*ring)+glint*.55*shimmer;
 if(kind>.5){fade=smoothstep(.02,.15,st.y);k=.061+.27*edge+.72*filament+smoothstep(.937,.997,st.y)*.67;}
 vec3 tint=mix(vec3(.65,.94,.85),vec3(1.,.68,.29),landing);
 gl_FragColor=vec4(tint*(.66+k),min(.98,k)*opacity*fade);
}`;
const bloomVS = `
uniform float open;
varying vec2 st;
void main(){
 st=uv;float v=uv.y,x=(uv.x-.5)*2.;
 float width=pow(max(0.,sin(v*3.14159)),.58);
 float curl=(1.-open)*2.2;
 vec3 p=vec3(x*width*1.34,v*(3.94-curl*.82),.48*width+.26*x*x+curl*v*v+.10*sin(v*5.1+x));
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}
`;
const bloomFS = `
uniform float fade;varying vec2 st;
void main(){
 float stripe=.5+.5*sin(st.x*168.+sin(st.y*4.+st.x*8.)*2.2);
 vec3 silk=mix(vec3(.46,.054,.12),vec3(1.,.58,.674),smoothstep(.1,.96,st.y));
 float p=abs(st.x-.5)*2.;
 silk+=.13*p+.032*stripe-.14*sin(st.y*4.67+st.x*4.);
 gl_FragColor=vec4(silk,fade*(1.-smoothstep(.88,1.,p)));
}`;

// A curling, translucent plume of incense behind Noir.
const threadVS = `
uniform float age;varying vec2 st;varying vec3 normalV;
void main(){
 st=uv;float a=(uv.x*1.44+age*.9)*6.283185;
 float crossSection=uv.y*6.283185;
 float s=sin(uv.x*3.14159);
 float radius=s*(.258+.053*cos(5.*a)+.089*sin(3.*a+age));
 vec3 dir=vec3(cos(a),0.,sin(a));
 vec3 p=(1.88+.38*cos(a*1.5+age)+radius*cos(crossSection))*dir;
 p.y=(uv.x-.5)*4.65+.31*cos(3.*a)+max(.012,radius)*1.22*sin(crossSection);
 normalV=normalMatrix*normalize(dir*cos(crossSection)+vec3(0.,sin(crossSection),0.));
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;
const threadFS = `
uniform float fade;varying vec2 st;varying vec3 normalV;
void main(){
 vec3 n=normalize(normalV);
 float rim=pow(1.-abs(n.z),2.);
 float lit=pow(abs(dot(n,normalize(vec3(-.28,.62,.73)))),12.);
 float silk=.12*pow(.5+.5*sin(st.y*53.+sin(st.x*14.)),6.);vec3 c=mix(vec3(.214,.098,.45),vec3(.86,.63,1.),rim)+vec3(.91,.814,1.)*(lit+silk);
 float vein=sin(st.y*42.+st.x*9.+3.*sin(st.x*18.))*.5+.5;
 float strand=.077+pow(vein,3.)*.18+rim*.13+.075*lit;
 gl_FragColor=vec4(c,fade*min(1.,5.*sin(st.x*3.14159))*strand);
}`;
const newUniforms = (...names: string[]) =>
  Object.fromEntries(names.map((n) => [n, { value: 0 }]));
const values = (m: T.Mesh | T.Points) =>
  (m.material as T.ShaderMaterial).uniforms;
export function Garden({ head }: { head: Playhead }) {
  const stuff = useMemo(() => {
    const particles = [];
    for (let i = 0; i < 510; i++)
      particles.push(
        2.39996 * i,
        2.08 + 4 * ((i * 0.530143) % 1),
        (i * 0.417689) % 1,
      );
    return {
      positions: new T.Float32BufferAttribute(particles, 3),
      motes: newUniforms("u", "age", "sky", "px", "wind"),
      surface: newUniforms("kind", "age", "opacity", "landing"),
      crest: newUniforms("kind", "age", "opacity", "landing"),
      bloom: newUniforms("open", "fade"),
      thread: newUniforms("age", "fade"),
    };
  }, []);
  const dust = useRef<T.Points>(null),
    water = useRef<T.Mesh>(null),
    crown = useRef<T.Mesh>(null),
    flower = useRef<T.Group>(null),
    thread = useRef<T.Mesh>(null);
  useFrame(({ gl }, dt) => {
    const t = head.view,
      w = worldTime(t),
      sky = altitude(t),
      height = gl.domElement.height;
    const d = dust.current!,
      m = values(d);
    m.u.value = t;
    m.age.value = w;
    m.sky.value = sky;
    m.px.value = height;
    if (!head.paused && !head.moving && head.visible && !head.baking)
      m.wind.value += Math.min(0.05, dt);
    d.visible = t < 0.42 && head.edition === undefined;
    d.geometry.setDrawRange(0, head.quality ? 248 : 510);
    const land = t > 0.85,
      when = land ? impact : splash,
      age = ((land ? t : Math.min(t, 0.287)) - when) / (land ? 0.07 : 0.069);
    for (const layer of [water.current!, crown.current!]) {
      const crest = layer === crown.current;
      layer.visible =
        head.edition === undefined &&
        age > -0.28 &&
        age < 1.2 &&
        !(land && crest);
      if (!layer.visible) continue;
      layer.position.y = land ? -2.099 : altitude(splash);
      const u = values(layer);
      u.age.value = age;
      u.kind.value = +crest;
      u.landing.value = +land;
      u.opacity.value =
        smooth(age, -0.28, 0.04) *
        (1 - smooth(age, crest ? 0.34 : 0.4, 0.93)) *
        (land ? 0.82 : 0.74);
    }
    const group = flower.current!;
    group.visible = t > 0.435 && t < 0.57;
    if (group.visible) {
      group.position.set(0, sky, -2.16);
      group.rotation.y = 0.22 + Math.sin(m.wind.value * 0.42) * 0.09;
      for (const child of group.children) {
        const v = values(child as T.Mesh);
        v.open.value = smooth(t, 0.439, 0.507);
        v.fade.value =
          0.068 * smooth(t, 0.434, 0.49) * (1 - smooth(t, 0.51, 0.571));
      }
    }
    const ribbon = thread.current!;
    ribbon.visible = t > 0.773 && t < 0.921;
    if (ribbon.visible) {
      ribbon.position.y = sky;
      const u = values(ribbon);
      u.age.value = (w - 0.681) * 9.7 + 0.068 * Math.sin(m.wind.value * 0.59);
      u.fade.value = smooth(t, 0.773, 0.82) * (1 - smooth(t, 0.865, 0.918));
    }
  }, -1);
  return (
    <>
      <Botanicals head={head} />
      <points ref={dust} frustumCulled={false} renderOrder={6}>
        <bufferGeometry>
          <primitive attach="attributes-position" object={stuff.positions} />
        </bufferGeometry>
        <shaderMaterial
          uniforms={stuff.motes}
          vertexShader={moteVS}
          fragmentShader={moteFS}
          depthWrite={false}
          transparent
          blending={T.AdditiveBlending}
        />
      </points>
      {[water, crown].map((ref, i) => (
        <mesh key={i} ref={ref} frustumCulled={false} renderOrder={3}>
          <planeGeometry args={[1, 1, 154, i ? 14 : 62]} />
          <shaderMaterial
            vertexShader={waveVS}
            fragmentShader={waveFS}
            uniforms={i ? stuff.crest : stuff.surface}
            transparent
            side={T.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      ))}
      <group ref={flower}>
        {Array.from({ length: 7 }, (_, i) => (
          <mesh
            frustumCulled={false}
            key={i}
            rotation-z={(i * 2 * Math.PI) / 7 - 0.23}
          >
            <planeGeometry args={[1, 1, 22, 34]} />
            <shaderMaterial
              uniforms={stuff.bloom}
              vertexShader={bloomVS}
              fragmentShader={bloomFS}
              side={T.DoubleSide}
              transparent
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>
      <mesh ref={thread} frustumCulled={false}>
        <planeGeometry args={[1, 1, 180, 16]} />
        <shaderMaterial
          uniforms={stuff.thread}
          vertexShader={threadVS}
          fragmentShader={threadFS}
          side={T.DoubleSide}
          transparent
          depthWrite={false}
        />
      </mesh>
    </>
  );
}
