"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { registerCustomer, type AuthState } from "@/server/actions/customer";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { FormAlert } from "./FormAlert";
import { PasswordInput } from "./PasswordInput";
import { useCarriedPhone, useDropExpiredParam } from "./form-hooks";
import { authHref } from "./next-path";

const initialState: AuthState = {};

export function RegisterForm({ next, expired }: { next: string | null; expired: boolean }) {
  const [state, formAction, pending] = useActionState(registerCustomer, initialState);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone, carryPhone] = useCarriedPhone();
  const [password, setPassword] = useState("");
  const [wasExpired] = useState(expired);
  useDropExpiredParam(wasExpired);

  const errors = state.errors ?? {};
  const loginHref = authHref("/login", next);

  return (
    <form action={formAction} noValidate className="flex flex-col gap-5">
      {next && <input type="hidden" name="next" value={next} />}

      {state.error && <FormAlert>{state.error}</FormAlert>}

      <Field label="Ad və soyad" htmlFor="fullName" required error={errors.fullName}>
        <Input
          id="fullName"
          name="fullName"
          autoComplete="name"
          className="text-base"
          maxLength={120}
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          invalid={Boolean(errors.fullName)}
          required
        />
      </Field>

      <Field label="Telefon nömrəsi" htmlFor="phone" required error={errors.phone}>
        <Input
          id="phone"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="050 123 45 67"
          className="text-base"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          invalid={Boolean(errors.phone)}
          required
        />
      </Field>

      {state.phoneTaken && (
        <FormAlert tone="info">
          <p>Bu nömrə ilə artıq hesab var. Şifrənizlə daxil olun.</p>
          <ButtonLink
            href={loginHref}
            onClick={carryPhone}
            variant="gold"
            size="sm"
            className="mt-3"
          >
            Daxil ol
          </ButtonLink>
        </FormAlert>
      )}

      <Field label="Şifrə" htmlFor="password" required error={errors.password}>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          invalid={Boolean(errors.password)}
          required
        />
        <p className="mt-1.5 text-xs text-muted">Ən azı 8 simvol.</p>
      </Field>

      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending ? "Gözləyin…" : "Qeydiyyatdan keç"}
      </Button>

      <p className="text-xs leading-relaxed text-muted">
        Məlumatlarınızın necə qorunduğunu{" "}
        <Link href="/privacy" className="text-gold-deep underline underline-offset-2">
          Məxfilik siyasəti
        </Link>{" "}
        səhifəsində oxuya bilərsiniz.
      </p>

      <p className="border-t border-line pt-5 text-center text-sm text-muted">
        Hesabınız var?{" "}
        <Link
          href={loginHref}
          onClick={carryPhone}
          className="text-gold-deep underline underline-offset-2"
        >
          Daxil olun
        </Link>
      </p>
    </form>
  );
}
