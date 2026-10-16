import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Bookmark, BookmarkCheck, GitCompare, Layers3 } from "lucide-react";
import { useEffect } from "react";
import { Empty, PageHeader } from "@/components/AppShell";
import Plan3D from "@/components/plan/Plan3D";
import { PlanSvg } from "@/components/plan/PlanSvg";
import { FEATURE_LABELS, carpetArea, plotArea, type FeatureKey } from "@/lib/plan/types";
import { seo } from "@/lib/seo";
import { actions, usePlan, useStore } from "@/lib/store";

export const Route = createFileRoute("/floor-plans/$id")({
  head: () => seo("Floor Plan Detail", "View a residential floor plan in 2D and 3D, with room metrics and saved status."),
  component: FloorPlanDetail,
});

function FloorPlanDetail() {
  const { id } = Route.useParams();
  const plan = usePlan(id);
  const saved = useStore((s) => (plan ? s.saved.includes(plan.id) : false));
  const comparing = useStore((s) => (plan ? s.compare.includes(plan.id) : false));

  useEffect(() => {
    if (plan) {
      actions.track({ type: "plan_view", planId: plan.id });
    }
  }, [plan]);

  if (!plan) {
    return (
      <div className="mx-auto max-w-3xl">
        <PageHeader title="Floor plan not found" subtitle="The plan ID you opened does not exist in the current library or saved data." />
        <Empty title={`No plan matches “${id}”`}>
          <p className="mb-4 text-sm text-muted-foreground">The requested plan could not be found. Try a valid plan ID or head back to the library to browse available layouts.</p>
          <Link to="/floor-plans" className="inline-flex h-9 items-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90">
            <ArrowLeft className="mr-2 size-4" /> Back to floor plans
          </Link>
        </Empty>
      </div>
    );
  }

  const features = (Object.keys(plan.features) as FeatureKey[]).filter((key) => plan.features[key]);

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title={plan.name}
        subtitle={`${plan.id} • ${plan.bedrooms} bed • ${plan.bathrooms} bath • ${plan.plotWidth}'×${plan.plotLength}' plot • ${Math.round(plotArea(plan))} sq ft`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to="/floor-plans" className="inline-flex h-9 items-center gap-2 rounded-md border bg-card px-3 text-sm hover:bg-muted">
              <ArrowLeft className="size-4" /> All plans
            </Link>
            <button onClick={() => { actions.toggleSaved(plan.id); if (!saved) actions.track({ type: "plan_save", planId: plan.id }); }} className="inline-flex h-9 items-center gap-2 rounded-md border px-3 text-sm hover:bg-muted">
              {saved ? <BookmarkCheck className="size-4 text-primary" /> : <Bookmark className="size-4" />} {saved ? "Saved" : "Save"}
            </button>
            <button onClick={() => actions.toggleCompare(plan.id)} className={`inline-flex h-9 items-center gap-2 rounded-md border px-3 text-sm hover:bg-muted ${comparing ? "border-primary text-primary" : ""}`}>
              <GitCompare className="size-4" /> {comparing ? "Comparing" : "Compare"}
            </button>
          </div>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="overflow-hidden rounded-lg border bg-card">
          <div className="grid-paper border-b p-4">
            <PlanSvg plan={plan} className="h-auto w-full" />
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-lg border bg-card p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Plan details</h2>
              <span className="rounded bg-accent px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-accent-foreground">{plan.source}</span>
            </div>
            <dl className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">ID</dt>
                <dd className="font-mono text-right">{plan.id}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Plot</dt>
                <dd>{plan.plotWidth}' × {plan.plotLength}'</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Carpet area</dt>
                <dd>{Math.round(carpetArea(plan))} sq ft</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Facing</dt>
                <dd className="capitalize">{plan.facing}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Kitchen</dt>
                <dd className="capitalize">{plan.kitchenType}</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-lg border bg-card p-4">
            <h2 className="mb-3 text-lg font-semibold">Included features</h2>
            {features.length ? (
              <div className="flex flex-wrap gap-2">
                {features.map((key) => (
                  <span key={key} className="rounded border bg-muted px-2 py-1 text-xs text-muted-foreground">{FEATURE_LABELS[key]}</span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No optional features selected for this layout.</p>
            )}
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="overflow-hidden rounded-lg border bg-card p-2">
          <div className="mb-2 ml-2 flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <Layers3 className="size-4" /> 3D walkthrough
          </div>
          <div className="h-[420px] overflow-hidden rounded-md">
            <Plan3D plan={plan} wallHeight={Math.max(8, plan.wallHeight || 10)} showRoof={false} />
          </div>
        </div>

        <div className="rounded-lg border bg-card p-4">
          <h2 className="mb-3 text-lg font-semibold">Room schedule</h2>
          <div className="space-y-2 text-sm">
            {plan.rooms.map((room) => (
              <div key={room.id} className="flex items-center justify-between gap-3 rounded border px-3 py-2">
                <div>
                  <div className="font-medium">{room.name}</div>
                  <div className="text-xs text-muted-foreground capitalize">{room.type}</div>
                </div>
                <div className="text-right font-mono text-xs text-muted-foreground">
                  {room.w.toFixed(1)} × {room.h.toFixed(1)} ft
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
