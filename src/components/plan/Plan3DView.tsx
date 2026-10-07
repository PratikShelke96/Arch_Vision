import { Suspense, lazy } from "react";
import type { FloorPlan } from "@/lib/plan/types";
import { cn } from "@/lib/utils";

const Plan3D = lazy(() => import("./Plan3D"));

export function Plan3DView({ plan, className }: { plan: FloorPlan; className?: string }) {
  return (
    <div className={cn("h-[560px] w-full", className)}>
      <Suspense fallback={<div className="grid size-full place-items-center text-sm text-muted-foreground">Preparing 3D view…</div>}>
        <Plan3D plan={plan} />
      </Suspense>
    </div>
  );
}
