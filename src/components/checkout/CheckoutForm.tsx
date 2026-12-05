"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { PaymentType } from "@prisma/client";
import { AlertCircle, Check, ChevronDown, Loader2, ShoppingBag } from "lucide-react";
import { cartCreditTotal, cartSubtotal, useCart, type CartLine } from "@/store/cart";
import { submitCreditRequest } from "@/server/actions/credit-request";
import { syncCart } from "@/components/cart/sync-cart";
import {
  CartTotals,
  PaymentToggle,
  TermPicker,
  useCartPayment,
  useCartTerm,
} from "@/components/cart/CreditSummary";
import { ProductImage, seedFromSlug } from "@/components/product/ProductImage";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Checkbox, Field, FieldError, Input, Radio, Select, Textarea } from "@/components/ui/Field";
import { EmptyState, Skeleton } from "@/components/ui/Primitives";
import { IdPhotoField, prepareIdPhoto } from "@/components/checkout/IdPhotoField";
import {
  forgetCheckout,
  initialDraft,
  loadDraft,
  photosWereLost,
  recallPhotos,
  rememberPhoto,
  saveDraft,
  stepOfError,
  validateStep,
  type CheckoutCustomer,
  type ContactDraft,
  type Draft,
  type PhotoSide,
  type Photos,
  type Step,
} from "@/components/checkout/draft";
import { CONTACT_RELATIONS, DEFAULT_TERM, RELATION_LABELS, isCreditTerm } from "@/lib/credit";
import type { FieldErrors } from "@/lib/validators";
import { formatAzn } from "@/lib/money";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

const STEPS: { step: Step; title: string }[] = [
  { step: 1, title: "Şəxsi məlumat" },
  { step: 2, title: "Əlavə nömrələr" },
  { step: 3, title: "Təsdiq" },
];

const MAX_MODELS = 20;
const LOGIN_URL = "/login?expired=1&next=%2Fcheckout";
// 16px — iOS Safari kiçik şriftli sahəyə toxunanda səhifəni böyütməsin
const CONTROL = "text-base";

type FormError = { message: string; login?: boolean; account?: boolean; cart?: boolean };

/** Ekranda göstərilən səbətlə yaddaşdakını müqayisə etmək üçün */
function cartSignature(lines: CartLine[], term: number, payment: PaymentType): string {
  return JSON.stringify([
    payment,
    term,
    lines.map((l) => [l.slug, l.quantity, l.priceQepik, l.creditPriceQepik]),
  ]);
}

export function CheckoutForm({ customer }: { customer: CheckoutCustomer }) {
  const router = useRouter();
  const lines = useCart((s) => s.lines);
  const removeSubmitted = useCart((s) => s.removeSubmitted);
  const term = useCartTerm();
  const payment = useCartPayment();
  const cash = payment === "CASH";

  const [ready, setReady] = useState(false);
  const [step, setStep] = useState<Step>(1);
  const [draft, setDraft] = useState<Draft>(() => initialDraft(customer));
  const [photos, setPhotos] = useState<Photos>({ idFront: null, idBack: null });
  const [busy, setBusy] = useState({ idFront: false, idBack: false });
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<FormError | null>(null);
  const [pending, setPending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [photosLost, setPhotosLost] = useState(false);

  const submitting = useRef(false);
  const done = useRef(false);
  const unwound = useRef(false);
  const pickSeq = useRef({ idFront: 0, idBack: 0 });
  const topRef = useRef<HTMLDivElement>(null);
  const latest = useRef({ draft, photos, consent, step, payment });
  latest.current = { draft, photos, consent, step, payment };

  useEffect(() => {
    setDraft(loadDraft(customer));
    setPhotos(recallPhotos(customer.id));
    setPhotosLost(photosWereLost(customer.id));
    setReady(true);
    // Forma 1-ci addımdan açılır — əvvəlki addım qeydləri tarixçədən geri açılsın,
    // yoxsa "geri" düyməsi irəli aparır. `unwound` — effekt iki dəfə işləsə təkrarlanmasın.
    const depth = Number(window.history.state?.sgStep ?? 1) - 1;
    if (depth > 0 && !unwound.current) {
      unwound.current = true;
      window.history.go(-depth);
    }
    // Yalnız hesab dəyişəndə: server səhifəni yeniləyəndə yazılanların üstü örtülməsin
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customer.id]);

  useEffect(() => {
    if (ready && !done.current) saveDraft(customer.id, draft);
  }, [ready, draft, customer.id]);

  // Telefonun "geri" düyməsi səhifədən çıxarmır, əvvəlki addıma qaytarır
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      if (done.current) return;
      const wanted = Number((e.state as { sgStep?: number } | null)?.sgStep ?? 1);
      const { draft: d, photos: p, consent: c, step: current, payment: pay } = latest.current;
      // Göndəriş gedərkən addım dəyişmir — tarixçə də yerinə qaytarılır
      if (submitting.current) {
        if (window.location.pathname === "/checkout") {
          for (let s = wanted + 1; s <= current; s++) {
            window.history.pushState({ ...window.history.state, sgStep: s }, "");
          }
        }
        return;
      }
      let target: Step = 1;
      while (
        target < Math.min(pay === "CASH" ? 1 : 3, wanted) &&
        Object.keys(validateStep(target, d, p, c, customer.phone, pay)).length === 0
      ) {
        target = (target + 1) as Step;
      }
      setStep(target);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [customer.phone]);

  // Alış növü dəyişəndə (səbət panelindən də ola bilər) razılıq mətni başqadır
  useEffect(() => {
    setConsent(false);
    setErrors({});
  }, [payment]);

  // Nağd alışın addımı birdir
  useEffect(() => {
    if (cash && step !== 1) goTo(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cash, step]);

  // Göndəriş gedərkən səhifəni bağlamaq və ya yeniləmək istəsə, brauzer soruşsun
  useEffect(() => {
    if (!pending || submitted) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [pending, submitted]);

  /** Addım qeydlərini tarixçədən çıxarıb uğur səhifəsinə keçir */
  function openSuccess(url: string) {
    const depth = Number(window.history.state?.sgStep ?? 1) - 1;
    if (depth <= 0) {
      router.replace(url);
      return;
    }
    const finish = () => {
      window.clearTimeout(timer);
      window.removeEventListener("popstate", finish);
      router.replace(url);
    };
    const timer = window.setTimeout(finish, 1000);
    window.addEventListener("popstate", finish);
    window.history.go(-depth);
  }

  function scrollToTop() {
    window.setTimeout(() => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 30);
  }

  function scrollToError() {
    window.setTimeout(() => {
      const el = document.querySelector<HTMLElement>(
        '[data-checkout] [aria-invalid="true"], [data-checkout] [data-invalid="true"]',
      );
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      el?.focus({ preventScroll: true });
    }, 80);
  }

  function goTo(target: Step) {
    if (target > step) {
      window.history.pushState({ ...window.history.state, sgStep: target }, "");
    } else if (target < step && window.history.state?.sgStep === step) {
      window.history.go(target - step);
    }
    setStep(target);
  }

  function dropError(...keys: string[]) {
    setErrors((prev) => {
      if (!keys.some((k) => k in prev)) return prev;
      const next = { ...prev };
      for (const k of keys) delete next[k];
      return next;
    });
  }

  function setValue<K extends "firstName" | "lastName" | "phone" | "address" | "hasActiveDelay">(
    key: K,
    value: Draft[K],
  ) {
    setDraft((d) => ({ ...d, [key]: value }));
    dropError(key);
  }

  function setContact(index: 0 | 1, key: keyof ContactDraft, value: string) {
    setDraft((d) => {
      const contacts: Draft["contacts"] = [{ ...d.contacts[0] }, { ...d.contacts[1] }];
      contacts[index][key] = value;
      return { ...d, contacts };
    });
    dropError(`contacts.${index}.${key}`);
  }

  async function pickPhoto(side: PhotoSide, file: File) {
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
    rememberPhoto(customer.id, side, result);
    setPhotos((p) => ({ ...p, [side]: result }));
  }

  function next() {
    const found = validateStep(step, draft, photos, consent, customer.phone, payment);
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length) {
      scrollToError();
      return;
    }
    goTo((step + 1) as Step);
    scrollToTop();
  }

  /** Xətaları göstərib birinci xətalı addıma qayıdır */
  function showErrors(found: FieldErrors) {
    setErrors(found);
    const keys = Object.keys(found);
    if (!keys.length) {
      scrollToTop();
      return;
    }
    goTo(cash ? 1 : (Math.min(...keys.map(stepOfError)) as Step));
    scrollToError();
  }

  async function submit() {
    if (submitting.current) return;

    const steps: Step[] = cash ? [1] : [1, 2, 3];
    const found: FieldErrors = Object.assign(
      {},
      ...steps.map((s) => validateStep(s, draft, photos, consent, customer.phone, payment)),
    );
    setFormError(null);
    if (Object.keys(found).length || (!cash && (!photos.idFront || !photos.idBack))) {
      showErrors(found);
      return;
    }
    if (lines.length > MAX_MODELS) {
      setFormError({ message: `Bir sorğuda ən çox ${MAX_MODELS} müxtəlif model ola bilər.`, cart: true });
      scrollToTop();
      return;
    }

    submitting.current = true;

    // Səbət başqa vərəqdə dəyişibsə, istifadəçi görmədiyi siyahını göndərməsin
    await useCart.persist?.rehydrate();
    const cart = useCart.getState();
    const cartTerm = isCreditTerm(cart.termMonths) ? cart.termMonths : DEFAULT_TERM;
    const cartPayment: PaymentType = cart.payment === "CASH" ? "CASH" : "CREDIT";
    if (cartSignature(cart.lines, cartTerm, cartPayment) !== cartSignature(lines, term, payment)) {
      submitting.current = false;
      setFormError({
        message: "Səbət dəyişib. Siyahını yoxlayıb “Göndər” düyməsini yenidən basın.",
        cart: true,
      });
      scrollToTop();
      return;
    }

    setPending(true);
    setErrors({});

    const body = new FormData();
    body.set(
      "data",
      JSON.stringify({
        paymentType: payment,
        firstName: draft.firstName,
        lastName: draft.lastName,
        phone: draft.phone,
        address: draft.address,
        ...(cash
          ? {}
          : { contacts: draft.contacts, hasActiveDelay: draft.hasActiveDelay, termMonths: term }),
        consent,
        items: lines.map((l) => ({ slug: l.slug, quantity: l.quantity })),
        expectedCashTotalQepik: cartSubtotal(lines),
        expectedCreditTotalQepik: cartCreditTotal(lines),
      }),
    );
    if (!cash && photos.idFront && photos.idBack) {
      body.set("idFront", photos.idFront);
      body.set("idBack", photos.idBack);
    }

    try {
      const result = await submitCreditRequest(body);

      if (result.ok) {
        done.current = true;
        setSubmitted(true);
        forgetCheckout(customer.id);
        await useCart.persist?.rehydrate();
        removeSubmitted(lines);
        openSuccess(`/checkout/ugurlu/${encodeURIComponent(result.requestNo)}`);
        return; // düymə bağlı qalır
      }

      if (result.code === "cart") await syncCart();
      setFormError({
        message: result.message,
        login: result.code === "auth",
        account: result.code === "limit",
        cart: result.code === "cart",
      });
      showErrors(result.errors ?? {});
    } catch {
      // Sessiya bitəndə server `auth` kodu qaytarır; bura əsasən bağlantı xətası düşür,
      // ona görə "yenidən daxil ol" linki (cookie-ni silir) göstərilmir.
      setFormError({
        message:
          "Sorğu göndərilmədi. İnternet bağlantısını yoxlayıb yenidən cəhd edin. Əvvəlcə “Sorğularım” bölməsində onun qeydə alınmadığını yoxlaya bilərsiniz.",
        account: true,
      });
      scrollToTop();
    }
    submitting.current = false;
    setPending(false);
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!cash && step < 3) {
      if (!busy.idFront && !busy.idBack) next();
    } else {
      void submit();
    }
  }

  if (submitted || done.current) {
    return (
      <p className="flex items-center justify-center gap-3 py-20 font-sans text-sm text-muted" role="status">
        <Loader2 size={18} className="animate-spin" /> {cash ? "Sifarişiniz" : "Sorğunuz"} qəbul edildi,
        yönləndirilir…
      </p>
    );
  }

  if (!ready) return <Skeleton className="h-96 w-full" />;

  if (lines.length === 0) {
    return (
      <EmptyState
        title={t.cart.empty}
        body={formError?.message ?? "Sifariş vermək üçün əvvəlcə səbətə saat əlavə edin."}
        icon={<ShoppingBag size={28} strokeWidth={1} />}
        action={<ButtonLink href="/shop">{t.cart.emptyCta}</ButtonLink>}
      />
    );
  }

  const preparing = !cash && (busy.idFront || busy.idBack);
  const lastStep = cash || step === 3;

  return (
    <div ref={topRef} data-checkout className="scroll-mt-24">
      {step === 1 && (
        <fieldset disabled={pending} className="mb-6 min-w-0">
          <PaymentToggle />
          <p className="mt-2 font-sans text-xs leading-relaxed text-muted">
            {cash
              ? "Nağd alış üçün ad, soyad, əlaqə nömrəsi və ünvan kifayətdir."
              : "Kredit üçün 3 qısa addım var. Şəxsiyyət vəsiqənizi yanınızda saxlayın."}
          </p>
        </fieldset>
      )}

      <ol className={cn("mb-6 grid grid-cols-3 gap-2", cash && "hidden")} aria-label="Addımlar">
        {STEPS.map((s) => (
          <li
            key={s.step}
            aria-current={s.step === step ? "step" : undefined}
            className={cn("border-t-2 pt-2 font-sans text-xs leading-tight", {
              "border-ink text-ink": s.step === step,
              "border-gold text-gold-deep": s.step < step,
              "border-line text-muted": s.step > step,
            })}
          >
            <span className="flex items-center gap-1">
              {s.step < step ? <Check size={13} aria-hidden="true" /> : <span>{s.step}.</span>}
              {s.title}
            </span>
          </li>
        ))}
      </ol>

      {formError && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-3 border border-red-500/40 bg-red-500/5 px-4 py-4 font-sans text-sm leading-relaxed text-red-700"
        >
          <AlertCircle size={18} strokeWidth={1.4} className="mt-0.5 shrink-0" />
          <div>
            <p>{formError.message}</p>
            <p className="mt-2 flex flex-wrap gap-x-5 gap-y-2 empty:hidden">
              {formError.login && (
                // prefetch={false}: bu ünvana sorğu sessiya cookie-sini silir.
                <Link href={LOGIN_URL} prefetch={false} className="underline">
                  Yenidən daxil ol
                </Link>
              )}
              {formError.account && (
                // Yeni vərəqdə: doldurulmuş forma və seçilmiş şəkillər itməsin
                <Link href="/account" target="_blank" className="underline">
                  Sorğularıma bax
                </Link>
              )}
              {formError.cart && (
                <Link href="/cart" className="underline">
                  Səbətə bax
                </Link>
              )}
            </p>
          </div>
        </div>
      )}

      <form onSubmit={onSubmit} noValidate aria-busy={pending}>
        {/* Göndəriş gedərkən edilən dəyişikliklər sorğuya düşmür — forma bağlanır */}
        <fieldset disabled={pending} className="min-w-0">
          {step === 1 && (
            <div className="flex flex-col gap-5">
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
                <p className="mt-1.5 font-sans text-xs text-muted">Satıcı bu nömrəyə zəng edəcək.</p>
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

              <div className={cash ? "hidden" : undefined}>
                <p className="font-sans text-sm text-ink">Şəxsiyyət vəsiqəsinin şəkilləri</p>
                <p className="mb-3 mt-1 font-sans text-xs leading-relaxed text-muted">
                  Hər iki üzü işıqlı yerdə, bütün yazılar oxunacaq şəkildə çəkin. Şəkillər gizli
                  saxlanılır.
                </p>
                {photosLost && (!photos.idFront || !photos.idBack) && (
                  <p role="status" className="mb-3 font-sans text-xs leading-relaxed text-amber-800">
                    Səhifə yenidən yükləndiyi üçün seçdiyiniz şəkillər qalmayıb. Onları yenidən əlavə
                    edin.
                  </p>
                )}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <IdPhotoField
                    id="idFront"
                    label="Ön üz"
                    file={photos.idFront}
                    busy={busy.idFront}
                    error={errors.idFront}
                    onPick={(f) => void pickPhoto("idFront", f)}
                  />
                  <IdPhotoField
                    id="idBack"
                    label="Arxa üz"
                    file={photos.idBack}
                    busy={busy.idBack}
                    error={errors.idBack}
                    onPick={(f) => void pickPhoto("idBack", f)}
                  />
                </div>
              </div>
            </div>
          )}

          {!cash && step === 2 && (
            <div className="flex flex-col gap-6">
              <p className="font-sans text-sm leading-relaxed text-muted">
                Sizinlə əlaqə alınmasa zəng edə biləcəyimiz iki yaxın adamın məlumatını yazın.
              </p>
              {([0, 1] as const).map((i) => {
                const contact = draft.contacts[i];
                const err = (k: keyof ContactDraft) => errors[`contacts.${i}.${k}`];
                return (
                  <fieldset key={i} className="border border-line bg-cream p-4">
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
                      <Field label="Qohumluq dərəcəsi" htmlFor={`c${i}-relation`} required error={err("relation")}>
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
                          <ChevronDown
                            size={18}
                            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
                            aria-hidden="true"
                          />
                        </div>
                      </Field>
                    </div>
                  </fieldset>
                );
              })}
            </div>
          )}

          {!cash && step === 3 && (
            <div className="flex flex-col gap-6">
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
                      label={value === "yes" ? t.common.yes : t.common.no}
                      className="items-center bg-cream"
                    />
                  ))}
                </div>
                {draft.hasActiveDelay === "yes" && (
                  <p className="mt-2 font-sans text-xs leading-relaxed text-muted">
                    Sorğunuz yenə qəbul olunacaq. Əməkdaşımız bunu zəng zamanı dəqiqləşdirəcək.
                  </p>
                )}
                <FieldError>{errors.hasActiveDelay}</FieldError>
              </fieldset>

              <OrderItems lines={lines} pending={pending}>
                <TermPicker lines={lines} className="mt-4" />
                <CartTotals lines={lines} className="mt-4" />
                <FieldError>{errors.items ?? errors.termMonths}</FieldError>
              </OrderItems>

              <section className="border border-line bg-cream p-4 font-sans text-sm" aria-label="Məlumatlarınız">
                <ReviewHead title="Şəxsi məlumat" onEdit={() => goTo(1)} />
                <p className="break-words text-ink">
                  {draft.firstName} {draft.lastName}
                </p>
                <p className="text-ink">{draft.phone}</p>
                <p className="break-words text-muted">{draft.address}</p>
                <p className="text-muted">Vəsiqənin hər iki üzünün şəkli əlavə edilib.</p>

                <div className="mt-4 border-t border-line pt-4">
                  <ReviewHead title="Əlavə nömrələr" onEdit={() => goTo(2)} />
                  {draft.contacts.map((c, i) => (
                    <p key={i} className="break-words text-ink">
                      {c.name} ({RELATION_LABELS[c.relation as keyof typeof RELATION_LABELS]}) — {c.phone}
                    </p>
                  ))}
                </div>
              </section>

              <Consent
                checked={consent}
                error={errors.consent}
                label="Şəxsi məlumatlarımın, o cümlədən vəsiqə şəkillərinin və göstərdiyim əlaqə nömrələrinin kredit sorğusuna baxılması üçün emal edilməsinə razıyam."
                onChange={(value) => {
                  setConsent(value);
                  dropError("consent");
                }}
              />
            </div>
          )}

          {cash && (
            <div className="mt-6 flex flex-col gap-6">
              <OrderItems lines={lines} cash pending={pending}>
                <CartTotals lines={lines} className="mt-4" />
                <FieldError>{errors.items}</FieldError>
              </OrderItems>
              <Consent
                checked={consent}
                error={errors.consent}
                label="Şəxsi məlumatlarımın sifarişimin rəsmiləşdirilməsi üçün emal edilməsinə razıyam."
                onChange={(value) => {
                  setConsent(value);
                  dropError("consent");
                }}
              />
            </div>
          )}

          <div className="mt-8 flex gap-3">
            {!cash && step > 1 && (
              <Button
                type="button"
                variant="outline"
                size="lg"
                disabled={pending}
                className="px-5"
                onClick={() => {
                  setErrors({});
                  goTo((step - 1) as Step);
                  scrollToTop();
                }}
              >
                {t.common.back}
              </Button>
            )}
            {/* `key` — brauzer "Davam et" klikini yeni "Göndər" düyməsinə ötürməsin */}
            <Button
              key={lastStep ? "send" : "next"}
              type="submit"
              size="lg"
              disabled={pending || preparing}
              className="flex-1 px-4"
            >
              {pending && <Loader2 size={16} className="animate-spin" />}
              {!lastStep ? "Davam et" : pending ? t.checkout.submitting : "Göndər"}
            </Button>
          </div>
          {lastStep && (
            <p className="mt-3 text-center font-sans text-xs leading-relaxed text-muted">
              {cash
                ? "İndi saytda ödəniş alınmır — satıcı zəng edib sifarişi rəsmiləşdirəcək."
                : "Bu, kredit sorğusudur — indi heç bir ödəniş alınmır."}
            </p>
          )}
        </fieldset>
        {pending && (
          <p role="status" className="mt-3 text-center font-sans text-sm leading-relaxed text-ink">
            {cash ? "Sifariş" : "Sorğu və şəkillər"} göndərilir. Səhifəni bağlamayın və yeniləməyin.
          </p>
        )}
      </form>
    </div>
  );
}

/** Seçilmiş saatlar; qiymət alış növünə uyğun göstərilir */
function OrderItems({
  lines,
  cash = false,
  pending,
  children,
}: {
  lines: CartLine[];
  cash?: boolean;
  pending: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className="border border-line bg-cream p-4" aria-label="Seçilmiş saatlar">
      <ul className="flex flex-col gap-4">
        {lines.map((line) => (
          <li key={line.slug} className="flex gap-3">
            <div className="relative h-16 w-14 shrink-0 overflow-hidden bg-sand">
              <ProductImage
                src={line.image}
                alt={`${line.brandName} ${line.model}`}
                dialColor={line.dialColor}
                caseMaterial={line.caseMaterial}
                seed={seedFromSlug(line.slug)}
                sizes="56px"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="label-muted">{line.brandName}</p>
              <p className="truncate font-sans text-sm text-ink">{line.model}</p>
              <p className="font-sans text-xs tabular-nums text-muted">
                {line.quantity} × {formatAzn(cash ? line.priceQepik : line.creditPriceQepik)}{" "}
                {cash ? "(nağd)" : "(kreditlə)"}
              </p>
            </div>
          </li>
        ))}
      </ul>
      {!pending && (
        <Link href="/cart" className="mt-3 inline-block font-sans text-xs text-gold-deep underline">
          Səbəti dəyiş
        </Link>
      )}
      {children}
    </section>
  );
}

function Consent({
  checked,
  error,
  label,
  onChange,
}: {
  checked: boolean;
  error?: string;
  label: string;
  onChange: (value: boolean) => void;
}) {
  return (
    <div data-invalid={error ? "true" : undefined} tabIndex={-1}>
      <Checkbox
        id="consent"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="items-start"
        label={label}
      />
      <Link
        href="/privacy"
        target="_blank"
        className="ml-7 mt-1 inline-block font-sans text-xs text-gold-deep underline"
      >
        Məxfilik siyasəti
      </Link>
      <FieldError>{error}</FieldError>
    </div>
  );
}

function ReviewHead({ title, onEdit }: { title: string; onEdit: () => void }) {
  return (
    <div className="mb-2 flex items-center justify-between gap-3">
      <h2 className="font-sans text-[0.75rem] uppercase tracking-[0.18em] text-gold-deep">{title}</h2>
      <button
        type="button"
        onClick={onEdit}
        className="py-1 text-xs text-gold-deep underline disabled:opacity-40"
      >
        Dəyiş
      </button>
    </div>
  );
}
