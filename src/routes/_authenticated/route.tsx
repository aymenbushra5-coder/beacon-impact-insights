import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { Loading, PageError } from "@/components/app/bits";
import { Shell } from "@/components/app/shell";
import { supabase } from "@/integrations/supabase/client";
import { workspaceQuery } from "@/lib/data";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
  },
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(workspaceQuery());
  },
  pendingComponent: () => (
    <div className="mx-auto max-w-6xl p-8">
      <Loading />
    </div>
  ),
  errorComponent: PageError,
  component: () => (
    <Shell>
      <Outlet />
    </Shell>
  ),
});
