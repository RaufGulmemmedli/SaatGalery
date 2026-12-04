"use client";

import { startTransition, type FormEvent } from "react";
import { AlertCircle, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PeopleFormState } from "@/server/actions/admin-people";

/**
 * React 19 `action` ilə göndəriləndən sonra formanı sıfırlayır — validasiya
 * xətasında yazılanlar itməsin deyə göndərişi özümüz edirik.
 */
export function keepValues(dispatch: (form: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => dispatch(data));
  };
}

export function FormMessage({ state }: { state: PeopleFormState }) {
  if (!state.message) return null;
  return (
    <p
      role="status"
      className={cn(
        "flex items-start gap-2.5 border px-4 py-3 font-sans text-xs",
        state.ok
          ? "border-emerald-500/40 bg-emerald-500/5 text-emerald-700"
          : "border-red-500/40 bg-red-500/5 text-red-700",
      )}
    >
      {state.ok ? (
        <Check size={14} strokeWidth={1.6} className="mt-0.5 shrink-0" />
      ) : (
        <AlertCircle size={14} strokeWidth={1.6} className="mt-0.5 shrink-0" />
      )}
      {state.message}
    </p>
  );
}

/** Qarışdırılan simvollar (0/O, 1/l/I) olmadan 10 simvolluq şifrə */
export function randomPassword(length = 10): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint32Array(length));
  return Array.from(bytes, (n) => alphabet[n % alphabet.length]).join("");
}
