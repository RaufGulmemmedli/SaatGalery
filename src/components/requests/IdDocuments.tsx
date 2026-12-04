"use client";

import { useState } from "react";
import { Eye, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

const SIDES = [
  { key: "front", label: "Ön üz" },
  { key: "back", label: "Arxa üz" },
] as const;

/**
 * Şəkillər yalnız düyməyə basandan sonra yüklənir ki, jurnalda real baxışlar
 * qalsın. `next/image` istifadə olunmur — sənəd keşlənməməlidir.
 */
export function IdDocuments({ requestId }: { requestId: string }) {
  const [shown, setShown] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      <p className="flex items-start gap-2 font-sans text-xs leading-relaxed text-muted">
        <ShieldCheck size={15} strokeWidth={1.5} className="mt-0.5 shrink-0 text-gold-deep" />
        Məxfi sənəddir. Hər baxış adınız və vaxtla qeydə alınır. Şəkli başqasına göndərməyin.
      </p>

      {shown ? (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {SIDES.map((side) => (
              <DocumentImage
                key={side.key}
                src={`/api/documents/${encodeURIComponent(requestId)}/${side.key}`}
                label={side.label}
              />
            ))}
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => setShown(false)}>
            Gizlət
          </Button>
        </>
      ) : (
        <Button type="button" variant="outline" onClick={() => setShown(true)}>
          <Eye size={15} strokeWidth={1.5} />
          Vəsiqəyə bax
        </Button>
      )}
    </div>
  );
}

function DocumentImage({ src, label }: { src: string; label: string }) {
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const loading = status === "loading";

  return (
    <figure className="min-w-0">
      <figcaption className="label-muted mb-2">{label}</figcaption>
      {status === "failed" ? (
        <p role="alert" className="border border-red-600/40 bg-red-50 p-4 text-sm text-red-700">
          Şəkil açılmadı. Səhifəni yeniləyib yenidən cəhd edin.
        </p>
      ) : (
        <a
          href={src}
          target="_blank"
          rel="noopener noreferrer"
          title="Tam ölçüdə aç"
          className={cn("relative block", loading && "aspect-[1.586] border border-line bg-sand")}
        >
          {loading && (
            <span
              role="status"
              className="absolute inset-0 flex items-center justify-center gap-2 font-sans text-xs text-muted"
            >
              <Loader2 size={16} strokeWidth={1.5} className="animate-spin" />
              Şəkil yüklənir…
            </span>
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={`Şəxsiyyət vəsiqəsi — ${label.toLowerCase()}`}
            onLoad={() => setStatus("ready")}
            onError={() => setStatus("failed")}
            className={
              loading
                ? "absolute inset-0 h-full w-full opacity-0"
                : "max-h-96 w-full border border-line bg-sand object-contain"
            }
          />
        </a>
      )}
    </figure>
  );
}
