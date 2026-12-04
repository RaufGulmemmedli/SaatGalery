"use client";

import { useActionState } from "react";
import { FormAlert } from "@/components/seller/FormAlert";
import { PasswordInput } from "@/components/seller/PasswordInput";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { changeAdminPassword, type AdminPasswordState } from "@/server/actions/admin-account";

const initialState: AdminPasswordState = {};

const FIELDS = [
  { name: "currentPassword", label: "Cari şifrə", autoComplete: "current-password" },
  { name: "newPassword", label: "Yeni şifrə", autoComplete: "new-password" },
  { name: "confirmPassword", label: "Yeni şifrə (təkrar)", autoComplete: "new-password" },
] as const;

export function AdminPasswordForm({ email }: { email: string }) {
  // React formu action bitəndən sonra özü təmizləyir — şifrələr sahədə qalmır
  const [state, formAction, pending] = useActionState(changeAdminPassword, initialState);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {/* şifrə menecerləri hesabı tanısın */}
      <input type="email" autoComplete="username" value={email} readOnly hidden />

      {FIELDS.map((f) => (
        <Field
          key={f.name}
          label={f.label}
          htmlFor={f.name}
          hint={f.name === "newPassword" ? "ən azı 8 simvol" : undefined}
          error={errors[f.name]}
          required
        >
          <PasswordInput
            id={f.name}
            name={f.name}
            autoComplete={f.autoComplete}
            minLength={f.name === "currentPassword" ? undefined : 8}
            maxLength={f.name === "currentPassword" ? undefined : 72}
            invalid={Boolean(errors[f.name])}
            required
          />
        </Field>
      ))}

      {state.error && <FormAlert tone="error">{state.error}</FormAlert>}
      {state.ok && !pending && (
        <FormAlert tone="success">
          Şifrə dəyişdirildi. Digər cihazlarda yenidən daxil olmaq lazımdır.
        </FormAlert>
      )}

      <Button type="submit" disabled={pending} className="w-full sm:w-auto sm:self-start">
        {pending ? "Dəyişdirilir…" : "Şifrəni dəyiş"}
      </Button>
    </form>
  );
}
