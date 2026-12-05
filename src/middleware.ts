import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/components/customer/next-path";
import {
  CUSTOMER_COOKIE,
  SELLER_COOKIE,
  SESSION_COOKIE,
  verifyCustomerToken,
  verifySellerToken,
  verifySessionToken,
} from "@/lib/session";
import { REF_COOKIE, REF_TTL_SECONDS, refCookieValue, SELLER_CODE_PATTERN } from "@/lib/seller-code";

/**
 * İlk müdafiə qatı: yalnız token imzası yoxlanılır. Hesabın aktivliyi və konkret
 * icazələr səhifə/action daxilində `lib/auth` ilə yenidən yoxlanılır.
 *
 * Login səhifəsinə `?expired=1` ilə gələndə köhnəlmiş cookie silinir
 * (deaktiv hesabda redirect dövrü yaranmasın). Başqa saytdan gələn keçiddə
 * cookie silinmir ki, kənar link istifadəçini hesabından çıxara bilməsin;
 * forma yenə göstərilir və yeni giriş köhnə cookie-nin üstündən yazılır.
 */
const AREAS = [
  { prefix: "/admin", login: "/admin/login", home: "/admin", cookie: SESSION_COOKIE, verify: verifySessionToken },
  { prefix: "/seller", login: "/seller/login", home: "/seller", cookie: SELLER_COOKIE, verify: verifySellerToken },
  { prefix: "/account", login: "/login", home: "/account", cookie: CUSTOMER_COOKIE, verify: verifyCustomerToken },
  { prefix: "/checkout", login: "/login", home: "/account", cookie: CUSTOMER_COOKIE, verify: verifyCustomerToken },
  { prefix: "/login", login: "/login", home: "/account", cookie: CUSTOMER_COOKIE, verify: verifyCustomerToken },
  { prefix: "/register", login: "/register", home: "/account", cookie: CUSTOMER_COOKIE, verify: verifyCustomerToken },
] as const;

/**
 * Satıcının müraciət forması da onun linkidir: sonradan saytda yazılan mesaj və
 * sorğu həmin satıcıya getsin. Kod aktiv satıcınındırmı, oxunanda yoxlanılır.
 */
function rememberSeller(request: NextRequest, code: string) {
  const response = NextResponse.next();
  if (request.method === "GET" && SELLER_CODE_PATTERN.test(code)) {
    response.cookies.set(REF_COOKIE, refCookieValue(code), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: REF_TTL_SECONDS,
    });
  }
  return response;
}

export async function middleware(request: NextRequest) {
  const { pathname, search, searchParams } = request.nextUrl;
  const form = /^\/muraciet\/([^/]+)\/?$/.exec(pathname);
  if (form) return rememberSeller(request, form[1].toLowerCase());
  const area = AREAS.find((a) => pathname === a.prefix || pathname.startsWith(a.prefix + "/"));
  if (!area) return NextResponse.next();

  const token = request.cookies.get(area.cookie)?.value;
  const session = token ? await area.verify(token) : null;
  const isAuthPage = pathname === area.login || pathname === "/register";
  const isRead = request.method === "GET" || request.method === "HEAD";

  if (isAuthPage) {
    // Giriş/qeydiyyat formasının göndərilməsi (server action) olduğu kimi keçir:
    // əks halda yeni verilən cookie silinər və ya göndəriş yönləndirilib itər.
    if (!isRead) return NextResponse.next();
    if (searchParams.get("expired") === "1") {
      const response = NextResponse.next();
      if (request.headers.get("sec-fetch-site") !== "cross-site") {
        response.cookies.delete(area.cookie);
      }
      return response;
    }
    if (!session) return NextResponse.next();
    const next =
      area.cookie === CUSTOMER_COOKIE ? safeNextPath(searchParams.get("next")) : null;
    return NextResponse.redirect(new URL(next ?? area.home, request.url));
  }

  // Server action-lar icazəni özləri yoxlayır və "sessiya bitib" mesajı qaytarır;
  // burada yönləndirmək doldurulmuş formanı itirərdi.
  if (request.method === "POST" && request.headers.has("next-action")) {
    return NextResponse.next();
  }

  if (!session) {
    const url = new URL(area.login, request.url);
    if (pathname !== area.home) url.searchParams.set("next", pathname + search);
    const response = NextResponse.redirect(url);
    if (token) response.cookies.delete(area.cookie);
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/seller/:path*",
    "/account/:path*",
    "/checkout/:path*",
    "/login",
    "/register",
    "/muraciet/:code",
  ],
};
