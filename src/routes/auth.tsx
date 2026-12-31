import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Pick } from "@/components/app/bits";
import { Logo } from "@/components/site/site";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { errorText } from "@/lib/format";
import { ORG_TYPES } from "@/lib/org-types";

type Mode = "signup" | "forgot";
export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { mode?: Mode } =>
    s["mode"] === "signup" || s["mode"] === "forgot" ? { mode: s["mode"] } : {},
  head: () => ({
    meta: [
      { title: "Log in or sign up | ReportFlow" },
      {
        name: "description",
        content: "Log in to ReportFlow or create a free account for your organization.",
      },
      { property: "og:title", content: "Log in or sign up | ReportFlow" },
      {
        property: "og:description",
        content: "Log in to ReportFlow or create a free account for your organization.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Auth,
});

const COPY = {
  login: { title: "Log in", text: "Welcome back.", button: "Log in" },
  signup: {
    title: "Create your account",
    text: "Your organization starts on the Free plan, with three sample projects to explore.",
    button: "Create account",
  },
  forgot: {
    title: "Reset your password",
    text: "Enter your email address and we will send you a link to choose a new password.",
    button: "Send reset link",
  },
};

function Auth() {
  const { mode = "login" } = Route.useSearch();
  const navigate = useNavigate();
  const [orgType, setOrgType] = useState("ngo");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState<{ mode: "signup" | "forgot"; email: string } | null>(null);
  const [notice, setNotice] = useState("");
  const copy = COPY[mode];

  useEffect(() => {
    setError("");
    setSent(null);
  }, [mode]);

  useEffect(() => {
    // Covers people who are already signed in and those returning from Google or an email link.
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) setTimeout(() => void navigate({ to: "/dashboard", replace: true }), 0);
    });
    return () => data.subscription.unsubscribe();
  }, [navigate]);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const get = (k: string) => String(form.get(k) ?? "").trim();
    const email = get("email");
    const password = String(form.get("password") ?? "");
    setBusy(true);
    setError("");
    try {
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setSent({ mode, email });
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth`,
            data: {
              full_name: get("name"),
              organization_name: get("organization"),
              organization_type: orgType,
            },
          },
        });
        if (error) throw error;
        if (!data.session) setSent({ mode, email });
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (err) {
      const code = err && typeof err === "object" && "code" in err ? err.code : "";
      setError(
        code === "invalid_credentials"
          ? "That email and password do not match. Check them, or reset your password."
          : code === "email_not_confirmed"
            ? "Confirm your email address first. Look for the message we sent when you signed up."
            : errorText(err),
      );
    } finally {
      setBusy(false);
    }
  };

  const social = async (provider: "google" | "lovable") => {
    setBusy(true);
    setError("");
    const res = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: `${window.location.origin}/auth`,
    });
    if (res.error) setError(errorText(res.error));
    if (!res.redirected) setBusy(false);
  };

  const resend = async () => {
    if (!sent) return;
    setBusy(true);
    const { error } =
      sent.mode === "signup"
        ? await supabase.auth.resend({
            type: "signup",
            email: sent.email,
            options: { emailRedirectTo: `${window.location.origin}/auth` },
          })
        : await supabase.auth.resetPasswordForEmail(sent.email, {
            redirectTo: `${window.location.origin}/reset-password`,
          });
    setNotice(error ? errorText(error) : "Sent again.");
    setBusy(false);
  };

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <aside className="hidden flex-col justify-between bg-sidebar p-10 text-sidebar-foreground lg:flex">
        <Link to="/" aria-label="ReportFlow home" className="w-fit text-sidebar-primary">
          <Logo light />
        </Link>
        <p className="max-w-md text-3xl font-semibold leading-snug tracking-tight text-sidebar-primary">
          The figures you collect all year, ready when the donor asks.
        </p>
        <p className="text-sm">For NGOs, universities and research teams</p>
      </aside>
      <main className="flex flex-col px-5 py-6 sm:px-10">
        <Link to="/" aria-label="ReportFlow home" className="w-fit lg:invisible">
          <Logo />
        </Link>
        <div className="mx-auto my-auto w-full max-w-sm py-10">
          {sent ? (
            <div role="status">
              <h1 className="text-2xl font-semibold tracking-tight">Check your email</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                {sent.mode === "signup"
                  ? `We sent a confirmation link to ${sent.email}. Open it to finish creating your account.`
                  : `If ${sent.email} has an account, a link to choose a new password is on its way.`}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Button variant="outline" disabled={busy} onClick={resend}>
                  Send it again
                </Button>
                <Button variant="ghost" asChild>
                  <Link to="/auth" onClick={() => setSent(null)}>
                    Back to log in
                  </Link>
                </Button>
              </div>
              {notice && <p className="mt-3 text-sm text-muted-foreground">{notice}</p>}
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-semibold tracking-tight">{copy.title}</h1>
              <p className="mt-2 text-sm text-muted-foreground">{copy.text}</p>
              {mode !== "forgot" && (
                <>
                  <div className="mt-6 grid gap-2.5">
                    <Button
                      type="button"
                      disabled={busy}
                      onClick={() => social("google")}
                      className="h-10 gap-2.5 border border-[#747775] bg-[#fff] px-3 font-['Google_Sans',sans-serif] text-sm font-medium leading-5 text-[#1f1f1f] shadow-none hover:bg-[#f8f8f8]"
                    >
                      <svg viewBox="0 0 24 24" aria-hidden className="!size-[18px]">
                        <path
                          fill="#4285F4"
                          d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                        />
                      </svg>
                      Continue with Google
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busy}
                      onClick={() => social("lovable")}
                      className="h-10 gap-2.5"
                    >
                      <LovableMark className="!size-[18px]" />
                      Continue with Lovable
                    </Button>
                  </div>
                  <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
                    or use your email
                  </div>
                </>
              )}
              <form
                onSubmit={submit}
                className={mode === "forgot" ? "mt-6 space-y-4" : "space-y-4"}
              >
                {mode === "signup" && (
                  <>
                    <div className="space-y-1.5">
                      <Label htmlFor="name">Your name</Label>
                      <Input id="name" name="name" required maxLength={100} autoComplete="name" />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="organization">Organization name</Label>
                      <Input
                        id="organization"
                        name="organization"
                        required
                        maxLength={120}
                        autoComplete="organization"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="org-type">Organization type</Label>
                      <Pick id="org-type" value={orgType} onChange={setOrgType} items={ORG_TYPES} />
                    </div>
                  </>
                )}
                <div className="space-y-1.5">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" name="email" type="email" required autoComplete="email" />
                </div>
                {mode !== "forgot" && (
                  <div className="space-y-1.5">
                    <div className="flex items-baseline justify-between">
                      <Label htmlFor="password">Password</Label>
                      {mode === "login" && (
                        <Link
                          to="/auth"
                          search={{ mode: "forgot" }}
                          className="text-xs text-primary underline underline-offset-4"
                        >
                          Forgot password?
                        </Link>
                      )}
                    </div>
                    <Input
                      id="password"
                      name="password"
                      type="password"
                      required
                      minLength={mode === "signup" ? 8 : undefined}
                      autoComplete={mode === "signup" ? "new-password" : "current-password"}
                    />
                    {mode === "signup" && (
                      <p className="text-xs text-muted-foreground">At least 8 characters.</p>
                    )}
                  </div>
                )}
                {error && (
                  <p role="alert" className="text-sm text-destructive">
                    {error}
                  </p>
                )}
                <Button className="h-10 w-full" disabled={busy}>
                  {busy ? "One moment…" : copy.button}
                </Button>
              </form>
              <p className="mt-6 text-sm text-muted-foreground">
                {mode === "login" ? "New to ReportFlow? " : "Already have an account? "}
                <Link
                  to="/auth"
                  search={mode === "login" ? { mode: "signup" } : {}}
                  className="font-medium text-primary underline underline-offset-4"
                >
                  {mode === "login" ? "Create an account" : "Log in"}
                </Link>
              </p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
