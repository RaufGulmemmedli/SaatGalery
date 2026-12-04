import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { ProductForm, type ProductFormValues } from "@/components/admin/ProductForm";
import { ConfirmSubmit } from "@/components/admin/AdminUI";
import { getAdminProduct, getProductFormOptions } from "@/server/queries/admin";
import { deleteProduct } from "@/server/actions/admin";
import { can } from "@/lib/auth";
import type { RawSearchParams } from "@/lib/searchParams";
import { t } from "@/lib/i18n";
import { adminPageAccess } from "../_lib/guard";
import { qepikToInput } from "../_lib/price";

export const dynamic = "force-dynamic";
export const metadata = { title: t.admin.products.editTitle };

export default async function EditProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<RawSearchParams>;
}) {
  const { user, allowed } = await adminPageAccess("product.write");
  if (!allowed) redirect("/admin/products");

  const [{ id }, raw] = await Promise.all([params, searchParams]);
  const [product, options] = await Promise.all([getAdminProduct(id), getProductFormOptions()]);
  if (!product) notFound();

  const values: ProductFormValues = {
    id: product.id,
    model: product.model,
    slug: product.slug,
    reference: product.reference ?? "",
    brandId: product.brandId,
    categoryId: product.categoryId ?? "",
    priceAzn: qepikToInput(product.priceQepik),
    creditPriceAzn: qepikToInput(product.creditPriceQepik),
    cashDiscountAzn: product.cashDiscountQepik ? qepikToInput(product.cashDiscountQepik) : "",
    creditDiscountAzn: product.creditDiscountQepik
      ? qepikToInput(product.creditDiscountQepik)
      : "",
    stock: String(product.stock),
    trackStock: product.trackStock,
    gender: product.gender,
    shortDesc: product.shortDesc ?? "",
    description: product.description ?? "",
    movement: product.movement ?? "",
    caseDiameterMm: product.caseDiameterMm ? String(product.caseDiameterMm) : "",
    caseMaterial: product.caseMaterial ?? "",
    strapMaterial: product.strapMaterial ?? "",
    glassType: product.glassType ?? "",
    waterResistance: product.waterResistance ?? "",
    dialColor: product.dialColor ?? "",
    warrantyMonths: product.warrantyMonths ? String(product.warrantyMonths) : "",
    isNew: product.isNew,
    isBestseller: product.isBestseller,
    isActive: product.isActive,
    metaTitle: product.metaTitle ?? "",
    metaDescription: product.metaDescription ?? "",
    images: product.images.map((i) => i.url),
    collectionIds: product.collections.map((c) => c.collectionId),
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <Link
            href="/admin/products"
            className="font-sans text-[11px] text-muted hover:text-gold-deep"
          >
            ← {t.admin.products.title}
          </Link>
          <h1 className="mt-1 break-words font-display text-3xl font-light">{product.model}</h1>
          {product.isActive && (
            <Link
              href={`/product/${product.slug}`}
              target="_blank"
              className="mt-1.5 inline-flex items-center gap-1.5 break-all font-sans text-[11px] text-muted transition-colors hover:text-gold-deep"
            >
              /product/{product.slug}
              <ExternalLink size={11} strokeWidth={1.5} />
            </Link>
          )}
        </div>

        {can(user.role, "product.delete") && (
          <form action={deleteProduct}>
            <input type="hidden" name="id" value={product.id} />
            <ConfirmSubmit message={t.admin.products.deleteConfirm}>{t.common.delete}</ConfirmSubmit>
          </form>
        )}
      </header>

      <ProductForm
        key={product.id}
        values={values}
        brands={options.brands}
        categories={options.categories}
        collections={options.collections}
        justCreated={raw.saved === "1"}
      />
    </div>
  );
}
