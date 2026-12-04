"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { AlertCircle, ShoppingBag } from "lucide-react";
import { useCart, cartSubtotal, deliveryFeeFor } from "@/store/cart";
import { createOrder } from "@/server/actions/storefront";
import { ProductImage, seedFromSlug } from "@/components/product/ProductImage";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Field, Input, Radio, Select, Textarea } from "@/components/ui/Field";
import { EmptyState, Skeleton } from "@/components/ui/Primitives";
import type { FieldErrors } from "@/lib/validators";
import { formatAzn } from "@/lib/money";
import { paymentConfig } from "@/lib/config";
import { t } from "@/lib/i18n";

const PAYMENT_OPTIONS = [
  {
    value: "CASH_ON_DELIVERY" as const,
    label: t.checkout.cod,
    hint: t.checkout.codHint,
    enabled: paymentConfig.cashOnDelivery,
  },
  {
    value: "BANK_TRANSFER" as const,
    label: t.checkout.bankTransfer,
    hint: t.checkout.bankTransferHint,
    enabled: paymentConfig.bankTransfer,
  },
];

export function CheckoutForm() {
  const router = useRouter();
  const lines = useCart((s) => s.lines);
  const clear = useCart((s) => s.clear);

  const [mounted, setMounted] = useState(false);
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const enabledMethods = PAYMENT_OPTIONS.filter((o) => o.enabled);
  const [method, setMethod] = useState(enabledMethods[0]?.value ?? "CASH_ON_DELIVERY");

  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return (
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_380px]">
        <Skeleton className="h-96 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <EmptyState
        title={t.checkout.emptyCart}
        body={t.cart.emptyHint}
        icon={<ShoppingBag size={28} strokeWidth={1} />}
        action={<ButtonLink href="/shop">{t.cart.emptyCta}</ButtonLink>}
      />
    );
  }

  const subtotal = cartSubtotal(lines);
  const delivery = deliveryFeeFor(subtotal);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrors({});
    setFormError(null);

    const fd = new FormData(e.currentTarget);
    const payload = {
      fullName: String(fd.get("fullName") ?? ""),
      phone: String(fd.get("phone") ?? ""),
      email: String(fd.get("email") ?? ""),
      city: String(fd.get("city") ?? ""),
      address: String(fd.get("address") ?? ""),
      notes: String(fd.get("notes") ?? ""),
      paymentMethod: method,
      discountCode: String(fd.get("discountCode") ?? ""),
      items: lines.map((l) => ({ slug: l.slug, quantity: l.quantity })),
    };

    startTransition(async () => {
      const res = await createOrder(payload);
      if (res.ok) {
        clear();
        router.push(`/checkout/ugurlu/${encodeURIComponent(res.data.orderNo)}`);
        return;
      }
      setErrors(res.errors ?? {});
      setFormError(res.message);
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_380px] lg:gap-16">
      <div className="flex flex-col gap-12">
        {formError && (
          <p
            role="alert"
            className="flex items-start gap-3 border border-red-500/40 bg-red-500/5 px-5 py-4 font-sans text-sm text-red-700"
          >
            <AlertCircle size={17} strokeWidth={1.4} className="mt-0.5 shrink-0" />
            {formError}
          </p>
        )}

        {/* əlaqə */}
        <fieldset>
          <legend className="mb-6 font-sans text-[11px] uppercase tracking-[0.22em] text-gold-deep">
            {t.checkout.contactSection}
          </legend>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field label={t.checkout.fullName} htmlFor="fullName" required error={errors.fullName}>
              <Input
                id="fullName"
                name="fullName"
                autoComplete="name"
                required
                invalid={Boolean(errors.fullName)}
              />
            </Field>
            <Field
              label={t.checkout.phone}
              htmlFor="phone"
              required
              hint={t.checkout.phoneHint}
              error={errors.phone}
            >
              <Input
                id="phone"
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                required
                invalid={Boolean(errors.phone)}
              />
            </Field>
            <Field
              label={t.checkout.email}
              htmlFor="email"
              hint={t.common.optional}
              error={errors.email}
              className="sm:col-span-2"
            >
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                invalid={Boolean(errors.email)}
              />
            </Field>
          </div>
        </fieldset>

        {/* çatdırılma */}
        <fieldset>
          <legend className="mb-6 font-sans text-[11px] uppercase tracking-[0.22em] text-gold-deep">
            {t.checkout.deliverySection}
          </legend>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field label={t.checkout.city} htmlFor="city" required error={errors.city}>
              <Select id="city" name="city" required defaultValue="" invalid={Boolean(errors.city)}>
                <option value="" disabled>
                  {t.checkout.cityPlaceholder}
                </option>
                {t.cities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </Field>
            <Field
              label={t.checkout.address}
              htmlFor="address"
              required
              hint={t.checkout.addressHint}
              error={errors.address}
            >
              <Input
                id="address"
                name="address"
                autoComplete="street-address"
                required
                invalid={Boolean(errors.address)}
              />
            </Field>
            <Field
              label={t.checkout.notes}
              htmlFor="notes"
              hint={t.checkout.notesHint}
              error={errors.notes}
              className="sm:col-span-2"
            >
              <Textarea id="notes" name="notes" rows={3} />
            </Field>
          </div>
        </fieldset>

        {/* ödəniş */}
        <fieldset>
          <legend className="mb-6 font-sans text-[11px] uppercase tracking-[0.22em] text-gold-deep">
            {t.checkout.paymentSection}
          </legend>

          <div className="flex flex-col gap-3">
            {enabledMethods.map((opt) => (
              <Radio
                key={opt.value}
                id={`pay-${opt.value}`}
                name="paymentMethod"
                value={opt.value}
                checked={method === opt.value}
                onChange={() => setMethod(opt.value)}
                label={opt.label}
                description={opt.hint}
              />
            ))}

            {!paymentConfig.cardOnline && (
              <p className="flex items-start gap-3 border border-line px-4 py-3.5 font-sans text-xs leading-relaxed text-muted">
                <AlertCircle size={15} strokeWidth={1.4} className="mt-0.5 shrink-0 text-gold-deep" />
                {t.checkout.cardDisabled}
              </p>
            )}
          </div>

          <p className="mt-5 font-sans text-xs leading-relaxed text-muted">
            {t.checkout.paymentNotice}
          </p>
        </fieldset>
      </div>

      {/* xülasə */}
      <aside className="lg:sticky lg:top-28 lg:self-start">
        <div className="border border-line p-7">
          <h2 className="mb-6 font-sans text-[11px] uppercase tracking-[0.22em] text-gold-deep">
            {t.checkout.summarySection}
          </h2>

          <ul className="flex flex-col gap-4">
            {lines.map((line) => (
              <li key={line.slug} className="flex gap-3.5">
                <Link
                  href={`/product/${line.slug}`}
                  className="relative h-16 w-14 shrink-0 overflow-hidden bg-sand"
                >
                  <ProductImage
                    src={line.image}
                    alt={`${line.brandName} ${line.model}`}
                    dialColor={line.dialColor}
                    caseMaterial={line.caseMaterial}
                    seed={seedFromSlug(line.slug)}
                    sizes="56px"
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  <p className="label-muted">{line.brandName}</p>
                  <p className="truncate font-sans text-sm text-ink">{line.model}</p>
                  <p className="font-sans text-xs tabular-nums text-muted">
                    {line.quantity} × {formatAzn(line.priceQepik)}
                  </p>
                </div>
                <span className="shrink-0 font-sans text-sm tabular-nums text-ink">
                  {formatAzn(line.priceQepik * line.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-6 border-t border-line pt-5">
            <Field label="Endirim kodu" htmlFor="discountCode" hint={t.common.optional}>
              <Input id="discountCode" name="discountCode" className="py-2.5 text-sm uppercase" />
            </Field>
          </div>

          <dl className="mt-6 flex flex-col gap-3 border-t border-line pt-5 font-sans text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">{t.cart.subtotal}</dt>
              <dd className="tabular-nums text-ink">{formatAzn(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">{t.cart.delivery}</dt>
              <dd className="tabular-nums text-ink">
                {delivery === 0 ? t.cart.deliveryFree : formatAzn(delivery)}
              </dd>
            </div>
            <div className="mt-2 flex justify-between border-t border-line pt-4 text-base">
              <dt className="uppercase tracking-[0.14em] text-ink">{t.cart.total}</dt>
              <dd className="tabular-nums text-gold-deep">{formatAzn(subtotal + delivery)}</dd>
            </div>
          </dl>

          <p className="mt-4 font-sans text-[10px] leading-relaxed text-muted">
            Yekun məbləğ sifariş təsdiqlənərkən serverdə yenidən hesablanır.
          </p>

          <Button type="submit" disabled={pending} className="mt-6 w-full">
            {pending ? t.checkout.submitting : t.checkout.placeOrder}
          </Button>
        </div>
      </aside>
    </form>
  );
}
