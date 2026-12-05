"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Cloudflare Turnstile. Nəticə formanın içinə `cf-turnstile-response` adlı gizli
 * sahə kimi yazılır. Açar təyin edilməyibsə heç nə göstərilmir.
 */

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";
const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

export const CAPTCHA_ENABLED = SITE_KEY !== "";
export const CAPTCHA_WAIT_MESSAGE =
  "Robot yoxlaması hələ bitməyib. Bir neçə saniyə gözləyib yenidən göndərin.";

type Turnstile = {
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

let loading: Promise<void> | null = null;

function loadScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  return (loading ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      loading = null;
      script.remove();
      reject(new Error("turnstile"));
    };
    document.head.appendChild(script);
  }));
}

/** `resetSignal` hər dəyişəndə yeni yoxlama alınır (token yalnız bir dəfə işləyir). */
export function Captcha({ resetSignal }: { resetSignal: number }) {
  const box = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!CAPTCHA_ENABLED) return;
    let cancelled = false;
    loadScript()
      .then(() => {
        if (cancelled || !box.current || !window.turnstile || widget.current) return;
        widget.current = window.turnstile.render(box.current, {
          sitekey: SITE_KEY,
          theme: "light",
          size: "flexible",
          "refresh-expired": "auto",
        });
      })
      .catch(() => !cancelled && setFailed(true));

    return () => {
      cancelled = true;
      if (widget.current) window.turnstile?.remove(widget.current);
      widget.current = null;
    };
  }, []);

  useEffect(() => {
    if (resetSignal > 0 && widget.current) window.turnstile?.reset(widget.current);
  }, [resetSignal]);

  if (!CAPTCHA_ENABLED) return null;

  return (
    <div className="min-h-[65px]">
      <div ref={box} />
      {failed && (
        <p role="alert" className="font-sans text-xs text-red-700">
          Robot yoxlaması yüklənmədi. İnternet bağlantısını yoxlayıb səhifəni yeniləyin.
        </p>
      )}
    </div>
  );
}
