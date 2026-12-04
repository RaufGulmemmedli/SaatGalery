"use client";

import { useState, useTransition } from "react";
import { ArrowRight, Check } from "lucide-react";
import { subscribeNewsletter } from "@/server/actions/storefront";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

export function NewsletterForm({ compact = false }: { compact?: boolean }) {
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<"idle" | "ok" | "error">("idle");
  const [message, setMessage] = useState("");

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const form = e.currentTarget;

    startTransition(async () => {
      const res = await subscribeNewsletter(formData);
      if (res.ok) {
        setStatus("ok");
        setMessage(t.sections.newsletterOk);
        form.reset();
      } else {
        setStatus("error");
        setMessage(res.message);
      }
    });
  }

  return (
    <form onSubmit={onSubmit} className="w-full" noValidate>
      <div
        className={cn(
          "flex items-center border-b border-line-strong transition-colors focus-within:border-gold",
          compact ? "gap-2" : "gap-3",
        )}
      >
        <input
          type="email"
          name="email"
          required
          autoComplete="email"
          placeholder={t.sections.newsletterPlaceholder}
          aria-label={t.sections.newsletterPlaceholder}
          className={cn(
            "w-full bg-transparent font-sans text-ink placeholder:text-muted focus:outline-none",
            compact ? "py-2.5 text-xs" : "py-3.5 text-sm sm:text-base",
          )}
        />
        <button
          type="submit"
          disabled={pending}
          aria-label={t.sections.newsletterCta}
          className="shrink-0 p-2 text-gold-deep transition-all duration-500 hover:translate-x-1 disabled:opacity-40"
        >
          {status === "ok" ? (
            <Check size={compact ? 15 : 18} strokeWidth={1.5} />
          ) : (
            <ArrowRight size={compact ? 15 : 18} strokeWidth={1.5} />
          )}
        </button>
      </div>

      {status !== "idle" && message && (
        <p
          role="status"
          className={cn(
            "mt-3 font-sans text-[11px] leading-relaxed",
            status === "ok" ? "text-gold-deep" : "text-red-600",
          )}
        >
          {message}
        </p>
      )}
    </form>
  );
}
