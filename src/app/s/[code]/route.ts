import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { takeIpAttempt } from "@/lib/login-guard";
import { REF_COOKIE, REF_TTL_SECONDS, refCookieValue } from "@/lib/referral";
import { SELLER_CODE_PATTERN } from "@/lib/seller-code";
import { bakuDay } from "@/components/seller/datetime";

/**
 * Satıcı linki: /s/{code}[?to=/product/slug]
 * Kod aktiv satıcınındırsa `sg_ref` cookie (kod + klik vaxtı) yazılır (əvvəlkinin
 * üstündən — sonuncu link qalib gəlir) və açılış sayılır. Yanlış kodda cookie-yə
 * toxunulmur. Baza yoxlaması xəta verərsə cookie yenə yazılır: kod istifadə
 * olunanda aktiv satıcılarla bir daha yoxlanılır.
 */

export const dynamic = "force-dynamic";

/** Link önizləməsi yığan botlar və avtomatik alətlər statistikaya düşmür */
const BOT_AGENT =
  /(?<!cu)bot|crawl|spider|slurp|preview|facebookexternalhit|facebookcatalog|meta-external|whatsapp\/|vkshare|embedly|google-|headless|lighthouse|pingdom|uptime|python|curl\/|wget\//i;

function isRealVisit(request: NextRequest): boolean {
  if (request.method !== "GET") return false;
  const purpose = `${request.headers.get("sec-purpose") ?? ""} ${request.headers.get("purpose") ?? ""}`;
  if (purpose.includes("prefetch") || request.headers.has("next-router-prefetch")) return false;
  const agent = request.headers.get("user-agent") ?? "";
  // Bütün brauzerlər (tətbiqdaxili olanlar da) "Mozilla/" ilə başlayır
  return agent.startsWith("Mozilla/") && !BOT_AGENT.test(agent);
}

/** Yalnız eyni saytın daxili yolu; hər şübhəli dəyər ana səhifəyə düşür */
function safeTarget(to: string | null): string {
  if (!to || to.length > 500) return "/";
  // Brauzer tab/sətir simvollarını atır ("/\t/evil" → "//evil"), ona görə rədd edilir
  if (!to.startsWith("/") || to.startsWith("//") || /[\u0000-\u001f\u007f\\]/.test(to)) return "/";

  const base = "http://local.invalid";
  const url = new URL(to, base);
  if (url.origin !== base || url.pathname.startsWith("//") || /^\/s(\/|$)/.test(url.pathname)) {
    return "/";
  }
  return url.pathname + url.search + url.hash;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ code: string }> },
) {
  const code = (await params).code.trim().toLowerCase();
  const target = safeTarget(request.nextUrl.searchParams.get("to"));

  // Nisbi `Location`: proxy arxasında server öz host adını səhv bilsə də işləyir
  const response = new NextResponse(null, {
    status: 307,
    headers: {
      Location: target,
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });

  if (!SELLER_CODE_PATTERN.test(code)) return response;

  // `undefined` — yoxlama alınmadı; `null` — belə aktiv satıcı yoxdur
  let seller: { id: string } | null | undefined;
  try {
    seller = await prisma.seller.findFirst({
      where: { code, isActive: true },
      select: { id: true },
    });
  } catch (error) {
    // Baza xətası ziyarətçini saytdan saxlamamalı və linki itirməməlidir
    console.error("[s/code] satıcı yoxlanılmadı", error);
  }
  if (seller === null) return response;

  response.cookies.set(REF_COOKIE, refCookieValue(code), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: REF_TTL_SECONDS,
  });

  if (seller && isRealVisit(request) && (await takeIpAttempt("visit"))) {
    try {
      const day = bakuDay();
      await prisma.sellerVisit.upsert({
        where: { sellerId_day: { sellerId: seller.id, day } },
        create: { sellerId: seller.id, day, count: 1 },
        update: { count: { increment: 1 } },
      });
    } catch (error) {
      console.error("[s/code] statistika yazılmadı", error);
    }
  }

  return response;
}
