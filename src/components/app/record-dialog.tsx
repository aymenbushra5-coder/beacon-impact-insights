import { useId, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { Pick, type Option } from "./bits";

export interface FieldDef {
  name: string;
  label: string;
  type?: "text" | "number" | "date" | "textarea" | "select" | "email";
  options?: Option[];
  required?: boolean;
  max?: number;
  min?: number;
  help?: string;
  half?: boolean;
  placeholder?: string;
  show?: (v: Values) => boolean;
}
export type Values = Record<string, string>;

/** Labelled inputs for a list of field definitions. */
export function Fields({
  fields,
  values,
  onChange,
}: {
  fields: FieldDef[];
  values: Values;
  onChange: (v: Values) => void;
}) {
  const base = useId();
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {fields
        .filter((f) => !f.show || f.show(values))
        .map((f) => {
          const id = `${base}-${f.name}`;
          const value = values[f.name] ?? "";
          const set = (v: string) => onChange({ ...values, [f.name]: v });
          const common = {
            id,
            value,
            required: f.required,
            placeholder: f.placeholder,
            "aria-describedby": f.help ? `${id}-help` : undefined,
          };
          return (
            <div key={f.name} className={cn("min-w-0 space-y-1.5", !f.half && "sm:col-span-2")}>
              <Label htmlFor={id}>
                {f.label}
                {!f.required && f.type !== "select" && (
                  <span className="font-normal text-muted-foreground"> (optional)</span>
                )}
              </Label>
              {f.type === "select" ? (
                <Pick id={id} value={value} onChange={set} items={f.options ?? []} />
              ) : f.type === "textarea" ? (
                <Textarea
                  {...common}
                  rows={4}
                  maxLength={f.max ?? 5000}
                  onChange={(e) => set(e.target.value)}
                />
              ) : (
                <Input
                  {...common}
                  type={f.type ?? "text"}
                  step={f.type === "number" ? "any" : undefined}
                  min={f.min}
                  max={f.type === "number" ? f.max : undefined}
                  maxLength={f.type === "number" ? undefined : (f.max ?? 160)}
                  onChange={(e) => set(e.target.value)}
                />
              )}
              {f.help && (
                <p id={`${id}-help`} className="text-xs text-muted-foreground">
                  {f.help}
                </p>
              )}
            </div>
          );
        })}
    </div>
  );
}

export function RecordDialog({
  title,
  text,
  trigger,
  fields,
  initial,
  submit = "Save",
  onSubmit,
}: {
  title: string;
  text?: string;
  trigger: (open: () => void) => ReactNode;
  fields: FieldDef[];
  initial: Values;
  submit?: string;
  /** Return false to keep the form open, for example after a failed save. */
  onSubmit: (v: Values) => Promise<boolean>;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [values, setValues] = useState(initial);
  const send = async (e: FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setBusy(true);
    const trimmed = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v.trim()]));
    if (await onSubmit(trimmed)) setOpen(false);
    setBusy(false);
  };
  return (
    <>
      {trigger(() => {
        setValues(initial);
        setOpen(true);
      })}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription className={text ? undefined : "sr-only"}>
              {text ?? "Fill in the form and save."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={send} className="space-y-5">
            <Fields fields={fields} values={values} onChange={setValues} />
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button disabled={busy}>{busy ? "Saving…" : submit}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
