/**
 * Seed — lokal test üçün.
 *
 * Yaradılır:
 *   1. İlk admin hesabı (SEED_ADMIN_* mühit dəyişənlərindən)
 *   2. Hüquqi səhifələrin QARALAMA şablonları
 *   3. SEED_DEMO_PRODUCTS="true" olduqda nümunə katalog
 *
 * VACİB: demo məhsullar `isDemo: true` ilə işarələnir və saytda "DEMO" nişanı
 * ilə göstərilir. Brend və model adları UYDURMADIR — real saat evlərinə aid
 * deyil, qiymət və xüsusiyyətlər də real deyil. Real inventarı admin paneldən
 * (CSV idxalı və ya əl ilə) yükləyib "Bütün demo məhsulları sil" düyməsi ilə
 * bu məlumatı təmizləyin.
 *
 * Rəy (Review) seed edilmir — uydurma müştəri rəyi yaradılmır.
 */

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { DEFAULT_PAGES, SITE_PAGE_SLUGS } from "../src/lib/content/defaults";

const prisma = new PrismaClient();

function slugify(input: string): string {
  const map: Record<string, string> = {
    ə: "e", Ə: "e", ı: "i", İ: "i", ö: "o", Ö: "o", ü: "u", Ü: "u",
    ğ: "g", Ğ: "g", ş: "s", Ş: "s", ç: "c", Ç: "c",
  };
  return input
    .split("")
    .map((c) => map[c] ?? c)
    .join("")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/* --------------------------------------------------------------- admin ---- */

async function seedAdmin() {
  const email = (process.env.SEED_ADMIN_EMAIL ?? "").trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD ?? "";
  const fullName = process.env.SEED_ADMIN_NAME ?? "Saat Gallery Admin";

  if (!email || !password) {
    console.warn(
      "[seed] SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD təyin edilməyib — admin hesabı yaradılmadı.",
    );
    return;
  }
  if (password.length < 8) {
    console.warn("[seed] SEED_ADMIN_PASSWORD ən azı 8 simvol olmalıdır — admin yaradılmadı.");
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.adminUser.upsert({
    where: { email },
    create: { email, fullName, passwordHash, role: "SUPERADMIN", isActive: true },
    update: { fullName, role: "SUPERADMIN", isActive: true },
  });

  console.log(`[seed] admin hazırdır: ${email}`);
}

/* ------------------------------------------------------------- səhifələr -- */

async function seedPages() {
  for (const slug of SITE_PAGE_SLUGS) {
    const page = DEFAULT_PAGES[slug];
    await prisma.sitePage.upsert({
      where: { slug },
      create: { slug, title: page.title, body: page.body, isDraft: true },
      update: {},
    });
  }
  console.log(`[seed] ${SITE_PAGE_SLUGS.length} hüquqi səhifə şablonu hazırdır (qaralama).`);
}

/* ------------------------------------------------------------ demo katalog */

const DEMO_BRANDS = [
  { name: "Aurum Genève", country: "İsveçrə", description: "Nümunə brend — klassik zərif modellər." },
  { name: "Meridian Co.", country: "Almaniya", description: "Nümunə brend — texniki və idman saatları." },
  { name: "Caldera", country: "İtaliya", description: "Nümunə brend — cəsur dizayn və rəngli siferblatlar." },
  { name: "Nordé", country: "Danimarka", description: "Nümunə brend — minimalist skandinav üslubu." },
  { name: "Strata", country: "Yaponiya", description: "Nümunə brend — dəqiq kvars və solar mexanizmlər." },
];

const DEMO_CATEGORIES = [
  { name: "Klassik", description: "Gündəlik və rəsmi geyimlə uyğun sadə modellər." },
  { name: "Dalğıc", description: "Yüksək suya davamlılıq, fırlanan bezel." },
  { name: "Xronoqraf", description: "Saniyəölçən funksiyası olan modellər." },
  { name: "İdman", description: "Yüngül, davamlı, aktiv istifadə üçün." },
  { name: "Smart", description: "Ağıllı funksiyalar və bildirişlər." },
];

const DEMO_COLLECTIONS = [
  { name: "Heritage", tagline: "Klassik formanın davamı", isFeatured: true },
  { name: "Deep Blue", tagline: "Su altı üçün hazırlanmış", isFeatured: true },
  { name: "Gold Edition", tagline: "Şampan qızılı detallar", isFeatured: true },
  { name: "Everyday", tagline: "Gündəlik rahatlıq", isFeatured: true },
];

type DemoProduct = {
  brand: string;
  model: string;
  category: string;
  collections: string[];
  priceAzn: number;
  oldPriceAzn?: number;
  stock: number;
  gender: "MALE" | "FEMALE" | "UNISEX";
  movement: "AUTOMATIC" | "MANUAL" | "QUARTZ" | "SOLAR" | "KINETIC" | "SMART";
  caseDiameterMm: number;
  caseMaterial: string;
  strapMaterial: string;
  glassType: string;
  waterResistance: string;
  dialColor: string;
  warrantyMonths: number;
  isNew?: boolean;
  isBestseller?: boolean;
  shortDesc: string;
};

const DEMO_PRODUCTS: DemoProduct[] = [
  {
    brand: "Aurum Genève", model: "Classique 39", category: "Klassik", collections: ["Heritage"],
    priceAzn: 2480, stock: 4, gender: "MALE", movement: "AUTOMATIC", caseDiameterMm: 39,
    caseMaterial: "Polad", strapMaterial: "Dəri", glassType: "Sapfir", waterResistance: "50 m / 5 ATM",
    dialColor: "Ağ", warrantyMonths: 24, isBestseller: true,
    shortDesc: "Nazik korpus, tətbiq olunmuş indekslər, gündəlik və rəsmi istifadə üçün.",
  },
  {
    brand: "Aurum Genève", model: "Classique Or 36", category: "Klassik", collections: ["Heritage", "Gold Edition"],
    priceAzn: 4190, oldPriceAzn: 4690, stock: 2, gender: "UNISEX", movement: "AUTOMATIC", caseDiameterMm: 36,
    caseMaterial: "Qızıl örtük", strapMaterial: "Dəri", glassType: "Sapfir", waterResistance: "30 m / 3 ATM",
    dialColor: "Şampan", warrantyMonths: 24,
    shortDesc: "Şampan siferblat və qızıl örtüklü korpus — zərif axşam modeli.",
  },
  {
    brand: "Aurum Genève", model: "Lune 34", category: "Klassik", collections: ["Heritage"],
    priceAzn: 2890, stock: 3, gender: "FEMALE", movement: "QUARTZ", caseDiameterMm: 34,
    caseMaterial: "Polad", strapMaterial: "Polad braslet", glassType: "Sapfir", waterResistance: "30 m / 3 ATM",
    dialColor: "Gümüşü", warrantyMonths: 24, isNew: true,
    shortDesc: "Kiçik korpus, incə braslet, yüngül gündəlik model.",
  },
  {
    brand: "Meridian Co.", model: "Profondo 300", category: "Dalğıc", collections: ["Deep Blue"],
    priceAzn: 3650, stock: 6, gender: "MALE", movement: "AUTOMATIC", caseDiameterMm: 42,
    caseMaterial: "Polad", strapMaterial: "Kauçuk", glassType: "Sapfir", waterResistance: "300 m / 30 ATM",
    dialColor: "Mavi", warrantyMonths: 36, isBestseller: true,
    shortDesc: "Bir istiqamətli fırlanan bezel, lüminessent indekslər, vintli taç.",
  },
  {
    brand: "Meridian Co.", model: "Profondo GMT", category: "Dalğıc", collections: ["Deep Blue"],
    priceAzn: 4320, stock: 3, gender: "MALE", movement: "AUTOMATIC", caseDiameterMm: 42,
    caseMaterial: "Polad", strapMaterial: "Polad braslet", glassType: "Sapfir", waterResistance: "200 m / 20 ATM",
    dialColor: "Qara", warrantyMonths: 36, isNew: true,
    shortDesc: "İkinci saat qurşağı göstəricisi ilə səyahət modeli.",
  },
  {
    brand: "Meridian Co.", model: "Tachy Chrono", category: "Xronoqraf", collections: ["Everyday"],
    priceAzn: 3180, oldPriceAzn: 3580, stock: 5, gender: "MALE", movement: "QUARTZ", caseDiameterMm: 41,
    caseMaterial: "Polad", strapMaterial: "Dəri", glassType: "Mineral", waterResistance: "100 m / 10 ATM",
    dialColor: "Antrasit", warrantyMonths: 24,
    shortDesc: "Üç sayğaclı xronoqraf, taximetr şkalası.",
  },
  {
    brand: "Caldera", model: "Rosso 40", category: "Xronoqraf", collections: ["Everyday"],
    priceAzn: 2150, stock: 7, gender: "UNISEX", movement: "QUARTZ", caseDiameterMm: 40,
    caseMaterial: "Polad", strapMaterial: "Kauçuk", glassType: "Mineral", waterResistance: "100 m / 10 ATM",
    dialColor: "Bordo", warrantyMonths: 24, isNew: true,
    shortDesc: "Bordo siferblat, kontrast əqrəblər — fərqlənən gündəlik model.",
  },
  {
    brand: "Caldera", model: "Verde Automatico", category: "Klassik", collections: ["Heritage"],
    priceAzn: 3940, stock: 2, gender: "MALE", movement: "AUTOMATIC", caseDiameterMm: 40,
    caseMaterial: "Polad", strapMaterial: "Dəri", glassType: "Sapfir", waterResistance: "50 m / 5 ATM",
    dialColor: "Yaşıl", warrantyMonths: 24, isBestseller: true,
    shortDesc: "Günəş şüalı yaşıl siferblat, açıq arxa qapaq.",
  },
  {
    brand: "Caldera", model: "Notte PVD", category: "İdman", collections: ["Everyday"],
    priceAzn: 2760, stock: 0, gender: "MALE", movement: "QUARTZ", caseDiameterMm: 44,
    caseMaterial: "Qara PVD polad", strapMaterial: "Kauçuk", glassType: "Mineral",
    waterResistance: "100 m / 10 ATM", dialColor: "Qara", warrantyMonths: 24,
    shortDesc: "Tam qara görünüş, iri korpus, yüksək oxunaqlılıq.",
  },
  {
    brand: "Nordé", model: "Linje 38", category: "Klassik", collections: ["Everyday"],
    priceAzn: 1290, stock: 12, gender: "UNISEX", movement: "QUARTZ", caseDiameterMm: 38,
    caseMaterial: "Polad", strapMaterial: "Dəri", glassType: "Mineral", waterResistance: "30 m / 3 ATM",
    dialColor: "Ağ", warrantyMonths: 24, isBestseller: true,
    shortDesc: "İndekssiz minimalist siferblat, nazik korpus.",
  },
  {
    brand: "Nordé", model: "Linje Mesh", category: "Klassik", collections: ["Everyday"],
    priceAzn: 1490, stock: 9, gender: "FEMALE", movement: "QUARTZ", caseDiameterMm: 32,
    caseMaterial: "Polad", strapMaterial: "Mesh braslet", glassType: "Mineral",
    waterResistance: "30 m / 3 ATM", dialColor: "Gümüşü", warrantyMonths: 24,
    shortDesc: "Mesh braslet, incə korpus, yüngül gündəlik seçim.",
  },
  {
    brand: "Nordé", model: "Skygge Gold", category: "Klassik", collections: ["Gold Edition"],
    priceAzn: 1890, oldPriceAzn: 2190, stock: 4, gender: "FEMALE", movement: "QUARTZ",
    caseDiameterMm: 34, caseMaterial: "Qızıl örtük", strapMaterial: "Mesh braslet",
    glassType: "Mineral", waterResistance: "30 m / 3 ATM", dialColor: "Şampan", warrantyMonths: 24,
    shortDesc: "Şampan ton, qızıl örtüklü mesh braslet.",
  },
  {
    brand: "Strata", model: "Solar Field", category: "İdman", collections: ["Everyday"],
    priceAzn: 1760, stock: 10, gender: "UNISEX", movement: "SOLAR", caseDiameterMm: 40,
    caseMaterial: "Titan", strapMaterial: "Tekstil", glassType: "Sapfir",
    waterResistance: "100 m / 10 ATM", dialColor: "Qara", warrantyMonths: 24, isNew: true,
    shortDesc: "Günəş enerjisi ilə işləyir — batareya dəyişdirmək lazım deyil.",
  },
  {
    brand: "Strata", model: "Kinetic Diver", category: "Dalğıc", collections: ["Deep Blue"],
    priceAzn: 2340, stock: 5, gender: "MALE", movement: "KINETIC", caseDiameterMm: 43,
    caseMaterial: "Polad", strapMaterial: "Polad braslet", glassType: "Mineral",
    waterResistance: "200 m / 20 ATM", dialColor: "Mavi", warrantyMonths: 24,
    shortDesc: "Hərəkət enerjisi ilə dolan mexanizm, dalğıc bezel.",
  },
  {
    brand: "Strata", model: "Pulse Smart", category: "Smart", collections: ["Everyday"],
    priceAzn: 980, stock: 15, gender: "UNISEX", movement: "SMART", caseDiameterMm: 44,
    caseMaterial: "Alüminium", strapMaterial: "Silikon", glassType: "Mineral",
    waterResistance: "50 m / 5 ATM", dialColor: "Qara", warrantyMonths: 12, isNew: true,
    shortDesc: "Bildiriş, addım və nəbz izləmə — gündəlik aktiv istifadə üçün.",
  },
  {
    brand: "Aurum Genève", model: "Manuel 1952", category: "Klassik", collections: ["Heritage"],
    priceAzn: 5680, stock: 1, gender: "MALE", movement: "MANUAL", caseDiameterMm: 37,
    caseMaterial: "Polad", strapMaterial: "Dəri", glassType: "Sapfir", waterResistance: "30 m / 3 ATM",
    dialColor: "Qəhvəyi", warrantyMonths: 36,
    shortDesc: "Əl ilə qurulan mexanizm, nazik korpus, vintage ilham.",
  },
  {
    brand: "Meridian Co.", model: "Terra Titan", category: "İdman", collections: ["Everyday"],
    priceAzn: 3090, stock: 6, gender: "MALE", movement: "AUTOMATIC", caseDiameterMm: 41,
    caseMaterial: "Titan", strapMaterial: "Kauçuk", glassType: "Sapfir",
    waterResistance: "100 m / 10 ATM", dialColor: "Antrasit", warrantyMonths: 36,
    shortDesc: "Yüngül titan korpus, uzunmüddətli rahat istifadə.",
  },
  {
    brand: "Caldera", model: "Azzurro 36", category: "Klassik", collections: ["Deep Blue", "Everyday"],
    priceAzn: 1680, stock: 8, gender: "FEMALE", movement: "QUARTZ", caseDiameterMm: 36,
    caseMaterial: "Polad", strapMaterial: "Dəri", glassType: "Mineral", waterResistance: "50 m / 5 ATM",
    dialColor: "Mavi", warrantyMonths: 24,
    shortDesc: "Dərin mavi siferblat, kiçik korpus, gündəlik model.",
  },
];

async function seedDemoCatalog() {
  const brandIds = new Map<string, string>();
  for (const [i, b] of DEMO_BRANDS.entries()) {
    const slug = slugify(b.name);
    const row = await prisma.brand.upsert({
      where: { slug },
      create: { ...b, slug, sortOrder: i, isDemo: true },
      update: { isDemo: true },
    });
    brandIds.set(b.name, row.id);
  }

  const categoryIds = new Map<string, string>();
  for (const [i, c] of DEMO_CATEGORIES.entries()) {
    const slug = slugify(c.name);
    const row = await prisma.category.upsert({
      where: { slug },
      create: { ...c, slug, sortOrder: i, isDemo: true },
      update: { isDemo: true },
    });
    categoryIds.set(c.name, row.id);
  }

  const collectionIds = new Map<string, string>();
  for (const [i, c] of DEMO_COLLECTIONS.entries()) {
    const slug = slugify(c.name);
    const row = await prisma.collection.upsert({
      where: { slug },
      create: { ...c, slug, sortOrder: i, isDemo: true },
      update: { isDemo: true },
    });
    collectionIds.set(c.name, row.id);
  }

  for (const p of DEMO_PRODUCTS) {
    const slug = slugify(`${p.brand}-${p.model}`);
    const brandId = brandIds.get(p.brand);
    const categoryId = categoryIds.get(p.category);
    if (!brandId) continue;

    const data = {
      slug,
      model: p.model,
      brandId,
      categoryId: categoryId ?? null,
      shortDesc: p.shortDesc,
      description:
        `${p.shortDesc}\n\nBu NÜMUNƏ (demo) məhsuldur — qiymət, ehtiyat və texniki ` +
        `xüsusiyyətlər real deyil. Real inventar yükləndikdən sonra bu yazı silinir.`,
      priceQepik: Math.round(p.priceAzn * 100),
      oldPriceQepik: p.oldPriceAzn ? Math.round(p.oldPriceAzn * 100) : null,
      stock: p.stock,
      trackStock: true,
      gender: p.gender,
      movement: p.movement,
      caseDiameterMm: p.caseDiameterMm,
      caseMaterial: p.caseMaterial,
      strapMaterial: p.strapMaterial,
      glassType: p.glassType,
      waterResistance: p.waterResistance,
      dialColor: p.dialColor,
      warrantyMonths: p.warrantyMonths,
      isNew: p.isNew ?? false,
      isBestseller: p.isBestseller ?? false,
      isActive: true,
      isDemo: true,
      salesCount: p.isBestseller ? 20 + Math.floor(Math.random() * 30) : 0,
    };

    const product = await prisma.product.upsert({
      where: { slug },
      create: data,
      update: data,
    });

    await prisma.productCollection.deleteMany({ where: { productId: product.id } });
    const links = p.collections
      .map((name) => collectionIds.get(name))
      .filter((id): id is string => Boolean(id))
      .map((collectionId) => ({ productId: product.id, collectionId }));

    if (links.length) {
      await prisma.productCollection.createMany({ data: links, skipDuplicates: true });
    }
  }

  console.log(
    `[seed] demo katalog: ${DEMO_BRANDS.length} brend, ${DEMO_CATEGORIES.length} kateqoriya, ` +
      `${DEMO_COLLECTIONS.length} kolleksiya, ${DEMO_PRODUCTS.length} məhsul (hamısı isDemo=true).`,
  );
}

/* ------------------------------------------------------------------ main -- */

async function main() {
  await seedAdmin();
  await seedPages();

  if ((process.env.SEED_DEMO_PRODUCTS ?? "true") === "true") {
    await seedDemoCatalog();
  } else {
    console.log("[seed] SEED_DEMO_PRODUCTS=false — demo katalog atlandı.");
  }

  console.log("[seed] hazırdır.");
}

main()
  .catch((e) => {
    console.error("[seed] xəta:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
