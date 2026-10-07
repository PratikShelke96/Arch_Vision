import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Empty, PageHeader } from "@/components/AppShell";
import { PlanCard } from "@/components/plan/PlanCard";
import { FEATURE_LABELS, carpetArea, plotArea, type FeatureKey, type FloorPlan } from "@/lib/plan/types";
import { actions, getAllPlans, useStore } from "@/lib/store";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/floor-plans/")({
  head: () => seo("Floor Plans", "Search and filter the PlanForge floor plan library by BHK, plot size, area and features."),
  component: FloorPlans,
});

function FloorPlans() {
  const userPlans = useStore((s) => s.plans);
  const saved = useStore((s) => s.saved);
  const [q, setQ] = useState("");
  const [draft, setDraft] = useState({ bhk: 0, bathrooms: 0, maxW: 0, maxL: 0, source: "all", features: [] as FeatureKey[] });
  const [filters, setFilters] = useState(draft);
  const [sort, setSort] = useState("area");
  const [all, setAll] = useState<FloorPlan[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    setAll(null);
    setLoadError(null);
    try {
      setAll(getAllPlans());
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "The local floor-plan catalog could not be read.");
    }
  }, [userPlans, retryKey]);

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (all ?? [])
      .filter((p) => !t || `${p.id} ${p.name} ${p.bedrooms} BHK ${p.bedrooms} bedrooms ${p.bathrooms} bathrooms ${p.rooms.map((room) => room.name).join(" ")}`.toLowerCase().includes(t))
      .filter((p) => !filters.bhk || p.bedrooms === filters.bhk)
      .filter((p) => !filters.bathrooms || (filters.bathrooms === 4 ? p.bathrooms >= 4 : p.bathrooms === filters.bathrooms))
      .filter((p) => filters.source === "all" || (filters.source === "saved" ? saved.includes(p.id) : filters.source === "sample" ? p.source === "sample" || p.source === "seed_template" : p.source === filters.source))
      .filter((p) => !filters.maxW || p.plotWidth <= filters.maxW)
      .filter((p) => !filters.maxL || p.plotLength <= filters.maxL)
      .filter((p) => filters.features.every((k) => p.features[k]))
      .sort((a, b) => (sort === "area" ? plotArea(a) - plotArea(b) : sort === "carpet" ? carpetArea(b) - carpetArea(a) : b.createdAt.localeCompare(a.createdAt)));
  }, [all, q, filters, sort, saved]);

  useEffect(() => {
    if (!q) return;
    const t = setTimeout(() => actions.track({ type: "search", meta: { q } }), 800);
    return () => clearTimeout(t);
  }, [q]);

  const sel = "h-9 rounded-md border bg-card px-2 text-sm";
  const clearFilters = () => {
    const empty = { bhk: 0, bathrooms: 0, maxW: 0, maxL: 0, source: "all", features: [] as FeatureKey[] };
    setDraft(empty);
    setFilters(empty);
    setQ("");
    setSort("area");
  };

  if (all === null && !loadError) {
    return <div className="mx-auto max-w-7xl"><PageHeader title="Floor Plans" subtitle="Loading the local floor-plan library…" /><div role="status" className="rounded-lg border bg-card p-8 text-sm text-muted-foreground">Loading floor plans…</div></div>;
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-7xl">
        <PageHeader title="Floor Plans" />
        <div role="alert" className="rounded-lg border border-destructive/40 bg-card p-6">
          <h2 className="font-display text-lg font-semibold">Unable to load floor plans.</h2>
          <p className="mt-2 text-sm text-muted-foreground">{loadError}</p>
          <button onClick={() => setRetryKey((key) => key + 1)} className="mt-4 h-9 rounded-md bg-primary px-4 text-sm text-primary-foreground">Try Again</button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Floor Plans" subtitle={`${all.length} local seed templates and saved plans. Search room names, IDs, and BHK; no external dataset or database is required.`} />
      <div className="mb-6 rounded-lg border bg-card p-4">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search plan, ID, BHK, room…" className={`${sel} px-3`} />
          <select value={draft.bhk} onChange={(e) => setDraft({ ...draft, bhk: Number(e.target.value) })} className={sel} aria-label="Filter by BHK">
            <option value={0}>Any BHK</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n === 5 ? "5+ BHK" : `${n} BHK`}</option>)}
          </select>
          <select value={draft.bathrooms} onChange={(e) => setDraft({ ...draft, bathrooms: Number(e.target.value) })} className={sel} aria-label="Filter by bathrooms">
            <option value={0}>Any bathrooms</option>{[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n === 4 ? "4+ bathrooms" : `${n} bathroom${n > 1 ? "s" : ""}`}</option>)}
          </select>
          <select value={draft.source} onChange={(e) => setDraft({ ...draft, source: e.target.value })} className={sel} aria-label="Filter by source">
            <option value="all">All sources</option><option value="sample">Seed templates</option><option value="generated">Generated</option><option value="edited">Edited</option><option value="saved">Saved only</option>
          </select>
          <select value={draft.maxW} onChange={(e) => setDraft({ ...draft, maxW: Number(e.target.value) })} className={sel} aria-label="Filter by maximum plot width">
            <option value={0}>Any plot width</option>{[20, 25, 30, 35, 40, 45, 50, 60].map((n) => <option key={n} value={n}>≤ {n} ft wide</option>)}
          </select>
          <select value={draft.maxL} onChange={(e) => setDraft({ ...draft, maxL: Number(e.target.value) })} className={sel} aria-label="Filter by maximum plot length">
            <option value={0}>Any plot length</option>{[30, 35, 40, 45, 50, 55, 60, 70, 80].map((n) => <option key={n} value={n}>≤ {n} ft long</option>)}
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value)} className={sel} aria-label="Sort plans">
            <option value="area">Plot area ↑</option><option value="carpet">Carpet area ↓</option><option value="new">Newest</option>
          </select>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {(Object.keys(FEATURE_LABELS) as FeatureKey[]).filter((key) => ["parking", "balcony", "garden", "pooja"].includes(key)).map((key) => (
            <button key={key} type="button" aria-pressed={draft.features.includes(key)} onClick={() => setDraft({ ...draft, features: draft.features.includes(key) ? draft.features.filter((item) => item !== key) : [...draft.features, key] })} className={`rounded-full border px-3 py-1.5 text-xs ${draft.features.includes(key) ? "border-primary bg-primary text-primary-foreground" : "bg-background text-muted-foreground"}`}>
              {FEATURE_LABELS[key]}
            </button>
          ))}
          <div className="ml-auto flex gap-2 pt-1">
            <button onClick={() => setFilters(draft)} className="h-9 rounded-md bg-primary px-4 text-sm text-primary-foreground">Apply Filters</button>
            <button onClick={clearFilters} className="h-9 rounded-md border px-4 text-sm hover:bg-muted">Clear Filters</button>
          </div>
        </div>
      </div>
      {list.length ? (
        <>
          <p className="mb-3 text-xs text-muted-foreground">{list.length} floor plan{list.length === 1 ? "" : "s"} shown</p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{list.map((p) => <PlanCard key={p.id} plan={p} />)}</div>
        </>
      ) : (
        <Empty title="No floor plans match your requirements.">
          Try a broader search or clear your current filters.
          <div className="mt-4"><button onClick={clearFilters} className="h-9 rounded-md border bg-background px-4 text-sm hover:bg-muted">Clear Filters</button></div>
        </Empty>
      )}
    </div>
  );
}
