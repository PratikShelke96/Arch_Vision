import { FEATURE_LABELS, type FeatureKey, type PlanRequirements } from "@/lib/plan/types";
import { cn } from "@/lib/utils";

export const DEFAULT_REQ: PlanRequirements = {
  plotWidth: 30,
  plotLength: 40,
  bedrooms: 2,
  bathrooms: 2,
  facing: "east",
  kitchenType: "either",
  features: { parking: true, balcony: true },
};

const Label = ({ children }: { children: React.ReactNode }) => <div className="mb-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">{children}</div>;

function Seg<T extends string | number>({ value, options, onChange, fmt }: { value: T; options: T[]; onChange: (v: T) => void; fmt?: (v: T) => string }) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-md border bg-muted p-1">
      {options.map((o) => (
        <button key={String(o)} type="button" onClick={() => onChange(o)} className={cn("rounded px-3 py-1.5 text-sm", value === o ? "bg-card font-medium shadow-sm" : "text-muted-foreground hover:text-foreground")}>
          {fmt ? fmt(o) : String(o)}
        </button>
      ))}
    </div>
  );
}

export function PlotStep({ req, set }: { req: PlanRequirements; set: (r: PlanRequirements) => void }) {
  return (
    <div className="grid gap-5 sm:grid-cols-3">
      <div>
        <Label>Plot width (ft)</Label>
        <input type="number" min={15} max={120} value={req.plotWidth} onChange={(e) => set({ ...req, plotWidth: Math.max(1, +e.target.value) })} className="h-10 w-full rounded-md border bg-card px-3 tabular" />
      </div>
      <div>
        <Label>Plot length (ft)</Label>
        <input type="number" min={20} max={150} value={req.plotLength} onChange={(e) => set({ ...req, plotLength: Math.max(1, +e.target.value) })} className="h-10 w-full rounded-md border bg-card px-3 tabular" />
      </div>
      <div>
        <Label>Plot area</Label>
        <div className="flex h-10 items-center rounded-md border bg-muted px-3 font-mono text-sm tabular">{Math.round(req.plotWidth * req.plotLength)} sq ft · {(req.plotWidth * req.plotLength * 0.0929).toFixed(0)} m²</div>
      </div>
      <div className="sm:col-span-3">
        <Label>Road facing</Label>
        <Seg value={req.facing} options={["north", "south", "east", "west"]} onChange={(facing) => set({ ...req, facing })} fmt={(v) => v[0].toUpperCase() + v.slice(1)} />
      </div>
    </div>
  );
}

export function HomeStep({ req, set }: { req: PlanRequirements; set: (r: PlanRequirements) => void }) {
  return (
    <div className="space-y-5">
      <div>
        <Label>Bedrooms (BHK)</Label>
        <Seg value={req.bedrooms} options={[1, 2, 3, 4, 5]} onChange={(bedrooms) => set({ ...req, bedrooms, bathrooms: Math.min(Math.max(req.bathrooms, 1), bedrooms + 1) })} fmt={(v) => (v === 5 ? "5+ BHK" : `${v} BHK`)} />
      </div>
      <div>
        <Label>Bathrooms</Label>
        <Seg value={req.bathrooms} options={[1, 2, 3, 4]} onChange={(bathrooms) => set({ ...req, bathrooms })} fmt={(v) => (v === 4 ? "4+" : String(v))} />
      </div>
    </div>
  );
}

export function FeaturesStep({ req, set }: { req: PlanRequirements; set: (r: PlanRequirements) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
      {(Object.keys(FEATURE_LABELS) as FeatureKey[]).map((k) => {
        const on = !!req.features[k];
        return (
          <button key={k} type="button" onClick={() => set({ ...req, features: { ...req.features, [k]: !on } })} className={cn("rounded-md border px-3 py-3 text-left text-sm transition-colors", on ? "border-primary bg-primary/5 font-medium text-primary" : "bg-card hover:bg-muted")}>
            <span className={cn("mr-2 inline-block size-3 rounded-sm border align-middle", on && "border-primary bg-primary")} />
            {FEATURE_LABELS[k]}
          </button>
        );
      })}
    </div>
  );
}

export function PrefStep({ req, set }: { req: PlanRequirements; set: (r: PlanRequirements) => void }) {
  return (
    <div>
      <Label>Kitchen</Label>
      <Seg value={req.kitchenType} options={["open", "closed", "either"]} onChange={(kitchenType) => set({ ...req, kitchenType })} fmt={(v) => v[0].toUpperCase() + v.slice(1)} />
    </div>
  );
}
