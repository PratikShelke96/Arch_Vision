import { Link } from "@tanstack/react-router";
import { Bookmark, BookmarkCheck, GitCompare } from "lucide-react";
import { PlanSvg } from "./PlanSvg";
import { actions, useStore } from "@/lib/store";
import { FEATURE_LABELS, carpetArea, type FeatureKey, type FloorPlan } from "@/lib/plan/types";
import type { Recommendation } from "@/lib/plan/recommend";
import { cn } from "@/lib/utils";

export function SourceBadge({ source }: { source: FloorPlan["source"] }) {
  const label = source === "sample" ? "Sample" : source === "generated" ? "Generated" : "Edited";
  return <span className={cn("rounded px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider", source === "sample" ? "bg-secondary text-secondary-foreground" : "bg-accent text-accent-foreground")}>{label}</span>;
}

export function PlanCard({ plan, rec }: { plan: FloorPlan; rec?: Recommendation }) {
  const saved = useStore((s) => s.saved.includes(plan.id));
  const comparing = useStore((s) => s.compare.includes(plan.id));
  const feats = (Object.keys(plan.features) as FeatureKey[]).filter((k) => plan.features[k]);
  return (
    <div className="av-plan-enter group flex flex-col overflow-hidden rounded-lg border bg-card transition-shadow hover:shadow-md">
      <Link to="/floor-plans/$id" params={{ id: plan.id }} className="grid-paper relative block aspect-[4/3] border-b p-3">
        <PlanSvg plan={plan} compact showDimensions={false} showLabels={false} className="h-full w-full" />
        {rec?.score != null && (
          <div className="absolute right-2 top-2 rounded bg-primary px-2 py-1 font-display text-sm font-semibold text-primary-foreground">{rec.score}% match</div>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-3">
        <div className="flex items-center gap-2">
          <SourceBadge source={plan.source} />
          <span className="font-mono text-[11px] text-muted-foreground">{plan.id}</span>
        </div>
        <Link to="/floor-plans/$id" params={{ id: plan.id }} className="mt-1 font-display font-semibold hover:text-primary">{plan.name}</Link>
        <div className="mt-1 text-xs text-muted-foreground tabular">
          {plan.bedrooms} bed · {plan.bathrooms} bath · {plan.plotWidth}'×{plan.plotLength}' · {Math.round(carpetArea(plan))} sf carpet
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
          <button onClick={() => { actions.toggleSaved(plan.id); if (!saved) actions.track({ type: "plan_save", planId: plan.id }); }} className="inline-flex h-8 items-center gap-1.5 rounded border px-2.5 text-xs hover:bg-muted">
            {saved ? <BookmarkCheck className="size-3.5 text-primary" /> : <Bookmark className="size-3.5" />} {saved ? "Saved" : "Save"}
          </button>
          <button onClick={() => actions.toggleCompare(plan.id)} className={cn("inline-flex h-8 items-center gap-1.5 rounded border px-2.5 text-xs hover:bg-muted", comparing && "border-primary text-primary")}>
            <GitCompare className="size-3.5" /> {comparing ? "Comparing" : "Compare"}
          </button>
        </div>
      </div>
    </div>
  );
}
