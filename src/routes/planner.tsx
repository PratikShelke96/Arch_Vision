import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Wand2 } from "lucide-react";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/AppShell";
import { PlanCard } from "@/components/plan/PlanCard";
import { DEFAULT_REQ, FeaturesStep, HomeStep, PlotStep, PrefStep } from "@/components/plan/RequirementsForm";
import { generatePlan } from "@/lib/plan/generator";
import { recommend } from "@/lib/plan/recommend";
import { actions, useAllPlans } from "@/lib/store";
import { seo } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/planner")({
  head: () => seo("Smart Planner", "Answer four quick steps about your plot and home to get ranked floor plan recommendations."),
  component: Planner,
});

const STEPS = ["Plot", "Home", "Features", "Preferences"];

function Planner() {
  const [step, setStep] = useState(0);
  const [req, setReq] = useState(DEFAULT_REQ);
  const [done, setDone] = useState(false);
  const plans = useAllPlans();
  const navigate = useNavigate();
  const results = useMemo(() => (done ? recommend(plans, req) : []), [done, plans, req]);

  const finish = () => {
    setDone(true);
    actions.track({ type: "recommend", meta: { bedrooms: req.bedrooms, area: req.plotWidth * req.plotLength } });
  };
  const generate = () => {
    const p = generatePlan(req);
    actions.addPlan(p);
    actions.track({ type: "plan_generate", planId: p.id });
    navigate({ to: "/floor-plans/$id", params: { id: p.id } });
  };

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Smart Planner" subtitle="Tell us about your plot and household. We rank every plan in the library against your requirements." />
      <div className="rounded-lg border bg-card">
        <div className="flex border-b">
          {STEPS.map((s, i) => (
            <button key={s} onClick={() => { setStep(i); setDone(false); }} className={cn("flex-1 border-b-2 px-3 py-3 text-sm", i === step && !done ? "border-primary font-medium" : "border-transparent text-muted-foreground")}>
              <span className="mr-2 font-mono text-xs">0{i + 1}</span>{s}
            </button>
          ))}
        </div>
        <div className="p-6">
          {step === 0 && <PlotStep req={req} set={setReq} />}
          {step === 1 && <HomeStep req={req} set={setReq} />}
          {step === 2 && <FeaturesStep req={req} set={setReq} />}
          {step === 3 && <PrefStep req={req} set={setReq} />}
        </div>
        <div className="flex justify-between border-t p-4">
          <button disabled={step === 0} onClick={() => setStep(step - 1)} className="inline-flex h-9 items-center gap-2 rounded-md border px-4 text-sm disabled:opacity-40"><ArrowLeft className="size-4" /> Back</button>
          {step < 3 ? (
            <button onClick={() => setStep(step + 1)} className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-4 text-sm text-primary-foreground">Next <ArrowRight className="size-4" /></button>
          ) : (
            <button onClick={finish} className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-4 text-sm text-primary-foreground">Find matching plans <ArrowRight className="size-4" /></button>
          )}
        </div>
      </div>

      {done && (
        <section className="mt-8">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">Top matches</h2>
              <p className="text-sm text-muted-foreground">Scored on BHK, bathrooms, plot fit, area use, requested features, kitchen and facing.</p>
            </div>
            <button onClick={generate} className="inline-flex h-9 items-center gap-2 rounded-md border border-primary px-4 text-sm text-primary hover:bg-primary/5"><Wand2 className="size-4" /> Generate a custom plan instead</button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((r) => <PlanCard key={r.plan.id} plan={r.plan} rec={r} />)}
          </div>
        </section>
      )}
    </div>
  );
}
