import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

/**
 * Fayl saxlama — YALNIZ server.
 *
 * SUPABASE_SECRET_KEY varsa Supabase Storage istifadə olunur:
 *   - `products`     publik bucket (məhsul şəkilləri)
 *   - `id-documents` GİZLİ bucket (şəxsiyyət vəsiqələri)
 * Yoxdursa (yalnız lokal development) disk: public/uploads və .data/private.
 * Vəsiqə faylları heç vaxt public qovluğa yazılmır və publik URL almır.
 */

const PRODUCT_BUCKET = "products";
const PRIVATE_BUCKET = "id-documents";
const LOCAL_PRIVATE = path.join(process.cwd(), ".data", "private");

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

export type ImageKind = { ext: "jpg" | "png" | "webp" | "avif"; mime: string };

/** Fayl tipini adına/MIME-ə yox, ilk baytlarına görə müəyyən edir. */
export function detectImage(buf: Buffer): ImageKind | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" };
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
    return { ext: "png", mime: "image/png" };
  if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP")
    return { ext: "webp", mime: "image/webp" };
  if (buf.toString("ascii", 4, 12) === "ftypavif") return { ext: "avif", mime: "image/avif" };
  return null;
}

function supabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (url && key) return createClient(url, key, { auth: { persistSession: false } });
  if (process.env.VERCEL) {
    throw new Error("SUPABASE_SECRET_KEY təyin edilməyib — Vercel-də fayl saxlamaq mümkün deyil.");
  }
  return null;
}

const readyBuckets = new Set<string>();

async function upload(bucket: string, isPublic: boolean, key: string, buf: Buffer, mime: string) {
  const client = supabase()!;
  if (!readyBuckets.has(bucket)) {
    const { data } = await client.storage.getBucket(bucket);
    if (!data) {
      const { error } = await client.storage.createBucket(bucket, { public: isPublic });
      if (error && !/already exists/i.test(error.message)) throw error;
      // "Artıq var" cavabından sonra ayarı təsdiqləmədən yazmaq olmaz
      const check = await client.storage.getBucket(bucket);
      if (check.data?.public !== isPublic) {
        throw new Error(`"${bucket}" bucket-inin publiklik ayarı təsdiqlənmədi.`);
      }
    } else if (data.public !== isPublic) {
      // Gizli sənəd bucket-i səhvən publik edilibsə, yazmaqdan imtina edilir.
      throw new Error(`"${bucket}" bucket-inin publiklik ayarı səhvdir.`);
    }
    readyBuckets.add(bucket);
  }
  const { error } = await client.storage.from(bucket).upload(key, buf, { contentType: mime });
  if (error) throw error;
  return client;
}

export async function saveProductImage(buf: Buffer, kind: ImageKind): Promise<string> {
  const name = `${randomUUID()}.${kind.ext}`;
  if (supabase()) {
    const client = await upload(PRODUCT_BUCKET, true, name, buf, kind.mime);
    return client.storage.from(PRODUCT_BUCKET).getPublicUrl(name).data.publicUrl;
  }
  const dir = path.join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), buf);
  return `/uploads/${name}`;
}

const PRODUCT_NAME_RE = /^[0-9a-f-]{36}\.(jpg|png|webp|avif)$/;

/** Artıq olmayan fayl uğurlu silinmə sayılır; qalan xətalar yuxarı ötürülür. */
async function unlinkIfExists(file: string) {
  await unlink(file).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") throw error;
  });
}

/**
 * Yalnız `saveProductImage` ilə yaradılmış faylı silir; kənar linklərə toxunmur.
 * Silinmə alınmasa xəta atır.
 */
export async function deleteProductImage(url: string): Promise<void> {
  const client = supabase();
  const prefix = client
    ? client.storage.from(PRODUCT_BUCKET).getPublicUrl("x").data.publicUrl.slice(0, -1)
    : "/uploads/";
  if (!url.startsWith(prefix)) return;
  const name = url.slice(prefix.length);
  if (!PRODUCT_NAME_RE.test(name)) return;
  if (!client) return unlinkIfExists(path.join(process.cwd(), "public", "uploads", name));
  // supabase-js `remove` xəta atmır, `error` qaytarır
  const { error } = await client.storage.from(PRODUCT_BUCKET).remove([name]);
  if (error) throw error;
}

const PRIVATE_KEY_RE = /^[a-z0-9]+\/[0-9a-f-]{36}\.(jpg|png|webp|avif)$/;

/** Qaytarılan dəyər publik URL deyil — yalnız `readPrivateDocument` ilə oxunur. */
export async function savePrivateDocument(
  ownerId: string,
  buf: Buffer,
  kind: ImageKind,
): Promise<string> {
  const key = `${ownerId.toLowerCase()}/${randomUUID()}.${kind.ext}`;
  if (supabase()) {
    await upload(PRIVATE_BUCKET, false, key, buf, kind.mime);
  } else {
    const file = path.join(LOCAL_PRIVATE, key);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, buf);
  }
  return key;
}

export async function readPrivateDocument(
  key: string,
): Promise<{ bytes: Buffer; mime: string } | null> {
  if (!PRIVATE_KEY_RE.test(key)) return null;
  const ext = key.slice(key.lastIndexOf(".") + 1);
  const mime = ext === "jpg" ? "image/jpeg" : `image/${ext}`;
  const client = supabase();
  if (client) {
    const { data, error } = await client.storage.from(PRIVATE_BUCKET).download(key);
    if (error || !data) return null;
    return { bytes: Buffer.from(await data.arrayBuffer()), mime };
  }
  try {
    return { bytes: await readFile(path.join(LOCAL_PRIVATE, key)), mime };
  } catch {
    return null;
  }
}

/** Silinmə alınmasa xəta atır — çağıran tərəf loga yazmalıdır. */
export async function deletePrivateDocument(key: string): Promise<void> {
  if (!PRIVATE_KEY_RE.test(key)) return;
  const client = supabase();
  if (!client) return unlinkIfExists(path.join(LOCAL_PRIVATE, key));
  const { error } = await client.storage.from(PRIVATE_BUCKET).remove([key]);
  if (error) throw error;
}
