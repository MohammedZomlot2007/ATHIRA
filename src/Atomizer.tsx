import { useMemo, useRef, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { smooth } from "./flight";
import { editions } from "./collection";
import type { Playhead } from "./motion";

export function Atomizer({
  head,
  model,
}: {
  head: Playhead;
  model: T.Object3D;
}) {
  const nozzle = useRef<T.Group>(null),
    cloud = useRef<T.Points>(null);
  const blend = useRef(0);
  const accent = editions[head.edition ?? 0].ink;
  const { cap, drops, ray } = useMemo(() => {
    const cap: { node: T.Object3D; initial: T.Vector3 }[] = [];
    model.traverse((o) => {
      if (
        /^(Belt|Crown|Guard|Flutes|Lip|Rim|Wind|Lacquer|Fine.(inner|outer|wire))/.test(
          o.name,
        )
      )
        cap.push({ node: o, initial: o.position.clone() });
    });
    const drops = new Float32Array(480 * 3);
    return { cap, drops, ray: new T.Raycaster() };
  }, [model]);
  useEffect(
    () => () => {
      delete head.hit;
    },
    [head],
  );
  useFrame(({ camera, invalidate }, dt) => {
    const valve = nozzle.current!,
      puff = cloud.current!;
    const end = head.lift ?? Number(!!head.opened);
    const delta = end - blend.current;
    const height = (blend.current =
      head.lift !== undefined || head.still || Math.abs(delta) < 0.001
        ? end
        : blend.current +
          Math.sign(delta) *
            Math.min(Math.abs(delta), Math.min(0.06, dt) * 1.6));
    for (const { node, initial } of cap) {
      node.position.copy(initial);
      node.position.y =
        (node.userData.restY ?? initial.y) +
        0.89 * smooth(height, 0, 0.46) -
        0.77 * smooth(height, 0.77, 1);
      node.position.x += 1.92 * smooth(height, 0.32, 1);
    }
    head.hit = (x, y) => {
      ray.setFromCamera(new T.Vector2(x, y), camera);
      const first = ray
        .intersectObjects([model, valve], true)
        .find((v) => v.object.visible && v.object instanceof T.Mesh);
      if (first && cap.some((c) => c.node === first.object)) return "cap";
      if (
        first &&
        head.opened &&
        (first.object.parent === valve || first.object.name === "Spout")
      )
        return "spray";
      return null;
    };
    const time = (performance.now() - (head.sprayAt ?? -5000)) * 0.001;
    valve.position.y =
      1.48 - 0.085 * Math.max(0, 1 - Math.abs(time - 0.113) / 0.114);
    puff.visible = time < 1.24 && time >= 0 && !!head.opened;
    if (puff.visible) {
      const a = puff.geometry.getAttribute("position");
      for (let i = 0; i < 480; i++) {
        const delay = 0.155 * ((i * 0.81818) % 1),
          u = Math.max(0, time - delay),
          l = (i * 0.53082) % 1;
        const theta = i * 2.399963,
          r = Math.sqrt((i * 0.177169) % 1);
        const travel = (1 - Math.exp(-u * 3.3)) * (2.35 + 3.05 * l);
        const spread = (head.still ? 0.14 : 0.238) * travel * r;
        a.setXYZ(
          i,
          spread * Math.cos(theta) + 0.24 * travel,
          1.48 + spread * Math.sin(theta) + 0.09 * travel - 0.34 * u * u,
          0.315 + travel,
        );
      }
      a.needsUpdate = true;
      const mat = puff.material as T.PointsMaterial;
      mat.opacity = 0.73 * (1 - smooth(time, 0.17, 1.24));
      mat.size = 0.021 + time * 0.048;
    }
    if (puff.visible || height !== end) invalidate();
  }, -1);
  return (
    <>
      <group ref={nozzle}>
        <mesh>
          <cylinderGeometry args={[0.278, 0.278, 0.39, 48]} />
          <meshStandardMaterial
            color={accent}
            metalness={0.68}
            roughness={0.25}
          />
        </mesh>
        <mesh position={[0, 0.148, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.279, 0.007, 8, 48, Math.PI * 2]} />
          <meshBasicMaterial color={accent} />
        </mesh>
        <mesh position={[0, 0, 0.278]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.084, 0.084, 0.02, 32]} />
          <meshStandardMaterial color="#29201c" />
        </mesh>
        <mesh position={[0, 0, 0.293]}>
          <ringGeometry args={[0.034, 0.07, 32]} />
          <meshBasicMaterial color={accent} />
        </mesh>
      </group>
      <points ref={cloud} frustumCulled={false} renderOrder={8}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[drops, 3]} />
        </bufferGeometry>
        <pointsMaterial
          color={accent}
          depthWrite={false}
          transparent
          blending={T.AdditiveBlending}
        />
      </points>
    </>
  );
}
