import { Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { Empty, PageHeader } from "@/components/AppShell";
import { Plan3DView } from "@/components/plan/Plan3DView";
import { PlanSvg } from "@/components/plan/PlanSvg";
import { FEATURE_LABELS, carpetArea, plotArea, type FeatureKey } from "@/lib/plan/types";
import { actions, usePlan } from "@/lib/store";
import { SourceBadge } from "./PlanCard";
import { cn } from "@/lib/utils";

export function PlanDetailPage({ id, view }: { id: string; view: "2d" | "3d" }) {
  const plan = usePlan(id);

  useEffect(() => {
    if (plan) actions.track({ type: "plan_view", planId: plan.id });
  }, [plan?.id]);

  if (!plan) {
    return (
      <div className="mx-auto max-w-6xl">
        <PageHeader title="Floor Plan Not Found" />
        <Empty title="This plan is not available in your local library.">
          <Link to="/floor-plans" className="mt-4 inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm text-primary-foreground">Back to Floor Plans</Link>
        </Empty>
      </div>
    );
  }

  const features = (Object.keys(FEATURE_LABELS) as FeatureKey[]).filter((key) => plan.features[key]);
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title={plan.name}
        subtitle={plan.id}
        actions={<Link to="/floor-plans" className="inline-flex h-9 items-center rounded-md border bg-card px-4 text-sm hover:bg-muted">Back to Floor Plans</Link>}
      />
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <SourceBadge source={plan.source} />
        <span className="rounded-md border bg-card px-2.5 py-1 text-xs">{plan.bedrooms} BHK</span>
        <span className="rounded-md border bg-card px-2.5 py-1 text-xs">{plan.bedrooms} Bedrooms</span>
        <span className="rounded-md border bg-card px-2.5 py-1 text-xs">{plan.bathrooms} Bathrooms</span>
        <span className="rounded-md border bg-card px-2.5 py-1 text-xs">{plan.plotWidth} × {plan.plotLength} ft plot</span>
        <span className="rounded-md border bg-card px-2.5 py-1 text-xs">{plotArea(plan).toLocaleString()} sq ft plot area</span>
        <span className="rounded-md border bg-card px-2.5 py-1 text-xs">{Math.round(carpetArea(plan)).toLocaleString()} sq ft carpet area</span>
      </div>
      <section className="overflow-hidden rounded-lg border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-3">
          <div className="inline-flex rounded-md border bg-muted p-1">
            <Link to="/floor-plans/$id/2d" params={{ id: plan.id }} className={cn("rounded px-4 py-1.5 text-sm font-medium", view === "2d" ? "bg-card shadow-sm" : "text-muted-foreground")}>View 2D</Link>
            <Link to="/floor-plans/$id/3d" params={{ id: plan.id }} className={cn("rounded px-4 py-1.5 text-sm font-medium", view === "3d" ? "bg-card shadow-sm" : "text-muted-foreground")}>View 3D</Link>
          </div>
          <span className="text-xs text-muted-foreground">{plan.rooms.length} rooms · {plan.doors.length} doors · {plan.windows.length} windows · {plan.walls?.length ?? "derived"} walls</span>
        </div>
        <div className="grid-paper min-h-[500px] overflow-auto p-4 sm:p-7">
          {view === "2d" ? (
            <div className="mx-auto grid min-h-[460px] min-w-[320px] place-items-center">
              <PlanSvg plan={plan} showFurniture showDimensions showLabels className="h-auto max-h-[76vh] w-full max-w-5xl" />
            </div>
          ) : <Plan3DView plan={plan} />}
        </div>
      </section>
      <section className="mt-5 rounded-lg border bg-card p-5">
        <h2 className="font-display text-lg font-semibold">Plan details</h2>
        <div className="mt-4 grid gap-5 md:grid-cols-2">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Features</h3>
            {features.length ? <div className="mt-2 flex flex-wrap gap-2">{features.map((key) => <span key={key} className="rounded-full border bg-background px-3 py-1.5 text-sm">{FEATURE_LABELS[key]}</span>)}</div> : <p className="mt-2 text-sm text-muted-foreground">No optional features are listed for this plan.</p>}
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Rooms</h3>
            <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
              {plan.rooms.map((room) => <div key={room.id} className="flex justify-between gap-3 rounded border bg-background px-3 py-2 text-sm"><span>{room.name}</span><span className="shrink-0 font-mono text-xs text-muted-foreground">{room.w.toFixed(1)} × {room.h.toFixed(1)} ft</span></div>)}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
