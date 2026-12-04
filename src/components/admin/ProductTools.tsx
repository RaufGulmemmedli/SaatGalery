"use client";

import { useActionState, useState, useTransition } from "react";
import { deleteDemoData, importProductsCsv, type AdminFormState } from "@/server/actions/admin";
import { Button } from "@/components/ui/Button";
import { SubmitButton } from "./AdminUI";
import { Field } from "@/components/ui/Field";
import { t } from "@/lib/i18n";

const EMPTY: AdminFormState = {};

export function CsvImport() {
  const [state, formAction] = useActionState(importProductsCsv, EMPTY);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <Field label={t.admin.products.importFile} htmlFor="csvFile" required>
        <input
          id="csvFile"
          name="file"
          type="file"
          accept=".csv,text/csv"
          required
          className="w-full border border-line bg-transparent px-4 py-2.5 font-sans text-xs text-ink file:mr-4 file:border-0 file:bg-sand file:px-3 file:py-1.5 file:font-sans file:text-[10px] file:uppercase file:tracking-wider file:text-gold-deep"
        />
      </Field>

      {state.message && (
        <p
          role="status"
          className={`font-sans text-xs ${state.ok ? "text-emerald-700" : "text-red-600"}`}
        >
          {state.message}
        </p>
      )}

      <SubmitButton variant="outline" size="sm" className="w-fit">
        {t.admin.products.importRun}
      </SubmitButton>
    </form>
  );
}

export function DeleteDemoButton() {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-3">
      <Button
        type="button"
        variant="danger"
        size="sm"
        disabled={pending}
        className="w-fit"
        onClick={() => {
          if (!window.confirm(t.admin.products.deleteDemoConfirm)) return;
          start(async () => {
            const res = await deleteDemoData();
            setMessage(res.message ?? null);
          });
        }}
      >
        {pending ? t.common.loading : t.admin.products.deleteDemo}
      </Button>
      {message && <p className="font-sans text-xs text-muted">{message}</p>}
    </div>
  );
}
