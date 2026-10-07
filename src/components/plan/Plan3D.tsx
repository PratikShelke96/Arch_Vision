import { Canvas } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, OrbitControls } from "@react-three/drei";
import { useMemo } from "react";
import type { FloorPlan, FurnitureType, Opening } from "@/lib/plan/types";

// Room floor colours resolved from CSS tokens at mount (3D materials need concrete colours).
function token(name: string, fallback: string) {
  if (typeof window === "undefined") return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  if (!v) return fallback;
  // three.js cannot parse oklch(); rasterise one pixel to get sRGB.
  const c = document.createElement("canvas");
  c.width = c.height = 1;
  const ctx = c.getContext("2d");
  if (!ctx) return fallback;
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return `rgb(${r},${g},${b})`;
}

const FURN_H: Partial<Record<FurnitureType, number>> = {
  double_bed: 1.8, single_bed: 1.8, wardrobe: 7, nightstand: 2, sofa: 2.6, coffee_table: 1.4, tv_unit: 1.8, rug: 0.05,
  dining_table: 2.5, counter: 3, sink: 3.05, stove: 3.1, fridge: 6, toilet: 1.4, basin: 2.8, shower: 0.1, washing_machine: 3,
  desk: 2.5, chair: 1.6, plant: 2.5, car: 4.5, altar: 3, shelf: 6, stairs: 0.6,
};

interface Seg { x1: number; y1: number; x2: number; y2: number; ext: boolean }

/** Walls derived from room rectangles, deduplicated, with door & window openings cut out. */
export function computeWalls(plan: FloorPlan) {
  const W = plan.plotWidth, L = plan.plotLength;
  const key = (s: Seg) => `${s.x1},${s.y1},${s.x2},${s.y2}`;
  const map = new Map<string, Seg>();
  for (const r of plan.rooms) {
    const segs: Seg[] = [
      { x1: r.x, y1: r.y, x2: r.x + r.w, y2: r.y, ext: r.y === 0 },
      { x1: r.x, y1: r.y + r.h, x2: r.x + r.w, y2: r.y + r.h, ext: r.y + r.h === L },
      { x1: r.x, y1: r.y, x2: r.x, y2: r.y + r.h, ext: r.x === 0 },
      { x1: r.x + r.w, y1: r.y, x2: r.x + r.w, y2: r.y + r.h, ext: r.x + r.w === W },
    ];
    segs.forEach((s) => map.set(key(s), s));
  }
  const cut = (s: Seg, ops: Opening[]) => {
    const horiz = s.y1 === s.y2;
    let parts: [number, number][] = [[horiz ? s.x1 : s.y1, horiz ? s.x2 : s.y2]];
    for (const o of ops) {
      if (horiz ? o.orientation !== "h" || Math.abs(o.y - s.y1) > 0.05 : o.orientation !== "v" || Math.abs(o.x - s.x1) > 0.05) continue;
      const c = horiz ? o.x : o.y;
      const a = c - o.width / 2, b = c + o.width / 2;
      parts = parts.flatMap(([p, q]) => (b <= p || a >= q ? [[p, q]] : ([[p, a], [b, q]] as [number, number][]).filter(([m, n]) => n - m > 0.05)));
    }
    return parts.map(([p, q]) => (horiz ? { ...s, x1: p, x2: q } : { ...s, y1: p, y2: q }));
  };
  const walls = [...map.values()].flatMap((s) => cut(s, plan.doors));
  const sills = [...map.values()].filter((s) => s.ext).flatMap((s) => {
    const full = cut(s, plan.windows);
    const horiz = s.y1 === s.y2;
    return plan.windows
      .filter((w) => (horiz ? w.orientation === "h" && Math.abs(w.y - s.y1) < 0.05 && w.x > s.x1 && w.x < s.x2 : w.orientation === "v" && Math.abs(w.x - s.x1) < 0.05 && w.y > s.y1 && w.y < s.y2))
      .map((w) => ({ w, horiz, full }));
  });
  return { walls, windows: sills.map((s) => s.w) };
}

function Scene({ plan, wallHeight, showRoof }: { plan: FloorPlan; wallHeight: number; showRoof: boolean }) {
  const { walls, windows } = useMemo(() => computeWalls(plan), [plan]);
  const cx = plan.plotWidth / 2, cz = plan.plotLength / 2;
  const colors = useMemo(() => {
    const m: Record<string, string> = {};
    plan.rooms.forEach((r) => (m[r.type] = token(`--room-${r.type}`, "#eee")));
    return { ...m, wall: "#f4f1ea", furniture: "#8a8f99", wood: "#b08866", glass: "#9cc3db" };
  }, [plan]);

  return (
    <group position={[-cx, 0, -cz]}>
      <mesh rotation-x={-Math.PI / 2} position={[cx, -0.05, cz]} receiveShadow>
        <planeGeometry args={[plan.plotWidth + 30, plan.plotLength + 30]} />
        <meshStandardMaterial color="#d9d4c7" />
      </mesh>
      {plan.rooms.map((r) => (
        <group key={r.id}>
          <mesh rotation-x={-Math.PI / 2} position={[r.x + r.w / 2, 0.01, r.y + r.h / 2]} receiveShadow>
            <planeGeometry args={[r.w, r.h]} />
            <meshStandardMaterial color={colors[r.type]} roughness={0.9} />
          </mesh>
          {r.furniture.map((f) => {
            const h = FURN_H[f.type] ?? 2;
            const col = f.type === "plant" ? "#6f8f5c" : f.type.includes("bed") || f.type === "sofa" ? "#c9bfae" : f.type === "car" ? "#5b6b80" : f.type === "rug" ? "#b9a48a" : colors.wood;
            return (
              <mesh key={f.id} position={[f.x + f.w / 2, h / 2, f.y + f.h / 2]} castShadow receiveShadow>
                {f.type === "plant" ? <cylinderGeometry args={[f.w / 2.2, f.w / 3, h, 12]} /> : <boxGeometry args={[f.w, h, f.h]} />}
                <meshStandardMaterial color={col} roughness={0.7} />
              </mesh>
            );
          })}
        </group>
      ))}
      {walls.map((s, i) => {
        const horiz = s.y1 === s.y2;
        const len = horiz ? s.x2 - s.x1 : s.y2 - s.y1;
        const t = s.ext ? 0.75 : 0.45;
        return (
          <mesh key={i} position={[(s.x1 + s.x2) / 2, wallHeight / 2, (s.y1 + s.y2) / 2]} castShadow receiveShadow>
            <boxGeometry args={[horiz ? len + t : t, wallHeight, horiz ? t : len + t]} />
            <meshStandardMaterial color={colors.wall} roughness={0.85} />
          </mesh>
        );
      })}
      {windows.map((w) => (
        <mesh key={w.id} position={[w.x, wallHeight * 0.55, w.y]}>
          <boxGeometry args={[w.orientation === "h" ? w.width : 0.85, wallHeight * 0.4, w.orientation === "h" ? 0.85 : w.width]} />
          <meshStandardMaterial color={colors.glass} transparent opacity={0.65} metalness={0.2} roughness={0.1} />
        </mesh>
      ))}
      {plan.doors.map((d) => (
        <mesh key={d.id} position={[d.x, wallHeight * 0.9, d.y]}>
          <boxGeometry args={[d.orientation === "h" ? d.width : 0.45, wallHeight * 0.2, d.orientation === "h" ? 0.45 : d.width]} />
          <meshStandardMaterial color={colors.wall} />
        </mesh>
      ))}
      {showRoof && (
        <mesh position={[cx, wallHeight + 0.25, cz]}>
          <boxGeometry args={[plan.plotWidth + 1.5, 0.5, plan.plotLength + 1.5]} />
          <meshStandardMaterial color="#cfc8b8" transparent opacity={0.92} />
        </mesh>
      )}
    </group>
  );
}

export default function Plan3D({ plan, wallHeight = 10, showRoof = false }: { plan: FloorPlan; wallHeight?: number; showRoof?: boolean }) {
  const span = Math.max(plan.plotWidth, plan.plotLength);
  return (
    <Canvas shadows dpr={[1, 2]} camera={{ position: [span * 0.6, span * 0.9, span * 0.9], fov: 45 }}>
      <color attach="background" args={["#efece4"]} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[span, span * 1.5, span * 0.6]} intensity={1.6} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-span} shadow-camera-right={span} shadow-camera-top={span} shadow-camera-bottom={-span} />
      <Environment>
        <Lightformer intensity={1.5} position={[0, 10, 0]} scale={[20, 20, 1]} rotation-x={Math.PI / 2} />
        <Lightformer intensity={0.8} color="#ffe9cf" position={[-10, 3, 0]} rotation-y={Math.PI / 2} scale={[20, 4, 1]} />
      </Environment>
      <Scene plan={plan} wallHeight={wallHeight} showRoof={showRoof} />
      <ContactShadows position={[0, 0.02, 0]} opacity={0.3} scale={span * 2} blur={2} far={10} />
      <OrbitControls makeDefault maxPolarAngle={Math.PI / 2.1} minDistance={8} maxDistance={span * 3} target={[0, 0, 0]} />
    </Canvas>
  );
}
