"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, ChevronDown, Loader2, Watch } from "lucide-react";
import { IdPhotoField, prepareIdPhoto } from "@/components/checkout/IdPhotoField";
import { Button } from "@/components/ui/Button";
import { Captcha, CAPTCHA_ENABLED, CAPTCHA_WAIT_MESSAGE } from "@/components/ui/Captcha";
import { Checkbox, Field, FieldError, Input, Radio, Select, Textarea } from "@/components/ui/Field";
import {
  CONTACT_RELATIONS,
  CREDIT_TERMS,
  DEFAULT_TERM,
  RELATION_LABELS,
  isCreditTerm,
  monthlyPlan,
  type CreditTerm,
} from "@/lib/credit";
import { formatAzn } from "@/lib/money";
import { cn, slugify } from "@/lib/utils";
import { creditRequestSchema, fieldErrors, type FieldErrors } from "@/lib/validators";
import { submitSellerForm } from "@/server/actions/seller-form";

export type ApplyProduct = {
  slug: string;
  label: string;
  image: string | null;
  creditPriceQepik: number;
};

type Contact = { name: string; phone: string; relation: string };

type Draft = {
  slug: string;
  term: CreditTerm;
  firstName: string;
  lastName: string;
  phone: string;
  address: string;
  contacts: [Contact, Contact];
  hasActiveDelay: "" | "yes" | "no";
};

type Side = "idFront" | "idBack";

// 16px — iOS Safari kiçik şriftli sahəyə toxunanda səhifəni böyütməsin
const CONTROL = "text-base";

const emptyContact = (): Contact => ({ name: "", phone: "", relation: "" });

const emptyDraft = (slug: string): Draft => ({
  slug,
  term: DEFAULT_TERM,
  firstName: "",
  lastName: "",
  phone: "",
  address: "",
  contacts: [emptyContact(), emptyContact()],
  hasActiveDelay: "",
});

/** Yarımçıq qaralama başqasının (paylaşılan cihaz) qarşısına çıxmasın */
const DRAFT_TTL_MS = 30 * 60 * 1000;

/** Telefonda kamera açılanda səhifə yenilənə bilər — yazılanlar itməsin */
function loadDraft(key: string, preselected: string): Draft {
  const base = emptyDraft(preselected);
  try {
    const stored = JSON.parse(sessionStorage.getItem(key) ?? "null") as
      | (Partial<Draft> & { savedAt?: number })
      | null;
    if (!stored || !Array.isArray(stored.contacts)) return base;
    const { savedAt = 0, ...saved } = stored;
    if (Date.now() - savedAt > DRAFT_TTL_MS) {
      sessionStorage.removeItem(key);
      return base;
    }
    return {
      ...base,
      ...saved,
      slug: preselected || saved.slug || "",
      term: isCreditTerm(Number(saved.term)) ? (Number(saved.term) as CreditTerm) : DEFAULT_TERM,
      contacts: [
        { ...emptyContact(), ...stored.contacts[0] },
        { ...emptyContact(), ...stored.contacts[1] },
      ],
    };
  } catch {
    return base;
  }
}

export function ApplyForm({
  code,
  products,
  preselected,
}: {
  code: string;
  products: ApplyProduct[];
  preselected: string;
}) {
  const router = useRouter();
  const storageKey = `sg-apply-${code}`;

  const [ready, setReady] = useState(false);
  const [draft, setDraft] = useState<Draft>(() => emptyDraft(preselected));
  const [query, setQuery] = useState("");
  const [photos, setPhotos] = useState<Record<Side, File | null>>({ idFront: null, idBack: null });
  const [busy, setBusy] = useState({ idFront: false, idBack: false });
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [captchaRound, setCaptchaRound] = useState(0);

  const submitting = useRef(false);
  const done = useRef(false);
  const pickSeq = useRef({ idFront: 0, idBack: 0 });

  useEffect(() => {
    setDraft(loadDraft(storageKey, preselected));
    setReady(true);
  }, [storageKey, preselected]);

  useEffect(() => {
    if (!ready || done.current) return;
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({ ...draft, savedAt: Date.now() }));
    } catch {
      // gizli rejimdə yaddaş bağlı ola bilər
    }
  }, [ready, draft, storageKey]);

  const matches = useMemo(() => {
    const q = slugify(query);
    return q ? products.filter((p) => slugify(p.label).includes(q)) : products;
  }, [products, query]);

  const selected = products.find((p) => p.slug === draft.slug);

  function dropError(key: string) {
    setErrors((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  function setValue<K extends keyof Draft>(key: K, value: Draft[K], errorKey: string = key) {
    setDraft((d) => ({ ...d, [key]: value }));
    dropError(errorKey);
  }

  function setContact(index: 0 | 1, key: keyof Contact, value: string) {
    setDraft((d) => {
      const contacts: Draft["contacts"] = [{ ...d.contacts[0] }, { ...d.contacts[1] }];
      contacts[index][key] = value;
      return { ...d, contacts };
    });
    dropError(`contacts.${index}.${key}`);
  }

  async function pickPhoto(side: Side, file: File) {
    const seq = ++pickSeq.current[side];
    setBusy((b) => ({ ...b, [side]: true }));
    dropError(side);
    const result = await prepareIdPhoto(file);
    if (seq !== pickSeq.current[side]) return;

    setBusy((b) => ({ ...b, [side]: false }));
    if (typeof result === "string") {
      setErrors((e) => ({ ...e, [side]: result }));
      return;
    }
    setPhotos((p) => ({ ...p, [side]: result }));
  }

  function showErrors(found: FieldErrors) {
    setErrors(found);
    window.setTimeout(() => {
      const el = document.querySelector<HTMLElement>(
        '[data-apply] [aria-invalid="true"], [data-apply] [data-invalid="true"]',
      );
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      el?.focus({ preventScroll: true });
    }, 80);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting.current || busy.idFront || busy.idBack) return;
    // Düymələr bağlanmazdan əvvəl oxunur
    const captcha = new FormData(e.currentTarget as HTMLFormElement).get("cf-turnstile-response");

    const payload = {
      code,
      firstName: draft.firstName,
      lastName: draft.lastName,
      phone: draft.phone,
      address: draft.address,
      contacts: draft.contacts,
      hasActiveDelay: draft.hasActiveDelay,
      consent,
      termMonths: draft.term,
      items: selected ? [{ slug: selected.slug, quantity: 1 }] : [],
      expectedCreditTotalQepik: selected?.creditPriceQepik,
    };
    const parsed = creditRequestSchema.safeParse(payload);
    const found: FieldErrors = parsed.success ? {} : fieldErrors(parsed.error);
    if (!selected) found.items = "Saatı seçin.";
    if (!photos.idFront) found.idFront = "Vəsiqənin ön üzünün şəklini əlavə edin.";
    if (!photos.idBack) found.idBack = "Vəsiqənin arxa üzünün şəklini əlavə edin.";

    setFormError(null);
    if (Object.keys(found).length || !photos.idFront || !photos.idBack) {
      setFormError("Bəzi sahələr doldurulmayıb. İşarələnmiş yerləri yoxlayın.");
      showErrors(found);
      return;
    }
    if (CAPTCHA_ENABLED && !captcha) {
      setFormError(CAPTCHA_WAIT_MESSAGE);
      return;
    }

    submitting.current = true;
    setPending(true);
    setErrors({});

    const body = new FormData();
    body.set("data", JSON.stringify(payload));
    body.set("idFront", photos.idFront);
    body.set("idBack", photos.idBack);
    if (typeof captcha === "string") body.set("cf-turnstile-response", captcha);

    try {
      const result = await submitSellerForm(body);
      if (result.ok) {
        done.current = true;
        try {
          sessionStorage.removeItem(storageKey);
        } catch {
          // əhəmiyyətsiz
        }
        router.replace(`/status/${result.token}?yeni=1`);
        return; // düymə bağlı qalır
      }
      if (result.code === "cart") router.refresh();
      setFormError(result.message);
      showErrors(result.errors ?? {});
    } catch {
      setFormError("Sorğu göndərilmədi. İnternet bağlantısını yoxlayıb yenidən cəhd edin.");
    }
    submitting.current = false;
    setPending(false);
    setCaptchaRound((n) => n + 1);
  }

  const preparing = busy.idFront || busy.idBack;

  return (
    <form data-apply onSubmit={onSubmit} noValidate aria-busy={pending}>
      <fieldset disabled={pending || !ready} className="flex min-w-0 flex-col gap-5">
        <Section number={1} title="Saat və müddət">
          {products.length > 8 && (
            <Field label="Axtarış" htmlFor="apply-search">
              <Input
                id="apply-search"
                type="search"
                className={CONTROL}
                placeholder="Brend və ya model"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </Field>
          )}
          <Field label="Saat" htmlFor="apply-product" required error={errors.items}>
            <div className="relative">
              <Select
                id="apply-product"
                className={CONTROL}
                value={matches.some((p) => p.slug === draft.slug) ? draft.slug : ""}
                onChange={(e) => setValue("slug", e.target.value, "items")}
                invalid={Boolean(errors.items)}
              >
                <option value="">
                  {matches.length ? "Saatı seçin" : "Heç nə tapılmadı"}
                </option>
                {matches.map((p) => (
                  <option key={p.slug} value={p.slug}>
                    {p.label} — {formatAzn(p.creditPriceQepik)}
                  </option>
                ))}
              </Select>
              <Chevron />
            </div>
          </Field>

          {selected && (
            <>
              <div className="flex items-center gap-4 border border-line bg-sand/50 p-3">
                <div className="relative flex h-20 w-16 shrink-0 items-center justify-center overflow-hidden bg-sand text-muted">
                  {selected.image ? (
                    <Image src={selected.image} alt={selected.label} fill sizes="64px" className="object-cover" />
                  ) : (
                    <Watch size={22} strokeWidth={1} aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0 font-sans text-sm">
                  <p className="break-words text-ink">{selected.label}</p>
                  <p className="mt-1 tabular-nums text-muted">
                    Kredit qiyməti: {formatAzn(selected.creditPriceQepik)}
                  </p>
                </div>
              </div>

              <fieldset>
                <legend className="mb-2 font-sans text-sm text-ink">Müddət</legend>
                <div className="grid grid-cols-2 gap-3">
                  {CREDIT_TERMS.map((months) => (
                    <Radio
                      key={months}
                      id={`term-${months}`}
                      name="term"
                      value={months}
                      checked={draft.term === months}
                      onChange={() => setValue("term", months, "termMonths")}
                      label={`${months} ay · ayda ${formatAzn(
                        monthlyPlan(selected.creditPriceQepik, months).monthlyQepik,
                      )}`}
                      className="items-center bg-cream"
                    />
                  ))}
                </div>
              </fieldset>
            </>
          )}
        </Section>

        <Section number={2} title="Şəxsi məlumatlar">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field label="Ad" htmlFor="firstName" required error={errors.firstName}>
              <Input
                id="firstName"
                autoComplete="given-name"
                maxLength={60}
                className={CONTROL}
                value={draft.firstName}
                onChange={(e) => setValue("firstName", e.target.value)}
                invalid={Boolean(errors.firstName)}
              />
            </Field>
            <Field label="Soyad" htmlFor="lastName" required error={errors.lastName}>
              <Input
                id="lastName"
                autoComplete="family-name"
                maxLength={60}
                className={CONTROL}
                value={draft.lastName}
                onChange={(e) => setValue("lastName", e.target.value)}
                invalid={Boolean(errors.lastName)}
              />
            </Field>
          </div>
          <Field label="Telefon nömrəniz" htmlFor="phone" required error={errors.phone}>
            <Input
              id="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="050 123 45 67"
              className={CONTROL}
              value={draft.phone}
              onChange={(e) => setValue("phone", e.target.value)}
              invalid={Boolean(errors.phone)}
            />
          </Field>
          <Field label="Yaşadığınız ünvan" htmlFor="address" required error={errors.address}>
            <Textarea
              id="address"
              rows={2}
              maxLength={400}
              autoComplete="street-address"
              placeholder="Şəhər/rayon, küçə, bina, mənzil"
              className={cn(CONTROL, "min-h-20")}
              value={draft.address}
              onChange={(e) => setValue("address", e.target.value)}
              invalid={Boolean(errors.address)}
            />
          </Field>
        </Section>

        <Section number={3} title="Şəxsiyyət vəsiqəsi">
          <p className="font-sans text-xs leading-relaxed text-muted">
            Hər iki üzü işıqlı yerdə, bütün yazılar oxunacaq şəkildə çəkin. Şəkillər gizli saxlanılır.
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(["idFront", "idBack"] as const).map((side) => (
              <IdPhotoField
                key={side}
                id={side}
                label={side === "idFront" ? "Ön üz" : "Arxa üz"}
                file={photos[side]}
                busy={busy[side]}
                error={errors[side]}
                onPick={(f) => void pickPhoto(side, f)}
              />
            ))}
          </div>
        </Section>

        <Section number={4} title="İki əlavə əlaqə nömrəsi">
          <p className="font-sans text-xs leading-relaxed text-muted">
            Sizinlə əlaqə alınmasa zəng edə biləcəyimiz iki yaxın adam.
          </p>
          {([0, 1] as const).map((i) => {
            const contact = draft.contacts[i];
            const err = (k: keyof Contact) => errors[`contacts.${i}.${k}`];
            return (
              <fieldset key={i} className="border border-line p-4">
                <legend className="px-2 font-sans text-sm text-ink">{i + 1}-ci şəxs</legend>
                <div className="flex flex-col gap-4">
                  <Field label="Adı" htmlFor={`c${i}-name`} required error={err("name")}>
                    <Input
                      id={`c${i}-name`}
                      autoComplete="off"
                      maxLength={120}
                      className={CONTROL}
                      value={contact.name}
                      onChange={(e) => setContact(i, "name", e.target.value)}
                      invalid={Boolean(err("name"))}
                    />
                  </Field>
                  <Field label="Telefon nömrəsi" htmlFor={`c${i}-phone`} required error={err("phone")}>
                    <Input
                      id={`c${i}-phone`}
                      type="tel"
                      inputMode="tel"
                      autoComplete="off"
                      placeholder="050 123 45 67"
                      className={CONTROL}
                      value={contact.phone}
                      onChange={(e) => setContact(i, "phone", e.target.value)}
                      invalid={Boolean(err("phone"))}
                    />
                  </Field>
                  <Field label="Kimdir" htmlFor={`c${i}-relation`} required error={err("relation")}>
                    <div className="relative">
                      <Select
                        id={`c${i}-relation`}
                        className={CONTROL}
                        value={contact.relation}
                        onChange={(e) => setContact(i, "relation", e.target.value)}
                        invalid={Boolean(err("relation"))}
                      >
                        <option value="" disabled>
                          Seçin
                        </option>
                        {CONTACT_RELATIONS.map((r) => (
                          <option key={r} value={r}>
                            {RELATION_LABELS[r]}
                          </option>
                        ))}
                      </Select>
                      <Chevron />
                    </div>
                  </Field>
                </div>
              </fieldset>
            );
          })}
        </Section>

        <Section number={5} title="Təsdiq">
          <fieldset data-invalid={errors.hasActiveDelay ? "true" : undefined} tabIndex={-1}>
            <legend className="mb-3 font-sans text-sm text-ink">
              Aktiv gecikməniz var? <span className="text-gold-deep">*</span>
            </legend>
            <div className="grid grid-cols-2 gap-3">
              {(["no", "yes"] as const).map((value) => (
                <Radio
                  key={value}
                  id={`delay-${value}`}
                  name="hasActiveDelay"
                  value={value}
                  checked={draft.hasActiveDelay === value}
                  onChange={() => setValue("hasActiveDelay", value)}
                  label={value === "yes" ? "Bəli" : "Xeyr"}
                  className="items-center bg-cream"
                />
              ))}
            </div>
            <FieldError>{errors.hasActiveDelay}</FieldError>
          </fieldset>

          <div data-invalid={errors.consent ? "true" : undefined} tabIndex={-1}>
            <Checkbox
              id="consent"
              checked={consent}
              onChange={(e) => {
                setConsent(e.target.checked);
                dropError("consent");
              }}
              className="items-start"
              label="Şəxsi məlumatlarımın, o cümlədən vəsiqə şəkillərinin və göstərdiyim əlaqə nömrələrinin kredit sorğusuna baxılması üçün emal edilməsinə razıyam."
            />
            <Link
              href="/privacy"
              target="_blank"
              className="ml-7 mt-1 inline-block font-sans text-xs text-gold-deep underline"
            >
              Məxfilik siyasəti
            </Link>
            <FieldError>{errors.consent}</FieldError>
          </div>
        </Section>

        <Captcha resetSignal={captchaRound} />

        {formError && (
          <div
            role="alert"
            className="flex items-start gap-3 border border-red-500/40 bg-red-500/5 px-4 py-4 font-sans text-sm leading-relaxed text-red-700"
          >
            <AlertCircle size={18} strokeWidth={1.4} className="mt-0.5 shrink-0" />
            <p>{formError}</p>
          </div>
        )}

        <Button type="submit" size="lg" className="w-full" disabled={pending || preparing}>
          {pending && <Loader2 size={16} className="animate-spin" />}
          {pending ? "Göndərilir…" : "Sorğunu göndər"}
        </Button>
        <p className="text-center font-sans text-xs leading-relaxed text-muted">
          Bu, kredit sorğusudur — indi heç bir ödəniş alınmır.
        </p>
      </fieldset>
    </form>
  );
}

function Section({
  number,
  title,
  children,
}: {
  number: number;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border border-line bg-cream p-4 sm:p-5">
      <h2 className="mb-4 flex items-center gap-3 font-sans text-sm font-medium text-ink">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-gold text-xs text-gold-deep">
          {number}
        </span>
        {title}
      </h2>
      <div className="flex flex-col gap-5">{children}</div>
    </section>
  );
}

function Chevron() {
  return (
    <ChevronDown
      size={18}
      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
      aria-hidden="true"
    />
  );
}
