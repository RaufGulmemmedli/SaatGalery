"use client";

import Link from "next/link";
import { useActionState } from "react";
import { resetPassword, type ResetState } from "@/server/actions/password-reset";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { FormAlert } from "@/components/seller/FormAlert";
import { PasswordInput } from "@/components/seller/PasswordInput";

const initialState: ResetState = {};

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState(resetPassword, initialState);

  if (state.done) {
    return (
      <div className="mt-6 flex flex-col gap-5">
        <FormAlert tone="success">
          Şifrəniz yeniləndi. Digər cihazlardakı köhnə sessiyalar bağlandı.
        </FormAlert>
        <Link
          href={state.loginPath ?? "/"}
          className="inline-flex w-full items-center justify-center bg-ink px-6 py-3 font-sans text-xs uppercase tracking-[0.16em] text-ivory"
        >
          Daxil ol
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="mt-6 flex flex-col gap-5">
      <input type="hidden" name="token" value={token} />

      {state.error && <FormAlert tone="error">{state.error}</FormAlert>}

      <Field
        label="Yeni şifrə"
        htmlFor="newPassword"
        required
        hint="Ən azı 8 simvol"
        error={state.fieldErrors?.newPassword}
      >
        <PasswordInput
          id="newPassword"
          name="newPassword"
          autoComplete="new-password"
          minLength={8}
          maxLength={72}
          required
          autoFocus
        />
      </Field>

      <Field
        label="Yeni şifrə (təkrar)"
        htmlFor="confirmPassword"
        required
        error={state.fieldErrors?.confirmPassword}
      >
        <PasswordInput
          id="confirmPassword"
          name="confirmPassword"
          autoComplete="new-password"
          minLength={8}
          maxLength={72}
          required
        />
      </Field>

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Yadda saxlanılır…" : "Şifrəni yenilə"}
      </Button>
    </form>
  );
}
