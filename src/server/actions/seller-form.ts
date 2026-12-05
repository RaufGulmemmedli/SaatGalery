"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { CAPTCHA_FAILED_MESSAGE, CAPTCHA_FIELD, verifyCaptcha } from "@/lib/captcha";
import { generateRequestNo, monthlyPlan } from "@/lib/credit";
import { takeIpAttempt, TOO_MANY_MESSAGE } from "@/lib/login-guard";
import { SELLER_CODE_PATTERN } from "@/lib/seller-code";
import { savePrivateDocument } from "@/lib/storage";
import {
  creditRequestSchema,
  fieldErrors,
  type CreditRequestInput,
  type FieldErrors,
} from "@/lib/validators";
import {
  priceItems,
  readImage,
  readPayload,
  removeDocuments,
  type Priced,
} from "@/server/credit/intake";

/**
 * Satıcının müraciət forması (`/muraciet/{code}`): giriş tələb olunmur, sorğu
 * linkin sahibi olan satıcıya düşür. Hesabsız olduğu üçün IP və nömrə üzrə
 * məhdudiyyət, açarlar təyin edilibsə robot yoxlaması tətbiq olunur.
 */

export type SellerFormResult =
  | { ok: true; token: string }
  | {
      ok: false;
      code: "link" | "validation" | "cart" | "limit" | "server";
      message: string;
      errors?: FieldErrors;
    };

type Failure = Extract<SellerFormResult, { ok: false }>;

const MAX_PER_PHONE_PER_DAY = 3;
/** Uydurma nömrələrlə sel olmasın: bir satıcıya və bütün formalara gündəlik hədd */
const MAX_PER_SELLER_PER_DAY = 60;
const MAX_GUEST_PER_DAY = 200;
const DUPLICATE_WINDOW_MS = 2 * 60 * 1000;

const LIMIT_MESSAGE =
  "Bu nömrə ilə son 24 saatda artıq bir neçə sorğu göndərilib. Satıcınızla əlaqə saxlayın.";
const BUSY_MESSAGE = "Hazırda forma ilə sorğu qəbul edilmir. Satıcınızla əlaqə saxlayın.";
const SERVER_MESSAGE = "Sorğu göndərilmədi. Bir az sonra yenidən cəhd edin.";
const UNKNOWN_MESSAGE =
  "Sorğunun qəbul edildiyi təsdiqlənmədi. Yenidən göndərməzdən əvvəl satıcınızla dəqiqləşdirin.";

function failure(code: Failure["code"], message: string, errors?: FieldErrors): Failure {
  return { ok: false, code, message, errors };
}

/** Eyni məlumatla təkrar göndərişdə (iki dəfə klik, zəif şəbəkə) ilk sorğu qaytarılır */
async function findDuplicate(
  db: Prisma.TransactionClient,
  sellerId: string,
  data: CreditRequestInput,
  priced: Priced,
): Promise<string | null> {
  const recent = await db.creditRequest.findMany({
    where: {
      customerId: null,
      sellerId,
      phone: data.phone,
      status: "NEW",
      createdAt: { gte: new Date(Date.now() - DUPLICATE_WINDOW_MS) },
    },
    select: {
      trackToken: true,
      firstName: true,
      lastName: true,
      address: true,
      termMonths: true,
      creditTotalQepik: true,
      items: { select: { slug: true } },
      contacts: { select: { phone: true }, orderBy: { sortOrder: "asc" } },
    },
  });

  const same = recent.find(
    (r) =>
      r.firstName === data.firstName &&
      r.lastName === data.lastName &&
      r.address === data.address &&
      r.termMonths === data.termMonths &&
      r.creditTotalQepik === priced.creditTotalQepik &&
      r.items.map((i) => i.slug).join() === priced.lines.map((l) => l.slug).join() &&
      r.contacts.map((c) => c.phone).join() === data.contacts.map((c) => c.phone).join(),
  );
  return same?.trackToken ?? null;
}

function overLimit(db: Prisma.TransactionClient, phone: string) {
  return db.creditRequest
    .count({
      where: {
        customerId: null,
        phone,
        createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      },
    })
    .then((n) => n >= MAX_PER_PHONE_PER_DAY);
}

type Outcome = { kind: "created" | "duplicate"; token: string } | { kind: "limit" };

async function writeRequest(args: {
  sellerId: string;
  data: CreditRequestInput;
  priced: Priced;
  documents: { idFrontPath: string; idBackPath: string };
  /** COMMIT göndərilə biləcəyi andan `true` */
  progress: { commitPossible: boolean };
}): Promise<Outcome> {
  const { sellerId, data, priced, documents } = args;

  for (let attempt = 0; attempt < 5; attempt++) {
    const requestNo = generateRequestNo();
    try {
      return await prisma.$transaction(
        async (tx): Promise<Outcome> => {
          // Eyni nömrənin paralel göndərişləri növbəyə düzülür
          await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${data.phone}))`;

          const duplicate = await findDuplicate(tx, sellerId, data, priced);
          if (duplicate) return { kind: "duplicate", token: duplicate };
          if (await overLimit(tx, data.phone)) return { kind: "limit" };

          const created = await tx.creditRequest.create({
            data: {
              requestNo,
              sellerId,
              status: "NEW",
              paymentType: "CREDIT",
              firstName: data.firstName,
              lastName: data.lastName,
              phone: data.phone,
              address: data.address,
              ...documents,
              hasActiveDelay: data.hasActiveDelay === "yes",
              consentAt: new Date(),
              termMonths: data.termMonths,
              cashTotalQepik: priced.cashTotalQepik,
              creditTotalQepik: priced.creditTotalQepik,
              monthlyQepik: monthlyPlan(priced.creditTotalQepik, data.termMonths).monthlyQepik,
              items: { create: priced.lines },
              contacts: {
                create: data.contacts.map((c, i) => ({
                  name: c.name,
                  phone: c.phone,
                  relation: c.relation,
                  sortOrder: i,
                })),
              },
              events: {
                create: {
                  type: "CREATED",
                  status: "NEW",
                  actorKind: "CUSTOMER",
                  actorName: `${data.firstName} ${data.lastName}`,
                },
              },
            },
            select: { trackToken: true },
          });
          args.progress.commitPossible = true;
          return { kind: "created", token: created.trackToken };
        },
        { maxWait: 10_000, timeout: 20_000 },
      );
    } catch (error) {
      const collision =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002" &&
        String(error.meta?.target).includes("requestNo");
      if (!collision) throw error;
    }
  }
  throw new Error("Unikal sorğu nömrəsi yaradıla bilmədi.");
}

async function overDailyCap(sellerId: string): Promise<boolean> {
  const guest = { customerId: null, createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } };
  const [seller, all] = await Promise.all([
    prisma.creditRequest.count({ where: { ...guest, sellerId } }),
    prisma.creditRequest.count({ where: guest }),
  ]);
  return seller >= MAX_PER_SELLER_PER_DAY || all >= MAX_GUEST_PER_DAY;
}

/** FormData: `data` (JSON, `code` daxil), `idFront`, `idBack` */
export async function submitSellerForm(formData: FormData): Promise<SellerFormResult> {
  const stored: string[] = [];
  const progress = { commitPossible: false };

  try {
    if (!(formData instanceof FormData)) return failure("validation", SERVER_MESSAGE);
    const raw = readPayload(formData.get("data"));

    const code = typeof raw.code === "string" ? raw.code : "";
    const seller = SELLER_CODE_PATTERN.test(code)
      ? await prisma.seller.findFirst({ where: { code, isActive: true }, select: { id: true } })
      : null;
    if (!seller) {
      return failure("link", "Bu link artıq aktiv deyil. Satıcınızdan yeni link istəyin.");
    }
    if (!(await takeIpAttempt("apply")) || !(await takeIpAttempt("apply:day"))) {
      return failure("limit", TOO_MANY_MESSAGE);
    }

    const parsed = creditRequestSchema.safeParse(raw);
    const errors: FieldErrors = parsed.success ? {} : fieldErrors(parsed.error);
    if (errors.items) errors.items = "Saatı seçin.";

    const front = await readImage(formData.get("idFront"), "ön");
    const back = await readImage(formData.get("idBack"), "arxa");
    if (!front.ok) errors.idFront = front.message;
    if (!back.ok) errors.idBack = back.message;

    if (!parsed.success || !front.ok || !back.ok) {
      return failure("validation", "Bəzi məlumatlar düzgün deyil. İşarələnmiş sahələri yoxlayın.", errors);
    }
    const data = parsed.data;

    const priced = await priceItems(data.items, "CREDIT");
    if ("ok" in priced) {
      return failure("cart", "Seçdiyiniz saat hazırda satışda deyil. Başqa saat seçin.");
    }
    if (raw.expectedCreditTotalQepik !== priced.creditTotalQepik) {
      return failure("cart", "Qiymət dəyişib. Yeni məbləği yoxlayıb yenidən “Göndər” düyməsinə basın.");
    }

    // Token bir dəfəlikdir: sahə xətalarında xərclənməsin deyə yoxlamalardan sonra
    if (!(await verifyCaptcha(formData.get(CAPTCHA_FIELD)))) {
      return failure("validation", CAPTCHA_FAILED_MESSAGE);
    }

    // Fayl yükləməzdən əvvəl ucuz yoxlama (tranzaksiyada bir daha yoxlanılır)
    const duplicate = await findDuplicate(prisma, seller.id, data, priced);
    if (duplicate) return { ok: true, token: duplicate };
    if (await overLimit(prisma, data.phone)) return failure("limit", LIMIT_MESSAGE);
    if (await overDailyCap(seller.id)) return failure("limit", BUSY_MESSAGE);

    const ownerId = `guest${seller.id}`;
    const idFrontPath = await savePrivateDocument(ownerId, front.buf, front.kind);
    stored.push(idFrontPath);
    const idBackPath = await savePrivateDocument(ownerId, back.buf, back.kind);
    stored.push(idBackPath);

    const outcome = await writeRequest({
      sellerId: seller.id,
      data,
      priced,
      documents: { idFrontPath, idBackPath },
      progress,
    });

    if (outcome.kind !== "created") await removeDocuments(stored);
    if (outcome.kind === "limit") return failure("limit", LIMIT_MESSAGE);

    if (outcome.kind === "created") {
      for (const path of ["/admin", "/admin/requests", "/seller", "/seller/requests"]) {
        revalidatePath(path);
      }
    }
    return { ok: true, token: outcome.token };
  } catch (error) {
    console.error("[seller-form]", error);
    if (!stored.length) return failure("server", SERVER_MESSAGE);

    // Faylları yalnız sorğunun yazılmadığı dəqiq məlum olanda silmək olar
    if (!progress.commitPossible) {
      await removeDocuments(stored);
      return failure("server", SERVER_MESSAGE);
    }
    const saved = await prisma.creditRequest
      .findFirst({ where: { idFrontPath: stored[0] }, select: { trackToken: true } })
      .catch(() => null);
    if (saved) return { ok: true, token: saved.trackToken };
    console.error("[seller-form] nəticə qeyri-müəyyəndir, fayllar saxlanıldı", stored);
    return failure("server", UNKNOWN_MESSAGE);
  }
}
