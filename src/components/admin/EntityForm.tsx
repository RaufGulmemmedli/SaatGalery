"use client";

import Image from "next/image";
import Link from "next/link";
import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { AlertCircle, Check, Upload } from "lucide-react";
import { Checkbox, Field, FieldError, Input, Label, Select, Textarea } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { discardUploadedImage, uploadProductImage, type AdminFormState } from "@/server/actions/admin";
import { compressImage } from "@/lib/compress-image";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";
import { isSafeImageUrl } from "@/app/admin/(panel)/products/_lib/price";

export type FieldDef = {
  name: string;
  label: string;
  type: "text" | "textarea" | "number" | "checkbox" | "select" | "date" | "email" | "password" | "image";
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
 * Sadə varlıqlar (brend, kateqoriya, kolleksiya, banner, istifadəçi) üçün ümumi
 * forma. Sahələr data ilə təyin olunur, server action icazəni yenidən yoxlayır.
 * Redaktə olunan sətir dəyişəndə səhifə komponentə yeni `key` verməlidir.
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
  const [state, formAction, pending] = useActionState(action, EMPTY);
  const formRef = useRef<HTMLFormElement>(null);
  const [generation, setGeneration] = useState(0);
  /** Hazırda yüklənən şəkillərin sayı — bitməmiş saxlamaq olmaz */
  const [uploading, setUploading] = useState(0);
  const v = values ?? {};

  useEffect(() => {
    if (!state.ok) return;
    if (!hiddenId) {
      // yeni qeyd yaradıldı — forma növbəti qeyd üçün boşalsın
      formRef.current?.reset();
      setGeneration((n) => n + 1);
    } else {
      formRef.current
        ?.querySelectorAll<HTMLInputElement>('input[type="password"]')
        .forEach((input) => (input.value = ""));
    }
  }, [state, hiddenId]);

  // `onSubmit`: xəta olanda yazılanlar silinməsin (React 19 `action` formanı sıfırlayır)
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending || uploading > 0) return;
    const data = new FormData(e.currentTarget);
    startTransition(() => formAction(data));
  }

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={submit}
      noValidate
      autoComplete="off"
      className="flex flex-col gap-5"
    >
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-sans text-[0.75rem] uppercase tracking-[0.2em] text-gold-deep">{title}</h2>
        {resetHref && hiddenId && (
          <Link
            href={resetHref}
            className="py-1 font-sans text-[0.6875rem] uppercase tracking-[0.16em] text-muted hover:text-ink"
          >
            {t.common.cancel}
          </Link>
        )}
      </div>

      {hiddenId && <input type="hidden" name="id" value={hiddenId} />}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {fields.map((f) => {
          const error = state.errors?.[f.name];
          const raw = v[f.name];
          const id = `f-${f.name}`;

          if (f.type === "checkbox") {
            return (
              <div key={f.name} className={cn(f.wide && "sm:col-span-2", "pt-2")}>
                <Checkbox id={id} name={f.name} defaultChecked={Boolean(raw)} label={f.label} />
                <FieldError>{error}</FieldError>
              </div>
            );
          }

          const defaultValue =
            raw === null || raw === undefined || typeof raw === "boolean" ? "" : String(raw);

          if (f.type === "image") {
            return (
              <ImageField
                key={`${f.name}-${generation}`}
                id={id}
                name={f.name}
                label={f.label}
                defaultValue={defaultValue}
                error={error}
                saving={pending}
                onBusyChange={(busy) => setUploading((n) => n + (busy ? 1 : -1))}
              />
            );
          }

          return (
            <Field
              key={f.name}
              label={f.label}
              htmlFor={id}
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
                <Select id={id} name={f.name} defaultValue={defaultValue} invalid={Boolean(error)}>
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
                  type={f.type}
                  step={f.step}
                  autoComplete={f.type === "password" ? "new-password" : "off"}
                  defaultValue={defaultValue}
                  required={f.required}
                  invalid={Boolean(error)}
                />
              )}
              {f.hint && <p className="mt-1.5 font-sans text-[0.75rem] text-muted">{f.hint}</p>}
            </Field>
          );
        })}
      </div>

      {state.message && !pending && (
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

      <Button type="submit" disabled={pending || uploading > 0} className="w-full sm:w-fit">
        {uploading > 0
          ? "Şəkil yüklənir…"
          : pending
            ? t.common.loading
            : (submitLabel ?? t.common.save)}
      </Button>
    </form>
  );
}

/** Fayl yükləmə və ya saytda yüklənmiş şəklin linki; dəyər adi input kimi formaya düşür */
function ImageField({
  id,
  name,
  label,
  defaultValue,
  error,
  saving,
  onBusyChange,
}: {
  id: string;
  name: string;
  label: string;
  defaultValue: string;
  error?: string;
  saving: boolean;
  onBusyChange: (busy: boolean) => void;
}) {
  const [url, setUrl] = useState(defaultValue);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  /** Bu formada yüklənmiş fayllar — çıxarılsa, anbardan da silinə bilər */
  const uploaded = useRef(new Set<string>());

  function discard(old: string) {
    // saxlama gedərkən silinmir; bazada istifadə olunan şəklə server toxunmur
    if (!saving && uploaded.current.has(old)) void discardUploadedImage(old).catch(() => {});
  }

  async function upload(file: File) {
    setProblem(null);
    setBusy(true);
    onBusyChange(true);
    try {
      const small = await compressImage(file, 2000, 0.82, { keepAlpha: true });
      if (small.size > 3.8 * 1024 * 1024) {
        setProblem("Şəkil çox böyükdür (4 MB-dan az olmalıdır).");
        return;
      }
      const data = new FormData();
      data.append("file", small);
      const res = await uploadProductImage(data);
      if (res.ok) {
        discard(url);
        uploaded.current.add(res.url);
        setUrl(res.url);
      } else setProblem(res.message);
    } catch {
      setProblem("Şəkil yüklənmədi. İnternet bağlantısını yoxlayın.");
    } finally {
      setBusy(false);
      onBusyChange(false);
    }
  }

  return (
    <div className="w-full sm:col-span-2">
      <Label htmlFor={id}>{label}</Label>
      {url && isSafeImageUrl(url) && (
        <div className="relative mb-2 h-28 w-full overflow-hidden bg-sand">
          <Image src={url} alt={label} fill unoptimized sizes="320px" className="object-contain" />
        </div>
      )}
      <Input
        id={id}
        name={name}
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        placeholder="Saytda yüklənmiş şəklin linki"
        invalid={Boolean(error)}
      />
      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void upload(file);
        }}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
      />
      <div className="mt-2 flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={busy || saving}
          onClick={() => fileRef.current?.click()}
        >
          <Upload size={13} strokeWidth={1.5} />
          {busy ? t.common.loading : t.admin.products.imageUpload}
        </Button>
        {url && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              discard(url);
              setUrl("");
            }}
          >
            {t.admin.products.removeImage}
          </Button>
        )}
      </div>
      <FieldError>{problem ?? error}</FieldError>
    </div>
  );
}
