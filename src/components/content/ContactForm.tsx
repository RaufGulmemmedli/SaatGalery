"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Check } from "lucide-react";
import { sendContactMessage } from "@/server/actions/storefront";
import { Button } from "@/components/ui/Button";
import { Captcha, CAPTCHA_ENABLED, CAPTCHA_WAIT_MESSAGE } from "@/components/ui/Captcha";
import { Field, Input, Textarea } from "@/components/ui/Field";
import type { FieldErrors } from "@/lib/validators";
import { t } from "@/lib/i18n";

export function ContactForm() {
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<"idle" | "ok" | "error">("idle");
  const [message, setMessage] = useState("");
  const [captchaRound, setCaptchaRound] = useState(0);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrors({});
    setStatus("idle");
    const form = e.currentTarget;
    const fd = new FormData(form);

    // Cavab verə bilmək üçün ən azı bir əlaqə vasitəsi olmalıdır.
    if (!String(fd.get("phone") ?? "").trim() && !String(fd.get("email") ?? "").trim()) {
      setErrors({ phone: "Telefon və ya e-poçt yazın ki, cavab verə bilək." });
      document.getElementById("c-phone")?.focus();
      return;
    }

    if (CAPTCHA_ENABLED && !fd.get("cf-turnstile-response")) {
      setStatus("error");
      setMessage(CAPTCHA_WAIT_MESSAGE);
      return;
    }

    startTransition(async () => {
      try {
        const res = await sendContactMessage(fd);
        setCaptchaRound((n) => n + 1);
        if (res.ok) {
          setStatus("ok");
          setMessage(t.contact.ok);
          form.reset();
          return;
        }
        setStatus("error");
        setMessage(res.errors ? "Xanaları yoxlayın." : res.message);
        setErrors(res.errors ?? {});
      } catch {
        setCaptchaRound((n) => n + 1);
        setStatus("error");
        setMessage(t.contact.error);
      }
    });
  }

  return (
    <form
      onSubmit={onSubmit}
      onInput={() => status === "ok" && setStatus("idle")}
      noValidate
      className="flex flex-col gap-5"
    >
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field label={t.contact.fullName} htmlFor="c-name" required error={errors.fullName}>
          <Input
            id="c-name"
            name="fullName"
            autoComplete="name"
            maxLength={120}
            required
            invalid={Boolean(errors.fullName)}
          />
        </Field>
        <Field label={t.contact.phone} htmlFor="c-phone" error={errors.phone}>
          <Input
            id="c-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            maxLength={40}
            placeholder="050 123 45 67"
            invalid={Boolean(errors.phone)}
          />
        </Field>
        <Field label={t.contact.email} htmlFor="c-email" hint={t.common.optional} error={errors.email}>
          <Input
            id="c-email"
            name="email"
            type="email"
            autoComplete="email"
            invalid={Boolean(errors.email)}
          />
        </Field>
        <Field label={t.contact.subject} htmlFor="c-subject" hint={t.common.optional} error={errors.subject}>
          <Input id="c-subject" name="subject" maxLength={160} invalid={Boolean(errors.subject)} />
        </Field>
      </div>

      <Field label={t.contact.message} htmlFor="c-body" required error={errors.body}>
        <Textarea
          id="c-body"
          name="body"
          rows={5}
          maxLength={3000}
          required
          invalid={Boolean(errors.body)}
        />
      </Field>

      {/* bot tələsi — görünməz qalmalıdır */}
      <input type="text" name="hp_field" tabIndex={-1} autoComplete="off" className="hidden" />

      <p className="text-xs leading-relaxed text-muted">
        Göndərdiyiniz məlumat yalnız müraciətinizə cavab vermək üçün istifadə olunur.{" "}
        <Link href="/privacy" className="text-gold-deep underline underline-offset-2">
          {t.footer.privacy}
        </Link>
      </p>

      <Captcha resetSignal={captchaRound} />

      {status !== "idle" && message && (
        <p
          role="status"
          className={`font-sans text-sm ${status === "ok" ? "text-gold-deep" : "text-red-700"}`}
        >
          {message}
        </p>
      )}

      <Button type="submit" disabled={pending} className="w-full sm:w-fit">
        {status === "ok" && <Check size={15} strokeWidth={1.6} />}
        {pending ? t.contact.sending : t.contact.send}
      </Button>
    </form>
  );
}
