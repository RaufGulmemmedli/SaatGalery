import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function FormAlert({ tone, children }: { tone: "error" | "success"; children: ReactNode }) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "border px-4 py-3 font-sans text-xs leading-relaxed",
        tone === "error"
          ? "border-red-500/40 bg-red-500/5 text-red-700"
          : "border-emerald-600/40 bg-emerald-50 text-emerald-800",
      )}
    >
      {children}
    </p>
  );
}
