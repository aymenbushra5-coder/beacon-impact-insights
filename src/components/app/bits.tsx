import { useQueryErrorResetBoundary } from "@tanstack/react-query";
import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { useState, type ReactNode } from "react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button, type ButtonProps } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { errorText, label } from "@/lib/format";
import { PLANS, type PlanId } from "@/lib/plans";
import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  text,
  children,
}: {
  title: ReactNode;
  text?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {text && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{text}</p>}
      </div>
      {children && <div className="flex shrink-0 flex-wrap gap-2">{children}</div>}
    </header>
  );
}

export function Section({
  title,
  text,
  action,
  children,
  className,
}: {
  title: string;
  text?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("min-w-0", className)}>
      <div className="mb-3 flex items-end justify-between gap-3 border-b pb-2">
        <div className="min-w-0">
          <h2 className="font-semibold">{title}</h2>
          {text && <p className="text-xs text-muted-foreground">{text}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {children}
    </section>
  );
}

export function Stats({ items }: { items: { label: string; value: ReactNode; note?: string }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-5 lg:grid-cols-[repeat(auto-fit,minmax(0,1fr))]">
      {items.map((s) => (
        <div key={s.label} className="border-t-2 border-primary pt-3">
          <dt className="text-xs text-muted-foreground">{s.label}</dt>
          <dd className="mt-1 text-2xl font-semibold tracking-tight text-primary">{s.value}</dd>
          {s.note && <dd className="mt-0.5 text-xs text-muted-foreground">{s.note}</dd>}
        </div>
      ))}
    </dl>
  );
}

const TONES: Record<string, string> = {
  active: "text-primary",
  in_progress: "text-primary",
  on_track: "text-success",
  completed: "text-success",
  done: "text-success",
  final: "text-success",
  watch: "text-warning",
  on_hold: "text-warning",
  at_risk: "text-destructive",
  delayed: "text-destructive",
};
export function Status({ value }: { value: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium",
        TONES[value] ?? "text-muted-foreground",
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {label(value)}
    </span>
  );
}

export const DemoTag = () => (
  <span className="whitespace-nowrap rounded-sm border border-warning px-1.5 py-px text-[11px] font-medium text-warning">
    Demo content
  </span>
);
export const SampleTag = () => (
  <span className="whitespace-nowrap rounded-sm border px-1.5 py-px text-[11px] font-medium text-muted-foreground">
    Sample
  </span>
);

export function Meter({
  value,
  label: name,
  className,
}: {
  value: number | null;
  label: string;
  className?: string;
}) {
  const v = Math.max(0, Math.min(100, value ?? 0));
  return (
    <div className={cn("flex min-w-28 items-center gap-2", className)}>
      <div
        role="progressbar"
        aria-label={name}
        aria-valuenow={v}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary"
      >
        <div
          className={cn("h-full", (value ?? 0) > 100 ? "bg-warning" : "bg-primary")}
          style={{ width: `${v}%` }}
        />
      </div>
      <span className="w-10 text-right text-xs tabular-nums">
        {value === null ? "n/a" : `${value}%`}
      </span>
    </div>
  );
}

export function Empty({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children?: ReactNode;
}) {
  return (
    <div className="rounded-md border border-dashed px-5 py-10 text-center">
      <p className="font-medium">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">{text}</p>
      {children && <div className="mt-4 flex flex-wrap justify-center gap-2">{children}</div>}
    </div>
  );
}

export function Locked({ plan, title, text }: { plan: PlanId; title: string; text: string }) {
  return (
    <div className="flex flex-col gap-4 rounded-md bg-secondary p-5 sm:flex-row sm:items-center">
      <Lock className="size-5 shrink-0 text-primary" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="font-medium">{title}</p>
        <p className="text-sm text-muted-foreground">{text}</p>
      </div>
      <Button asChild size="sm">
        <Link to="/plan">See the {PLANS[plan].name} plan</Link>
      </Button>
    </div>
  );
}

export interface Option {
  value: string;
  label: string;
}
export function Pick({
  value,
  onChange,
  items,
  label: name,
  id,
  placeholder,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  items: Option[];
  label?: string;
  id?: string;
  placeholder?: string;
  className?: string;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger id={id} aria-label={name} className={cn("min-w-0", className)}>
        <SelectValue placeholder={placeholder ?? "Choose"} />
      </SelectTrigger>
      <SelectContent className="max-w-[90vw]">
        {items.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function ConfirmButton({
  title,
  text,
  confirm = "Delete",
  tone = "destructive",
  onConfirm,
  children,
  ...button
}: {
  title: string;
  text: string;
  confirm?: string;
  tone?: "destructive" | "default";
  onConfirm: () => Promise<unknown>;
} & Omit<ButtonProps, "title">) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <>
      <Button variant="ghost" size="sm" {...button} onClick={() => setOpen(true)}>
        {children}
      </Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>{text}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <Button
              variant={tone}
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                await onConfirm();
                setBusy(false);
                setOpen(false);
              }}
            >
              {busy ? "Working…" : confirm}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export const Loading = () => (
  <div role="status" className="space-y-4 py-2">
    <span className="sr-only">Loading</span>
    <div className="h-7 w-48 animate-pulse rounded bg-secondary motion-reduce:animate-none" />
    <div className="h-24 animate-pulse rounded bg-muted motion-reduce:animate-none" />
    <div className="h-64 animate-pulse rounded bg-muted motion-reduce:animate-none" />
  </div>
);

export function PageError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  const queries = useQueryErrorResetBoundary();
  return (
    <Empty title="This page could not be loaded" text={errorText(error)}>
      <Button
        onClick={() => {
          queries.reset();
          void router.invalidate();
          reset();
        }}
      >
        Try again
      </Button>
    </Empty>
  );
}

export const Missing = () => (
  <Empty title="Nothing here" text="This item was deleted, or it belongs to another organization.">
    <Button asChild variant="outline">
      <Link to="/dashboard">Back to dashboard</Link>
    </Button>
  </Empty>
);
