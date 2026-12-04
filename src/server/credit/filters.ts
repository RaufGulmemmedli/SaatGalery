import type { CreditRequestStatus, Prisma } from "@prisma/client";
import { REQUEST_STATUSES } from "@/lib/credit";
import { bakuEndOfToday } from "@/components/requests/format";
import { OPEN_STATUSES, requestsPath, scopeWhere, type Viewer } from "./scope";

export type DueFilter = "now" | "today";

export type RequestFilters = {
  status: CreditRequestStatus | null;
  q: string;
  /** satıcı id-si və ya "none" (təyin edilməyib) — yalnız admin */
  seller: string | null;
  customer: string | null;
  delay: boolean;
  due: DueFilter | null;
  page: number;
};

export function parseRequestFilters(
  raw: Record<string, string | undefined>,
  viewer: Viewer,
): RequestFilters {
  const admin = viewer.area === "admin";
  const status = (REQUEST_STATUSES as readonly string[]).includes(raw.status ?? "")
    ? (raw.status as CreditRequestStatus)
    : null;
  const page = Math.trunc(Number(raw.page));

  return {
    status,
    q: (raw.q ?? "").trim().slice(0, 80),
    seller: admin ? raw.seller || (raw.unassigned === "1" ? "none" : null) : null,
    customer: admin ? raw.customer || null : null,
    delay: raw.delay === "1",
    due: raw.due === "today" ? "today" : raw.due === "1" || raw.due === "now" ? "now" : null,
    page: Number.isFinite(page) && page > 0 ? Math.min(page, 10_000) : 1,
  };
}

/** Filtrləri URL parametrlərinə çevirir (səhifə nömrəsi daxil edilmir). */
export function filterParams(filters: RequestFilters): Record<string, string> {
  const out: Record<string, string> = {};
  if (filters.status) out.status = filters.status;
  if (filters.q) out.q = filters.q;
  if (filters.seller) out.seller = filters.seller;
  if (filters.customer) out.customer = filters.customer;
  if (filters.delay) out.delay = "1";
  if (filters.due) out.due = filters.due === "now" ? "1" : "today";
  return out;
}

/**
 * Sorğu səhifəsindəki "Sorğular" linki: siyahının filtr və səhifəsinə qayıdır.
 * `from` URL-dən gəlir, ona görə yalnız tanınan parametrlər yenidən qurulur.
 */
export function listBackHref(from: string | undefined, viewer: Viewer): string {
  const filters = parseRequestFilters(Object.fromEntries(new URLSearchParams(from)), viewer);
  const params = new URLSearchParams(filterParams(filters));
  if (filters.page > 1) params.set("page", String(filters.page));
  const qs = params.toString();
  const base = requestsPath(viewer.area);
  return qs ? `${base}?${qs}` : base;
}

/** Ad, telefon və ya sorğu nömrəsi üzrə axtarış */
function searchWhere(q: string): Prisma.CreditRequestWhereInput {
  const words = q.split(/\s+/).filter(Boolean).slice(0, 4);
  const or: Prisma.CreditRequestWhereInput[] = [
    { requestNo: { contains: q, mode: "insensitive" } },
    {
      AND: words.map((word) => ({
        OR: [
          { firstName: { contains: word, mode: "insensitive" as const } },
          { lastName: { contains: word, mode: "insensitive" as const } },
        ],
      })),
    },
  ];

  if (/^[+\d\s()-]+$/.test(q)) {
    // Bazada nömrə +994XXXXXXXXX kimidir: "050 123..." da tapılmalıdır
    let digits = q.replace(/\D/g, "");
    if (digits.startsWith("994") && (q.startsWith("+") || digits.length > 9)) {
      digits = digits.slice(3);
    } else if (digits.startsWith("0")) {
      digits = digits.slice(1);
    }
    if (digits.length >= 3) {
      or.push({ phone: { contains: digits } }, { customer: { phone: { contains: digits } } });
    }
  }

  return { OR: or };
}

export function buildRequestWhere(
  filters: RequestFilters,
  viewer: Viewer,
  options: { ignoreStatus?: boolean } = {},
): Prisma.CreditRequestWhereInput {
  const and: Prisma.CreditRequestWhereInput[] = [scopeWhere(viewer)];

  if (filters.status && !options.ignoreStatus) and.push({ status: filters.status });
  if (filters.q) and.push(searchWhere(filters.q));
  if (viewer.area === "admin") {
    if (filters.seller) and.push({ sellerId: filters.seller === "none" ? null : filters.seller });
    if (filters.customer) and.push({ customerId: filters.customer });
  }
  if (filters.delay) and.push({ hasActiveDelay: true });
  if (filters.due) {
    const until = filters.due === "today" ? bakuEndOfToday() : new Date();
    // İcmal səhifələri ilə eyni qayda: yalnız açıq sorğular
    and.push({ status: { in: OPEN_STATUSES }, nextCallAt: { not: null, lte: until } });
  }

  return { AND: and };
}
