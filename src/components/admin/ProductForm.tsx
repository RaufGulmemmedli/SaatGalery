"use client";

import Image from "next/image";
import { useActionState, useRef, useState, useTransition } from "react";
import { AlertCircle, Check, Trash2, Upload } from "lucide-react";
import { saveProduct, uploadProductImage, type AdminFormState } from "@/server/actions/admin";
import { Button } from "@/components/ui/Button";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/Field";
import { SubmitButton } from "./AdminUI";
import { GENDERS, MOVEMENTS } from "@/lib/validators";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

const EMPTY: AdminFormState = {};

export type ProductFormValues = {
  id?: string;
  model: string;
  slug: string;
  reference: string;
  brandId: string;
  categoryId: string;
  priceAzn: string;
  oldPriceAzn: string;
  stock: string;
  trackStock: boolean;
  gender: string;
  shortDesc: string;
  description: string;
  movement: string;
  caseDiameterMm: string;
  caseMaterial: string;
  strapMaterial: string;
  glassType: string;
  waterResistance: string;
  dialColor: string;
  warrantyMonths: string;
  isNew: boolean;
  isBestseller: boolean;
  isActive: boolean;
  isDemo: boolean;
  metaTitle: string;
  metaDescription: string;
  images: string[];
  collectionIds: string[];
};

type Option = { id: string; name: string };

export function ProductForm({
  values,
  brands,
  categories,
  collections,
}: {
  values: ProductFormValues;
  brands: Option[];
  categories: Option[];
  collections: Option[];
}) {
  const [state, formAction] = useActionState(saveProduct, EMPTY);
  const [images, setImages] = useState<string[]>(values.images);
  const [uploading, startUpload] = useTransition();
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [urlDraft, setUrlDraft] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);

    const fd = new FormData();
    fd.append("file", file);

    startUpload(async () => {
      const res = await uploadProductImage(fd);
      if (res.ok) setImages((prev) => [...prev, res.url]);
      else setUploadError(res.message);
      if (fileRef.current) fileRef.current.value = "";
    });
  }

  const err = (name: string) => state.errors?.[name];

  return (
    <form action={formAction} className="flex flex-col gap-8">
      {values.id && <input type="hidden" name="id" value={values.id} />}
      {images.map((url) => (
        <input key={url} type="hidden" name="images" value={url} />
      ))}

      {state.message && (
        <p
          role="status"
          className={cn(
            "flex items-start gap-2.5 border px-4 py-3 font-sans text-xs",
            state.ok
              ? "border-emerald-500/40 bg-emerald-500/5 text-emerald-700"
              : "border-red-500/40 bg-red-500/5 text-red-700",
          )}
        >
          {state.ok ? (
            <Check size={14} strokeWidth={1.6} className="mt-0.5 shrink-0" />
          ) : (
            <AlertCircle size={14} strokeWidth={1.6} className="mt-0.5 shrink-0" />
          )}
          {state.message}
        </p>
      )}

      {/* əsas */}
      <section className="border border-line bg-cream p-5">
        <h2 className="mb-5 font-sans text-[11px] uppercase tracking-[0.2em] text-gold-deep">
          {t.admin.products.title}
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label={t.admin.products.model} htmlFor="model" required error={err("model")}>
            <Input id="model" name="model" defaultValue={values.model} required invalid={Boolean(err("model"))} />
          </Field>
          <Field
            label={t.admin.products.slug}
            htmlFor="slug"
            hint={t.admin.products.slugHint}
            error={err("slug")}
          >
            <Input id="slug" name="slug" defaultValue={values.slug} />
          </Field>
          <Field label={t.admin.products.brand} htmlFor="brandId" required error={err("brandId")}>
            <Select id="brandId" name="brandId" defaultValue={values.brandId} required>
              <option value="">—</option>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t.admin.products.category} htmlFor="categoryId" error={err("categoryId")}>
            <Select id="categoryId" name="categoryId" defaultValue={values.categoryId}>
              <option value="">—</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t.product.reference} htmlFor="reference">
            <Input id="reference" name="reference" defaultValue={values.reference} />
          </Field>
          <Field label={t.product.specs.gender} htmlFor="gender">
            <Select id="gender" name="gender" defaultValue={values.gender}>
              {GENDERS.map((g) => (
                <option key={g} value={g}>
                  {t.gender[g]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t.admin.products.price} htmlFor="price" required error={err("priceQepik")}>
            <Input
              id="price"
              name="price"
              type="number"
              step="0.01"
              min="0"
              defaultValue={values.priceAzn}
              required
              invalid={Boolean(err("priceQepik"))}
            />
          </Field>
          <Field label={t.admin.products.oldPrice} htmlFor="oldPrice">
            <Input
              id="oldPrice"
              name="oldPrice"
              type="number"
              step="0.01"
              min="0"
              defaultValue={values.oldPriceAzn}
            />
          </Field>
          <Field label={t.admin.products.stock} htmlFor="stock" error={err("stock")}>
            <Input id="stock" name="stock" type="number" min="0" defaultValue={values.stock} />
          </Field>
          <div className="flex items-center pt-2">
            <Checkbox
              id="trackStock"
              name="trackStock"
              defaultChecked={values.trackStock}
              label={t.admin.products.trackStock}
            />
          </div>
          <Field label={t.admin.products.shortDesc} htmlFor="shortDesc" className="sm:col-span-2">
            <Input id="shortDesc" name="shortDesc" defaultValue={values.shortDesc} />
          </Field>
          <Field label={t.admin.products.description} htmlFor="description" className="sm:col-span-2">
            <Textarea id="description" name="description" rows={6} defaultValue={values.description} />
          </Field>
        </div>
      </section>

      {/* şəkillər */}
      <section className="border border-line bg-cream p-5">
        <h2 className="mb-5 font-sans text-[11px] uppercase tracking-[0.2em] text-gold-deep">
          {t.admin.products.images}
        </h2>

        {images.length > 0 && (
          <ul className="mb-5 grid grid-cols-3 gap-3 sm:grid-cols-6">
            {images.map((url, i) => (
              <li key={url} className="group relative aspect-square overflow-hidden bg-sand">
                <Image src={url} alt={`${values.model} ${i + 1}`} fill sizes="120px" className="object-cover" />
                <button
                  type="button"
                  onClick={() => setImages((prev) => prev.filter((u) => u !== url))}
                  aria-label={t.admin.products.removeImage}
                  className="absolute right-1 top-1 bg-cream/95 p-1.5 text-ink opacity-0 transition-opacity group-hover:opacity-100"
                >
                  <Trash2 size={13} strokeWidth={1.5} />
                </button>
                {i === 0 && (
                  <span className="absolute bottom-1 left-1 bg-cream/95 px-1.5 py-0.5 font-sans text-[8px] uppercase tracking-wider text-gold-deep">
                    Əsas
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-wrap items-end gap-4">
          <div>
            <input
              ref={fileRef}
              id="imageFile"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={handleFile}
              className="sr-only"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
            >
              <Upload size={13} strokeWidth={1.5} />
              {uploading ? t.common.loading : t.admin.products.imageUpload}
            </Button>
          </div>

          <div className="flex flex-1 items-end gap-2">
            <Field label={t.admin.products.imageUrl} htmlFor="imageUrlDraft" className="flex-1">
              <Input
                id="imageUrlDraft"
                value={urlDraft}
                onChange={(e) => setUrlDraft(e.target.value)}
                placeholder="https://…"
                className="py-2.5 text-sm"
              />
            </Field>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                const v = urlDraft.trim();
                if (!v) return;
                setImages((prev) => [...prev, v]);
                setUrlDraft("");
              }}
            >
              {t.admin.products.addImage}
            </Button>
          </div>
        </div>

        {uploadError && (
          <p role="alert" className="mt-3 font-sans text-xs text-red-600">
            {uploadError}
          </p>
        )}
      </section>

      {/* xüsusiyyətlər */}
      <section className="border border-line bg-cream p-5">
        <h2 className="mb-5 font-sans text-[11px] uppercase tracking-[0.2em] text-gold-deep">
          {t.admin.products.specs}
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field label={t.product.specs.movement} htmlFor="movement">
            <Select id="movement" name="movement" defaultValue={values.movement}>
              <option value="">—</option>
              {MOVEMENTS.map((m) => (
                <option key={m} value={m}>
                  {t.movement[m]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={`${t.product.specs.caseDiameter} (mm)`} htmlFor="caseDiameterMm">
            <Input
              id="caseDiameterMm"
              name="caseDiameterMm"
              type="number"
              step="0.1"
              min="0"
              defaultValue={values.caseDiameterMm}
            />
          </Field>
          <Field label={t.product.specs.caseMaterial} htmlFor="caseMaterial">
            <Input id="caseMaterial" name="caseMaterial" defaultValue={values.caseMaterial} />
          </Field>
          <Field label={t.product.specs.strapMaterial} htmlFor="strapMaterial">
            <Input id="strapMaterial" name="strapMaterial" defaultValue={values.strapMaterial} />
          </Field>
          <Field label={t.product.specs.glassType} htmlFor="glassType">
            <Input id="glassType" name="glassType" defaultValue={values.glassType} />
          </Field>
          <Field label={t.product.specs.waterResistance} htmlFor="waterResistance">
            <Input
              id="waterResistance"
              name="waterResistance"
              placeholder="100 m / 10 ATM"
              defaultValue={values.waterResistance}
            />
          </Field>
          <Field label={t.product.specs.dialColor} htmlFor="dialColor">
            <Input id="dialColor" name="dialColor" placeholder="qara / mavi / şampan" defaultValue={values.dialColor} />
          </Field>
          <Field label={`${t.product.specs.warranty} (ay)`} htmlFor="warrantyMonths">
            <Input id="warrantyMonths" name="warrantyMonths" type="number" min="0" defaultValue={values.warrantyMonths} />
          </Field>
        </div>
      </section>

      {/* kolleksiyalar + nişanlar */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="border border-line bg-cream p-5">
          <h2 className="mb-5 font-sans text-[11px] uppercase tracking-[0.2em] text-gold-deep">
            {t.admin.nav.collections}
          </h2>
          {collections.length === 0 ? (
            <p className="font-sans text-xs text-muted">{t.admin.collections.empty}</p>
          ) : (
            <div className="flex flex-col gap-3">
              {collections.map((c) => (
                <Checkbox
                  key={c.id}
                  id={`col-${c.id}`}
                  name="collectionIds"
                  value={c.id}
                  defaultChecked={values.collectionIds.includes(c.id)}
                  label={c.name}
                />
              ))}
            </div>
          )}
        </section>

        <section className="border border-line bg-cream p-5">
          <h2 className="mb-5 font-sans text-[11px] uppercase tracking-[0.2em] text-gold-deep">
            {t.admin.products.flags}
          </h2>
          <div className="flex flex-col gap-3">
            <Checkbox id="isActive" name="isActive" defaultChecked={values.isActive} label={t.admin.products.isActive} />
            <Checkbox id="isNew" name="isNew" defaultChecked={values.isNew} label={t.admin.products.isNew} />
            <Checkbox
              id="isBestseller"
              name="isBestseller"
              defaultChecked={values.isBestseller}
              label={t.admin.products.isBestseller}
            />
            <Checkbox id="isDemo" name="isDemo" defaultChecked={values.isDemo} label={t.admin.products.isDemo} />
          </div>

          <h2 className="mb-4 mt-8 font-sans text-[11px] uppercase tracking-[0.2em] text-gold-deep">
            {t.admin.products.seo}
          </h2>
          <div className="flex flex-col gap-4">
            <Field label={t.admin.products.metaTitle} htmlFor="metaTitle">
              <Input id="metaTitle" name="metaTitle" defaultValue={values.metaTitle} />
            </Field>
            <Field label={t.admin.products.metaDescription} htmlFor="metaDescription">
              <Textarea id="metaDescription" name="metaDescription" rows={3} defaultValue={values.metaDescription} />
            </Field>
          </div>
        </section>
      </div>

      <SubmitButton className="w-fit">{t.common.save}</SubmitButton>
    </form>
  );
}
