"use client";

import { useActionState, useEffect } from "react";
import { AlertCircle } from "lucide-react";
import { adminLogin, type LoginState } from "@/server/actions/auth";
import { Field, Input } from "@/components/ui/Field";
import { SubmitButton } from "./AdminUI";
import { t } from "@/lib/i18n";

const initialState: LoginState = {};

export function AdminLoginForm({ nextPath }: { nextPath?: string }) {
  const [state, formAction] = useActionState(adminLogin, initialState);

  // `?expired=1` ünvanda qalsa, middleware giriş sorğusunda da cookie-ni silər.
  useEffect(() => {
    // Next router history-ni öz effektində bağlayır — ondan sonra işləsin.
    const timer = window.setTimeout(() => {
      const url = new URL(window.location.href);
      if (!url.searchParams.has("expired")) return;
      url.searchParams.delete("expired");
      window.history.replaceState(null, "", url.pathname + url.search);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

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
        <Input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoCapitalize="none"
          autoComplete="username"
          defaultValue={state.email ?? ""}
          className="text-base sm:text-sm"
          required
          autoFocus
        />
      </Field>

      <Field label={t.admin.password} htmlFor="password" required>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          className="text-base sm:text-sm"
          required
        />
      </Field>

      <SubmitButton className="mt-2 w-full">{t.admin.signIn}</SubmitButton>
    </form>
  );
}
