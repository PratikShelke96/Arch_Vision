import { createFileRoute } from "@tanstack/react-router";
import {
  Archive, BriefcaseBusiness, Car, Check, Download, Flower2, Maximize2, Minus, Plus, RotateCcw, Save, Sparkles,
  Sprout, Utensils, WashingMachine, X,
} from "lucide-react";
import { useRef, useState } from "react";
import { PageHeader } from "@/components/AppShell";
import { Plan3DView } from "@/components/plan/Plan3DView";
import { PlanSvg } from "@/components/plan/PlanSvg";
import { FEATURE_LABELS, carpetArea, type FeatureKey, type Facing, type FloorPlan, type KitchenType, type LayoutStyle, type PlanRequirements, type StaircaseType } from "@/lib/plan/types";
import { generatePlan } from "@/lib/plan/generator";
import { validatePlan } from "@/lib/plan/validate";
import { actions, useAllPlans, useStore } from "@/lib/store";
import { exportJson } from "@/lib/plan/export";
import { seo } from "@/lib/seo";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/generator")({
  head: () => seo("Generator", "Create and customize a structured floor plan with PlanForge's procedural generator."),
  component: Generator,
});

type FacingOption = Facing | "any";

const FEATURE_OPTIONS: { key: FeatureKey; label: string; icon: typeof Car }[] = [
  { key: "parking", label: "Parking", icon: Car },
  { key: "balcony", label: "Balcony", icon: Flower2 },
  { key: "garden", label: "Garden", icon: Sprout },
  { key: "pooja", label: "Pooja Room", icon: Sparkles },
  { key: "dining", label: "Dining Room", icon: Utensils },
  { key: "office", label: "Home Office", icon: BriefcaseBusiness },
  { key: "utility", label: "Utility Room", icon: WashingMachine },
  { key: "store", label: "Store Room", icon: Archive },
];

const INITIAL_REQ: PlanRequirements = {
  plotWidth: 30,
  plotLength: 40,
  bedrooms: 2,
  bathrooms: 2,
  facing: "north",
  kitchenType: "either",
  staircaseType: "inside",
  layoutStyle: "balanced",
  features: {},
};

const CONTROL = "h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring/30";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-b py-5 last:border-0">
      <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">{title}</h2>
      {children}
    </section>
  );
}

function Choice<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((option) => (
          <button
            key={String(option.value)}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={value === option.value}
            className={cn("rounded-md border px-3 py-2 text-sm transition-colors", value === option.value ? "border-primary bg-primary/5 font-medium text-primary" : "bg-card text-muted-foreground hover:bg-muted")}
          >
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function makePlan(req: PlanRequirements, facing: FacingOption, staircase: StaircaseType | "either", seed: number, plans: FloorPlan[]): FloorPlan {
  const randomFacing = (seed % 4) as 0 | 1 | 2 | 3;
  const faces: Facing[] = ["north", "east", "south", "west"];
  const chosenFacing = facing === "any" ? faces[randomFacing] : facing;
  const options = {
    ...req,
    facing: chosenFacing,
    staircaseType: staircase === "either" ? (seed % 2 === 0 ? "inside" : "outside") : staircase,
    seed,
    source: "generated" as const,
    idPrefix: "GEN",
    name: `${req.bedrooms}${req.bedrooms === 5 ? "+" : ""} BHK · ${req.plotWidth}' × ${req.plotLength}'`,
  };
  let generated: FloorPlan | undefined;
  let issues: ReturnType<typeof validatePlan> = [];
  for (let attempt = 0; attempt < 80; attempt++) {
    generated = generatePlan({ ...options, seed: seed + attempt * 104729 });
    issues = validatePlan(generated).filter((issue) => issue.level === "error");
    if (issues.length === 0) break;
  }
  if (!generated || issues.length > 0) {
    throw new Error(`This combination does not fit inside the plot. ${issues[0]?.message ?? "Adjust the plot size or requirements and try again."}`);
  }

  const existingIds = new Set(plans.map((plan) => plan.id));
  let id = "";
  do {
    id = `GEN-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  } while (existingIds.has(id));
  return { ...generated, id, source: "generated", staircaseType: req.staircaseType };
}

function Generator() {
  const [req, setReq] = useState(INITIAL_REQ);
  const [facing, setFacing] = useState<FacingOption>("any");
  const [staircase, setStaircase] = useState<StaircaseType | "either">("inside");
  const [plan, setPlan] = useState<FloorPlan | null>(null);
  const [view, setView] = useState<"2d" | "3d">("2d");
  const [zoom, setZoom] = useState(1);
  const [editDetails, setEditDetails] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [descriptionDraft, setDescriptionDraft] = useState("");
  const viewerRef = useRef<HTMLDivElement>(null);
  const plans = useAllPlans();
  const saved = useStore((s) => plan !== null && s.saved.includes(plan.id));

  const generate = () => {
    const width = Number(req.plotWidth);
    const length = Number(req.plotLength);
    if (!Number.isFinite(width) || width < 15 || width > 120) {
      toast.error("Plot width must be between 15 and 120 ft.");
      return;
    }
    if (!Number.isFinite(length) || length < 20 || length > 150) {
      toast.error("Plot length must be between 20 and 150 ft.");
      return;
    }
    if (req.bedrooms < 1 || req.bedrooms > 5 || req.bathrooms < 1 || req.bathrooms > 4) {
      toast.error("Choose a valid bedroom and bathroom count.");
      return;
    }
    try {
      const next = makePlan(req, facing, staircase, Math.floor(Math.random() * 2 ** 31), plans);
      setPlan(next);
      setView("2d");
      setZoom(1);
      setEditDetails(false);
      actions.addPlan(next);
      actions.track({ type: "plan_generate", planId: next.id, meta: { bedrooms: next.bedrooms, area: next.plotWidth * next.plotLength } });
      toast.success("Your floor plan is ready.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not generate a valid floor plan.");
    }
  };

  const updatePlan = () => {
    if (!plan) return;
    const updated = { ...plan, name: nameDraft.trim() || plan.name, description: descriptionDraft.trim() };
    setPlan(updated);
    actions.addPlan(updated);
    setEditDetails(false);
    toast.success("Plan details updated.");
  };

  const savePlan = () => {
    if (!plan) return;
    actions.toggleSaved(plan.id);
    if (!saved) actions.track({ type: "plan_save", planId: plan.id });
    toast.success(saved ? "Plan removed from saved plans." : "Plan saved to this browser.");
  };

  const fullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await viewerRef.current?.requestFullscreen();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Fullscreen is not available.");
    }
  };

  return (
    <div className="mx-auto max-w-[1500px]">
      <PageHeader title="Generate Your Floor Plan" subtitle="Create a customized floor plan based on your requirements." />
      <div className="grid items-start gap-5 xl:grid-cols-[390px_minmax(0,1fr)]">
        <div className="rounded-lg border bg-card px-5">
          <Section title="Plot details">
            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm font-medium">Plot Width <span className="text-xs font-normal text-muted-foreground">(ft)</span>
                <input type="number" min={15} max={120} step={0.5} value={req.plotWidth} onChange={(e) => setReq({ ...req, plotWidth: Number(e.target.value) })} className={`${CONTROL} mt-1.5 tabular`} />
              </label>
              <label className="text-sm font-medium">Plot Length <span className="text-xs font-normal text-muted-foreground">(ft)</span>
                <input type="number" min={20} max={150} step={0.5} value={req.plotLength} onChange={(e) => setReq({ ...req, plotLength: Number(e.target.value) })} className={`${CONTROL} mt-1.5 tabular`} />
              </label>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">{Number.isFinite(req.plotWidth * req.plotLength) ? Math.round(req.plotWidth * req.plotLength).toLocaleString() : "—"} sq ft plot area</p>
          </Section>
          <Section title="Home requirements">
            <div className="space-y-5">
              <Choice label="BHK" value={req.bedrooms} options={[1, 2, 3, 4, 5].map((n) => ({ value: n, label: n === 5 ? "5+ BHK" : `${n} BHK` }))} onChange={(bedrooms) => setReq({ ...req, bedrooms, bathrooms: Math.min(req.bathrooms, Math.min(4, bedrooms + 1)) })} />
              <Choice label="Bathrooms" value={req.bathrooms} options={[1, 2, 3, 4].map((n) => ({ value: n, label: n === 4 ? "4+" : String(n) }))} onChange={(bathrooms) => setReq({ ...req, bathrooms })} />
              <Choice label="Kitchen" value={req.kitchenType} options={[{ value: "open", label: "Open" }, { value: "closed", label: "Closed" }, { value: "either", label: "Either" }]} onChange={(kitchenType) => setReq({ ...req, kitchenType: kitchenType as KitchenType | "either" })} />
              <Choice label="Staircase" value={staircase} options={[{ value: "inside", label: "Inside" }, { value: "outside", label: "Outside" }, { value: "either", label: "Either" }]} onChange={setStaircase} />
            </div>
          </Section>
          <Section title="Features">
            <div className="grid grid-cols-2 gap-2">
              {FEATURE_OPTIONS.map(({ key, label, icon: Icon }) => {
                const active = !!req.features[key];
                return (
                  <button key={key} type="button" aria-pressed={active} onClick={() => setReq({ ...req, features: { ...req.features, [key]: !active } })} className={cn("flex min-h-16 items-center gap-2 rounded-md border p-2.5 text-left text-sm transition-colors", active ? "border-primary bg-primary/5 text-primary" : "bg-background text-muted-foreground hover:bg-muted")}>
                    <Icon className="size-4 shrink-0" />
                    <span className="min-w-0 flex-1">{label}</span>
                    <span className={cn("grid size-4 shrink-0 place-items-center rounded border", active && "border-primary bg-primary text-primary-foreground")}>{active && <Check className="size-3" />}</span>
                  </button>
                );
              })}
            </div>
          </Section>
          <Section title="Orientation">
            <Choice label="Road facing" value={facing} options={[{ value: "north", label: "North" }, { value: "south", label: "South" }, { value: "east", label: "East" }, { value: "west", label: "West" }, { value: "any", label: "Any" }]} onChange={setFacing} />
          </Section>
          <Section title="Layout style">
            <Choice label="Room proportions" value={req.layoutStyle ?? "balanced"} options={[{ value: "compact", label: "Compact" }, { value: "balanced", label: "Balanced" }, { value: "spacious", label: "Spacious" }]} onChange={(layoutStyle) => setReq({ ...req, layoutStyle: layoutStyle as LayoutStyle })} />
          </Section>
          <button onClick={generate} className="mb-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90">
            <Sparkles className="size-4" /> Generate Floor Plan
          </button>
          <p className="mb-5 text-center text-[11px] text-muted-foreground">Procedural layout generation · geometry checked before display</p>
        </div>

        {!plan ? (
          <div className="grid min-h-[680px] place-items-center rounded-lg border bg-card">
            <div className="max-w-sm px-8 text-center">
              <div className="grid-paper mx-auto mb-5 grid size-20 place-items-center rounded-2xl border text-primary"><Sparkles className="size-8" /></div>
              <h2 className="font-display text-xl font-semibold">Your design workspace</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Choose your plot and home requirements to create a structured floor plan with room geometry, openings, dimensions, and wall layout.</p>
              <div className="mt-5 flex flex-wrap justify-center gap-2 text-xs text-muted-foreground">
                <span className="rounded-full border px-3 py-1.5">Validated geometry</span><span className="rounded-full border px-3 py-1.5">2D + 3D views</span><span className="rounded-full border px-3 py-1.5">Browser saved</span>
              </div>
            </div>
          </div>
        ) : (
          <section className="min-w-0 overflow-hidden rounded-lg border bg-card">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b p-4">
              <div>
                <div className="flex items-center gap-2"><h2 className="font-display text-lg font-semibold">Generated Floor Plan</h2><span className="rounded bg-accent px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-accent-foreground">Generated</span></div>
                <p className="mt-1 font-mono text-xs text-muted-foreground">{plan.id}</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button onClick={savePlan} className="inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-sm hover:bg-muted"><Save className="size-4" />{saved ? "Saved" : "Save Plan"}</button>
                <button onClick={generate} className="inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-sm hover:bg-muted"><RotateCcw className="size-4" />Regenerate</button>
                <button onClick={() => { setNameDraft(plan.name); setDescriptionDraft(plan.description ?? ""); setEditDetails(!editDetails); }} className="inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-sm hover:bg-muted">{editDetails ? <X className="size-4" /> : null}{editDetails ? "Cancel edit" : "Edit Plan"}</button>
                <button onClick={() => exportJson(plan)} className="inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-sm hover:bg-muted"><Download className="size-4" />Download</button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-px border-b bg-border sm:grid-cols-3 lg:grid-cols-5">
              {[["BHK", `${plan.bedrooms}${plan.bedrooms === 5 ? "+" : ""}`], ["Bathrooms", plan.bathrooms], ["Plot size", `${plan.plotWidth} × ${plan.plotLength} ft`], ["Total area", `${Math.round(carpetArea(plan))} sq ft`], ["Rooms", plan.rooms.length]].map(([label, value]) => (
                <div key={String(label)} className="bg-card px-3 py-3"><div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div><div className="mt-1 font-display text-base font-semibold tabular">{value}</div></div>
              ))}
            </div>
            {editDetails && (
              <div className="grid gap-3 border-b bg-muted/30 p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                <label className="text-xs font-medium">Plan name<input value={nameDraft} onChange={(e) => setNameDraft(e.target.value)} className={`${CONTROL} mt-1`} /></label>
                <label className="text-xs font-medium">Notes<input value={descriptionDraft} onChange={(e) => setDescriptionDraft(e.target.value)} placeholder="Optional design notes" className={`${CONTROL} mt-1`} /></label>
                <button onClick={updatePlan} className="h-10 rounded-md bg-primary px-4 text-sm text-primary-foreground">Save details</button>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
              <div className="inline-flex rounded-md border bg-muted p-1">
                {(["2d", "3d"] as const).map((mode) => <button key={mode} onClick={() => setView(mode)} className={cn("rounded px-4 py-1.5 text-sm font-medium", view === mode ? "bg-card shadow-sm" : "text-muted-foreground")}>{mode.toUpperCase()} View</button>)}
              </div>
              {view === "2d" && <div className="flex gap-1">
                <button aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.2).toFixed(1)))} className="grid size-9 place-items-center rounded-md border hover:bg-muted"><Minus className="size-4" /></button>
                <button aria-label="Reset zoom" onClick={() => setZoom(1)} className="grid size-9 place-items-center rounded-md border px-2 text-xs tabular hover:bg-muted">{Math.round(zoom * 100)}%</button>
                <button aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(2, +(z + 0.2).toFixed(1)))} className="grid size-9 place-items-center rounded-md border hover:bg-muted"><Plus className="size-4" /></button>
                <button aria-label="Fullscreen" onClick={fullscreen} className="grid size-9 place-items-center rounded-md border hover:bg-muted"><Maximize2 className="size-4" /></button>
              </div>}
            </div>
            <div ref={viewerRef} className="grid-paper min-h-[560px] overflow-auto p-5">
              {view === "2d" ? (
                <div className="mx-auto grid min-h-[520px] min-w-[320px] place-items-center" style={{ transform: `scale(${zoom})`, transformOrigin: "center center" }}>
                  <PlanSvg plan={plan} className="h-auto max-h-[64vh] w-full max-w-[780px]" />
                </div>
              ) : <Plan3DView plan={plan} />}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 text-xs text-muted-foreground">
              <span>{plan.rooms.length} rooms · {plan.doors.length} doors · {plan.windows.length} windows · {plan.walls?.length ?? "—"} wall segments</span>
              <span className="capitalize">{plan.facing}-facing · {plan.kitchenType} kitchen · {plan.staircaseType ?? "staircase"} staircase</span>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
