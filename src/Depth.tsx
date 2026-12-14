import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as T from "three";
import { smooth, impact } from "./flight";
import type { Playhead } from "./motion";

// A stationary volume of illuminated dust. Near and far flecks pass the
// camera at different speeds as it descends, with no simulation to rewind.
export function Depth({ playhead }: { playhead: Playhead }) {
  const dust = useRef<T.Points>(null),
    pool = useRef<T.Mesh>(null);
  const field = useMemo(() => {
    const points = [];
    for (let i = 0; i < 890; i++) {
      const a = i * 2.39996323,
        radius = 1.94 + 2.8 * ((i * 0.75487766) % 1);
      points.push(
        radius * Math.sin(a),
        -2.2 + 44.6 * ((i * 0.438579) % 1),
        radius * Math.cos(a),
      );
    }
    return new T.Float32BufferAttribute(points, 3);
  }, []);
  const uniforms = useMemo(
    () => ({ gain: { value: 0 }, phase: { value: 0 } }),
    [],
  );
  useFrame(() => {
    const p = playhead.view / 7;
    dust.current!.visible = p < 0.76;
    (dust.current!.material as T.ShaderMaterial).uniforms.gain.value =
      (0.4 + 0.6 * smooth(p, 0, 0.15)) * (1 - smooth(p, 0.735, 0.76));
    pool.current!.visible = p > 0.901;
    (pool.current!.material as T.ShaderMaterial).uniforms.phase.value =
      (p - impact) * 10;
  });
  return (
    <>
      <points ref={dust} frustumCulled={false} renderOrder={2}>
        <bufferGeometry>
          <primitive attach="attributes-position" object={field} />
        </bufferGeometry>
        <shaderMaterial
          transparent
          depthWrite={false}
          uniforms={uniforms}
          blending={T.AdditiveBlending}
          vertexShader={`
          uniform float gain;
          varying float alpha,halo;
          void main(){
            vec4 v=modelViewMatrix*vec4(position,1.);
            gl_Position=projectionMatrix*v;
            float seed=fract(abs(position.y)*37.18);
            float nearLens=1.-smoothstep(11.,17.,-v.z);
            halo=smoothstep(.78,1.,seed)*nearLens;
            gl_PointSize=(1.1+2.3*seed+10.*halo)*clamp(14./-v.z,.6,1.6);
            float edge=length(gl_Position.xy/gl_Position.w);
            alpha=gain*smoothstep(.28,.7,edge)*(1.-smoothstep(.95,1.14,edge))*(.36+.45*seed);
          }`}
          fragmentShader={`
          varying float alpha,halo;
          void main(){
            float d=length(gl_PointCoord-.5)*2.;
            float a=(1.-smoothstep(.03,1.,d))*(1.-.74*halo);
            gl_FragColor=vec4(1.,.815,.50,alpha*a);
          }`}
        />
      </points>
      <mesh ref={pool} position={[0, -2.028, 0]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[14, 14]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          uniforms={uniforms}
          vertexShader={`
          varying vec2 xy;
          void main(){xy=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
        `}
          fragmentShader={`
          varying vec2 xy; uniform float phase;
          void main(){
            float fade=smoothstep(-.44,-.01,phase);
            float r=length(xy);
            float t=clamp(phase/.55,0.,1.);
            float wave=abs(r-1.18-3.53*t*(2.-t));
            float edge=exp(-wave*31.)+.42*exp(-wave*8.)+.45*exp(-abs(wave-.32)*35.)+.3*exp(-abs(wave-.51)*22.);
            float light=fade*edge*(1.-t)*smoothstep(-.04,.028,phase);
            float shadow=fade*exp(-dot(xy*vec2(.62,1.3),xy*vec2(.62,1.3)));light+=.21*fade*exp(-abs(r-2.8)*2.5);
            gl_FragColor=vec4(mix(vec3(.06,.019,.01),vec3(1.,.68,.24),clamp(3.*light,0.,1.)),min(.87,light+.73*shadow));
          }`}
        />
      </mesh>
    </>
  );
}
