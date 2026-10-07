import { afterEach, describe, expect, it } from "vitest";
import { generatePlan } from "@/lib/plan/generator";
import { sampleLibrary } from "@/lib/plan/library";
import { validatePlan } from "@/lib/plan/validate";
import { actions } from "@/lib/store";
import type { PlanRequirements } from "@/lib/plan/types";

describe("structured plan generation", () => {
  afterEach(() => actions.clearCompare());

  it.each([
    {
      name: "default-sized home",
      req: { plotWidth: 30, plotLength: 40, bedrooms: 2, bathrooms: 2, facing: "north", kitchenType: "either", features: {}, staircaseType: "inside", layoutStyle: "balanced" } satisfies PlanRequirements,
    },
    {
      name: "larger home with requested features",
      req: {
        plotWidth: 60,
        plotLength: 80,
        bedrooms: 5,
        bathrooms: 4,
        facing: "east",
        kitchenType: "closed",
        staircaseType: "outside",
        layoutStyle: "spacious",
        features: { parking: true, balcony: true, garden: true, pooja: true, dining: true, office: true, utility: true, store: true },
      } satisfies PlanRequirements,
    },
  ])("creates validated structured geometry for a $name", ({ req }) => {
    let plan: ReturnType<typeof generatePlan> | undefined;
    for (let seed = 1; seed <= 80; seed++) {
      const candidate = generatePlan({ ...req, seed });
      if (!validatePlan(candidate).some((issue) => issue.level === "error")) {
        plan = candidate;
        break;
      }
    }

    expect(plan).toBeDefined();
    expect(plan?.source).toBe("generated");
    expect(plan?.rooms.length).toBeGreaterThan(0);
    expect(plan?.walls?.length).toBeGreaterThan(0);
    expect(plan?.doors.some((door) => door.kind === "entrance")).toBe(true);
    expect(plan?.windows.length).toBeGreaterThan(0);
    expect(plan?.rooms.every((room) => room.x >= 0 && room.y >= 0 && room.x + room.w <= req.plotWidth && room.y + room.h <= req.plotLength)).toBe(true);
    expect(validatePlan(plan!).filter((issue) => issue.level === "error")).toEqual([]);
  });

  it("provides a local set of structured demo seed templates", () => {
    const plans = sampleLibrary();

    expect(plans.length).toBeGreaterThanOrEqual(12);
    expect(plans.length).toBeLessThanOrEqual(20);
    expect(plans.every((plan) => plan.source === "seed_template")).toBe(true);
    expect(plans.every((plan) => plan.rooms.length > 0 && plan.walls?.length && plan.doors.length && plan.windows.length)).toBe(true);
  });

  it("limits comparison selections to four and prevents duplicates", () => {
    actions.clearCompare();
    expect(actions.toggleCompare("plan-a")).toBe("added");
    expect(actions.toggleCompare("plan-a")).toBe("removed");
    expect(actions.toggleCompare("plan-a")).toBe("added");
    expect(actions.toggleCompare("plan-b")).toBe("added");
    expect(actions.toggleCompare("plan-c")).toBe("added");
    expect(actions.toggleCompare("plan-d")).toBe("added");
    expect(actions.toggleCompare("plan-e")).toBe("limit");
  });
});
