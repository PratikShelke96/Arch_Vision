import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";
import { useEffect, useMemo } from "react";
import { Empty, PageHeader } from "@/components/AppShell";
import { PlanSvg } from "@/components/plan/PlanSvg";
import { SourceBadge } from "@/components/plan/PlanCard";
import { FEATURE_LABELS, carpetArea, type FeatureKey, type FloorPlan } from "@/lib/plan/types";
import { actions, useAllPlans, useStore } from "@/lib/store";
import { seo } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/compare")({
  validateSearch: (search: Record<string, unknown>) => ({
    plans: typeof search.plans === "string" ? search.plans : undefined,
  }),
  head: () => seo("Compare Plans", "Compare floor plan layouts, area, room counts, and features side by side."),
  component: Compare,
});

type CompareRow = { label: string; value: (plan: FloorPlan) => string | number | boolean | null | undefined; kind?: "feature" };

const featureRows: CompareRow[] = ([
  ["Parking", "parking"],
  ["Balcony", "balcony"],
  ["Garden", "garden"],
  ["Pooja Room", "pooja"],
  ["Home Office", "office"],
  ["Dining Room", "dining"],
  ["Utility Room", "utility"],
  ["Store Room", "store"],
] as [string, FeatureKey][]).map(([label, key]) => ({
  label,
  value: (plan) => plan.features?.[key],
  kind: "feature",
}));

const rows: CompareRow[] = [
  { label: "BHK", value: (plan) => `${plan.bedrooms}${plan.bedrooms === 5 ? "+" : ""} BHK` },
  { label: "Bedrooms", value: (plan) => plan.bedrooms },
  { label: "Bathrooms", value: (plan) => plan.bathrooms },
  { label: "Plot Width", value: (plan) => plan.plotWidth },
  { label: "Plot Length", value: (plan) => plan.plotLength },
  { label: "Total Area", value: (plan) => Math.round(carpetArea(plan)) },
  ...featureRows,
  { label: "Kitchen Type", value: (plan) => plan.kitchenType },
  { label: "Staircase Type", value: (plan) => plan.staircaseType },
  { label: "Orientation", value: (plan) => plan.facing },
];

function rawValue(plan: FloorPlan, row: CompareRow) {
  const value = row.value(plan);
  return value === null || value === undefined || value === "" ? null : value;
}

function cellText(value: string | number | boolean | null, row: CompareRow) {
  if (value === null) return "Not available";
  if (row.kind === "feature") return value ? "✓" : "—";
  if (typeof value === "boolean") return value ? "✓" : "—";
  if (row.label === "Plot Width" || row.label === "Plot Length") return `${value} ft`;
  if (row.label === "Total Area") return `${Number(value).toLocaleString()} sq ft`;
  return String(value).replace(/^\w/, (c) => c.toUpperCase());
}

function parsePlanIds(value: string | undefined, fallback: string[]) {
  if (value === undefined) return fallback;
  return [...new Set(value.split(",").map((id) => id.trim()).filter(Boolean))].slice(0, 4);
}

function Compare() {
  const plans = useAllPlans();
  const storedIds = useStore((s) => s.compare);
  const search = Route.useSearch();
  const navigate = useNavigate();
  const selectedIds = useMemo(() => parsePlanIds(search.plans, storedIds), [search.plans, storedIds]);
  const selected = useMemo(() => selectedIds.map((id) => plans.find((plan) => plan.id === id)).filter((plan) => plan !== undefined), [selectedIds, plans]);
  const missingIds = selectedIds.filter((id) => !plans.some((plan) => plan.id === id));

  useEffect(() => {
    if (search.plans !== undefined && selectedIds.join(",") !== storedIds.join(",")) {
      actions.setCompare(selectedIds);
    }
  }, [search.plans, selectedIds, storedIds]);

  const removePlan = (id: string) => {
    const nextIds = selectedIds.filter((selectedId) => selectedId !== id);
    void navigate({
      to: "/compare",
      search: { plans: nextIds.length ? nextIds.join(",") : undefined },
      replace: true,
    });
  };

  if (selected.length === 0) {
    return (
      <div className="mx-auto max-w-7xl">
        <PageHeader title="Compare Floor Plans" subtitle="Compare your selected floor plans side by side." actions={<Link to="/floor-plans" className="inline-flex h-9 items-center rounded-md border bg-card px-3 text-sm hover:bg-muted">← Back to Floor Plans</Link>} />
        <Empty title={missingIds.length ? "No selected plans are available" : "No plans selected"}>
          {missingIds.length ? `Selected plans are unavailable: ${missingIds.join(", ")}.` : "Select at least 2 floor plans to compare."}
          <div className="mt-4"><Link to="/floor-plans" className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm text-primary-foreground">Browse Floor Plans</Link></div>
          {missingIds.length > 0 && <div className="mt-3 flex flex-wrap justify-center gap-2">{missingIds.map((id) => <button key={id} onClick={() => removePlan(id)} className="rounded border px-2 py-1 text-xs hover:bg-muted">Remove {id}</button>)}</div>}
        </Empty>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1600px]">
      <PageHeader
        title="Compare Floor Plans"
        subtitle="Compare your selected floor plans side by side."
        actions={<>
          <span className="inline-flex h-9 items-center rounded-md border bg-card px-3 text-sm text-muted-foreground">{selectedIds.length} of 4 selected</span>
          <Link to="/floor-plans" className="inline-flex h-9 items-center rounded-md border bg-card px-3 text-sm hover:bg-muted">← Back to Floor Plans</Link>
          {selected.length < 4 && <Link to="/floor-plans" className="inline-flex h-9 items-center rounded-md bg-primary px-3 text-sm text-primary-foreground hover:bg-primary/90">Add Another Plan</Link>}
        </>}
      />
      {missingIds.length > 0 && (
        <div role="alert" className="mb-5 rounded-lg border border-destructive/40 bg-card p-4 text-sm">
          <p className="text-destructive">These selected plans are no longer available: {missingIds.join(", ")}</p>
          <div className="mt-2 flex flex-wrap gap-2">{missingIds.map((id) => <button key={id} onClick={() => removePlan(id)} className="rounded border px-2 py-1 text-xs hover:bg-muted">Remove {id}</button>)}</div>
        </div>
      )}
      {selected.length < 2 && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed bg-card p-4 text-sm">
          <span className="text-muted-foreground">Select another floor plan to compare.</span>
          <Link to="/floor-plans" className="font-medium text-primary hover:underline">Browse Floor Plans</Link>
        </div>
      )}
      <div className={cn("grid gap-4", selected.length === 2 && "md:grid-cols-2", selected.length === 3 && "md:grid-cols-2 xl:grid-cols-3", selected.length >= 4 && "md:grid-cols-2 xl:grid-cols-4")}>
        {selected.map((plan, index) => {
          return (
            <article key={plan.id} className="min-w-0 overflow-hidden rounded-lg border bg-card">
              <div className="grid-paper relative grid h-56 place-items-center border-b p-3">
                <PlanSvg plan={plan} compact showDimensions={false} showLabels={false} className="h-full w-full" />
                <span className="absolute left-3 top-3 rounded bg-background/90 px-2 py-1 font-mono text-xs font-medium">Plan {String.fromCharCode(65 + index)}</span>
              </div>
              <div className="space-y-3 p-4">
                <div className="flex flex-wrap items-center gap-2"><SourceBadge source={plan.source} /><span className="font-mono text-[11px] text-muted-foreground">{plan.id}</span></div>
                <h2 className="font-display text-base font-semibold">{plan.name}</h2>
                <div className="grid grid-cols-2 gap-y-1 text-xs text-muted-foreground">
                  <span>BHK</span><span className="text-right font-medium text-foreground">{plan.bedrooms}{plan.bedrooms === 5 ? "+" : ""} BHK</span>
                  <span>Bedrooms</span><span className="text-right font-medium text-foreground">{plan.bedrooms}</span>
                  <span>Bathrooms</span><span className="text-right font-medium text-foreground">{plan.bathrooms}</span>
                  <span>Plot</span><span className="text-right font-medium text-foreground">{plan.plotWidth} × {plan.plotLength} ft</span>
                  <span>Area</span><span className="text-right font-medium text-foreground">{Math.round(carpetArea(plan)).toLocaleString()} sq ft</span>
                </div>
                <div className="flex flex-wrap gap-1">{(Object.keys(plan.features) as FeatureKey[]).filter((key) => plan.features[key]).map((key) => <span key={key} className="rounded border px-1.5 py-0.5 text-[10px] text-muted-foreground">{FEATURE_LABELS[key]}</span>)}</div>
                <div className="flex scroll-mb-40 flex-wrap gap-2 border-t pt-3">
                  <Link to="/floor-plans/$id/2d" params={{ id: plan.id }} className="inline-flex h-8 items-center rounded border px-2.5 text-xs hover:bg-muted">View 2D</Link>
                  <Link to="/floor-plans/$id/3d" params={{ id: plan.id }} className="inline-flex h-8 items-center rounded border px-2.5 text-xs hover:bg-muted">View 3D</Link>
                  <button onClick={() => removePlan(plan.id)} className="ml-auto inline-flex h-8 items-center gap-1.5 rounded border px-2.5 text-xs text-muted-foreground hover:border-destructive hover:text-destructive"><Trash2 className="size-3.5" />Remove</button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {selected.length >= 2 && (
        <section className="mt-8 overflow-hidden rounded-lg border bg-card">
          <div className="border-b px-4 py-4 sm:px-5">
            <h2 className="font-display text-lg font-semibold">Plan specifications</h2>
            <p className="mt-1 text-sm text-muted-foreground">Differences are highlighted. Missing source data is shown as not available.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-sm">
              <thead>
                <tr className="bg-muted/60 text-left">
                  <th className="sticky left-0 z-10 min-w-44 border-b bg-muted/95 px-4 py-3 font-medium">Feature</th>
                  {selected.map((plan, index) => <th key={plan.id} className="min-w-40 border-b px-4 py-3"><div className="text-[10px] uppercase tracking-wider text-muted-foreground">Plan {String.fromCharCode(65 + index)}</div><div className="mt-0.5 truncate font-semibold">{plan.name}</div></th>)}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const values = selected.map((plan) => rawValue(plan, row));
                  const comparable = values.map((value) => value === null ? "missing" : `${typeof value}:${String(value)}`);
                  const hasDifference = new Set(comparable).size > 1;
                  return (
                    <tr key={row.label} className={cn("border-b last:border-0", hasDifference && "bg-accent/20")}>
                      <th scope="row" className={cn("sticky left-0 z-10 px-4 py-3 text-left font-medium", hasDifference ? "bg-accent/40" : "bg-card")}>{row.label}</th>
                      {values.map((value, index) => (
                        <td key={selected[index].id} className={cn("px-4 py-3 tabular", hasDifference && value !== null && "font-medium text-primary", row.kind === "feature" && value === true && "text-success")}>
                          {cellText(value, row)}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="border-t px-4 py-3 text-xs text-muted-foreground sm:px-5">Area is calculated from room geometry excluding parking and garden. Staircase metadata is only shown when the plan provides it.</div>
        </section>
      )}
    </div>
  );
}
