import { createFileRoute } from "@tanstack/react-router";
import { PlanDetailPage } from "@/components/plan/PlanDetailPage";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/floor-plans/$id/2d")({
  head: () => seo("Floor Plan 2D", "View the floor plan drawing, room dimensions, doors and windows."),
  component: FloorPlan2D,
});

function FloorPlan2D() {
  const { id } = Route.useParams();
  return <PlanDetailPage id={id} view="2d" />;
}
