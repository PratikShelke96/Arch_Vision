import type { FloorPlan } from "./types";

export interface Issue {
  level: "error" | "warning";
  message: string;
  roomId?: string;
}

const MIN: Partial<Record<string, number>> = { bedroom: 70, bathroom: 20, kitchen: 40, living: 100 };

export function validatePlan(p: FloorPlan): Issue[] {
  const issues: Issue[] = [];
  const e = 0.01;
  for (const r of p.rooms) {
    if (r.w < 3 || r.h < 3) issues.push({ level: "error", message: `${r.name} is narrower than 3 ft`, roomId: r.id });
    if (r.x < -e || r.y < -e || r.x + r.w > p.plotWidth + e || r.y + r.h > p.plotLength + e)
      issues.push({ level: "error", message: `${r.name} extends outside the plot`, roomId: r.id });
    const min = MIN[r.type];
    if (min && r.w * r.h < min) issues.push({ level: "warning", message: `${r.name} is below the recommended ${min} sq ft`, roomId: r.id });
    const ratio = Math.max(r.w, r.h) / Math.min(r.w, r.h);
    if (ratio > 3.2 && r.type !== "balcony" && r.type !== "garden")
      issues.push({ level: "warning", message: `${r.name} has a narrow proportion (1:${ratio.toFixed(1)})`, roomId: r.id });
  }
  for (let i = 0; i < p.rooms.length; i++)
    for (let j = i + 1; j < p.rooms.length; j++) {
      const a = p.rooms[i], b = p.rooms[j];
      const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ox > 0.05 && oy > 0.05) issues.push({ level: "error", message: `${a.name} overlaps ${b.name}`, roomId: a.id });
    }
  if (!p.doors.some((d) => d.kind === "entrance")) issues.push({ level: "error", message: "No main entrance" });
  if (!p.rooms.some((r) => r.type === "kitchen")) issues.push({ level: "warning", message: "No kitchen" });
  return issues;
}
