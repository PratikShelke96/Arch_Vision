import { createFileRoute, Outlet, useRouterState } from "@tanstack/react-router";
import { PlanDetailPage } from "@/components/plan/PlanDetailPage";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/floor-plans/$id")({
  head: () => seo("Floor Plan", "View a structured PlanForge floor plan in 2D or 3D."),
  component: FloorPlanDetail,
});

function FloorPlanDetail() {
  const { id } = Route.useParams();
  const path = useRouterState({ select: (state) => state.location.pathname });
  if (path.endsWith("/2d") || path.endsWith("/3d")) return <Outlet />;
  return <PlanDetailPage id={id} view="2d" />;
}
