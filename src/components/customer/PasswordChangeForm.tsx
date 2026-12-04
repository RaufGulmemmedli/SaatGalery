"use client";

import { useActionState, useEffect, useState } from "react";
import { changeCustomerPassword, type PasswordState } from "@/server/actions/customer";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { FormAlert } from "./FormAlert";
import { ForgotPasswordHint } from "./ForgotPasswordHint";
import { PasswordInput } from "./PasswordInput";

const initialState: PasswordState = {};
const empty = { currentPassword: "", newPassword: "", confirmPassword: "" };

const FIELDS = [
  { name: "currentPassword", label: "Cari şifrə", autoComplete: "current-password" },
  { name: "newPassword", label: "Yeni şifrə", autoComplete: "new-password" },
  { name: "confirmPassword", label: "Yeni şifrə (təkrar)", autoComplete: "new-password" },
] as const;

export function PasswordChangeForm() {
  const [state, formAction, pending] = useActionState(changeCustomerPassword, initialState);
  const [values, setValues] = useState(empty);

  useEffect(() => {
    if (state.ok) setValues(empty);
  }, [state]);

  const errors = state.errors ?? {};

  return (
    <form action={formAction} noValidate className="flex flex-col gap-5">
      {state.ok && <FormAlert tone="success">Şifrəniz dəyişdirildi.</FormAlert>}
      {state.error && <FormAlert>{state.error}</FormAlert>}

      {FIELDS.map((f) => (
        <Field key={f.name} label={f.label} htmlFor={f.name} required error={errors[f.name]}>
          <PasswordInput
            id={f.name}
            name={f.name}
            autoComplete={f.autoComplete}
            value={values[f.name]}
            onChange={(e) => {
              const { value } = e.target;
              setValues((v) => ({ ...v, [f.name]: value }));
            }}
            invalid={Boolean(errors[f.name])}
            required
          />
          {f.name === "newPassword" && (
            <p className="mt-1.5 text-xs text-muted">Ən azı 8 simvol.</p>
          )}
        </Field>
      ))}

      <Button type="submit" disabled={pending} className="w-full sm:w-auto sm:self-start">
        {pending ? "Gözləyin…" : "Şifrəni dəyiş"}
      </Button>

      <ForgotPasswordHint />
    </form>
  );
}
