import { Link } from "@tanstack/react-router";
import { Bookmark, BookmarkCheck, Check, Eye, Plus } from "lucide-react";
import { PlanSvg } from "./PlanSvg";
import { actions, useStore } from "@/lib/store";
import { FEATURE_LABELS, carpetArea, plotArea, type FeatureKey, type FloorPlan } from "@/lib/plan/types";
import type { Recommendation } from "@/lib/plan/recommend";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export function SourceBadge({ source }: { source: FloorPlan["source"] }) {
  const label = source === "sample" || source === "seed_template" ? "Seed template" : source === "generated" ? "Generated" : "Edited";
  return <span className={cn("rounded px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider", source === "sample" || source === "seed_template" ? "bg-secondary text-secondary-foreground" : "bg-accent text-accent-foreground")}>{label}</span>;
}

export function PlanCard({ plan, rec }: { plan: FloorPlan; rec?: Recommendation }) {
  const saved = useStore((s) => s.saved.includes(plan.id));
  const comparing = useStore((s) => s.compare.includes(plan.id));
  const feats = (Object.keys(plan.features) as FeatureKey[]).filter((k) => plan.features[k]);
  return (
    <div className="group flex flex-col overflow-hidden rounded-lg border bg-card transition-shadow hover:shadow-md">
      <div className="grid-paper relative aspect-[4/3] border-b p-3">
        <Link to="/floor-plans/$id" params={{ id: plan.id }} className="block h-full w-full">
          <PlanSvg plan={plan} compact showDimensions={false} showLabels={false} className="h-full w-full" />
          {rec?.score != null && (
            <div className="absolute bottom-2 right-2 rounded bg-primary px-2 py-1 font-display text-sm font-semibold text-primary-foreground">{rec.score}% match</div>
          )}
        </Link>
        <button
          onClick={() => {
            const result = comparing ? (actions.removeCompare(plan.id), "removed") : actions.addCompare(plan.id);
            if (result === "limit") toast.error("You can compare up to 4 floor plans.");
          }}
          aria-pressed={comparing}
          aria-label={comparing ? "Selected for Compare" : "Select for Compare"}
          className={cn("absolute right-2 top-2 inline-flex h-8 items-center gap-1.5 rounded-md border bg-card/95 px-2.5 text-xs shadow-sm backdrop-blur hover:bg-card", comparing && "border-primary text-primary")}
        >
          {comparing ? <Check className="size-3.5" /> : <Plus className="size-3.5" />} {comparing ? "Selected" : "Select for Compare"}
        </button>
      </div>
      <div className="flex flex-1 flex-col p-3">
        <div className="flex items-center gap-2">
          <SourceBadge source={plan.source} />
          <span className="font-mono text-[11px] text-muted-foreground">{plan.id}</span>
        </div>
        <Link to="/floor-plans/$id" params={{ id: plan.id }} className="mt-1 font-display font-semibold hover:text-primary">{plan.name}</Link>
        <div className="mt-1 text-xs text-muted-foreground tabular">
          {plan.bedrooms} BHK · {plan.bedrooms} Bedrooms · {plan.bathrooms} Bathrooms
        </div>
        <div className="mt-1 text-xs text-muted-foreground tabular">
          {plan.plotWidth} × {plan.plotLength} ft · {plotArea(plan).toLocaleString()} sq ft
        </div>
        {rec ? (
          <ul className="mt-2 space-y-0.5 text-xs">
            {rec.reasons.slice(0, 4).map((r) => <li key={r} className="text-success">✓ {r}</li>)}
            {rec.missing.slice(0, 2).map((r) => <li key={r} className="text-destructive">✗ {r}</li>)}
          </ul>
        ) : (
          <div className="mt-2 flex flex-wrap gap-1">
            {feats.slice(0, 4).map((k) => <span key={k} className="rounded border px-1.5 py-0.5 text-[10px] text-muted-foreground">{FEATURE_LABELS[k]}</span>)}
          </div>
        )}
        <div className="mt-auto flex gap-1 pt-3">
          <Link to="/floor-plans/$id" params={{ id: plan.id }} className="inline-flex h-8 items-center gap-1.5 rounded border px-2.5 text-xs hover:bg-muted">
            <Eye className="size-3.5" /> View
          </Link>
          <button onClick={() => { actions.toggleSaved(plan.id); if (!saved) actions.track({ type: "plan_save", planId: plan.id }); }} className="inline-flex h-8 items-center gap-1.5 rounded border px-2.5 text-xs hover:bg-muted">
            {saved ? <BookmarkCheck className="size-3.5 text-primary" /> : <Bookmark className="size-3.5" />} {saved ? "Saved" : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}
