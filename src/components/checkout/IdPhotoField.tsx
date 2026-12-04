"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, CheckCircle2, Image as ImageIcon, Loader2 } from "lucide-react";
import { FieldError } from "@/components/ui/Field";
import { buttonClass } from "@/components/ui/Button";
import { compressImage } from "@/lib/compress-image";
import { cn } from "@/lib/utils";

/** İki şəkil birlikdə 4 MB server limitinə sığmalıdır */
const MAX_UPLOAD_BYTES = 1.8 * 1024 * 1024;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "image/avif"];

/** Şəkli göndərməzdən əvvəl kiçildir. Alınmasa istifadəçiyə deyiləcək mətni qaytarır. */
export async function prepareIdPhoto(file: File): Promise<File | string> {
  let out = await compressImage(file);
  if (out.size > MAX_UPLOAD_BYTES) out = await compressImage(file, 1200, 0.7);
  if (!ACCEPTED.includes(out.type)) return "Bu format oxunmadı. JPG və ya PNG şəkil seçin.";
  if (out.size > MAX_UPLOAD_BYTES) return "Şəkil çox böyükdür. Başqa şəkil seçin.";
  return out;
}

export function IdPhotoField({
  id,
  label,
  file,
  busy,
  error,
  onPick,
}: {
  id: string;
  label: string;
  file: File | null;
  busy: boolean;
  error?: string;
  onPick: (file: File) => void;
}) {
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setUrl(null);
      return;
    }
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);

  function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0];
    e.target.value = ""; // eyni faylı yenidən seçmək mümkün olsun
    if (picked) onPick(picked);
  }

  return (
    <div
      role="group"
      aria-labelledby={`${id}-label`}
      data-invalid={error ? "true" : undefined}
      className={cn("border bg-cream p-3", error ? "border-red-500/60" : "border-line")}
    >
      <p id={`${id}-label`} className="mb-3 flex items-center gap-2 font-sans text-sm text-ink">
        {label}
        {file && !busy && <CheckCircle2 size={16} className="text-emerald-700" aria-label="Əlavə edildi" />}
      </p>

      <div className="mb-3 flex aspect-[1.586] w-full items-center justify-center overflow-hidden bg-sand">
        {busy ? (
          <span className="flex items-center gap-2 font-sans text-xs text-muted" role="status">
            <Loader2 size={18} className="animate-spin" /> Hazırlanır…
          </span>
        ) : url ? (
          // Lokal önizləmə (blob:) — next/image tətbiq olunmur
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt={label} className="h-full w-full object-contain" />
        ) : (
          <ImageIcon size={32} strokeWidth={1} className="text-muted" aria-hidden="true" />
        )}
      </div>

      <input
        ref={camera}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={onChange}
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
      />
      <input
        ref={gallery}
        type="file"
        accept="image/*"
        onChange={onChange}
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
      />

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => camera.current?.click()}
          className={buttonClass("primary", "md", "px-2")}
        >
          <Camera size={15} strokeWidth={1.5} /> Foto çək
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => gallery.current?.click()}
          className={buttonClass("outline", "md", "px-2")}
        >
          <ImageIcon size={15} strokeWidth={1.5} /> Fayl seç
        </button>
      </div>

      <FieldError>{error}</FieldError>
    </div>
  );
}
