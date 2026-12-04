"use client";

import { useActionState } from "react";
import { sellerLogin, type SellerLoginState } from "@/server/actions/seller";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { PasswordInput } from "./PasswordInput";
import { FormAlert } from "./FormAlert";

const initialState: SellerLoginState = {};

export function SellerLoginForm({ nextPath }: { nextPath?: string }) {
  const [state, formAction, pending] = useActionState(sellerLogin, initialState);

  return (
    <form action={formAction} className="mt-6 flex flex-col gap-5">
      {nextPath && <input type="hidden" name="next" value={nextPath} />}

      {state.error && <FormAlert tone="error">{state.error}</FormAlert>}

      <Field label="E-poçt" htmlFor="email" required>
        <Input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          defaultValue={state.email}
          required
        />
      </Field>

      <Field label="Şifrə" htmlFor="password" required>
        <PasswordInput id="password" name="password" autoComplete="current-password" required />
      </Field>

      <Button type="submit" disabled={pending} className="mt-1 w-full">
        {pending ? "Yoxlanılır…" : "Daxil ol"}
      </Button>
    </form>
  );
}
