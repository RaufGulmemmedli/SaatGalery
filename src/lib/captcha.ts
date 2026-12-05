/**
 * Cloudflare Turnstile yoxlaması — YALNIZ server (gizli açar).
 *
 * İki dəyişənin ikisi də təyin edilməyibsə yoxlama söndürülüdür: açarlar
 * əlavə olunana qədər formalar əvvəlki kimi (yalnız limitlərlə) işləyir.
 */

export const CAPTCHA_FIELD = "cf-turnstile-response";
export const CAPTCHA_FAILED_MESSAGE =
  "Robot yoxlaması keçmədi. Bir neçə saniyə gözləyib yenidən göndərin.";

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export async function verifyCaptcha(token: unknown): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret || !process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) return true;
  if (typeof token !== "string" || !token || token.length > 2048) return false;

  try {
    const response = await fetch(VERIFY_URL, {
      method: "POST",
      body: new URLSearchParams({ secret, response: token }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    const result = (await response.json()) as { success?: boolean; "error-codes"?: string[] };
    if (!result.success) console.warn("[captcha] rədd edildi", result["error-codes"]);
    return result.success === true;
  } catch (error) {
    // Yoxlama mümkün deyilsə qəbul etmirik — istifadəçi yenidən göndərə bilər
    console.error("[captcha] yoxlama alınmadı", error);
    return false;
  }
}
