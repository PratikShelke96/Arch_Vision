import { createFileRoute } from "@tanstack/react-router";
import { PlanDetailPage } from "@/components/plan/PlanDetailPage";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/floor-plans/$id/3d")({
  head: () => seo("Floor Plan 3D", "Explore the same structured floor plan in 3D."),
  component: FloorPlan3D,
});

function FloorPlan3D() {
  const { id } = Route.useParams();
  return <PlanDetailPage id={id} view="3d" />;
}
