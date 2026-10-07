import { createFileRoute, Link } from "@tanstack/react-router";
import { Compass, Wand2 } from "lucide-react";
import { Empty, PageHeader, Stat } from "@/components/AppShell";
import { PlanCard } from "@/components/plan/PlanCard";
import { useAllPlans, useStore } from "@/lib/store";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/dashboard")({
  head: () => seo("Dashboard", "Your PlanForge workspace: saved plans, generated layouts, projects and recent activity."),
  component: Dashboard,
});

function Dashboard() {
  const plans = useAllPlans();
  const saved = useStore((s) => s.saved);
  const projects = useStore((s) => s.projects);
  const events = useStore((s) => s.events);
  const mine = plans.filter((p) => p.source !== "sample" && p.source !== "seed_template");
  const savedPlans = plans.filter((p) => saved.includes(p.id));
  const recent = [...events].reverse().slice(0, 8);
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Dashboard"
        subtitle="Everything in your workspace at a glance."
        actions={<>
          <Link to="/planner" className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-4 text-sm text-primary-foreground"><Compass className="size-4" /> Smart Planner</Link>
          <Link to="/generator" className="inline-flex h-9 items-center gap-2 rounded-md border bg-card px-4 text-sm"><Wand2 className="size-4" /> Generate</Link>
        </>}
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Library plans" value={plans.length} hint="Samples + yours" />
        <Stat label="Your plans" value={mine.length} hint="Generated or edited" />
        <Stat label="Saved" value={saved.length} />
        <Stat label="Projects" value={projects.length} />
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_320px]">
        <div>
          <h2 className="mb-3 text-lg font-semibold">Saved plans</h2>
          {savedPlans.length ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{savedPlans.slice(0, 6).map((p) => <PlanCard key={p.id} plan={p} />)}</div>
          ) : (
            <Empty title="Nothing saved yet">Save plans from the library or planner results — they'll appear here.</Empty>
          )}
          <h2 className="mb-3 mt-8 text-lg font-semibold">Your generated & edited plans</h2>
          {mine.length ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{mine.slice(0, 6).map((p) => <PlanCard key={p.id} plan={p} />)}</div>
          ) : (
            <Empty title="No generated plans yet"><Link to="/generator" className="text-primary underline">Open the generator</Link> to create your first layout.</Empty>
          )}
        </div>
        <div>
          <h2 className="mb-3 text-lg font-semibold">Recent activity</h2>
          <div className="rounded-lg border bg-card">
            {recent.length === 0 && <div className="p-4 text-sm text-muted-foreground">No activity recorded yet.</div>}
            {recent.map((e, i) => (
              <div key={i} className="flex items-center justify-between border-b px-4 py-2.5 text-sm last:border-0">
                <span>{e.type.replace("_", " ")}</span>
                <span className="font-mono text-xs text-muted-foreground">{e.planId ?? ""} {new Date(e.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
