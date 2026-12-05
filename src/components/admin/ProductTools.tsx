"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";
import { Download, Tag } from "lucide-react";
import { importProductsCsv, setProductDiscount, type AdminFormState } from "@/server/actions/admin";
import { Button } from "@/components/ui/Button";
import { SubmitButton } from "./AdminUI";
import { Field, Input } from "@/components/ui/Field";
import { applyDiscount, DEFAULT_TERM, monthlyPlan } from "@/lib/credit";
import { formatAzn } from "@/lib/money";
import { t } from "@/lib/i18n";
import { parseDiscountInput, qepikToInput } from "@/app/admin/(panel)/products/_lib/price";

const EMPTY: AdminFormState = {};

/* ------------------------------------------------------------- sürətli endirim */

export function QuickDiscount({
  id,
  priceQepik,
  creditPriceQepik,
  cashDiscountQepik,
  creditDiscountQepik,
}: {
  id: string;
  priceQepik: number;
  creditPriceQepik: number;
  cashDiscountQepik: number;
  creditDiscountQepik: number;
}) {
  const [state, formAction, pending] = useActionState(setProductDiscount, EMPTY);
  const [open, setOpen] = useState(false);
  const [cash, setCash] = useState(cashDiscountQepik ? qepikToInput(cashDiscountQepik) : "");
  const [credit, setCredit] = useState(
    creditDiscountQepik ? qepikToInput(creditDiscountQepik) : "",
  );
  const hasDiscount = cashDiscountQepik > 0 || creditDiscountQepik > 0;

  function send(data: FormData) {
    startTransition(() => formAction(data));
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    send(new FormData(e.currentTarget));
  }

  function remove() {
    if (!window.confirm("Bu məhsulun endirimi silinsin?")) return;
    setCash("");
    setCredit("");
    const data = new FormData();
    data.set("id", id);
    data.set("intent", "remove");
    send(data);
  }

  const cashOff = parseDiscountInput(cash);
  const creditOff = parseDiscountInput(credit);
  const cashPreview =
    cashOff !== null && cashOff < priceQepik ? applyDiscount(priceQepik, cashOff) : null;
  const creditPreview =
    creditOff !== null && creditOff < creditPriceQepik
      ? applyDiscount(creditPriceQepik, creditOff)
      : null;

  return (
    // açıq vəziyyətdə sətrin bütün enini tutur
    <div className={open ? "basis-full" : undefined}>
      <Button
        type="button"
        variant="gold"
        size="sm"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <Tag size={12} strokeWidth={1.5} />
        {open ? t.common.close : hasDiscount ? "Endirimi dəyiş" : "Endirim et"}
      </Button>

      {open && (
        <form
          action={formAction}
          onSubmit={submit}
          noValidate
          className="mt-3 border border-line bg-sand p-4"
        >
          <input type="hidden" name="id" value={id} />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field
              label="Nağd endirim (₼)"
              htmlFor={`cash-${id}`}
              error={state.errors?.cashDiscountQepik}
            >
              <Input
                id={`cash-${id}`}
                name="cashDiscount"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0"
                value={cash}
                onChange={(e) => setCash(e.target.value)}
                className="bg-cream py-2"
              />
              <p className="mt-1.5 font-sans text-[0.75rem] tabular-nums text-muted">
                Yekun nağd: {cashPreview === null ? "—" : formatAzn(cashPreview)}
              </p>
            </Field>
            <Field
              label="Kredit endirimi (₼)"
              htmlFor={`credit-${id}`}
              error={state.errors?.creditDiscountQepik}
            >
              <Input
                id={`credit-${id}`}
                name="creditDiscount"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0"
                value={credit}
                onChange={(e) => setCredit(e.target.value)}
                className="bg-cream py-2"
              />
              <p className="mt-1.5 font-sans text-[0.75rem] tabular-nums text-muted">
                Yekun kredit:{" "}
                {creditPreview === null
                  ? "—"
                  : `${formatAzn(creditPreview)} (${DEFAULT_TERM} ay × ${formatAzn(monthlyPlan(creditPreview, DEFAULT_TERM).monthlyQepik)})`}
              </p>
            </Field>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Button type="submit" size="sm" disabled={pending}>
              {pending ? t.common.loading : t.common.save}
            </Button>
            {hasDiscount && (
              <Button type="button" variant="danger" size="sm" disabled={pending} onClick={remove}>
                Endirimi sil
              </Button>
            )}
            {state.message && !pending && (
              <p
                role="status"
                className={`font-sans text-xs ${state.ok ? "text-emerald-700" : "text-red-600"}`}
              >
                {state.message}
              </p>
            )}
          </div>
        </form>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- CSV */

const CSV_COLUMNS =
  "brend;model;qiymet;kredit_qiymet;endirim;kredit_endirim;ehtiyat;cins;kateqoriya;mexanizm;diametr;korpus;qayis;suse;su;siferblat;zemanet_ay;sekil_url";

function downloadTemplate() {
  // BOM: Excel faylı UTF-8 kimi açsın
  const blob = new Blob(["\uFEFF" + CSV_COLUMNS + "\r\n"], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "mehsul-sablonu.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function CsvImport() {
  const [state, formAction] = useActionState(importProductsCsv, EMPTY);

  return (
    <div className="flex flex-col gap-4">
      <div className="border border-line px-4 py-3 font-sans text-xs leading-relaxed text-muted">
        <p>
          Mütləq sütunlar: <b className="text-ink">brend, model, qiymet, kredit_qiymet</b>. Endirim
          məbləğlə (₼) yazılır: <b className="text-ink">endirim</b> (nağd),{" "}
          <b className="text-ink">kredit_endirim</b>.
        </p>
        <p className="mt-1">
          Boş “ehtiyat” — ehtiyat izlənmir. Bir neçə şəkil linki “|” ilə ayrılır. Eyni brend və
          model artıq varsa, sətir buraxılır. Excel-də “CSV UTF-8” kimi saxlayın.
        </p>
        <p className="mt-2 break-all text-[0.6875rem]">{CSV_COLUMNS}</p>
      </div>

      <Button type="button" variant="ghost" size="sm" className="w-fit px-0" onClick={downloadTemplate}>
        <Download size={13} strokeWidth={1.5} />
        Şablonu endir
      </Button>

      <form action={formAction} className="flex flex-col gap-4">
        <Field label={t.admin.products.importFile} htmlFor="csvFile" required>
          <input
            id="csvFile"
            name="file"
            type="file"
            accept=".csv,text/csv"
            required
            className="w-full border border-line bg-transparent px-4 py-2.5 font-sans text-xs text-ink file:mr-4 file:border-0 file:bg-sand file:px-3 file:py-1.5 file:font-sans file:text-[0.6875rem] file:uppercase file:tracking-wider file:text-gold-deep"
          />
        </Field>

        {state.message && (
          <div
            role="status"
            className={`font-sans text-xs ${state.ok ? "text-emerald-700" : "text-red-600"}`}
          >
            <p>{state.message}</p>
            {state.details && state.details.length > 0 && (
              <ul className="mt-2 space-y-1 break-words">
                {state.details.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        <SubmitButton variant="outline" size="sm" className="w-fit">
          {t.admin.products.importRun}
        </SubmitButton>
      </form>
    </div>
  );
}
