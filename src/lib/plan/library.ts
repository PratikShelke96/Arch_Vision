// Development/demo templates, procedurally generated from curated requirements (not dataset records).
import { generatePlan } from "./generator";
import type { FeatureKey, FloorPlan, Facing } from "./types";

const PRESETS: { b: number; ba: number; w: number; l: number; f: FeatureKey[]; k: "open" | "closed"; face: Facing }[] = [
  { b: 1, ba: 1, w: 20, l: 30, f: [], k: "open", face: "east" },
  { b: 1, ba: 1, w: 25, l: 30, f: ["balcony"], k: "closed", face: "north" },
  { b: 1, ba: 1, w: 20, l: 40, f: ["utility"], k: "open", face: "west" },
  { b: 2, ba: 1, w: 25, l: 40, f: ["balcony"], k: "closed", face: "east" },
  { b: 2, ba: 2, w: 30, l: 40, f: ["parking", "balcony"], k: "closed", face: "north" },
  { b: 2, ba: 2, w: 30, l: 40, f: ["dining", "pooja", "utility"], k: "open", face: "east" },
  { b: 2, ba: 2, w: 30, l: 45, f: ["parking", "utility"], k: "closed", face: "south" },
  { b: 2, ba: 1, w: 26, l: 50, f: ["parking"], k: "closed", face: "west" },
  { b: 2, ba: 2, w: 35, l: 40, f: ["parking", "garden"], k: "open", face: "north" },
  { b: 3, ba: 2, w: 30, l: 50, f: ["parking", "balcony", "pooja"], k: "closed", face: "east" },
  { b: 3, ba: 3, w: 40, l: 50, f: ["parking", "dining", "utility", "pooja"], k: "closed", face: "north" },
  { b: 3, ba: 2, w: 35, l: 45, f: ["balcony", "study"], k: "open", face: "west" },
  { b: 3, ba: 3, w: 40, l: 60, f: ["parking", "garden", "office", "dining"], k: "open", face: "east" },
  { b: 3, ba: 2, w: 30, l: 60, f: ["parking", "store"], k: "closed", face: "south" },
  { b: 3, ba: 3, w: 45, l: 50, f: ["parking", "balcony", "pooja", "utility", "dining"], k: "closed", face: "north" },
  { b: 4, ba: 3, w: 40, l: 60, f: ["parking", "pooja", "dining", "utility"], k: "closed", face: "east" },
  { b: 4, ba: 4, w: 50, l: 60, f: ["parking", "garden", "office", "dining", "balcony"], k: "open", face: "north" },
  { b: 4, ba: 3, w: 45, l: 55, f: ["parking", "guest", "store"], k: "closed", face: "west" },
  { b: 5, ba: 4, w: 50, l: 70, f: ["parking", "garden", "pooja", "dining", "utility", "study"], k: "closed", face: "east" },
  { b: 5, ba: 5, w: 60, l: 70, f: ["parking", "garden", "office", "dining", "balcony", "guest"], k: "open", face: "north" },
];

let cache: FloorPlan[] | null = null;

export function sampleLibrary(): FloorPlan[] {
  if (cache) return cache;
  cache = PRESETS.map((p, i) => {
    const features = Object.fromEntries(p.f.map((k) => [k, true]));
    const plan = generatePlan({
      plotWidth: p.w,
      plotLength: p.l,
      bedrooms: p.b,
      bathrooms: p.ba,
      facing: p.face,
      kitchenType: p.k,
      features,
      seed: 1000 + i * 7919,
      source: "seed_template",
      idPrefix: "PF-S",
    });
    plan.id = `PF-S${String(i + 1).padStart(3, "0")}`;
    plan.createdAt = "2026-01-01T00:00:00.000Z";
    plan.name = `${p.b} BHK ${p.face[0].toUpperCase() + p.face.slice(1)}-facing · ${p.w}×${p.l}`;
    return plan;
  });
  return cache;
}
