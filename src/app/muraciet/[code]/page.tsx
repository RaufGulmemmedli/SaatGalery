import type { Metadata } from "next";
import { Phone } from "lucide-react";
import { ApplyForm } from "@/components/apply/ApplyForm";
import { PlainShell } from "@/components/apply/PlainShell";
import { formatPhone } from "@/components/requests/format";
import { applyDiscount } from "@/lib/credit";
import { prisma } from "@/lib/prisma";
import { SELLER_CODE_PATTERN } from "@/lib/seller-code";
import { flattenSearchParams, type RawSearchParams } from "@/lib/searchParams";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Kredit müraciəti",
  robots: { index: false, follow: false },
};

/** Satıcının şəxsi müraciət forması — sorğu birbaşa həmin satıcıya düşür */
export default async function ApplyPage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<RawSearchParams>;
}) {
  const code = (await params).code.trim().toLowerCase();
  const seller = SELLER_CODE_PATTERN.test(code)
    ? await prisma.seller.findFirst({
        where: { code, isActive: true },
        select: { fullName: true, phone: true },
      })
    : null;

  if (!seller) {
    return (
      <PlainShell>
        <h1 className="text-center text-3xl">Link aktiv deyil</h1>
        <p className="mt-4 text-center font-sans text-sm leading-relaxed text-muted">
          Satıcınızdan yeni link istəyin.
        </p>
      </PlainShell>
    );
  }

  const rows = await prisma.product.findMany({
    where: { isActive: true, OR: [{ trackStock: false }, { stock: { gt: 0 } }] },
    orderBy: [{ brand: { name: "asc" } }, { model: "asc" }],
    take: 1000,
    select: {
      slug: true,
      model: true,
      creditPriceQepik: true,
      creditDiscountQepik: true,
      brand: { select: { name: true } },
      images: { select: { url: true }, orderBy: { sortOrder: "asc" }, take: 1 },
    },
  });
  const products = rows
    .map((p) => ({
      slug: p.slug,
      label: `${p.brand.name} ${p.model}`,
      image: p.images[0]?.url ?? null,
      creditPriceQepik: applyDiscount(p.creditPriceQepik, p.creditDiscountQepik),
    }))
    .filter((p) => p.creditPriceQepik > 0);

  const wanted = flattenSearchParams(await searchParams).saat ?? "";
  const preselected = products.some((p) => p.slug === wanted) ? wanted : "";

  return (
    <PlainShell>
      <h1 className="text-3xl">Kredit müraciəti</h1>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border border-line bg-cream p-4 font-sans text-sm">
        <p className="text-muted">
          Satıcınız: <span className="text-ink">{seller.fullName}</span>
        </p>
        {seller.phone && (
          <a href={`tel:${seller.phone}`} className="inline-flex items-center gap-2 text-gold-deep">
            <Phone size={14} strokeWidth={1.5} aria-hidden="true" />
            {formatPhone(seller.phone)}
          </a>
        )}
      </div>
      <p className="mb-6 mt-3 font-sans text-sm leading-relaxed text-muted">
        Formanı doldurun — qeydiyyat lazım deyil. Şəxsiyyət vəsiqənizi yanınızda saxlayın.
      </p>
      <ApplyForm code={code} products={products} preselected={preselected} />
    </PlainShell>
  );
}
