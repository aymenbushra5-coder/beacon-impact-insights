import { Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { PLAN_IDS, PLANS } from "@/lib/plans";
import { cn } from "@/lib/utils";

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 font-semibold tracking-tight">
      <svg viewBox="0 0 32 32" className="size-6 shrink-0" aria-hidden>
        <path className={light ? "fill-sidebar-primary" : "fill-primary"} d="M4 2h17l7 7v21H4z" />
        <path
          className={light ? "fill-sidebar" : "fill-background"}
          d="M9 20h3v5H9zm5-5h3v10h-3zm5-5h3v15h-3z"
        />
      </svg>
      ReportFlow
    </span>
  );
}

/** Follows the session, so a signed-in visitor sees the way into the app. */
export function useSignedIn() {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setSignedIn(!!session));
    return () => data.subscription.unsubscribe();
  }, []);
  return signedIn;
}

export function StartButton({ className, children }: { className?: string; children?: ReactNode }) {
  const signedIn = useSignedIn();
  return (
    <Button asChild size="lg" className={className}>
      {signedIn ? (
        <Link to="/dashboard">Open your dashboard</Link>
      ) : (
        <Link to="/auth" search={{ mode: "signup" }}>
          {children ?? "Start free"}
        </Link>
      )}
    </Button>
  );
}

export function SiteLayout({ children }: { children: ReactNode }) {
  const signedIn = useSignedIn();
  return (
    <div className="min-h-dvh">
      <header className="border-b">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-5 px-5">
          <Link to="/" aria-label="ReportFlow home">
            <Logo />
          </Link>
          <nav aria-label="Main" className="ml-auto flex items-center gap-1 sm:gap-2">
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
              <Link to="/" hash="features">
                Features
              </Link>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link to="/pricing">Pricing</Link>
            </Button>
            {signedIn ? (
              <Button asChild size="sm">
                <Link to="/dashboard">Dashboard</Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/auth">Log in</Link>
                </Button>
                <Button asChild size="sm" className="hidden sm:inline-flex">
                  <Link to="/auth" search={{ mode: "signup" }}>
                    Sign up
                  </Link>
                </Button>
              </>
            )}
          </nav>
        </div>
      </header>
      <main>{children}</main>
      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <Logo />
          <nav aria-label="Footer" className="flex gap-5">
            <Link to="/" hash="features" className="hover:text-foreground">
              Features
            </Link>
            <Link to="/pricing" className="hover:text-foreground">
              Pricing
            </Link>
            <Link to="/auth" className="hover:text-foreground">
              Log in
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}

export function PlanColumns({
  action,
  current,
}: {
  action: (plan: (typeof PLAN_IDS)[number]) => ReactNode;
  current?: string;
}) {
  return (
    <div className="grid border-y lg:grid-cols-3">
      {PLAN_IDS.map((id, i) => {
        const p = PLANS[id];
        return (
          <article
            key={id}
            className={cn(
              "flex flex-col gap-5 py-7 lg:px-7",
              i > 0 && "border-t lg:border-l lg:border-t-0",
              i === 0 && "lg:pl-0",
              i === 2 && "lg:pr-0",
            )}
          >
            <div>
              <h3 className="flex items-center gap-2 text-lg font-semibold">
                {p.name}
                {current === id && (
                  <span className="rounded-sm bg-secondary px-2 py-0.5 text-xs font-medium text-primary">
                    Your plan
                  </span>
                )}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground lg:min-h-10">{p.summary}</p>
            </div>
            <p className="text-primary">
              <span className="text-4xl font-semibold tracking-tight">${p.price}</span>
              <span className="text-sm text-muted-foreground"> per month</span>
            </p>
            {action(id)}
            <ul className="space-y-2.5 text-sm">
              {p.features.map((f) => (
                <li key={f} className="flex gap-2.5">
                  <Check className="mt-0.5 size-4 shrink-0 text-chart-2" aria-hidden />
                  {f}
                </li>
              ))}
            </ul>
          </article>
        );
      })}
    </div>
  );
}
