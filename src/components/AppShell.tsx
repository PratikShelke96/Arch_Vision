
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Compass,
  LayoutDashboard,
  LayoutGrid,
  Search,
  Wand2,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { useAllPlans, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/planner", label: "Smart Planner", icon: Compass },
  { to: "/floor-plans", label: "Floor Plans", icon: LayoutGrid },
  { to: "/generator", label: "Generator", icon: Wand2 },
] as const;

function GlobalSearch() {
  const plans = useAllPlans();
  const projects = useStore((s) => s.projects);
  const [q, setQ] = useState("");
  const navigate = useNavigate();
  const term = q.trim().toLowerCase();

  const hits = term
    ? [
        ...plans
          .filter((p) => `${p.id} ${p.name}`.toLowerCase().includes(term))
          .slice(0, 6)
          .map((p) => ({
            k: p.id,
            label: p.name,
            sub: p.id,
            go: () => navigate({ to: "/floor-plans" }),
          })),
        ...projects
          .filter((p) => p.name.toLowerCase().includes(term))
          .slice(0, 3)
          .map((p) => ({
            k: p.id,
            label: p.name,
            sub: "Project",
            go: () => navigate({ to: "/dashboard" }),
          })),
      ]
    : [];

  return (
    <div className="relative w-full max-w-md">
      <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && hits[0]) {
            hits[0].go();
            setQ("");
          }
        }}
        placeholder="Search plans by ID or name, projects…"
        className="h-9 w-full rounded-md border bg-card pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-ring/30"
      />

      {term && (
        <div className="absolute z-50 mt-1 w-full overflow-hidden rounded-md border bg-popover shadow-lg">
          {hits.length === 0 && (
            <div className="px-3 py-2 text-sm text-muted-foreground">
              No matches
            </div>
          )}

          {hits.map((h) => (
            <button
              key={h.k}
              type="button"
              onClick={() => {
                h.go();
                setQ("");
              }}
              className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-muted"
            >
              <span className="truncate">{h.label}</span>
              <span className="ml-2 font-mono text-xs text-muted-foreground">
                {h.sub}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const path = useRouterState({
    select: (s) => s.location.pathname,
  });

  return (
    <div className="flex min-h-screen">
      <aside className="no-print sticky top-0 hidden h-screen w-60 shrink-0 flex-col bg-sidebar text-sidebar-foreground lg:flex">
        <Link to="/" className="flex items-center gap-3 px-5 py-5">
          <img
            src="/archvision-logo.png"
            alt="ArchVision logo"
            className="av-logo-enter h-10 w-auto max-w-24 object-contain"
          />
          <div className="av-logo-copy-enter">
            <div className="font-display text-base font-semibold tracking-tight">
              ArchVision
            </div>
            <div className="text-[10px] uppercase tracking-widest text-sidebar-foreground/60">
              Floor plan studio
            </div>
          </div>
        </Link>

        <nav className="flex-1 space-y-0.5 px-3">
          {NAV.map((n) => {
            const active = path.startsWith(n.to);

            return (
              <Link
                key={n.to}
                to={n.to}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                  active
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
                )}
              >
                <n.icon
                  className={cn("size-4", active && "text-sidebar-primary")}
                />
                {n.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-sidebar-border px-5 py-4 text-xs text-sidebar-foreground/50">
          Data stored in this browser
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-40 flex h-14 items-center gap-4 border-b bg-background/90 px-4 backdrop-blur lg:px-8">
          <Link to="/" className="flex items-center lg:hidden">
            <img
              src="/archvision-logo.png"
              alt="ArchVision logo"
              className="av-logo-enter h-9 w-auto max-w-24 object-contain"
            />
          </Link>

          <GlobalSearch />

          <Link
            to="/planner"
            className="ml-auto hidden h-9 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 sm:inline-flex"
          >
            <Compass className="size-4" />
            Plan a home
          </Link>
        </header>

        <nav className="no-print flex gap-1 overflow-x-auto border-b bg-card px-2 py-1.5 lg:hidden">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded px-2.5 py-1.5 text-xs",
                path.startsWith(n.to)
                  ? "bg-secondary font-medium"
                  : "text-muted-foreground"
              )}
            >
              <n.icon className="size-3.5" />
              {n.label}
            </Link>
          ))}
        </nav>

        <main className="flex-1 px-4 py-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold lg:text-3xl">{title}</h1>
        {subtitle && (
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            {subtitle}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
}) {
  return (
    <div className="rounded-lg border bg-card p-4">
      <div className="text-xs uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <div className="mt-1 font-display text-2xl font-semibold tabular">
        {value}
      </div>
      {hint && (
        <div className="mt-0.5 text-xs text-muted-foreground">{hint}</div>
      )}
    </div>
  );
}

export function Empty({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="grid-paper rounded-lg border border-dashed bg-card p-10 text-center">
      <div className="font-display text-lg font-semibold">{title}</div>
      {children && (
        <div className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          {children}
        </div>
      )}
    </div>
  );
}
