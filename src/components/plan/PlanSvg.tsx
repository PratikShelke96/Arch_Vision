import { forwardRef, type PointerEvent as RPE } from "react";
import { dimLabel, roomArea, type FloorPlan, type Furniture, type Opening } from "@/lib/plan/types";

const WALL = 0.5; // ft
const EXT = 0.75;

function FurnitureShape({ f }: { f: Furniture }) {
  const s = { fill: "none", stroke: "var(--furniture)", strokeWidth: 0.08 } as const;
  const { x, y, w, h } = f;
  switch (f.type) {
    case "double_bed":
    case "single_bed":
      return (
        <g>
          <rect x={x} y={y} width={w} height={h} rx={0.2} {...s} fill="var(--card)" />
          <rect x={x + 0.3} y={y + 0.3} width={f.type === "double_bed" ? w / 2 - 0.45 : w - 0.6} height={1.2} rx={0.3} {...s} />
          {f.type === "double_bed" && <rect x={x + w / 2 + 0.15} y={y + 0.3} width={w / 2 - 0.45} height={1.2} rx={0.3} {...s} />}
          <line x1={x} y1={y + 2.2} x2={x + w} y2={y + 2.2} {...s} />
        </g>
      );
    case "sofa":
      return (
        <g>
          <rect x={x} y={y} width={w} height={h} rx={0.4} {...s} fill="var(--card)" />
          <rect x={x + 0.5} y={y} width={w - 1} height={h - 0.8} rx={0.2} {...s} />
        </g>
      );
    case "dining_table": {
      const chairs = Math.max(2, Math.floor(w / 1.8));
      return (
        <g>
          {Array.from({ length: chairs }).map((_, i) => {
            const cx = x + ((i + 0.5) * w) / chairs - 0.6;
            return (
              <g key={i}>
                <rect x={cx} y={y - 1.4} width={1.2} height={1.1} rx={0.2} {...s} />
                <rect x={cx} y={y + h + 0.3} width={1.2} height={1.1} rx={0.2} {...s} />
              </g>
            );
          })}
          <rect x={x} y={y} width={w} height={h} rx={0.3} {...s} fill="var(--card)" />
        </g>
      );
    }
    case "toilet":
      return (
        <g>
          <rect x={x} y={y} width={w} height={0.7} {...s} fill="var(--card)" />
          <ellipse cx={x + w / 2} cy={y + 0.7 + (h - 0.7) / 2} rx={w / 2.2} ry={(h - 0.7) / 2} {...s} fill="var(--card)" />
        </g>
      );
    case "basin":
    case "sink":
      return (
        <g>
          <rect x={x} y={y} width={w} height={h} rx={0.2} {...s} fill="var(--card)" />
          <ellipse cx={x + w / 2} cy={y + h / 2} rx={w / 3} ry={h / 3.2} {...s} />
        </g>
      );
    case "shower":
      return (
        <g>
          <rect x={x} y={y} width={w} height={h} {...s} strokeDasharray="0.3 0.2" />
          <line x1={x} y1={y} x2={x + w} y2={y + h} {...s} />
          <line x1={x + w} y1={y} x2={x} y2={y + h} {...s} />
          <circle cx={x + w / 2} cy={y + h / 2} r={0.3} {...s} />
        </g>
      );
    case "stove":
      return (
        <g>
          <rect x={x} y={y} width={w} height={h} {...s} fill="var(--card)" />
          {[0.3, 0.7].map((fx) => [0.3, 0.7].map((fy) => <circle key={`${fx}${fy}`} cx={x + w * fx} cy={y + h * fy} r={Math.min(w, h) * 0.15} {...s} />))}
        </g>
      );
    case "plant":
      return (
        <g>
          <circle cx={x + w / 2} cy={y + h / 2} r={w / 2} {...s} stroke="var(--success)" />
          <circle cx={x + w / 2} cy={y + h / 2} r={w / 4} {...s} stroke="var(--success)" />
        </g>
      );
    case "car":
      return (
        <g>
          <rect x={x} y={y} width={w} height={h} rx={1} {...s} />
          <rect x={x + w * 0.15} y={y + h * 0.25} width={w * 0.7} height={h * 0.45} rx={0.5} {...s} />
        </g>
      );
    case "rug":
      return <rect x={x} y={y} width={w} height={h} rx={0.2} {...s} strokeDasharray="0.25 0.25" />;
    case "stairs":
      return (
        <g>
          <rect x={x} y={y} width={w} height={h} {...s} />
          {Array.from({ length: Math.floor(h / 0.9) }).map((_, i) => (
            <line key={i} x1={x} x2={x + w} y1={y + i * 0.9} y2={y + i * 0.9} {...s} />
          ))}
        </g>
      );
    case "washing_machine":
      return (
        <g>
          <rect x={x} y={y} width={w} height={h} {...s} fill="var(--card)" />
          <circle cx={x + w / 2} cy={y + h / 2} r={w / 3} {...s} />
        </g>
      );
    case "wardrobe":
      return (
        <g>
          <rect x={x} y={y} width={w} height={h} {...s} fill="var(--card)" />
          <line x1={x + w / 2} y1={y} x2={x + w / 2} y2={y + h} {...s} />
        </g>
      );
    case "chair":
      return <rect x={x} y={y} width={w} height={h} rx={0.4} {...s} />;
    default:
      return <rect x={x} y={y} width={w} height={h} rx={0.15} {...s} fill="var(--card)" />;
  }
}

function DoorShape({ d }: { d: Opening }) {
  const hw = d.width / 2;
  if (d.orientation === "h") {
    const x0 = d.x - hw;
    return (
      <g>
        <rect x={x0} y={d.y - WALL} width={d.width} height={WALL * 2} fill="var(--card)" />
        <line x1={x0} y1={d.y} x2={x0} y2={d.y - d.width} stroke="var(--wall)" strokeWidth={0.1} />
        <path d={`M ${x0 + d.width} ${d.y} A ${d.width} ${d.width} 0 0 0 ${x0} ${d.y - d.width}`} fill="none" stroke="var(--wall)" strokeWidth={0.06} strokeDasharray="0.2 0.15" />
      </g>
    );
  }
  const y0 = d.y - hw;
  return (
    <g>
      <rect x={d.x - WALL} y={y0} width={WALL * 2} height={d.width} fill="var(--card)" />
      <line x1={d.x} y1={y0} x2={d.x + d.width} y2={y0} stroke="var(--wall)" strokeWidth={0.1} />
      <path d={`M ${d.x} ${y0 + d.width} A ${d.width} ${d.width} 0 0 0 ${d.x + d.width} ${y0}`} fill="none" stroke="var(--wall)" strokeWidth={0.06} strokeDasharray="0.2 0.15" />
    </g>
  );
}

function WindowShape({ w }: { w: Opening }) {
  const hw = w.width / 2;
  const t = EXT;
  if (w.orientation === "h")
    return (
      <g>
        <rect x={w.x - hw} y={w.y - t / 2} width={w.width} height={t} fill="var(--card)" stroke="var(--blueprint)" strokeWidth={0.08} />
        <line x1={w.x - hw} x2={w.x + hw} y1={w.y} y2={w.y} stroke="var(--blueprint)" strokeWidth={0.08} />
      </g>
    );
  return (
    <g>
      <rect x={w.x - t / 2} y={w.y - hw} width={t} height={w.width} fill="var(--card)" stroke="var(--blueprint)" strokeWidth={0.08} />
      <line y1={w.y - hw} y2={w.y + hw} x1={w.x} x2={w.x} stroke="var(--blueprint)" strokeWidth={0.08} />
    </g>
  );
}

export interface PlanSvgProps {
  plan: FloorPlan;
  showFurniture?: boolean;
  showDimensions?: boolean;
  showLabels?: boolean;
  selectedRoomId?: string | null;
  highlightIds?: string[];
  onRoomPointerDown?: (id: string, e: RPE<SVGRectElement>) => void;
  onRoomClick?: (id: string) => void;
  className?: string;
  compact?: boolean;
}

export const PlanSvg = forwardRef<SVGSVGElement, PlanSvgProps>(function PlanSvg(
  { plan, showFurniture = true, showDimensions = true, showLabels = true, selectedRoomId, highlightIds, onRoomPointerDown, onRoomClick, className, compact },
  ref,
) {
  const pad = compact ? 2 : 6;
  const W = plan.plotWidth;
  const L = plan.plotLength;
  const fs = Math.max(0.8, Math.min(W, L) / 38);
  return (
    <svg
      ref={ref}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`${-pad} ${-pad} ${W + pad * 2} ${L + pad * 2}`}
      className={className}
      style={{ fontFamily: "IBM Plex Mono, monospace" }}
    >
      <rect x={-pad} y={-pad} width={W + pad * 2} height={L + pad * 2} fill="var(--card)" />
      {plan.rooms.map((r) => (
        <rect
          key={r.id}
          x={r.x}
          y={r.y}
          width={r.w}
          height={r.h}
          fill={`var(--room-${r.type})`}
          stroke={selectedRoomId === r.id ? "var(--blueprint)" : "var(--wall)"}
          strokeWidth={selectedRoomId === r.id ? 0.35 : WALL}
          opacity={highlightIds && !highlightIds.includes(r.id) ? 0.4 : 1}
          style={{ cursor: onRoomPointerDown || onRoomClick ? "pointer" : undefined }}
          onPointerDown={onRoomPointerDown ? (e) => onRoomPointerDown(r.id, e) : undefined}
          onClick={onRoomClick ? () => onRoomClick(r.id) : undefined}
        />
      ))}
      {showFurniture && (
        <g pointerEvents="none">
          {plan.rooms.flatMap((r) => r.furniture.map((f) => <FurnitureShape key={f.id} f={f} />))}
        </g>
      )}
      <rect x={0} y={0} width={W} height={L} fill="none" stroke="var(--wall)" strokeWidth={EXT} pointerEvents="none" />
      <g pointerEvents="none">
        {plan.windows.map((w) => <WindowShape key={w.id} w={w} />)}
        {plan.doors.map((d) => <DoorShape key={d.id} d={d} />)}
      </g>
      {showLabels && (
        <g pointerEvents="none">
          {plan.rooms.map((r) => {
            const small = r.w < 7 || r.h < 6;
            return (
              <g key={r.id} textAnchor="middle">
                <text x={r.x + r.w / 2} y={r.y + r.h / 2} fontSize={small ? fs * 0.7 : fs} fontWeight={600} fill="var(--foreground)" style={{ fontFamily: "Space Grotesk, sans-serif" }}>
                  {r.name}
                </text>
                {showDimensions && (
                  <text x={r.x + r.w / 2} y={r.y + r.h / 2 + fs * 1.15} fontSize={fs * 0.68} fill="var(--muted-foreground)">
                    {dimLabel(r)}
                    {!small && ` · ${roomArea(r)} sf`}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      )}
      {plan.doors
        .filter((d) => d.kind === "entrance")
        .map((d) => (
          <g key={`e-${d.id}`} pointerEvents="none">
            <path d={`M ${d.x} ${L + pad * 0.75} L ${d.x} ${L + 1.2} M ${d.x - 0.8} ${L + 2} L ${d.x} ${L + 1.2} L ${d.x + 0.8} ${L + 2}`} stroke="var(--accent-foreground)" strokeWidth={0.2} fill="none" />
            {!compact && (
              <text x={d.x} y={L + pad * 0.9} fontSize={fs * 0.7} textAnchor="middle" fill="var(--accent-foreground)">
                ENTRANCE
              </text>
            )}
          </g>
        ))}
      {showDimensions && !compact && (
        <g fill="var(--muted-foreground)" stroke="var(--muted-foreground)" strokeWidth={0.06} fontSize={fs * 0.75} pointerEvents="none">
          <line x1={0} y1={-pad / 2} x2={W} y2={-pad / 2} />
          <line x1={0} y1={-pad / 2 - 0.5} x2={0} y2={-pad / 2 + 0.5} />
          <line x1={W} y1={-pad / 2 - 0.5} x2={W} y2={-pad / 2 + 0.5} />
          <text x={W / 2} y={-pad / 2 - 0.5} textAnchor="middle" stroke="none">{W}' 0"</text>
          <line x1={-pad / 2} y1={0} x2={-pad / 2} y2={L} />
          <line x1={-pad / 2 - 0.5} y1={0} x2={-pad / 2 + 0.5} y2={0} />
          <line x1={-pad / 2 - 0.5} y1={L} x2={-pad / 2 + 0.5} y2={L} />
          <text x={-pad / 2 - 0.6} y={L / 2} textAnchor="middle" stroke="none" transform={`rotate(-90 ${-pad / 2 - 0.6} ${L / 2})`}>{L}' 0"</text>
          <g transform={`translate(${W + pad / 2} ${-pad / 2 + 0.5})`} stroke="var(--foreground)">
            <line x1={0} y1={2.5} x2={0} y2={0} strokeWidth={0.15} />
            <text x={0} y={-0.3} textAnchor="middle" stroke="none" fill="var(--foreground)" fontWeight={700}>N</text>
          </g>
        </g>
      )}
    </svg>
  );
});
