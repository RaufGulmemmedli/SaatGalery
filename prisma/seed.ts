/**
 * Seed: ilk admin hesabı və hüquqi səhifələrin qaralama şablonları.
 * Məhsul, marka və kateqoriyalar yalnız admin paneldən əlavə olunur.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { DEFAULT_PAGES, SITE_PAGE_SLUGS } from "../src/lib/content/defaults";

const prisma = new PrismaClient();

async function seedAdmin() {
  const email = (process.env.SEED_ADMIN_EMAIL ?? "").trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD ?? "";
  const fullName = process.env.SEED_ADMIN_NAME ?? "Saat Gallery Admin";

  if (!email || password.length < 8) {
    console.warn("[seed] SEED_ADMIN_EMAIL və ən azı 8 simvollu SEED_ADMIN_PASSWORD lazımdır.");
    return;
  }

  await prisma.adminUser.upsert({
    where: { email },
    create: {
      email,
      fullName,
      passwordHash: await bcrypt.hash(password, 12),
      role: "SUPERADMIN",
      isActive: true,
    },
    // Mövcud hesaba toxunulmur: seed deaktiv edilmiş admini geri qaytarmamalıdır
    update: {},
  });
  console.log(`[seed] admin hazırdır: ${email}`);
}

async function seedPages() {
  for (const slug of SITE_PAGE_SLUGS) {
    const page = DEFAULT_PAGES[slug];
    await prisma.sitePage.upsert({
      where: { slug },
      create: { slug, title: page.title, body: page.body, isDraft: true },
      update: {},
    });
  }
  console.log(`[seed] ${SITE_PAGE_SLUGS.length} səhifə şablonu hazırdır (qaralama).`);
}

async function main() {
  await seedAdmin();
  await seedPages();
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
