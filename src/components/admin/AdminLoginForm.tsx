"use client";

import { useActionState } from "react";
import { AlertCircle } from "lucide-react";
import { adminLogin, type LoginState } from "@/server/actions/auth";
import { Field, Input } from "@/components/ui/Field";
import { SubmitButton } from "./AdminUI";
import { t } from "@/lib/i18n";

const initialState: LoginState = {};

export function AdminLoginForm({ nextPath }: { nextPath?: string }) {
  const [state, formAction] = useActionState(adminLogin, initialState);

  return (
    <form action={formAction} className="mt-7 flex flex-col gap-5">
      {nextPath && <input type="hidden" name="next" value={nextPath} />}

      {state.error && (
        <p
          role="alert"
          className="flex items-start gap-2.5 border border-red-500/40 bg-red-500/5 px-4 py-3 font-sans text-xs text-red-700"
        >
          <AlertCircle size={15} strokeWidth={1.4} className="mt-0.5 shrink-0" />
          {state.error}
        </p>
      )}

      <Field label={t.admin.email} htmlFor="email" required>
        <Input id="email" name="email" type="email" autoComplete="username" required autoFocus />
      </Field>

      <Field label={t.admin.password} htmlFor="password" required>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </Field>

      <SubmitButton className="mt-2 w-full">{t.admin.signIn}</SubmitButton>
    </form>
  );
}
