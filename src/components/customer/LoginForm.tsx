"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { loginCustomer, type AuthState } from "@/server/actions/customer";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { FormAlert } from "./FormAlert";
import { ForgotPasswordHint } from "./ForgotPasswordHint";
import { PasswordInput } from "./PasswordInput";
import { useCarriedPhone, useDropExpiredParam } from "./form-hooks";
import { authHref } from "./next-path";

const initialState: AuthState = {};

export function LoginForm({ next, expired }: { next: string | null; expired: boolean }) {
  const [state, formAction, pending] = useActionState(loginCustomer, initialState);
  const [phone, setPhone, carryPhone] = useCarriedPhone();
  const [password, setPassword] = useState("");
  // İlk render dəyəri saxlanılır: ünvan təmizlənəndən sonra da mesaj qalsın.
  const [wasExpired] = useState(expired);
  useDropExpiredParam(wasExpired);

  const errors = state.errors ?? {};

  return (
    <form action={formAction} noValidate className="flex flex-col gap-5">
      {next && <input type="hidden" name="next" value={next} />}

      {wasExpired && !state.error && (
        <FormAlert tone="info">Sessiyanız başa çatıb. Yenidən daxil olun.</FormAlert>
      )}
      {state.error && <FormAlert>{state.error}</FormAlert>}

      <Field label="Telefon nömrəsi" htmlFor="phone" required error={errors.phone}>
        <Input
          id="phone"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="username"
          placeholder="050 123 45 67"
          className="text-base"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          invalid={Boolean(errors.phone)}
          required
        />
      </Field>

      <Field label="Şifrə" htmlFor="password" required error={errors.password}>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          invalid={Boolean(errors.password)}
          required
        />
      </Field>

      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending ? "Gözləyin…" : "Daxil ol"}
      </Button>

      <ForgotPasswordHint />

      <p className="border-t border-line pt-5 text-center text-sm text-muted">
        Hesabınız yoxdur?{" "}
        <Link
          href={authHref("/register", next)}
          onClick={carryPhone}
          className="text-gold-deep underline underline-offset-2"
        >
          Qeydiyyatdan keçin
        </Link>
      </p>
    </form>
  );
}
