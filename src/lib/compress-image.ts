/** Şəffaflığı ola bilən formatlar */
const ALPHA_TYPES = ["image/png", "image/webp", "image/avif"];
/** Bundan kiçik və ölçüsü uyğun şəffaf şəkil olduğu kimi saxlanılır */
const KEEP_ORIGINAL_BYTES = 1024 * 1024;
/** Server action limitindən (4 MB) bir az aşağı */
const MAX_ALPHA_BYTES = 3.8 * 1024 * 1024;

/**
 * Brauzerdə şəkli kiçildir (JPEG) — telefon fotoları server limitinə sığsın.
 * Yalnız klient komponentlərindən çağırılır. Oxuna bilməyən format olarsa
 * orijinal fayl qaytarılır (server onu yenə yoxlayır).
 *
 * `keepAlpha`: loqo və məhsul şəkilləri üçün — PNG/WebP/AVIF ağ fonlu JPEG-ə
 * çevrilmir, şəffaflıq qalır.
 */
export async function compressImage(
  file: File,
  maxSide = 1600,
  quality = 0.82,
  { keepAlpha = false }: { keepAlpha?: boolean } = {},
): Promise<File> {
  const alpha = keepAlpha && ALPHA_TYPES.includes(file.type);
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    if (alpha && scale === 1 && file.size <= KEEP_ORIGINAL_BYTES) {
      bitmap.close();
      return file;
    }
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    if (!alpha) {
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, alpha ? "image/webp" : "image/jpeg", quality),
    );
    if (!blob) return file;
    // WebP yaza bilməyən brauzer PNG qaytarır — o böyük çıxarsa, ölçü azaldılır
    if (alpha && blob.size > MAX_ALPHA_BYTES && maxSide > 800) {
      return compressImage(file, Math.round(maxSide * 0.7), quality, { keepAlpha });
    }
    const type = alpha ? blob.type : "image/jpeg";
    const ext = type === "image/webp" ? ".webp" : type === "image/png" ? ".png" : ".jpg";
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ext, { type });
  } catch {
    return file;
  }
}
