// Procedural floor-plan generator (reimplemented from the original Python dataset/renderer logic).
// Pipeline: requirements -> zoning strategy -> room sizing -> rectangles -> doors -> windows -> entrance
//           -> furniture -> validation -> unique id.
import type {
  Door,
  FeatureKey,
  FloorPlan,
  Furniture,
  FurnitureType,
  LayoutStyle,
  PlanRequirements,
  Room,
  RoomType,
  Window,
} from "./types";
import { deriveWalls } from "./geometry";

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BASE_AREA: Record<RoomType, number> = {
  living: 230,
  dining: 110,
  kitchen: 95,
  bedroom: 140,
  bathroom: 42,
  parking: 150,
  balcony: 45,
  pooja: 28,
  office: 80,
  study: 75,
  utility: 32,
  store: 28,
  guest: 115,
  garden: 110,
  stair: 70,
};

const NAMES: Record<RoomType, string> = {
  living: "Living Room",
  dining: "Dining",
  kitchen: "Kitchen",
  bedroom: "Bedroom",
  bathroom: "Bathroom",
  parking: "Parking",
  balcony: "Balcony",
  pooja: "Pooja",
  office: "Home Office",
  study: "Study",
  utility: "Utility",
  store: "Store",
  guest: "Guest Room",
  garden: "Garden",
  stair: "Staircase",
};

interface Spec {
  type: RoomType;
  name: string;
  area: number;
}

const r05 = (v: number) => Math.round(v * 2) / 2;
let uid = 0;
const nid = (p: string) => `${p}_${(++uid).toString(36)}`;

function buildRows(req: PlanRequirements, rand: () => number): Spec[][] {
  const f = req.features;
  const jit = () => 0.85 + rand() * 0.3;
  const style = req.layoutStyle ?? "balanced";
  const styleFactor = (type: RoomType) => {
    if (style === "compact") return type === "living" || type === "bedroom" ? 0.9 : 0.95;
    if (style === "spacious") return type === "living" || type === "bedroom" ? 1.12 : 1.05;
    return 1;
  };
  const spec = (type: RoomType, name?: string, mult = 1): Spec => ({
    type,
    name: name ?? NAMES[type],
    area: BASE_AREA[type] * mult * styleFactor(type) * jit(),
  });

  const priv: Spec[] = [];
  const baths = Math.max(1, req.bathrooms);
  let bathsLeft = baths;
  for (let i = 0; i < req.bedrooms; i++) {
    priv.push(spec("bedroom", i === 0 ? "Master Bedroom" : `Bedroom ${i + 1}`, i === 0 ? 1.2 : 1));
    // attach bathrooms next to bedrooms until we run out (keep 1 common if possible)
    if (bathsLeft > 1 && i < baths - 1) {
      priv.push(spec("bathroom", i === 0 ? "Attached Bath" : `Bath ${i + 1}`));
      bathsLeft--;
    }
  }
  if (f.guest) priv.push(spec("guest"));
  if (f.study) priv.push(spec("study"));
  if (f.office) priv.push(spec("office"));
  if (f.balcony) priv.push(spec("balcony"));
  if (req.staircaseType === "inside") priv.push(spec("stair"));

  const service: Spec[] = [];
  service.push(spec("kitchen"));
  if (f.utility) service.push(spec("utility"));
  if (f.store) service.push(spec("store"));
  if (f.pooja) service.push(spec("pooja"));
  service.push(spec("bathroom", "Common Bath"));
  bathsLeft--;
  while (bathsLeft-- > 0) service.push(spec("bathroom", "Powder Room", 0.8));
  if (f.dining || req.kitchenType === "open") service.splice(1, 0, spec("dining"));

  const pub: Spec[] = [];
  if (f.garden) pub.push(spec("garden"));
  pub.push(spec("living"));
  if (f.parking) pub.push(spec("parking"));
  if (req.staircaseType === "outside") pub.push(spec("stair", "External Staircase"));

  // split private zone into two rows for large programmes
  const rows: Spec[][] = [];
  if (priv.length > 5) {
    const half = Math.ceil(priv.length / 2);
    rows.push(priv.slice(0, half), priv.slice(half));
  } else rows.push(priv);
  rows.push(service, pub);
  return rows;
}

function layoutRows(rows: Spec[][], W: number, L: number): Room[] {
  const rowAreas = rows.map((r) => r.reduce((s, x) => s + x.area, 0));
  const total = rowAreas.reduce((a, b) => a + b, 0);
  const rooms: Room[] = [];
  let y = 0;
  rows.forEach((row, ri) => {
    let h = ri === rows.length - 1 ? L - y : r05((rowAreas[ri] / total) * L);
    h = Math.max(h, 6);
    let x = 0;
    row.forEach((s, ci) => {
      const w = ci === row.length - 1 ? W - x : r05((s.area / rowAreas[ri]) * W);
      rooms.push({ id: nid(s.type), name: s.name, type: s.type, x, y, w, h, furniture: [] });
      x += w;
    });
    y += h;
  });
  return rooms;
}

function f(type: FurnitureType, x: number, y: number, w: number, h: number): Furniture {
  return { id: nid("f"), type, x: r05(x * 2) / 2, y: r05(y * 2) / 2, w, h };
}

export function furnish(r: Room): Furniture[] {
  const { x, y, w, h } = r;
  const cx = x + w / 2;
  const out: Furniture[] = [];
  const fits = (fw: number, fh: number) => fw < w - 0.8 && fh < h - 0.8;
  switch (r.type) {
    case "bedroom":
    case "guest": {
      const dbl = r.type === "bedroom" && w >= 10 && h >= 10;
      const bw = dbl ? 5 : 3.2;
      const bh = 6.6;
      if (fits(bw, bh)) out.push(f(dbl ? "double_bed" : "single_bed", cx - bw / 2, y + 0.6, bw, bh));
      if (fits(1.6, 1.6) && dbl) out.push(f("nightstand", cx - bw / 2 - 1.9, y + 0.6, 1.5, 1.5));
      const wh = Math.min(6, h - 4);
      if (w > 8 && wh > 2) out.push(f("wardrobe", x + w - 2.2, y + h - wh - 3.5, 2, wh));
      break;
    }
    case "bathroom": {
      if (fits(3, 3) && w >= 5) out.push(f("shower", x + 0.2, y + 0.2, 3, 3));
      out.push(f("toilet", x + w - 2, y + 0.4, 1.6, 2.3));
      if (h > 4.5) out.push(f("basin", x + w - 2.1, y + h - 2.6, 1.8, 1.4));
      break;
    }
    case "kitchen": {
      out.push(f("counter", x + 0.2, y + 0.2, w - 0.4, 2));
      out.push(f("sink", cx - 1.2, y + 0.4, 2.4, 1.5));
      if (h > 6) out.push(f("counter", x + w - 2.2, y + 2.2, 2, h - 4.5));
      out.push(f("stove", x + w - 2, y + 2.6, 1.7, 2));
      if (fits(2.5, 2.5)) out.push(f("fridge", x + 0.3, y + h - 3, 2.4, 2.4));
      break;
    }
    case "living": {
      const sw = Math.min(7, w - 3);
      if (sw > 4 && h > 9) {
        out.push(f("rug", cx - sw / 2, y + h / 2 - 2.5, sw, 5.5));
        out.push(f("sofa", cx - sw / 2, y + h / 2 + 2.2, sw, 2.8));
        out.push(f("coffee_table", cx - 1.8, y + h / 2 - 1, 3.6, 2));
        out.push(f("tv_unit", cx - sw / 2, y + 0.4, sw, 1.3));
      }
      out.push(f("plant", x + 0.5, y + 0.5, 1.4, 1.4));
      break;
    }
    case "dining": {
      const tw = Math.min(5, w - 3.5);
      if (tw > 2.5 && h > 6) out.push(f("dining_table", cx - tw / 2, y + h / 2 - 1.5, tw, 3));
      break;
    }
    case "parking":
      if (w >= 8 && h >= 11) out.push(f("car", cx - 3, y + h / 2 - 7, 6, Math.min(14, h - 1.5)));
      else if (w >= 13 && h >= 7) out.push(f("car", x + w / 2 - 7, y + h / 2 - 3, 14, 6));
      break;
    case "garden":
      out.push(f("plant", x + 0.6, y + 0.6, 2, 2), f("plant", x + w - 2.6, y + 0.6, 2, 2));
      if (h > 6) out.push(f("plant", x + 0.6, y + h - 2.6, 2, 2));
      break;
    case "balcony":
      out.push(f("plant", x + 0.4, y + 0.4, 1.4, 1.4));
      if (fits(1.6, 1.6)) out.push(f("chair", x + w - 2.2, y + h - 2.2, 1.6, 1.6));
      break;
    case "pooja":
      out.push(f("altar", cx - 1.2, y + 0.3, 2.4, 1.4));
      break;
    case "office":
    case "study":
      if (fits(4, 2)) out.push(f("desk", cx - 2, y + 0.4, 4, 2), f("chair", cx - 0.8, y + 2.7, 1.6, 1.6));
      if (fits(1, 4) && h > 6) out.push(f("shelf", x + 0.2, y + h - 4.5, 1.2, 4));
      break;
    case "utility":
      out.push(f("washing_machine", x + 0.3, y + 0.3, 2, 2));
      break;
    case "store":
      if (h > 3) out.push(f("shelf", x + 0.2, y + 0.2, 1.3, h - 0.4));
      break;
    case "stair":
      out.push(f("stairs", x + 0.4, y + 0.4, Math.max(1, w - 0.8), Math.max(1, h - 0.8)));
      break;
  }
  return out;
}

export function placeOpenings(rooms: Room[], W: number, L: number) {
  const doors: Door[] = [];
  const windows: Window[] = [];
  const eps = 0.01;
  for (const r of rooms) {
    const outdoor = r.type === "parking" || r.type === "garden";
    const atFront = Math.abs(r.y + r.h - L) < eps;
    const dw = r.type === "bathroom" || r.type === "pooja" || r.type === "store" ? 2.5 : 3;
    if (r.type === "living") {
      doors.push({ id: nid("d"), roomId: r.id, kind: "entrance", orientation: "h", x: r.x + r.w / 2, y: r.y + r.h, width: 3.5 });
    }
    if (!atFront && !outdoor) {
      // interior door on the wall facing the next row (towards the public zone)
      const dx = Math.min(r.x + r.w - dw / 2 - 0.6, r.x + 0.6 + dw / 2 + (r.type === "bedroom" ? 0 : 0));
      doors.push({ id: nid("d"), roomId: r.id, kind: "interior", orientation: "h", x: dx, y: r.y + r.h, width: dw });
    } else if (atFront && !outdoor && r.type !== "living" && r.y > eps) {
      doors.push({ id: nid("d"), roomId: r.id, kind: "interior", orientation: "h", x: r.x + r.w / 2, y: r.y, width: dw });
    }
    if (outdoor) continue;
    const ww = r.type === "bathroom" ? 1.5 : Math.min(4, r.w * 0.4);
    if (Math.abs(r.y) < eps) windows.push({ id: nid("w"), orientation: "h", x: r.x + r.w / 2, y: 0, width: ww });
    if (Math.abs(r.x) < eps && r.h > 5) windows.push({ id: nid("w"), orientation: "v", x: 0, y: r.y + r.h / 2, width: Math.min(4, r.h * 0.4) });
    if (Math.abs(r.x + r.w - W) < eps && r.h > 5) windows.push({ id: nid("w"), orientation: "v", x: W, y: r.y + r.h / 2, width: Math.min(4, r.h * 0.4) });
    if (atFront && r.type !== "living") windows.push({ id: nid("w"), orientation: "h", x: r.x + r.w / 2, y: L, width: ww });
  }
  return { doors, windows };
}

export interface GenerateOptions extends PlanRequirements {
  seed?: number;
  name?: string;
  source?: FloorPlan["source"];
  idPrefix?: string;
  layoutStyle?: LayoutStyle;
}

export function generatePlan(opts: GenerateOptions): FloorPlan {
  const seed = opts.seed ?? Math.floor(Math.random() * 1e9);
  const rand = mulberry32(seed);
  const W = r05(opts.plotWidth);
  const L = r05(opts.plotLength);
  const kitchenType = opts.kitchenType === "either" ? (rand() > 0.5 ? "open" : "closed") : opts.kitchenType;
  const req = { ...opts, kitchenType };
  const rows = buildRows(req, rand);
  const rooms = layoutRows(rows, W, L);
  rooms.forEach((r) => (r.furniture = furnish(r)));
  const { doors, windows } = placeOpenings(rooms, W, L);
  const features = {} as Record<FeatureKey, boolean>;
  (["parking", "balcony", "pooja", "garden", "office", "dining", "utility", "store", "study", "guest"] as FeatureKey[]).forEach(
    (k) => (features[k] = !!opts.features[k] || (k === "dining" && rooms.some((r) => r.type === "dining"))),
  );
  const id = `${opts.idPrefix ?? "PF-G"}-${opts.bedrooms}B-${W}x${L}-${seed.toString(36).slice(0, 5).toUpperCase()}`;
  return {
    id,
    name: opts.name ?? `${opts.bedrooms} BHK · ${W}' × ${L}'`,
    source: opts.source ?? "generated",
    bedrooms: opts.bedrooms,
    bathrooms: rooms.filter((r) => r.type === "bathroom").length,
    plotWidth: W,
    plotLength: L,
    facing: opts.facing,
    kitchenType,
    features,
    rooms,
    walls: deriveWalls(rooms, W, L),
    doors,
    windows,
    staircaseType: opts.staircaseType,
    wallHeight: 10,
    createdAt: new Date().toISOString(),
    seed,
  };
}
