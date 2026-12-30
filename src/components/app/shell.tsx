import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  BarChart3,
  ChevronsUpDown,
  CreditCard,
  Database,
  FileText,
  FolderKanban,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Settings,
  Users,
} from "lucide-react";
import { Suspense, useState, type ReactNode } from "react";
import { Logo } from "@/components/site/site";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { supabase } from "@/integrations/supabase/client";
import { ok } from "@/lib/data";
import { PLANS } from "@/lib/plans";
import { useAct, useOrg } from "@/lib/workspace";
import { Loading } from "./bits";

const NAV = [
  { to: "/dashboard", text: "Dashboard", icon: LayoutDashboard },
  { to: "/projects", text: "Projects", icon: FolderKanban },
  { to: "/data", text: "Data", icon: Database },
  { to: "/reports", text: "Reports", icon: FileText },
  { to: "/analytics", text: "Analytics", icon: BarChart3 },
] as const;
const MORE = [
  { to: "/team", text: "Team", icon: Users },
  { to: "/plan", text: "Plan", icon: CreditCard },
  { to: "/settings", text: "Settings", icon: Settings },
  { to: "/support", text: "Support", icon: LifeBuoy },
] as const;

const itemClass =
  "flex h-10 items-center gap-3 rounded-md px-3 text-sm transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-2 focus-visible:outline-sidebar-ring lg:h-9";

function Menus({ onPick }: { onPick: () => void }) {
  const { org, orgId, memberships, profile, plan } = useOrg();
  const { act } = useAct();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const signOut = async () => {
    await queryClient.cancelQueries();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  };
  const orgLine = (
    <span className="min-w-0 flex-1 text-left">
      <span className="block truncate text-sm font-medium text-sidebar-primary">{org.name}</span>
      <span className="block text-xs">{PLANS[plan].name} plan</span>
    </span>
  );
  return (
    <div className="flex h-full flex-col gap-6 overflow-y-auto p-4 text-sidebar-foreground">
      <Link to="/dashboard" onClick={onPick} className="px-3 pt-2 text-sidebar-primary">
        <Logo light />
      </Link>
      {memberships.length > 1 ? (
        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-2 rounded-md border border-sidebar-border px-3 py-2 hover:bg-sidebar-accent">
            {orgLine}
            <ChevronsUpDown className="size-4 shrink-0" aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56">
            <DropdownMenuLabel>Switch organization</DropdownMenuLabel>
            {memberships.map((m) => (
              <DropdownMenuItem
                key={m.org_id}
                disabled={m.org_id === orgId}
                onSelect={() => {
                  onPick();
                  void act(async () => {
                    ok(
                      await supabase
                        .from("profiles")
                        .update({ current_org_id: m.org_id })
                        .eq("id", profile.id),
                    );
                    await navigate({ to: "/dashboard" });
                  });
                }}
              >
                <span className="truncate">{m.organizations.name}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <div className="flex border-y border-sidebar-border px-3 py-3">{orgLine}</div>
      )}
      {[NAV, MORE].map((group, i) => (
        <nav key={i} aria-label={i ? "Organization" : "Main"} className="space-y-0.5">
          {group.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              onClick={onPick}
              className={itemClass}
              activeProps={{
                className: "bg-sidebar-accent font-medium text-sidebar-accent-foreground",
              }}
            >
              <n.icon className="size-4 shrink-0" aria-hidden />
              {n.text}
            </Link>
          ))}
        </nav>
      ))}
      <div className="mt-auto border-t border-sidebar-border pt-3">
        <p className="truncate px-3 text-xs">{profile.full_name || profile.email}</p>
        <button
          type="button"
          onClick={signOut}
          className={`${itemClass} mt-1 w-full cursor-pointer`}
        >
          <LogOut className="size-4" aria-hidden />
          Log out
        </button>
      </div>
    </div>
  );
}

function Invites() {
  const { invites } = useOrg();
  const { act, busy } = useAct();
  return invites.map((i) => (
    <div
      key={i.id}
      className="no-print mb-6 flex flex-col gap-3 rounded-md bg-secondary p-4 text-sm sm:flex-row sm:items-center"
    >
      <p className="flex-1">
        <strong className="font-semibold">{i.org_name}</strong> invited you to join its team.
      </p>
      <div className="flex gap-2">
        <Button
          size="sm"
          disabled={busy}
          onClick={() =>
            act(
              async () => ok(await supabase.rpc("accept_invite", { _invite: i.id })),
              `You joined ${i.org_name}.`,
            )
          }
        >
          Accept
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={() =>
            act(
              async () => ok(await supabase.from("organization_invites").delete().eq("id", i.id)),
              "Invitation declined.",
            )
          }
        >
          Decline
        </Button>
      </div>
    </div>
  ));
}

export function Shell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="print-root lg:grid lg:min-h-dvh lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="no-print sticky top-0 hidden h-dvh bg-sidebar lg:block">
        <Menus onPick={() => {}} />
      </aside>
      <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between bg-sidebar px-4 text-sidebar-primary lg:hidden">
        <Link to="/dashboard" aria-label="Dashboard">
          <Logo light />
        </Link>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              size="icon-lg"
              aria-label="Open menu"
              className="hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            >
              <Menu className="!size-5" />
            </Button>
          </SheetTrigger>
          <SheetContent
            side="left"
            aria-describedby={undefined}
            className="w-72 border-0 bg-sidebar p-0 text-sidebar-foreground"
          >
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <Menus onPick={() => setOpen(false)} />
          </SheetContent>
        </Sheet>
      </header>
      <main className="min-w-0 px-4 py-7 sm:px-8 lg:px-10 lg:py-9 print:p-0">
        <div className="mx-auto max-w-6xl">
          <Invites />
          <Suspense fallback={<Loading />}>{children}</Suspense>
        </div>
      </main>
    </div>
  );
}
