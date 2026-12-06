"use client";

import { useState, useTransition } from "react";
import { requestPasswordReset, type ForgotState } from "@/server/actions/password-reset";
import { Button } from "@/components/ui/Button";
import { Captcha, CAPTCHA_ENABLED, CAPTCHA_WAIT_MESSAGE } from "@/components/ui/Captcha";
import { Field, Input } from "@/components/ui/Field";
import { FormAlert } from "@/components/seller/FormAlert";
import { t } from "@/lib/i18n";

export function ForgotPasswordForm({ role }: { role: "admin" | "seller" }) {
  const [state, setState] = useState<ForgotState>({});
  const [pending, startTransition] = useTransition();
  const [captchaRound, setCaptchaRound] = useState(0);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (CAPTCHA_ENABLED && !fd.get("cf-turnstile-response")) {
      setState({ error: CAPTCHA_WAIT_MESSAGE, email: String(fd.get("email") ?? "") });
      return;
    }
    startTransition(async () => {
      try {
        setState(await requestPasswordReset({}, fd));
      } catch {
        setState({ error: t.errors.generalBody, email: String(fd.get("email") ?? "") });
      }
      setCaptchaRound((n) => n + 1);
    });
  }

  if (state.done) {
    return (
      <div className="mt-6">
        <FormAlert tone="success">
          Bu e-poçt sistemdə varsa, şifrəni bərpa etmək üçün keçid göndərildi. Gələnlər və spam
          qovluğuna baxın. Keçid 30 dəqiqə etibarlıdır.
        </FormAlert>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-5">
      <input type="hidden" name="role" value={role} />

      {state.error && <FormAlert tone="error">{state.error}</FormAlert>}

      <Field label="E-poçt" htmlFor="email" required>
        <Input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          defaultValue={state.email}
          maxLength={254}
          required
          autoFocus
        />
      </Field>

      <Captcha resetSignal={captchaRound} />

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Göndərilir…" : "Keçid göndər"}
      </Button>
    </form>
  );
}
