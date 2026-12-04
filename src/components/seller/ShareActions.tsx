"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";
import { Button, buttonClass } from "@/components/ui/Button";
import { copyText } from "./share";

/** Link sahəsi + kopyala / paylaş / WhatsApp / Telegram düymələri */
export function ShareActions({ url, text, label }: { url: string; text: string; label: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const [canShare, setCanShare] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    setCanShare(typeof navigator.share === "function");
    return () => window.clearTimeout(timer.current);
  }, []);
  useEffect(() => setStatus("idle"), [url]);

  async function copy() {
    const ok = await copyText(url);
    setStatus(ok ? "copied" : "failed");
    window.clearTimeout(timer.current);
    if (ok) timer.current = window.setTimeout(() => setStatus("idle"), 2500);
  }

  async function share() {
    try {
      await navigator.share({ title: "Saat Gallery", text, url });
    } catch {
      // istifadəçi paylaşım pəncərəsini bağladı
    }
  }

  const external = buttonClass("outline", "sm", "w-full");

  return (
    <div className="flex flex-col gap-3">
      <input
        readOnly
        value={url}
        aria-label={label}
        onFocus={(e) => e.currentTarget.select()}
        className="w-full min-w-0 border border-line bg-sand px-3 py-3 font-sans text-base text-ink focus:border-gold focus:outline-none sm:text-sm"
      />

      <div className="grid grid-cols-2 gap-2">
        <Button type="button" onClick={copy} className={canShare ? "w-full" : "col-span-2 w-full"}>
          {status === "copied" ? (
            <Check size={15} strokeWidth={1.6} aria-hidden="true" />
          ) : (
            <Copy size={15} strokeWidth={1.6} aria-hidden="true" />
          )}
          {status === "copied" ? "Kopyalandı" : "Kopyala"}
        </Button>
        {canShare && (
          <Button type="button" variant="outline" onClick={share} className="w-full">
            <Share2 size={15} strokeWidth={1.6} aria-hidden="true" />
            Paylaş
          </Button>
        )}
        <a
          href={`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`}
          target="_blank"
          rel="noopener noreferrer"
          className={external}
        >
          WhatsApp
        </a>
        <a
          href={`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`}
          target="_blank"
          rel="noopener noreferrer"
          className={external}
        >
          Telegram
        </a>
      </div>

      <p aria-live="polite" className="sr-only">
        {status === "copied" ? "Link kopyalandı" : ""}
      </p>
      {status === "failed" && (
        <p role="alert" className="font-sans text-xs text-red-700">
          Kopyalamaq alınmadı. Linkin üzərinə basıb saxlayın və əl ilə kopyalayın.
        </p>
      )}
    </div>
  );
}
