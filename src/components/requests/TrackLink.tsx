"use client";

import { useState } from "react";
import { Check, Copy, MessageCircle } from "lucide-react";
import { copyText } from "@/components/seller/share";
import { buttonClass } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

/** Müştərinin status linki: kopyala və ya birbaşa onun WhatsApp-ına göndər */
export function TrackLink({
  url,
  phone,
  requestNo,
  showUrl = false,
  className,
}: {
  url: string;
  /** +994XXXXXXXXX */
  phone: string;
  requestNo: string;
  showUrl?: boolean;
  className?: string;
}) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  async function copy() {
    const ok = await copyText(url);
    setStatus(ok ? "copied" : "failed");
    if (ok) window.setTimeout(() => setStatus("idle"), 2500);
  }

  const message = `Salam! Saat Gallery sifarişinizin (${requestNo}) vəziyyətinə bu linkdən baxa bilərsiniz: ${url}`;

  return (
    // `relative z-10` — bütöv kart linkdirsə, düymələr onun üstündə qalsın
    <div className={cn("relative z-10 flex flex-col gap-2", className)}>
      {(showUrl || status === "failed") && (
        <input
          readOnly
          value={url}
          aria-label="Müştərinin status linki"
          onFocus={(e) => e.currentTarget.select()}
          className="w-full min-w-0 border border-line bg-sand px-3 py-2.5 font-sans text-xs text-ink focus:border-gold focus:outline-none"
        />
      )}
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-sans text-xs text-muted">Status linki:</span>
        <button type="button" onClick={copy} className={buttonClass("outline", "sm")}>
          {status === "copied" ? (
            <Check size={14} strokeWidth={1.6} aria-hidden="true" />
          ) : (
            <Copy size={14} strokeWidth={1.6} aria-hidden="true" />
          )}
          {status === "copied" ? "Kopyalandı" : "Kopyala"}
        </button>
        <a
          href={`https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClass("outline", "sm")}
        >
          <MessageCircle size={14} strokeWidth={1.6} aria-hidden="true" />
          WhatsApp-a göndər
        </a>
      </div>
      {status === "failed" && (
        <p role="alert" className="font-sans text-xs text-red-700">
          Kopyalamaq alınmadı. Linki əl ilə seçib kopyalayın.
        </p>
      )}
    </div>
  );
}
