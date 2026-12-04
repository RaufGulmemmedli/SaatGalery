import { redirect } from "next/navigation";
import { ProductForm, type ProductFormValues } from "@/components/admin/ProductForm";
import { getProductFormOptions } from "@/server/queries/admin";
import { getSession, can } from "@/lib/auth";
import { t } from "@/lib/i18n";

export const dynamic = "force-dynamic";
export const metadata = { title: t.admin.products.newTitle };

const BLANK: ProductFormValues = {
  model: "",
  slug: "",
  reference: "",
  brandId: "",
  categoryId: "",
  priceAzn: "",
  oldPriceAzn: "",
  stock: "0",
  trackStock: true,
  gender: "UNISEX",
  shortDesc: "",
  description: "",
  movement: "",
  caseDiameterMm: "",
  caseMaterial: "",
  strapMaterial: "",
  glassType: "",
  waterResistance: "",
  dialColor: "",
  warrantyMonths: "",
  isNew: true,
  isBestseller: false,
  isActive: true,
  isDemo: false,
  metaTitle: "",
  metaDescription: "",
  images: [],
  collectionIds: [],
};

export default async function NewProductPage() {
  const user = await getSession();
  if (!can(user?.role, "product.write")) redirect("/admin/products");

  const { brands, categories, collections } = await getProductFormOptions();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-3xl font-light">{t.admin.products.newTitle}</h1>
      <ProductForm values={BLANK} brands={brands} categories={categories} collections={collections} />
    </div>
  );
}
