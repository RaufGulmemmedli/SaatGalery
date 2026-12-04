"use client";

import { useActionState } from "react";
import { AlertCircle, Check } from "lucide-react";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/Field";
import { SubmitButton } from "./AdminUI";
import type { AdminFormState } from "@/server/actions/admin";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

export type FieldDef = {
  name: string;
  label: string;
  type: "text" | "textarea" | "number" | "checkbox" | "select" | "date" | "url" | "password";
  options?: { value: string; label: string }[];
  hint?: string;
  required?: boolean;
  wide?: boolean;
  rows?: number;
  step?: string;
};

type Values = Record<string, string | number | boolean | null | undefined>;

const EMPTY: AdminFormState = {};

/**
 * Sadə varlıqlar (brend, kateqoriya, kolleksiya, endirim, banner, istifadəçi)
 * üçün ümumi forma. Sahələr data ilə təyin olunur, server action icazəni
 * yenidən yoxlayır.
 */
export function EntityForm({
  action,
  fields,
  values,
  title,
  submitLabel,
  hiddenId,
  resetHref,
}: {
  action: (prev: AdminFormState, form: FormData) => Promise<AdminFormState>;
  fields: FieldDef[];
  values?: Values;
  title: string;
  submitLabel?: string;
  hiddenId?: string;
  resetHref?: string;
}) {
  const [state, formAction] = useActionState(action, EMPTY);
  const v = values ?? {};

  return (
    <form action={formAction} key={hiddenId ?? "new"} className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-sans text-[11px] uppercase tracking-[0.2em] text-gold-deep">{title}</h2>
        {resetHref && hiddenId && (
          <a
            href={resetHref}
            className="font-sans text-[10px] uppercase tracking-[0.16em] text-muted hover:text-ink"
          >
            {t.common.cancel}
          </a>
        )}
      </div>

      {hiddenId && <input type="hidden" name="id" value={hiddenId} />}

      {state.message && (
        <p
          role="status"
          className={cn(
            "flex items-start gap-2.5 border px-4 py-3 font-sans text-xs",
            state.ok
              ? "border-emerald-500/40 bg-emerald-500/5 text-emerald-700"
              : "border-red-500/40 bg-red-500/5 text-red-700",
          )}
        >
          {state.ok ? (
            <Check size={14} strokeWidth={1.6} className="mt-0.5 shrink-0" />
          ) : (
            <AlertCircle size={14} strokeWidth={1.6} className="mt-0.5 shrink-0" />
          )}
          {state.message}
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {fields.map((f) => {
          const error = state.errors?.[f.name];
          const raw = v[f.name];
          const id = `f-${f.name}`;

          if (f.type === "checkbox") {
            return (
              <div key={f.name} className={cn(f.wide && "sm:col-span-2", "flex items-center pt-2")}>
                <Checkbox id={id} name={f.name} defaultChecked={Boolean(raw)} label={f.label} />
              </div>
            );
          }

          const defaultValue =
            raw === null || raw === undefined ? "" : typeof raw === "boolean" ? "" : String(raw);

          return (
            <Field
              key={f.name}
              label={f.label}
              htmlFor={id}
              hint={f.hint}
              required={f.required}
              error={error}
              className={cn(f.wide && "sm:col-span-2")}
            >
              {f.type === "textarea" ? (
                <Textarea
                  id={id}
                  name={f.name}
                  rows={f.rows ?? 4}
                  defaultValue={defaultValue}
                  invalid={Boolean(error)}
                />
              ) : f.type === "select" ? (
                <Select
                  id={id}
                  name={f.name}
                  defaultValue={defaultValue}
                  invalid={Boolean(error)}
                >
                  {f.options?.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </Select>
              ) : (
                <Input
                  id={id}
                  name={f.name}
                  type={
                    f.type === "number"
                      ? "number"
                      : f.type === "date"
                        ? "date"
                        : f.type === "url"
                          ? "url"
                          : f.type === "password"
                            ? "password"
                            : "text"
                  }
                  step={f.step}
                  defaultValue={defaultValue}
                  required={f.required}
                  invalid={Boolean(error)}
                />
              )}
            </Field>
          );
        })}
      </div>

      <SubmitButton className="w-fit">{submitLabel ?? t.common.save}</SubmitButton>
    </form>
  );
}
