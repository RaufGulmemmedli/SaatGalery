import type { NextRequest } from "next/server";
import { can, getSession } from "@/lib/auth";
import { creditSchedule, PAYMENT_LABELS, RELATION_LABELS, STATUS_LABELS } from "@/lib/credit";
import { prisma } from "@/lib/prisma";
import { formatBakuDateTime, localPhone, toBakuInputValue } from "@/components/requests/format";
import { csvMoney, toCsv } from "@/server/credit/csv";
import { buildRequestWhere, parseRequestFilters } from "@/server/credit/filters";
import { adminViewer } from "@/server/credit/scope";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_ROWS = 10_000;

const plain = (message: string, status: number) =>
  new Response(message, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "private, no-store" },
  });

/** Admin üçün CSV ixracı; siyahıdakı filtrlərin eynisi tətbiq olunur. */
export async function GET(request: NextRequest) {
  try {
    return await exportCsv(request);
  } catch (error) {
    console.error("[requests-export] ixrac alınmadı:", error);
    return plain("CSV hazırlanmadı. Bir az sonra yenidən cəhd edin.", 500);
  }
}

async function exportCsv(request: NextRequest) {
  const user = await getSession();
  if (!user) return plain("Daxil olun.", 401);
  if (!can(user.role, "request.read")) return plain("İcazəniz yoxdur.", 403);

  const viewer = adminViewer(user);
  const filters = parseRequestFilters(Object.fromEntries(request.nextUrl.searchParams), viewer);

  const where = buildRequestWhere(filters, viewer);
  const total = await prisma.creditRequest.count({ where });

  const rows = await prisma.creditRequest.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: MAX_ROWS,
    select: {
      requestNo: true,
      createdAt: true,
      status: true,
      firstName: true,
      lastName: true,
      phone: true,
      address: true,
      hasActiveDelay: true,
      consentAt: true,
      paymentType: true,
      termMonths: true,
      creditTotalQepik: true,
      cashTotalQepik: true,
      closeReason: true,
      nextCallAt: true,
      customer: { select: { phone: true } },
      seller: { select: { fullName: true } },
      items: { select: { brandName: true, modelName: true, quantity: true } },
      contacts: {
        orderBy: { sortOrder: "asc" },
        select: { name: true, phone: true, relation: true },
      },
    },
  });

  const header = [
    "Sorğu №",
    "Tarix",
    "Status",
    "Alış növü",
    "Ad",
    "Soyad",
    "Telefon",
    "Hesab telefonu",
    "Ünvan",
    "Satıcı",
    "Aktiv gecikmə",
    "Müddət (ay)",
    "Aylıq (AZN)",
    "Sonuncu ay (AZN)",
    "Kredit cəmi (AZN)",
    "Nağd cəmi (AZN)",
    "Məhsullar",
    "1-ci əlaqə: ad",
    "1-ci əlaqə: kimdir",
    "1-ci əlaqə: telefon",
    "2-ci əlaqə: ad",
    "2-ci əlaqə: kimdir",
    "2-ci əlaqə: telefon",
    "Bağlanma səbəbi",
    "Növbəti zəng",
    "Razılıq tarixi",
  ];

  const body = rows.map((r) => {
    const plan = creditSchedule(r);
    const contacts = [0, 1].flatMap((i) => {
      const c = r.contacts[i];
      return c ? [c.name, RELATION_LABELS[c.relation], localPhone(c.phone)] : ["", "", ""];
    });
    return [
      r.requestNo,
      formatBakuDateTime(r.createdAt),
      STATUS_LABELS[r.status],
      PAYMENT_LABELS[r.paymentType],
      r.firstName,
      r.lastName,
      localPhone(r.phone),
      r.customer ? localPhone(r.customer.phone) : "Hesabsız (satıcı forması)",
      r.address,
      r.seller?.fullName ?? "Təyin edilməyib",
      plan ? (r.hasActiveDelay ? "Bəli" : "Xeyr") : "",
      plan?.months ?? "",
      plan ? csvMoney(plan.monthlyQepik) : "",
      plan ? csvMoney(plan.lastQepik) : "",
      plan ? csvMoney(r.creditTotalQepik) : "",
      csvMoney(r.cashTotalQepik),
      r.items.map((i) => `${i.brandName} ${i.modelName} × ${i.quantity}`).join(", "),
      ...contacts,
      r.closeReason,
      r.nextCallAt ? formatBakuDateTime(r.nextCallAt) : "",
      formatBakuDateTime(r.consentAt),
    ];
  });

  // Natamam fayl tam hesab edilməsin
  const notice =
    total > rows.length
      ? [
          [
            `DİQQƏT: fayl natamamdır — ${total} sorğudan yalnız ən yeni ${rows.length} sorğu ixrac edildi. Filtrləri daraldın.`,
          ],
        ]
      : [];

  const day = toBakuInputValue(new Date()).slice(0, 10);

  return new Response(toCsv([header, ...body, ...notice]), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="sorqular-${day}.csv"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
