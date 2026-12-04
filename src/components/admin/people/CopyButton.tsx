"use client";

import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/Button";

/** `navigator.clipboard` yalnız HTTPS/localhost-da işləyir — ehtiyat yol da var */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}

export function CopyButton({
  text,
  label = "Kopyala",
  className,
}: {
  text: string;
  label?: string;
  className?: string;
}) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = window.setTimeout(() => setState("idle"), 2000);
    return () => window.clearTimeout(timer);
  }, [state]);

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className={className}
      onClick={async () => setState((await copyText(text)) ? "done" : "failed")}
    >
      {state === "done" ? <Check size={13} strokeWidth={1.6} /> : <Copy size={13} strokeWidth={1.4} />}
      <span aria-live="polite">
        {state === "done" ? "Kopyalandı" : state === "failed" ? "Alınmadı" : label}
      </span>
    </Button>
  );
}
