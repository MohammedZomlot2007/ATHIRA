import { useEffect, useRef } from "react";
import {
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Texture,
  Vector2,
  WebGLRenderer,
} from "three";

// The backdrop has its own low-frequency renderer so the glass stays demand-rendered.
export default function Silk() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = host.current!,
      canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
    });
    if (!context) return;
    const renderer = new WebGLRenderer({ canvas, context });
    const camera = new OrthographicCamera(),
      scene = new Scene();
    const image = new Image(),
      map = new Texture(image);
    const uniforms = {
      map: { value: map },
      time: { value: 0 },
      view: { value: new Vector2() },
      origin: { value: 0.5 },
    };
    const material = new ShaderMaterial({
      uniforms,
      vertexShader: `
 varying vec2 coord;
 varying float gleam;
 uniform float time,origin;
 uniform vec2 view;
 void main(){
  coord=uv*view+(1.-view)*vec2(origin,.5);
  float x=position.x,y=position.y;
  float u=3.6*x+2.*y+time*.82;
  float v=6.4*x-2.*y-time*.61;
  float amp=1.-smoothstep(-.4,.64,y);
  float z=amp*(.022*sin(u)+.013*sin(v));
  gleam=1.+amp*(.18*cos(u)+.065*cos(v));
  gl_Position=vec4(1.06*x,1.1*y+amp*(.055*sin(u)+.031*sin(v)),z,1.-z);
 }`,
      fragmentShader: `
 varying vec2 coord;
 varying float gleam;
 uniform sampler2D map;
 void main(){gl_FragColor=vec4(texture2D(map,coord).rgb*gleam,1.);}
 `,
    });
    const geometry = new PlaneGeometry(2, 2, 72, 48),
      mesh = new Mesh(geometry, material);
    mesh.frustumCulled = false;
    scene.add(mesh);
    let frame = 0,
      last = 0,
      active = false;
    function paint(now: number) {
      frame = requestAnimationFrame(paint);
      if (now - last < 56 || el.closest("[data-scrolling], [data-covered]"))
        return;
      last = now;
      uniforms.time.value = now * 0.001 + scrollY / innerHeight;
      renderer.render(scene, camera);
    }
    function sync() {
      cancelAnimationFrame(frame);
      if (active && image.naturalWidth && !document.hidden)
        frame = requestAnimationFrame(paint);
    }
    function resize() {
      const w = el.clientWidth,
        h = el.clientHeight,
        r = ((w / h) * image.height) / image.width;
      uniforms.view.value.set(Math.min(1, r), Math.min(1, 1 / r));
      uniforms.origin.value = innerWidth <= 800 ? 0.72 : 0.5;
      const scale = Math.min(1, 1100 / w, 740 / h);
      renderer.setSize(w * scale, h * scale, false);
    }
    const size = new ResizeObserver(resize);
    const visible = new IntersectionObserver(([entry]) => {
      active = entry.isIntersecting;
      sync();
    });
    document.addEventListener("visibilitychange", sync);
    function lost() {
      active = false;
      visible.disconnect();
      sync();
      canvas.remove();
    }
    canvas.addEventListener("webglcontextlost", lost);
    image.onload = () => {
      map.needsUpdate = true;
      resize();
      renderer.render(scene, camera);
      el.append(canvas);
      visible.observe(el);
      size.observe(el);
    };
    image.src = import.meta.env.BASE_URL + "studio.webp";
    return () => {
      image.onload = null;
      cancelAnimationFrame(frame);
      visible.disconnect();
      size.disconnect();
      document.removeEventListener("visibilitychange", sync);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.remove();
      map.dispose();
      material.dispose();
      geometry.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    };
  }, []);
  return <div className="waves" ref={host} />;
}
