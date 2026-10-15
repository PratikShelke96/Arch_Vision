import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Box, Compass, GitCompare, PenTool, Wand2 } from "lucide-react";
import { PlanSvg } from "@/components/plan/PlanSvg";
import { sampleLibrary } from "@/lib/plan/library";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () => seo("Intelligent Floor Plan Recommendation & Generation", "Describe your plot and needs — ArchVision ranks matching floor plans, generates new ones, and lets you view them in 2D and 3D."),
  component: Home,
});

const STEPS = [
  { icon: Compass, title: "Describe your plot", body: "Plot size, BHK, bathrooms, features like parking or a pooja room.", to: "/planner" },
  { icon: Wand2, title: "Generate or match", body: "Ranked recommendations with reasons, or a fresh procedural layout.", to: "/generator" },
  { icon: Box, title: "View in 2D & 3D", body: "Measured architectural drawing and a walkable 3D model from the same data.", to: "/floor-plans" },
  { icon: PenTool, title: "Edit & compare", body: "Move and resize rooms with live validation, then compare side by side.", to: "/compare" },
] as const;

function Home() {
  const hero = sampleLibrary()[10];
  return (
    <div className="mx-auto max-w-6xl">
      <section className="grid items-center gap-10 py-6 lg:grid-cols-[1fr_1.1fr] lg:py-12">
        <div>
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs text-muted-foreground">
            <span className="size-1.5 rounded-full bg-success" /> {sampleLibrary().length} structured sample plans · generator ready
          </div>
          <h1 className="text-4xl font-semibold leading-[1.05] lg:text-6xl">Floor plans that fit your plot — and your life.</h1>
          <p className="mt-5 max-w-lg text-lg text-muted-foreground">ArchVision recommends, generates and visualises residential layouts from your exact requirements. Every plan is real geometry you can measure, edit and walk through.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/planner" className="inline-flex h-11 items-center gap-2 rounded-md bg-primary px-5 font-medium text-primary-foreground hover:bg-primary/90">
              Start Smart Planner <ArrowRight className="size-4" />
            </Link>
            <Link to="/floor-plans" className="inline-flex h-11 items-center rounded-md border bg-card px-5 font-medium hover:bg-muted">Browse plans</Link>
          </div>
        </div>
        <Link to="/floor-plans/$id" params={{ id: hero.id }} className="grid-paper block rounded-xl border bg-card p-4 shadow-sm">
          <PlanSvg plan={hero} className="h-auto w-full" />
          <div className="flex justify-between border-t pt-3 font-mono text-xs text-muted-foreground">
            <span>{hero.id}</span>
            <span>{hero.name}</span>
          </div>
        </Link>
      </section>
      <section className="grid gap-4 border-t py-10 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((s, i) => (
          <Link key={s.title} to={s.to} className="group rounded-lg border bg-card p-5 hover:border-primary">
            <div className="flex items-center justify-between">
              <s.icon className="size-5 text-primary" />
              <span className="font-mono text-xs text-muted-foreground">0{i + 1}</span>
            </div>
            <div className="mt-4 font-display font-semibold">{s.title}</div>
            <p className="mt-1 text-sm text-muted-foreground">{s.body}</p>
          </Link>
        ))}
      </section>
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-lg border bg-card p-6">
        <div>
          <div className="font-display font-semibold">Comparing options?</div>
          <p className="text-sm text-muted-foreground">Add up to three plans to compare areas, rooms and features.</p>
        </div>
        <Link to="/compare" className="inline-flex h-10 items-center gap-2 rounded-md border px-4 text-sm hover:bg-muted"><GitCompare className="size-4" /> Open compare</Link>
      </section>
    </div>
  );
}
