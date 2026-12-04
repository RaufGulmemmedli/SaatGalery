"use client";

import { useActionState, useState } from "react";
import { updateSellerProfile, type SellerFormState } from "@/server/actions/seller";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { FormAlert } from "./FormAlert";
import { PasswordInput } from "./PasswordInput";

const initialState: SellerFormState = {};

export function ProfileForm({
  fullName,
  email,
  phone,
}: {
  fullName: string;
  email: string;
  phone: string;
}) {
  const [state, formAction, pending] = useActionState(updateSellerProfile, initialState);
  // Nəzarət olunan sahələr: xəta olanda yazılanlar itməsin
  const [values, setValues] = useState({ fullName, email, phone });
  const set = (key: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));

  const errors = state.fieldErrors ?? {};
  const emailChanged = values.email.trim().toLowerCase() !== email.toLowerCase();

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <Field label="Ad və soyad" htmlFor="fullName" required error={errors.fullName}>
        <Input
          id="fullName"
          name="fullName"
          autoComplete="name"
          value={values.fullName}
          onChange={set("fullName")}
          invalid={Boolean(errors.fullName)}
          required
        />
      </Field>

      <Field label="E-poçt (giriş üçün)" htmlFor="email" required error={errors.email}>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          autoCapitalize="none"
          value={values.email}
          onChange={set("email")}
          invalid={Boolean(errors.email)}
          required
        />
      </Field>

      <Field label="Telefon" htmlFor="phone" error={errors.phone}>
        <Input
          id="phone"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="050 123 45 67"
          value={values.phone}
          onChange={set("phone")}
          invalid={Boolean(errors.phone)}
        />
      </Field>

      {(emailChanged || errors.currentPassword) && (
        <Field
          label="Cari şifrə"
          htmlFor="profile-password"
          required
          error={errors.currentPassword}
        >
          <PasswordInput
            id="profile-password"
            name="currentPassword"
            autoComplete="current-password"
            invalid={Boolean(errors.currentPassword)}
            required={emailChanged}
          />
        </Field>
      )}

      {state.error && <FormAlert tone="error">{state.error}</FormAlert>}
      {state.ok && !pending && <FormAlert tone="success">Məlumatlar yadda saxlanıldı.</FormAlert>}

      <Button type="submit" disabled={pending} className="w-full sm:w-auto sm:self-start">
        {pending ? "Saxlanılır…" : "Yadda saxla"}
      </Button>
    </form>
  );
}
