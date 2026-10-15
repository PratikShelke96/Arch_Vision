import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Wand2 } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/AppShell";
import { DEFAULT_REQ, FeaturesStep, HomeStep, PlotStep, PrefStep } from "@/components/plan/RequirementsForm";
import { generatePlan } from "@/lib/plan/generator";
import { actions } from "@/lib/store";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/generator")({
  head: () => seo("Generator", "Generate a custom floor plan from your plot and home requirements."),
  component: GeneratorPage,
});

function GeneratorPage() {
  const [step, setStep] = useState(0);
  const [req, setReq] = useState(DEFAULT_REQ);
  const navigate = useNavigate();
  const steps = [
    { label: "Plot", view: <PlotStep req={req} set={setReq} /> },
    { label: "Home", view: <HomeStep req={req} set={setReq} /> },
    { label: "Features", view: <FeaturesStep req={req} set={setReq} /> },
    { label: "Preferences", view: <PrefStep req={req} set={setReq} /> },
  ];

  function generate() {
    const plan = generatePlan(req);
    actions.addPlan(plan);
    actions.track({ type: "plan_generate", planId: plan.id });
    navigate({ to: "/floor-plans/$id", params: { id: plan.id } });
  }

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Generator" subtitle="Create a custom floor plan from your plot dimensions, household, and preferred features." />
      <div className="rounded-lg border bg-card">
        <div className="flex border-b">
          {steps.map((item, i) => (
            <button key={item.label} onClick={() => setStep(i)} className={`flex-1 border-b-2 px-3 py-3 text-sm ${step === i ? "border-primary font-medium" : "border-transparent text-muted-foreground"}`}>
              <span className="mr-2 font-mono text-xs">0{i + 1}</span>{item.label}
            </button>
          ))}
        </div>
        <div className="p-6">{steps[step].view}</div>
        <div className="flex justify-between border-t p-4">
          <button disabled={step === 0} onClick={() => setStep((s) => s - 1)} className="h-9 rounded-md border px-4 text-sm disabled:opacity-40">Back</button>
          {step < steps.length - 1 ? (
            <button onClick={() => setStep((s) => s + 1)} className="h-9 rounded-md bg-primary px-4 text-sm text-primary-foreground">Next</button>
          ) : (
            <button onClick={generate} className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-4 text-sm text-primary-foreground"><Wand2 className="size-4" /> Generate floor plan</button>
          )}
        </div>
      </div>
    </div>
  );
}
