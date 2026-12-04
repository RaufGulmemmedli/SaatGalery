import Image from "next/image";
import Link from "next/link";
import { Plus } from "lucide-react";
import { AdminCard, AdminTable, Notice, Td, Tr } from "@/components/admin/AdminUI";
import { CsvImport, DeleteDemoButton } from "@/components/admin/ProductTools";
import { Badge } from "@/components/ui/Primitives";
import { ButtonLink } from "@/components/ui/Button";
import { Pagination } from "@/components/shop/Pagination";
import { listAdminProducts } from "@/server/queries/admin";
import { getSession, can } from "@/lib/auth";
import { formatAzn } from "@/lib/money";
import type { RawSearchParams } from "@/lib/searchParams";
import { t } from "@/lib/i18n";

export const dynamic = "force-dynamic";
export const metadata = { title: t.admin.products.title };

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const raw = await searchParams;
  const user = await getSession();
  const q = typeof raw.q === "string" ? raw.q : undefined;
  const page = Number(raw.page) > 0 ? Number(raw.page) : 1;

  const result = await listAdminProducts(q, page);
  const canWrite = can(user?.role, "product.write");
  const canDelete = can(user?.role, "product.delete");

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-light">{t.admin.products.title}</h1>
          <p className="mt-1 font-sans text-xs text-muted">{t.shop.results(result.total)}</p>
        </div>
        {canWrite && (
          <ButtonLink href="/admin/products/new" size="sm">
            <Plus size={14} strokeWidth={1.6} />
            {t.admin.products.new}
          </ButtonLink>
        )}
      </header>

      <form method="get" className="flex gap-3">
        <input
          type="search"
          name="q"
          defaultValue={q ?? ""}
          placeholder={t.nav.searchPlaceholder}
          aria-label={t.nav.search}
          className="w-full max-w-sm border border-line bg-transparent px-4 py-2.5 font-sans text-sm text-ink placeholder:text-muted focus:border-gold focus:outline-none"
        />
        <button
          type="submit"
          className="border border-line px-5 font-sans text-[11px] uppercase tracking-[0.16em] text-ink transition-colors hover:border-gold hover:text-gold-deep"
        >
          {t.nav.search}
        </button>
      </form>

      <AdminCard>
        <AdminTable
          head={[
            "",
            t.admin.products.model,
            t.admin.products.brand,
            t.admin.products.price,
            t.admin.products.stock,
            t.admin.products.flags,
          ]}
          empty={t.admin.products.empty}
        >
          {result.items.map((p) => (
            <Tr key={p.id}>
              <Td className="w-14">
                <div className="relative h-14 w-11 overflow-hidden bg-sand">
                  {p.images[0] ? (
                    <Image src={p.images[0].url} alt={p.model} fill sizes="44px" className="object-cover" />
                  ) : null}
                </div>
              </Td>
              <Td>
                {canWrite ? (
                  <Link href={`/admin/products/${p.id}`} className="hover:text-gold-deep">
                    {p.model}
                  </Link>
                ) : (
                  p.model
                )}
                <span className="mt-0.5 block font-sans text-[10px] text-muted">/{p.slug}</span>
              </Td>
              <Td className="text-muted">
                {p.brand.name}
                {p.category && <span className="block text-[10px]">{p.category.name}</span>}
              </Td>
              <Td className="tabular-nums">{formatAzn(p.priceQepik)}</Td>
              <Td className="tabular-nums">
                {p.trackStock ? (
                  <span className={p.stock <= 2 ? "text-amber-300" : undefined}>{p.stock}</span>
                ) : (
                  <span className="text-muted">∞</span>
                )}
              </Td>
              <Td>
                <span className="flex flex-wrap gap-1">
                  {!p.isActive && <Badge tone="muted">Passiv</Badge>}
                  {p.isDemo && <Badge tone="demo">{t.common.demo}</Badge>}
                  {p.isNew && <Badge tone="gold">{t.product.badgeNew}</Badge>}
                  {p.isBestseller && <Badge tone="ink">{t.product.badgeBestseller}</Badge>}
                </span>
              </Td>
            </Tr>
          ))}
        </AdminTable>

        <Pagination
          page={result.page}
          totalPages={result.totalPages}
          pathname="/admin/products"
          searchParams={raw}
        />
      </AdminCard>

      {canWrite && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <AdminCard title={t.admin.products.importTitle}>
            <Notice>{t.admin.products.importHint}</Notice>
            <div className="mt-4">
              <CsvImport />
            </div>
          </AdminCard>

          {canDelete && (
            <AdminCard title={t.common.demo}>
              <Notice tone="warn">{t.common.demoNotice}</Notice>
              <div className="mt-4">
                <DeleteDemoButton />
              </div>
            </AdminCard>
          )}
        </div>
      )}
    </div>
  );
}
