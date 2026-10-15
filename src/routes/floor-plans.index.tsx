import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Empty, PageHeader } from "@/components/AppShell";
import { PlanCard } from "@/components/plan/PlanCard";
import { FEATURE_LABELS, carpetArea, plotArea, type FeatureKey } from "@/lib/plan/types";
import { actions, useAllPlans, useStore } from "@/lib/store";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/floor-plans/")({
  head: () => seo("Floor Plans", "Search and filter the ArchVision floor plan library by BHK, plot size, area and features."),
  component: FloorPlans,
});

function FloorPlans() {
  const all = useAllPlans();
  const saved = useStore((s) => s.saved);
  const [q, setQ] = useState("");
  const [bhk, setBhk] = useState(0);
  const [source, setSource] = useState("all");
  const [maxW, setMaxW] = useState(0);
  const [feat, setFeat] = useState<FeatureKey[]>([]);
  const [sort, setSort] = useState("area");

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return all
      .filter((p) => !t || `${p.id} ${p.name}`.toLowerCase().includes(t))
      .filter((p) => !bhk || p.bedrooms === bhk)
      .filter((p) => source === "all" || (source === "saved" ? saved.includes(p.id) : p.source === source))
      .filter((p) => !maxW || p.plotWidth <= maxW)
      .filter((p) => feat.every((k) => p.features[k]))
      .sort((a, b) => (sort === "area" ? plotArea(a) - plotArea(b) : sort === "carpet" ? carpetArea(b) - carpetArea(a) : b.createdAt.localeCompare(a.createdAt)));
  }, [all, q, bhk, source, maxW, feat, sort, saved]);

  useEffect(() => {
    if (!q) return;
    const t = setTimeout(() => actions.track({ type: "search", meta: { q } }), 800);
    return () => clearTimeout(t);
  }, [q]);

  const sel = "h-9 rounded-md border bg-card px-2 text-sm";
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Floor Plans" subtitle={`${all.length} plans with full structured geometry. Filter by size, rooms and features.`} />
      <div className="mb-4 flex flex-wrap gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search ID or name" className={`${sel} w-56 px-3`} />
        <select value={bhk} onChange={(e) => setBhk(+e.target.value)} className={sel}>
          <option value={0}>Any BHK</option>
          {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} BHK</option>)}
        </select>
        <select value={maxW} onChange={(e) => setMaxW(+e.target.value)} className={sel}>
          <option value={0}>Any plot width</option>
          {[20, 25, 30, 35, 40, 50, 60].map((n) => <option key={n} value={n}>≤ {n} ft wide</option>)}
        </select>
        <select value={source} onChange={(e) => setSource(e.target.value)} className={sel}>
          <option value="all">All sources</option>
          <option value="sample">Sample library</option>
          <option value="generated">Generated</option>
          <option value="edited">Edited</option>
          <option value="saved">Saved only</option>
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} className={sel}>
          <option value="area">Plot area ↑</option>
          <option value="carpet">Carpet area ↓</option>
          <option value="new">Newest</option>
        </select>
      </div>
      <div className="mb-6 flex flex-wrap gap-1.5">
        {(Object.keys(FEATURE_LABELS) as FeatureKey[]).map((k) => (
          <button key={k} onClick={() => setFeat(feat.includes(k) ? feat.filter((x) => x !== k) : [...feat, k])} className={`rounded-full border px-3 py-1 text-xs ${feat.includes(k) ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground"}`}>
            {FEATURE_LABELS[k]}
          </button>
        ))}
      </div>
      {list.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{list.map((p) => <PlanCard key={p.id} plan={p} />)}</div>
      ) : (
        <Empty title="No plans match these filters">Try removing a feature filter, or generate a plan that fits exactly.</Empty>
      )}
    </div>
  );
}
