"use client";

import { useState, useTransition } from "react";
import { Check } from "lucide-react";
import { sendContactMessage } from "@/server/actions/storefront";
import { Button } from "@/components/ui/Button";
import { Field, Input, Textarea } from "@/components/ui/Field";
import type { FieldErrors } from "@/lib/validators";
import { t } from "@/lib/i18n";

export function ContactForm() {
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<"idle" | "ok" | "error">("idle");
  const [message, setMessage] = useState("");

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrors({});
    const form = e.currentTarget;
    const fd = new FormData(form);

    startTransition(async () => {
      const res = await sendContactMessage(fd);
      if (res.ok) {
        setStatus("ok");
        setMessage(t.contact.ok);
        form.reset();
      } else {
        setStatus("error");
        setMessage(res.message);
        setErrors(res.errors ?? {});
      }
    });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field label={t.contact.fullName} htmlFor="c-name" required error={errors.fullName}>
          <Input id="c-name" name="fullName" autoComplete="name" required invalid={Boolean(errors.fullName)} />
        </Field>
        <Field label={t.contact.phone} htmlFor="c-phone" hint={t.common.optional} error={errors.phone}>
          <Input id="c-phone" name="phone" type="tel" autoComplete="tel" />
        </Field>
        <Field label={t.contact.email} htmlFor="c-email" hint={t.common.optional} error={errors.email}>
          <Input id="c-email" name="email" type="email" autoComplete="email" invalid={Boolean(errors.email)} />
        </Field>
        <Field label={t.contact.subject} htmlFor="c-subject" hint={t.common.optional} error={errors.subject}>
          <Input id="c-subject" name="subject" />
        </Field>
      </div>

      <Field label={t.contact.message} htmlFor="c-body" required error={errors.body}>
        <Textarea id="c-body" name="body" rows={5} required invalid={Boolean(errors.body)} />
      </Field>

      {status !== "idle" && message && (
        <p
          role="status"
          className={`font-sans text-sm ${status === "ok" ? "text-gold-deep" : "text-red-600"}`}
        >
          {message}
        </p>
      )}

      <Button type="submit" disabled={pending} className="w-fit">
        {status === "ok" && <Check size={15} strokeWidth={1.6} />}
        {pending ? t.contact.sending : t.contact.send}
      </Button>
    </form>
  );
}
