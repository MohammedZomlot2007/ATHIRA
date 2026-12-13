import { useMemo, useEffect } from "react";
import * as T from "three";

const star = new Path2D(
  "M0 -110 Q9 -13 90 0 Q9 13 0 110 Q-9 13 -90 0 Q-9 -13 0 -110 Z",
);
function stamp(g: CanvasRenderingContext2D, x: number, y: number, s: number) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.fill(star);
  g.rotate(Math.PI / 4);
  g.scale(0.64, 0.64);
  g.fill(star);
  g.restore();
}
function artwork(side: "back" | "cap" | "base" | "flank") {
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = side === "back" ? 680 : 768;
  const g = c.getContext("2d")!,
    w = c.width,
    h = c.height;
  const gold = g.createLinearGradient(35, 94, 695, 637);
  ["#b47e39", "#fff1bc", "#d29b53", "#ffedb1", "#c28439"].forEach((col, i) =>
    gold.addColorStop(i / 4, col),
  );
  function line(y: number, str: string, font: string, space: number) {
    g.font = font;
    g.textAlign = "center";
    g.letterSpacing = space + "px";
    g.fillText(str, w / 2 + space / 2, y);
  }
  if (side === "back") {
    const b = g.createLinearGradient(0, 0, w, h);
    b.addColorStop(0, "#1f130e");
    b.addColorStop(0.43, "#492a19");
    b.addColorStop(1, "#110906");
    g.fillStyle = b;
    g.fillRect(0, 0, w, h);
    g.fillStyle = g.strokeStyle = gold;
    g.lineWidth = 4;
    g.strokeRect(12, 12, w - 24, h - 24);
    g.lineWidth = 1.5;
    g.strokeRect(25, 25, w - 50, h - 50);
    stamp(g, w / 2, 127, 0.57);
    g.direction = "rtl";
    line(321, "أثيرة", '124px "IBM Plex Sans Arabic", sans-serif', 0);
    g.direction = "ltr";
    line(440, "ATHIRA", '72px "Cormorant Garamond",serif', 17);
    g.fillRect(305, 495, 158, 2);
    line(567, "EAU DE PARFUM", "23px Inter", 8);
  } else if (side === "flank") {
    g.fillStyle = gold;
    g.translate(384, 384);
    g.rotate(-Math.PI / 2);
    g.translate(-384, -384);
    line(412, "ATHIRA", '96px "Cormorant Garamond",serif', 25);
    stamp(g, 78, 385, 0.23);
    stamp(g, 690, 385, 0.23);
  } else {
    if (side === "base") {
      g.fillStyle = "#27160c";
      g.beginPath();
      g.arc(384, 384, 354, 0, 2 * Math.PI);
      g.fill();
    }
    g.fillStyle = g.strokeStyle = gold;
    for (const [radius, width] of [
      [349, 4],
      [332, 1.5],
      [282, 1],
    ]) {
      g.lineWidth = width;
      g.beginPath();
      g.arc(384, 384, radius, 0, Math.PI * 2);
      g.stroke();
    }
    for (let i = 0; i < 72; i++) {
      g.save();
      g.translate(384, 384);
      g.rotate((i * Math.PI) / 36);
      g.fillRect(-1, 290, 2, i % 6 === 0 ? 32 : 12);
      g.restore();
    }
    stamp(g, 384, side === "base" ? 335 : 384, side === "base" ? 0.97 : 1.63);
    if (side === "base")
      line(538, "ATHIRA", '62px "Cormorant Garamond",serif', 10);
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function Insignia({ side }: { side: "body" | "lid" }) {
  const maps = useMemo(
    () =>
      side === "lid"
        ? [artwork("cap")]
        : [artwork("back"), artwork("flank"), artwork("base")],
    [side],
  );
  useEffect(() => () => maps.forEach((m) => m.dispose()), [maps]);
  if (side === "lid")
    return (
      <group position-y={2.562}>
        <mesh rotation-x={-Math.PI / 2}>
          <circleGeometry args={[0.656, 80]} />
          <meshStandardMaterial
            color="#191817"
            roughness={0.43}
            metalness={0.25}
          />
        </mesh>
        <mesh rotation-x={-Math.PI / 2} position-y={0.003}>
          <planeGeometry args={[1.29, 1.29]} />
          <meshBasicMaterial
            map={maps[0]}
            transparent
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      </group>
    );
  return (
    <>
      <mesh position={[0, 0.06, -0.613]} rotation-y={Math.PI}>
        <planeGeometry args={[1.8, 1.594]} />
        <meshBasicMaterial map={maps[0]} toneMapped={false} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh
          key={s}
          position={[1.373 * s, 0, 0]}
          rotation-y={(s * Math.PI) / 2}
        >
          <planeGeometry args={[1.9, 1.9]} />
          <meshBasicMaterial
            map={maps[1]}
            transparent
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ))}
      <mesh position={[0, -1.473, 0]} rotation-x={Math.PI / 2}>
        <planeGeometry args={[0.95, 0.95]} />
        <meshBasicMaterial
          map={maps[2]}
          transparent
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </>
  );
}
