import type { ReactNode } from "react";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import { cn } from "@/lib/utils";

const tones = {
  error: { box: "border-red-500/40 bg-red-500/5 text-red-700", Icon: AlertCircle },
  success: { box: "border-emerald-600/35 bg-emerald-50 text-emerald-800", Icon: CheckCircle2 },
  info: { box: "border-gold/50 bg-cream text-charcoal", Icon: Info },
} as const;

export function FormAlert({
  tone = "error",
  children,
}: {
  tone?: keyof typeof tones;
  children: ReactNode;
}) {
  const { box, Icon } = tones[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn("flex items-start gap-3 border px-4 py-3 text-sm leading-relaxed", box)}
    >
      <Icon size={17} strokeWidth={1.4} className="mt-0.5 shrink-0" />
      <div>{children}</div>
    </div>
  );
}
