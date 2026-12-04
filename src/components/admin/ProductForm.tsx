"use client";

import Image from "next/image";
import Link from "next/link";
import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { AlertCircle, Check, ChevronLeft, ChevronRight, Plus, Star, Trash2, Upload } from "lucide-react";
import {
  discardUploadedImage,
  quickCreateTaxonomy,
  saveProduct,
  uploadProductImage,
  type AdminFormState,
} from "@/server/actions/admin";
import { Button } from "@/components/ui/Button";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/Field";
import { GENDERS, MOVEMENTS } from "@/lib/validators";
import { applyDiscount, CREDIT_TERMS, monthlyPlan } from "@/lib/credit";
import { compressImage } from "@/lib/compress-image";
import { formatAzn } from "@/lib/money";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";
import {
  isSafeImageUrl,
  parseDiscountInput,
  parsePriceInput,
  PRICE_FORMAT_MESSAGE,
} from "@/app/admin/(panel)/products/_lib/price";

const EMPTY: AdminFormState = {};
const MAX_IMAGES = 12;
/** Server action limiti 4 MB-dır (formanın öz yükü də daxil) */
const MAX_UPLOAD_BYTES = 3.8 * 1024 * 1024;

export type ProductFormValues = {
  id?: string;
  model: string;
  slug: string;
  reference: string;
  brandId: string;
  categoryId: string;
  priceAzn: string;
  creditPriceAzn: string;
  cashDiscountAzn: string;
  creditDiscountAzn: string;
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
  justCreated = false,
}: {
  values: ProductFormValues;
  brands: Option[];
  categories: Option[];
  collections: Option[];
  justCreated?: boolean;
}) {
  const [state, formAction, saving] = useActionState(
    saveProduct,
    justCreated ? { ok: true, message: t.admin.products.saved } : EMPTY,
  );
  const formRef = useRef<HTMLFormElement>(null);

  const [brandId, setBrandId] = useState(values.brandId);
  const [categoryId, setCategoryId] = useState(values.categoryId);
  const [price, setPrice] = useState(values.priceAzn);
  const [creditPrice, setCreditPrice] = useState(values.creditPriceAzn);
  const [cashDiscount, setCashDiscount] = useState(values.cashDiscountAzn);
  const [creditDiscount, setCreditDiscount] = useState(values.creditDiscountAzn);
  const [stock, setStock] = useState(values.stock);
  const [trackStock, setTrackStock] = useState(values.trackStock);
  const [images, setImages] = useState<string[]>(values.images);
  const [uploadingCount, setUploadingCount] = useState(0);

  const err = (name: string) => state.errors?.[name];
  const otherErrors = Object.values(state.errors ?? {});

  // Uzun formada xətalı sahə ekrana gətirilsin
  useEffect(() => {
    if (!state.errors) return;
    formRef.current
      ?.querySelector('[aria-invalid="true"], [data-invalid="true"]')
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [state]);

  // `onSubmit` ilə göndəririk: React 19 `action` formasını sıfırlayır və xəta
  // olanda adminin yazdıqları itərdi.
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving || uploadingCount > 0) return;
    const data = new FormData(e.currentTarget);
    startTransition(() => formAction(data));
  }

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={submit}
      noValidate
      className="flex flex-col gap-6"
    >
      {values.id && <input type="hidden" name="id" value={values.id} />}
      {images.map((url) => (
        <input key={url} type="hidden" name="images" value={url} />
      ))}

      {brands.length === 0 && (
        <div className="border border-amber-600/40 bg-amber-50 px-4 py-3 font-sans text-xs leading-relaxed text-amber-900">
          <p className="font-medium">Hələ brend yoxdur — brendsiz məhsul saxlanmır.</p>
          <p className="mt-1">
            Aşağıda “Brend” sahəsinin altındakı <b>“Yeni brend”</b> düyməsi ilə elə buradaca
            yaradın, və ya{" "}
            <Link href="/admin/brands" className="underline">
              Brendlər
            </Link>{" "}
            bölməsinə keçin. Kateqoriyalar (
            <Link href="/admin/categories" className="underline">
              bölmə
            </Link>
            ) mütləq deyil.
          </p>
        </div>
      )}

      {/* əsas */}
      <Section title="Əsas məlumat">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label={t.admin.products.model} htmlFor="model" required error={err("model")}>
            <Input id="model" name="model" defaultValue={values.model} invalid={Boolean(err("model"))} />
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
          <TaxonomySelect
            kind="brand"
            name="brandId"
            label={t.admin.products.brand}
            required
            placeholder="Brend seçin"
            createLabel="Yeni brend"
            options={brands}
            value={brandId}
            onChange={setBrandId}
            error={err("brandId")}
          />
          <TaxonomySelect
            kind="category"
            name="categoryId"
            label={t.admin.products.category}
            placeholder="Kateqoriyasız"
            createLabel="Yeni kateqoriya"
            options={categories}
            value={categoryId}
            onChange={setCategoryId}
            error={err("categoryId")}
          />
          <Field label={t.product.reference} htmlFor="reference" error={err("reference")}>
            <Input id="reference" name="reference" defaultValue={values.reference} />
          </Field>
          <Field
            label={t.admin.products.slug}
            htmlFor="slug"
            hint={t.admin.products.slugHint}
            error={err("slug")}
          >
            {/* key: saxlanandan sonra yekun slug göstərilsin */}
            <Input key={values.slug} id="slug" name="slug" defaultValue={values.slug} />
          </Field>
        </div>
      </Section>

      {/* qiymətlər */}
      <Section title="Qiymət və endirim">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <MoneyField
            name="price"
            label="Nağd qiymət (₼)"
            required
            value={price}
            onChange={setPrice}
            error={err("priceQepik")}
          />
          <MoneyField
            name="cashDiscount"
            label="Nağd endirim (₼)"
            hint="Faiz yox, məbləğ"
            value={cashDiscount}
            onChange={setCashDiscount}
            error={err("cashDiscountQepik")}
          />
          <MoneyField
            name="creditPrice"
            label="Kredit qiyməti (₼)"
            required
            value={creditPrice}
            onChange={setCreditPrice}
            error={err("creditPriceQepik")}
          />
          <MoneyField
            name="creditDiscount"
            label="Kredit endirimi (₼)"
            hint="Faiz yox, məbləğ"
            value={creditDiscount}
            onChange={setCreditDiscount}
            error={err("creditDiscountQepik")}
          />
        </div>
        <PricePreview
          price={price}
          creditPrice={creditPrice}
          cashDiscount={cashDiscount}
          creditDiscount={creditDiscount}
        />
      </Section>

      {/* şəkillər */}
      <Section title={t.admin.products.images}>
        <ImageManager
          images={images}
          setImages={setImages}
          uploadingCount={uploadingCount}
          setUploadingCount={setUploadingCount}
          saving={saving}
          error={err("images")}
        />
      </Section>

      {/* ehtiyat və təsvir */}
      <Section title="Ehtiyat və təsvir">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label={t.admin.products.stock} htmlFor="stock" error={err("stock")}>
            <Input
              id="stock"
              name="stock"
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              invalid={Boolean(err("stock"))}
            />
            {trackStock && !(Number(stock) > 0) && (
              <p className="mt-1.5 font-sans text-[11px] text-amber-700">
                Ehtiyat 0 olduğu üçün saytda “Ehtiyatda yoxdur” görünəcək.
              </p>
            )}
          </Field>
          <div className="flex items-center sm:pt-6">
            <Checkbox
              id="trackStock"
              name="trackStock"
              checked={trackStock}
              onChange={(e) => setTrackStock(e.target.checked)}
              label={t.admin.products.trackStock}
            />
          </div>
          <Field
            label={t.admin.products.shortDesc}
            htmlFor="shortDesc"
            error={err("shortDesc")}
            className="sm:col-span-2"
          >
            <Input id="shortDesc" name="shortDesc" maxLength={300} defaultValue={values.shortDesc} />
          </Field>
          <Field
            label={t.admin.products.description}
            htmlFor="description"
            error={err("description")}
            className="sm:col-span-2"
          >
            <Textarea
              id="description"
              name="description"
              rows={6}
              maxLength={6000}
              defaultValue={values.description}
            />
          </Field>
        </div>
      </Section>

      {/* xüsusiyyətlər */}
      <Section title={t.admin.products.specs}>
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
          <Field
            label={`${t.product.specs.caseDiameter} (mm)`}
            htmlFor="caseDiameterMm"
            error={err("caseDiameterMm")}
          >
            <Input
              id="caseDiameterMm"
              name="caseDiameterMm"
              inputMode="decimal"
              defaultValue={values.caseDiameterMm}
              invalid={Boolean(err("caseDiameterMm"))}
            />
          </Field>
          <Field label={t.product.specs.caseMaterial} htmlFor="caseMaterial" error={err("caseMaterial")}>
            <Input id="caseMaterial" name="caseMaterial" maxLength={80} defaultValue={values.caseMaterial} />
          </Field>
          <Field label={t.product.specs.strapMaterial} htmlFor="strapMaterial" error={err("strapMaterial")}>
            <Input id="strapMaterial" name="strapMaterial" maxLength={80} defaultValue={values.strapMaterial} />
          </Field>
          <Field label={t.product.specs.glassType} htmlFor="glassType" error={err("glassType")}>
            <Input id="glassType" name="glassType" maxLength={80} defaultValue={values.glassType} />
          </Field>
          <Field
            label={t.product.specs.waterResistance}
            htmlFor="waterResistance"
            error={err("waterResistance")}
          >
            <Input
              id="waterResistance"
              name="waterResistance"
              maxLength={60}
              placeholder="100 m / 10 ATM"
              defaultValue={values.waterResistance}
            />
          </Field>
          <Field label={t.product.specs.dialColor} htmlFor="dialColor" error={err("dialColor")}>
            <Input
              id="dialColor"
              name="dialColor"
              maxLength={60}
              placeholder="qara / mavi / şampan"
              defaultValue={values.dialColor}
            />
          </Field>
          <Field
            label={`${t.product.specs.warranty} (ay)`}
            htmlFor="warrantyMonths"
            error={err("warrantyMonths")}
          >
            <Input
              id="warrantyMonths"
              name="warrantyMonths"
              type="number"
              inputMode="numeric"
              min="0"
              defaultValue={values.warrantyMonths}
              invalid={Boolean(err("warrantyMonths"))}
            />
          </Field>
        </div>
      </Section>

      {/* kolleksiyalar + nişanlar */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Section title={t.admin.nav.collections}>
          {collections.length === 0 ? (
            <p className="font-sans text-xs leading-relaxed text-muted">
              {t.admin.collections.empty}{" "}
              <Link href="/admin/collections" className="underline hover:text-gold-deep">
                Kolleksiyalar bölməsində
              </Link>{" "}
              yarada bilərsiniz (mütləq deyil).
            </p>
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
        </Section>

        <Section title={t.admin.products.flags}>
          <div className="flex flex-col gap-3">
            <Checkbox id="isActive" name="isActive" defaultChecked={values.isActive} label={t.admin.products.isActive} />
            <Checkbox id="isNew" name="isNew" defaultChecked={values.isNew} label={t.admin.products.isNew} />
            <Checkbox
              id="isBestseller"
              name="isBestseller"
              defaultChecked={values.isBestseller}
              label={t.admin.products.isBestseller}
            />
          </div>

          <h3 className="mb-4 mt-8 font-sans text-[11px] uppercase tracking-[0.2em] text-gold-deep">
            {t.admin.products.seo}
          </h3>
          <div className="flex flex-col gap-4">
            <Field label={t.admin.products.metaTitle} htmlFor="metaTitle" error={err("metaTitle")}>
              <Input id="metaTitle" name="metaTitle" maxLength={200} defaultValue={values.metaTitle} />
            </Field>
            <Field
              label={t.admin.products.metaDescription}
              htmlFor="metaDescription"
              error={err("metaDescription")}
            >
              <Textarea
                id="metaDescription"
                name="metaDescription"
                rows={3}
                maxLength={400}
                defaultValue={values.metaDescription}
              />
            </Field>
          </div>
        </Section>
      </div>

      {/* yapışqan saxlama paneli — mesaj həmişə düymənin yanında görünür */}
      <div className="sticky bottom-0 z-20 -mx-4 flex flex-col gap-2 border-t border-line bg-cream px-4 py-3 sm:mx-0 sm:border">
        {state.message && !saving && (
          <div
            role="status"
            className={cn(
              "flex items-start gap-2 font-sans text-xs",
              state.ok ? "text-emerald-700" : "text-red-700",
            )}
          >
            {state.ok ? (
              <Check size={14} strokeWidth={1.6} className="mt-0.5 shrink-0" />
            ) : (
              <AlertCircle size={14} strokeWidth={1.6} className="mt-0.5 shrink-0" />
            )}
            <span>
              {state.message}
              {otherErrors.length > 0 && <span className="mt-0.5 block">{otherErrors[0]}</span>}
            </span>
          </div>
        )}
        <Button type="submit" disabled={saving || uploadingCount > 0} className="w-full sm:w-fit">
          {uploadingCount > 0 ? "Şəkillər yüklənir…" : saving ? t.common.loading : t.common.save}
        </Button>
      </div>
    </form>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border border-line bg-cream p-4 sm:p-5">
      <h2 className="mb-5 font-sans text-[11px] uppercase tracking-[0.2em] text-gold-deep">{title}</h2>
      {children}
    </section>
  );
}

/* ------------------------------------------------------------ brend/kateqoriya */

function TaxonomySelect({
  kind,
  name,
  label,
  placeholder,
  createLabel,
  required,
  options,
  value,
  onChange,
  error,
}: {
  kind: "brand" | "category";
  name: string;
  label: string;
  placeholder: string;
  createLabel: string;
  required?: boolean;
  options: Option[];
  value: string;
  onChange: (id: string) => void;
  error?: string;
}) {
  const [added, setAdded] = useState<Option[]>([]);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const all = [...options, ...added.filter((a) => !options.some((o) => o.id === a.id))];

  async function create() {
    if (pending) return;
    setCreateError(null);
    setPending(true);
    try {
      const res = await quickCreateTaxonomy(kind, draft);
      if (res.ok) {
        setAdded((prev) => [...prev, { id: res.id, name: res.name }]);
        onChange(res.id);
        setDraft("");
        setOpen(false);
      } else setCreateError(res.message);
    } catch {
      setCreateError(t.errors.generalBody);
    } finally {
      setPending(false);
    }
  }

  return (
    <Field label={label} htmlFor={name} required={required} error={error}>
      <Select
        id={name}
        name={name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        invalid={Boolean(error)}
      >
        <option value="">{placeholder}</option>
        {all.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
      </Select>

      {open ? (
        <div className="mt-2 flex gap-2">
          <Input
            autoFocus
            value={draft}
            maxLength={120}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault();
              void create();
            }}
            placeholder="Adını yazın"
            aria-label={createLabel}
            className="min-w-0 py-2"
          />
          <Button type="button" size="sm" disabled={pending || draft.trim().length < 2} onClick={create}>
            {pending ? "…" : t.common.create}
          </Button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-1 inline-flex items-center gap-1.5 py-1.5 font-sans text-[11px] text-gold-deep hover:underline"
        >
          <Plus size={12} strokeWidth={1.6} />
          {createLabel}
        </button>
      )}
      {createError && (
        <p role="alert" className="mt-1.5 font-sans text-[11px] text-red-600">
          {createError}
        </p>
      )}
    </Field>
  );
}

/* --------------------------------------------------------------------- qiymət */

function MoneyField({
  name,
  label,
  hint,
  required,
  value,
  onChange,
  error,
}: {
  name: string;
  label: string;
  hint?: string;
  required?: boolean;
  value: string;
  onChange: (v: string) => void;
  error?: string;
}) {
  // "12," hələ yazılmaqdadır — sondakı ayırıcıya görə xəta göstərilmir
  const badFormat = value.trim() !== "" && parsePriceInput(value.replace(/[.,]\s*$/, "")) === null;
  const shown = error ?? (badFormat ? PRICE_FORMAT_MESSAGE : undefined);

  return (
    <Field label={label} htmlFor={name} hint={hint} required={required} error={shown}>
      <Input
        id={name}
        name={name}
        inputMode="decimal"
        autoComplete="off"
        placeholder="0"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        invalid={Boolean(shown)}
      />
    </Field>
  );
}

function PricePreview({
  price,
  creditPrice,
  cashDiscount,
  creditDiscount,
}: {
  price: string;
  creditPrice: string;
  cashDiscount: string;
  creditDiscount: string;
}) {
  const cashBase = parsePriceInput(price);
  const creditBase = parsePriceInput(creditPrice);
  const cashOff = parseDiscountInput(cashDiscount);
  const creditOff = parseDiscountInput(creditDiscount);

  const cashOk = Boolean(cashBase) && cashOff !== null && cashOff < (cashBase as number);
  const creditOk = Boolean(creditBase) && creditOff !== null && creditOff < (creditBase as number);
  const cashFinal = cashOk ? applyDiscount(cashBase as number, cashOff as number) : null;
  const creditFinal = creditOk ? applyDiscount(creditBase as number, creditOff as number) : null;

  return (
    <div className="mt-5 border border-line bg-sand p-4" aria-live="polite">
      <p className="font-sans text-[10px] uppercase tracking-[0.18em] text-muted">
        Saytda belə görünəcək
      </p>

      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <FinalPrice label="Nağd" base={cashBase} off={cashOff} final={cashFinal} />
        <FinalPrice label="Kreditlə" base={creditBase} off={creditOff} final={creditFinal} />
      </div>

      {creditFinal !== null && (
        <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {CREDIT_TERMS.map((months) => {
            const plan = monthlyPlan(creditFinal, months);
            return (
              <li key={months} className="border border-line bg-cream p-3 font-sans">
                <span className="block text-[10px] uppercase tracking-wider text-muted">
                  {months} ay
                </span>
                <span className="mt-1 block text-sm tabular-nums text-ink">
                  {formatAzn(plan.monthlyQepik)} / ay
                </span>
                {plan.lastQepik !== plan.monthlyQepik && (
                  <span className="mt-0.5 block text-[10px] tabular-nums text-muted">
                    son ay {formatAzn(plan.lastQepik)}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {cashFinal !== null && creditFinal !== null && creditFinal < cashFinal && (
        <p className="mt-3 font-sans text-[11px] text-amber-700">
          Diqqət: kredit qiyməti nağd qiymətdən aşağıdır.
        </p>
      )}
    </div>
  );
}

function FinalPrice({
  label,
  base,
  off,
  final,
}: {
  label: string;
  base: number | null;
  off: number | null;
  final: number | null;
}) {
  return (
    <div className="font-sans">
      <span className="block text-xs text-muted">{label}</span>
      {final === null ? (
        <span className="text-sm text-muted">
          {base && off !== null && off >= base ? "Endirim qiymətdən az olmalıdır" : "—"}
        </span>
      ) : (
        <span className="flex flex-wrap items-baseline gap-2">
          <span className="text-lg tabular-nums text-ink">{formatAzn(final)}</span>
          {off !== null && off > 0 && (
            <>
              <span className="text-xs tabular-nums text-muted line-through">{formatAzn(base)}</span>
              <span className="text-xs tabular-nums text-emerald-700">−{formatAzn(off)}</span>
            </>
          )}
        </span>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------- şəkillər */

function ImageManager({
  images,
  setImages,
  uploadingCount,
  setUploadingCount,
  saving,
  error,
}: {
  images: string[];
  setImages: React.Dispatch<React.SetStateAction<string[]>>;
  uploadingCount: number;
  setUploadingCount: React.Dispatch<React.SetStateAction<number>>;
  saving: boolean;
  error?: string;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [previews, setPreviews] = useState<{ key: string; src: string }[]>([]);
  const [urlDraft, setUrlDraft] = useState("");
  /** Bu formada yüklənmiş fayllar — çıxarılsa, anbardan da silinə bilər */
  const uploaded = useRef(new Set<string>());

  function remove(url: string) {
    setImages((prev) => prev.filter((u) => u !== url));
    // saxlama gedərkən silinmir; bazada istifadə olunan şəklə server toxunmur
    if (!saving && uploaded.current.has(url)) void discardUploadedImage(url).catch(() => {});
  }

  async function upload(files: File[]) {
    setProblems([]);
    const room = MAX_IMAGES - images.length - uploadingCount;
    const batch = files.slice(0, Math.max(0, room));
    if (files.length > batch.length) {
      setProblems([`Bir məhsula ən çox ${MAX_IMAGES} şəkil əlavə olunur.`]);
    }
    if (!batch.length) return;

    const queue = batch.map((file) => ({
      key: crypto.randomUUID?.() ?? `${file.name}-${Math.random()}`,
      src: URL.createObjectURL(file),
      file,
    }));
    setPreviews((prev) => [...prev, ...queue.map(({ key, src }) => ({ key, src }))]);
    setUploadingCount((n) => n + queue.length);

    // Bir-bir yüklənir ki, seçilmə ardıcıllığı qorunsun
    for (const item of queue) {
      let problem: string | null = null;
      try {
        const small = await compressImage(item.file, 1600, 0.82, { keepAlpha: true });
        if (small.size > MAX_UPLOAD_BYTES) {
          problem = "şəkil çox böyükdür (4 MB-dan az olmalıdır)";
        } else {
          const data = new FormData();
          data.append("file", small);
          const res = await uploadProductImage(data);
          if (res.ok) {
            uploaded.current.add(res.url);
            setImages((prev) => [...prev, res.url]);
          } else problem = res.message;
        }
      } catch {
        problem = "yüklənmədi, internet bağlantısını yoxlayın";
      }
      if (problem) setProblems((prev) => [...prev, `${item.file.name}: ${problem}`]);
      URL.revokeObjectURL(item.src);
      setPreviews((prev) => prev.filter((p) => p.key !== item.key));
      setUploadingCount((n) => n - 1);
    }
  }

  function addUrl() {
    const url = urlDraft.trim();
    if (!url) return;
    if (!isSafeImageUrl(url)) {
      setProblems(["Şəkil linki https:// ilə başlamalıdır."]);
      return;
    }
    setProblems([]);
    setImages((prev) =>
      prev.includes(url) || prev.length >= MAX_IMAGES ? prev : [...prev, url],
    );
    setUrlDraft("");
  }

  function move(index: number, to: number) {
    setImages((prev) => {
      if (to < 0 || to >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(to, 0, item);
      return next;
    });
  }

  const control =
    "flex h-9 flex-1 items-center justify-center text-ink transition-colors hover:bg-sand disabled:opacity-25";

  return (
    <div data-invalid={error ? "true" : undefined}>
      {(images.length > 0 || previews.length > 0) && (
        <ul className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {images.map((url, i) => (
            <li key={url} className="border border-line">
              <div className="relative aspect-square overflow-hidden bg-sand">
                <Image src={url} alt={`Şəkil ${i + 1}`} fill unoptimized sizes="160px" className="object-cover" />
                {i === 0 && (
                  <span className="absolute left-1 top-1 bg-cream/95 px-1.5 py-0.5 font-sans text-[9px] uppercase tracking-wider text-gold-deep">
                    Əsas
                  </span>
                )}
              </div>
              <div className="flex border-t border-line">
                <button
                  type="button"
                  className={control}
                  disabled={i === 0}
                  onClick={() => move(i, i - 1)}
                  aria-label="Sola çək"
                >
                  <ChevronLeft size={15} strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  className={control}
                  disabled={i === 0}
                  onClick={() => move(i, 0)}
                  aria-label="Əsas şəkil et"
                  title="Əsas şəkil et"
                >
                  <Star size={14} strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  className={control}
                  disabled={i === images.length - 1}
                  onClick={() => move(i, i + 1)}
                  aria-label="Sağa çək"
                >
                  <ChevronRight size={15} strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  className={cn(control, "text-red-700")}
                  onClick={() => remove(url)}
                  aria-label={t.admin.products.removeImage}
                >
                  <Trash2 size={14} strokeWidth={1.5} />
                </button>
              </div>
            </li>
          ))}
          {previews.map((p) => (
            <li key={p.key} className="border border-dashed border-line-strong">
              <div className="relative aspect-square overflow-hidden bg-sand">
                <Image src={p.src} alt="Yüklənən şəkil" fill unoptimized sizes="160px" className="object-cover opacity-40" />
                <span className="absolute inset-0 flex items-center justify-center font-sans text-[11px] text-ink">
                  {t.common.loading}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}

      <input
        ref={fileRef}
        id="imageFiles"
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/avif"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = "";
          void upload(files);
        }}
        className="sr-only"
        tabIndex={-1}
      />
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={images.length + uploadingCount >= MAX_IMAGES}
        onClick={() => fileRef.current?.click()}
      >
        <Upload size={13} strokeWidth={1.5} />
        {t.admin.products.imageUpload}
      </Button>
      <p className="mt-2 font-sans text-[11px] text-muted">
        Bir neçə şəkli birdən seçə bilərsiniz. İlk şəkil əsas şəkildir. Dəyişiklik “Yadda saxla”
        basandan sonra qüvvəyə minir.
      </p>

      <div className="mt-4 flex items-end gap-2">
        <Field label={t.admin.products.imageUrl} htmlFor="imageUrlDraft" className="min-w-0 flex-1">
          <Input
            id="imageUrlDraft"
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault();
              addUrl();
            }}
            placeholder="https://…"
            className="py-2"
          />
        </Field>
        <Button type="button" variant="outline" size="sm" onClick={addUrl} aria-label={t.admin.products.addImage}>
          <Plus size={14} strokeWidth={1.6} />
        </Button>
      </div>

      {(error || problems.length > 0) && (
        <ul role="alert" className="mt-3 space-y-1 font-sans text-xs text-red-600">
          {error && <li>{error}</li>}
          {problems.map((p, i) => (
            <li key={i}>{p}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
