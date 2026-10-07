// Single structured floor-plan model shared by 2D, 3D, editor, compare and reports.
// All geometry is in FEET, origin top-left of the plot. The front (road side) is the bottom edge (y = plotLength).

export type RoomType =
  | "living"
  | "dining"
  | "kitchen"
  | "bedroom"
  | "bathroom"
  | "parking"
  | "balcony"
  | "pooja"
  | "office"
  | "study"
  | "utility"
  | "store"
  | "guest"
  | "garden"
  | "stair";

export type FurnitureType =
  | "double_bed"
  | "single_bed"
  | "wardrobe"
  | "nightstand"
  | "sofa"
  | "coffee_table"
  | "tv_unit"
  | "rug"
  | "dining_table"
  | "counter"
  | "sink"
  | "stove"
  | "fridge"
  | "toilet"
  | "basin"
  | "shower"
  | "washing_machine"
  | "desk"
  | "chair"
  | "plant"
  | "car"
  | "altar"
  | "shelf"
  | "stairs";

export interface Furniture {
  id: string;
  type: FurnitureType;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Room {
  id: string;
  name: string;
  type: RoomType;
  x: number;
  y: number;
  w: number;
  h: number;
  furniture: Furniture[];
}

export type Orientation = "h" | "v";

export interface Opening {
  id: string;
  /** centre point on the wall line */
  x: number;
  y: number;
  orientation: Orientation;
  width: number;
}

export interface PlanWall {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  exterior: boolean;
}

export interface Door extends Opening {
  roomId: string;
  kind: "interior" | "entrance";
}

export type Window = Opening;

export type FeatureKey =
  | "parking"
  | "balcony"
  | "pooja"
  | "garden"
  | "office"
  | "dining"
  | "utility"
  | "store"
  | "study"
  | "guest";

export const FEATURE_LABELS: Record<FeatureKey, string> = {
  parking: "Parking",
  balcony: "Balcony",
  pooja: "Pooja room",
  garden: "Garden",
  office: "Home office",
  dining: "Dining area",
  utility: "Utility",
  store: "Store room",
  study: "Study",
  guest: "Guest room",
};

export type KitchenType = "open" | "closed";
export type Facing = "north" | "south" | "east" | "west";

export type PlanSource = "sample" | "seed_template" | "generated" | "edited";
export type StaircaseType = "inside" | "outside";
export type LayoutStyle = "compact" | "balanced" | "spacious";

export interface FloorPlan {
  id: string;
  name: string;
  source: PlanSource;
  bedrooms: number;
  bathrooms: number;
  plotWidth: number;
  plotLength: number;
  facing: Facing;
  kitchenType: KitchenType;
  features: Record<FeatureKey, boolean>;
  rooms: Room[];
  /** Wall segments are derived from room boundaries; optional for older saved plans. */
  walls?: PlanWall[];
  doors: Door[];
  windows: Window[];
  staircaseType?: StaircaseType;
  wallHeight: number;
  createdAt: string;
  parentId?: string;
  seed?: number;
  description?: string;
}

export interface PlanRequirements {
  plotWidth: number;
  plotLength: number;
  bedrooms: number;
  bathrooms: number;
  facing: Facing;
  kitchenType: KitchenType | "either";
  features: Partial<Record<FeatureKey, boolean>>;
  staircaseType?: StaircaseType;
  layoutStyle?: LayoutStyle;
}

export const bhkLabel = (p: { bedrooms: number }) => `${p.bedrooms} BHK`;
export const roomArea = (r: Room) => Math.round(r.w * r.h);
export const plotArea = (p: FloorPlan) => Math.round(p.plotWidth * p.plotLength);
export const carpetArea = (p: FloorPlan) =>
  p.rooms
    .filter((r) => r.type !== "parking" && r.type !== "garden")
    .reduce((s, r) => s + r.w * r.h, 0);
export const fmtFt = (v: number) => {
  const ft = Math.floor(v + 1e-6);
  const inch = Math.round((v - ft) * 12);
  return inch === 0 ? `${ft}'` : inch === 12 ? `${ft + 1}'` : `${ft}'${inch}"`;
};
export const dimLabel = (r: Room) => `${fmtFt(r.w)} × ${fmtFt(r.h)}`;
