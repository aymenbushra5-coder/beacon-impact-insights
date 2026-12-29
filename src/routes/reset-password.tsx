import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Logo } from "@/components/site/site";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { errorText } from "@/lib/format";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [{ title: "Choose a new password | ReportFlow" }, { name: "robots", content: "noindex" }],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [state, setState] = useState<"checking" | "ready" | "expired">("checking");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // The email link signs the person in for this one step, by hash token or by code.
    const url = window.location.hash + window.location.search;
    const fromLink = /type=recovery|[?&]code=/.test(url);
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || (session && fromLink)) setState("ready");
    });
    const timer = setTimeout(
      () => setState((s) => (s === "checking" ? "expired" : s)),
      fromLink ? 6000 : 1500,
    );
    return () => {
      clearTimeout(timer);
      data.subscription.unsubscribe();
    };
  }, []);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const password = String(form.get("password"));
    if (password !== form.get("repeat")) return setError("The two passwords do not match.");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) return setError(errorText(error));
    toast.success("Your new password is saved.");
    void navigate({ to: "/dashboard", replace: true });
  };

  return (
    <main className="flex min-h-dvh flex-col px-5 py-6">
      <Link to="/" aria-label="ReportFlow home" className="w-fit">
        <Logo />
      </Link>
      <div className="mx-auto my-auto w-full max-w-sm py-10">
        <h1 className="text-2xl font-semibold tracking-tight">Choose a new password</h1>
        {state === "checking" && (
          <p role="status" className="mt-2 text-sm text-muted-foreground">
            Checking your link…
          </p>
        )}
        {state === "expired" && (
          <>
            <p className="mt-2 text-sm text-muted-foreground">
              This link has expired or was already used. Request a new one to continue.
            </p>
            <Button asChild className="mt-6">
              <Link to="/auth" search={{ mode: "forgot" }}>
                Request a new link
              </Link>
            </Button>
          </>
        )}
        {state === "ready" && (
          <form onSubmit={submit} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="password">New password</Label>
              <Input
                id="password"
                name="password"
                type="password"
                minLength={8}
                required
                autoComplete="new-password"
              />
              <p className="text-xs text-muted-foreground">At least 8 characters.</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="repeat">Repeat the new password</Label>
              <Input
                id="repeat"
                name="repeat"
                type="password"
                minLength={8}
                required
                autoComplete="new-password"
              />
            </div>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <Button className="h-10 w-full" disabled={busy}>
              {busy ? "Saving…" : "Save password"}
            </Button>
          </form>
        )}
      </div>
    </main>
  );
}
