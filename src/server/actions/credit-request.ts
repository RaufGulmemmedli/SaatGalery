"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AuthError, requireCustomer, type CustomerSession } from "@/lib/auth";
import {
  cashOrderSchema,
  creditRequestSchema,
  fieldErrors,
  type CashOrderInput,
  type CreditRequestInput,
  type FieldErrors,
} from "@/lib/validators";
import { generateRequestNo, monthlyPlan } from "@/lib/credit";
import { getReferral, type Referral } from "@/lib/referral";
import { savePrivateDocument } from "@/lib/storage";
import {
  priceItems,
  readImage,
  readPayload,
  removeDocuments,
  type Priced,
} from "@/server/credit/intake";
import { resolveSellerId } from "@/server/seller-attribution";

export type SubmitCreditRequestResult =
  | { ok: true; requestNo: string }
  | {
      ok: false;
      code: "auth" | "validation" | "cart" | "limit" | "server";
      message: string;
      errors?: FieldErrors;
    };

type Failure = Extract<SubmitCreditRequestResult, { ok: false }>;

/** Sui-istifadəyə qarşı: bir müştəri 24 saatda ən çox bu qədər sorğu göndərə bilər. */
const MAX_REQUESTS_PER_DAY = 5;
/** Bu müddətdə eyni məzmunlu ikinci göndəriş təsadüfi təkrar sayılır. */
const DUPLICATE_WINDOW_MS = 2 * 60 * 1000;

const LIMIT_MESSAGE = `Son 24 saatda ${MAX_REQUESTS_PER_DAY} sorğu göndərmisiniz. Satıcının zəngini gözləyin və ya sabah yenidən cəhd edin.`;
const SERVER_MESSAGE = "Sorğu göndərilmədi. Bir az sonra yenidən cəhd edin.";
const UNKNOWN_MESSAGE =
  "Sorğunun qəbul edildiyi təsdiqlənmədi. Əvvəlcə “Hesabım” bölməsində yoxlayın, orada görünmürsə yenidən göndərin.";

function failure(code: Failure["code"], message: string, errors?: FieldErrors): Failure {
  return { ok: false, code, message, errors };
}

/** Yoxlanılmış sorğu: nağd alışda yalnız əsas sahələr var. */
type Order =
  | { paymentType: "CASH"; data: CashOrderInput }
  | { paymentType: "CREDIT"; data: CreditRequestInput };

const itemsKey = (items: { slug: string; quantity: number }[]) =>
  items.map((i) => `${i.slug}:${i.quantity}`).sort().join("|");

async function findDuplicate(
  db: Prisma.TransactionClient,
  customerId: string,
  order: Order,
  priced: Priced,
): Promise<string | null> {
  const { data } = order;
  const recent = await db.creditRequest.findMany({
    where: {
      customerId,
      paymentType: order.paymentType,
      status: "NEW",
      createdAt: { gte: new Date(Date.now() - DUPLICATE_WINDOW_MS) },
    },
    select: {
      requestNo: true,
      firstName: true,
      lastName: true,
      phone: true,
      address: true,
      hasActiveDelay: true,
      termMonths: true,
      cashTotalQepik: true,
      creditTotalQepik: true,
      items: { select: { slug: true, quantity: true } },
      contacts: { select: { phone: true, relation: true }, orderBy: { sortOrder: "asc" } },
    },
  });

  const contactsKey = (list: { phone: string; relation: string }[]) =>
    list.map((c) => `${c.phone}:${c.relation}`).join("|");
  const key = itemsKey(priced.lines);

  const same = recent.find(
    (r) =>
      r.firstName === data.firstName &&
      r.lastName === data.lastName &&
      r.phone === data.phone &&
      r.address === data.address &&
      itemsKey(r.items) === key &&
      (order.paymentType === "CASH"
        ? r.cashTotalQepik === priced.cashTotalQepik
        : r.hasActiveDelay === (order.data.hasActiveDelay === "yes") &&
          r.termMonths === order.data.termMonths &&
          r.creditTotalQepik === priced.creditTotalQepik &&
          contactsKey(r.contacts) === contactsKey(order.data.contacts)),
  );
  return same?.requestNo ?? null;
}

function overLimit(db: Prisma.TransactionClient, customerId: string) {
  return db.creditRequest
    .count({
      where: { customerId, createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
    })
    .then((n) => n >= MAX_REQUESTS_PER_DAY);
}

type Outcome = { kind: "created" | "duplicate"; requestNo: string } | { kind: "limit" };

async function writeRequest(args: {
  customer: CustomerSession;
  referral: Referral | null;
  order: Order;
  priced: Priced;
  /** Nağd alışda vəsiqə yoxdur */
  documents: { idFrontPath: string; idBackPath: string } | null;
  /** COMMIT göndərilə biləcəyi andan `true` — bundan sonrakı xətada nəticə qeyri-müəyyəndir */
  progress: { commitPossible: boolean };
}): Promise<Outcome> {
  const { customer, order, priced } = args;
  const { data } = order;
  const credit = order.paymentType === "CREDIT" ? order.data : null;

  for (let attempt = 0; attempt < 5; attempt++) {
    const requestNo = generateRequestNo();
    try {
      return await prisma.$transaction(
        async (tx): Promise<Outcome> => {
          // Eyni müştərinin paralel göndərişləri növbəyə düzülür (iki dəfə klik, iki tab).
          await tx.$queryRaw`SELECT "id" FROM "Customer" WHERE "id" = ${customer.id} FOR UPDATE`;

          const duplicate = await findDuplicate(tx, customer.id, order, priced);
          if (duplicate) return { kind: "duplicate", requestNo: duplicate };
          if (await overLimit(tx, customer.id)) return { kind: "limit" };

          // Sətir kilidlidir: admin köçürməsi ilə yarış yaranmır.
          const { sellerId, fromLink } = await resolveSellerId(tx, customer.id, args.referral);

          await tx.creditRequest.create({
            data: {
              requestNo,
              customerId: customer.id,
              sellerId,
              status: "NEW",
              paymentType: order.paymentType,
              firstName: data.firstName,
              lastName: data.lastName,
              phone: data.phone,
              address: data.address,
              idFrontPath: args.documents?.idFrontPath,
              idBackPath: args.documents?.idBackPath,
              hasActiveDelay: credit?.hasActiveDelay === "yes",
              consentAt: new Date(),
              termMonths: credit?.termMonths,
              cashTotalQepik: priced.cashTotalQepik,
              creditTotalQepik: priced.creditTotalQepik,
              monthlyQepik: credit
                ? monthlyPlan(priced.creditTotalQepik, credit.termMonths).monthlyQepik
                : null,
              items: { create: priced.lines },
              contacts: {
                create: (credit?.contacts ?? []).map((c, i) => ({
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
                  actorId: customer.id,
                  actorName: customer.fullName,
                },
              },
            },
          });
          // Link ilə gəlib göndərən müştəri həmin satıcıya bağlanır.
          if (fromLink) {
            await tx.customer.update({ where: { id: customer.id }, data: { sellerId } });
          }
          args.progress.commitPossible = true;
          return { kind: "created", requestNo };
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

/**
 * Kredit sorğusu və ya nağd sifariş yaradır (`data.paymentType`).
 * FormData: `data` (JSON), kredit üçün əlavə olaraq `idFront`, `idBack` (fayllar).
 * Ehtiyat azaldılmır — sorğu hələ satış deyil.
 */
export async function submitCreditRequest(formData: FormData): Promise<SubmitCreditRequestResult> {
  const stored: string[] = [];
  const progress = { commitPossible: false };

  try {
    const customer = await requireCustomer();
    if (!(formData instanceof FormData)) return failure("validation", SERVER_MESSAGE);

    const raw = readPayload(formData.get("data"));
    const cash = raw.paymentType === "CASH";
    const parsed = cash ? cashOrderSchema.safeParse(raw) : creditRequestSchema.safeParse(raw);
    const errors: FieldErrors = parsed.success ? {} : fieldErrors(parsed.error);
    if (errors.items) errors.items = "Səbəti yoxlayın: bir sorğuda 1–20 müxtəlif model ola bilər.";

    // Nağd alışda vəsiqə şəkli istənilmir və göndərilsə də saxlanılmır.
    const front = cash ? null : await readImage(formData.get("idFront"), "ön");
    const back = cash ? null : await readImage(formData.get("idBack"), "arxa");
    if (front && !front.ok) errors.idFront = front.message;
    if (back && !back.ok) errors.idBack = back.message;

    if (!cash && parsed.success) {
      (parsed.data as CreditRequestInput).contacts.forEach((c, i) => {
        if (c.phone === customer.phone) {
          errors[`contacts.${i}.phone`] = "Öz nömrənizi yox, başqa şəxsin nömrəsini yazın.";
        }
      });
    }

    if (!parsed.success || Object.keys(errors).length > 0) {
      return failure("validation", "Bəzi məlumatlar düzgün deyil. İşarələnmiş sahələri yoxlayın.", errors);
    }
    const order: Order = cash
      ? { paymentType: "CASH", data: parsed.data as CashOrderInput }
      : { paymentType: "CREDIT", data: parsed.data as CreditRequestInput };

    const priced = await priceItems(order.data.items, order.paymentType);
    if ("ok" in priced) return priced;

    // Müştərinin gördüyü məbləğ serverdəkindən fərqlidirsə, səssizcə qəbul edilmir.
    if (
      raw.expectedCashTotalQepik !== priced.cashTotalQepik ||
      (!cash && raw.expectedCreditTotalQepik !== priced.creditTotalQepik)
    ) {
      return failure("cart", "Qiymət dəyişib. Yeni məbləği yoxlayıb yenidən “Göndər” düyməsinə basın.");
    }

    // Fayl yükləməzdən əvvəl ucuz yoxlama (tranzaksiyada bir daha yoxlanılır).
    const duplicate = await findDuplicate(prisma, customer.id, order, priced);
    if (duplicate) return { ok: true, requestNo: duplicate };
    if (await overLimit(prisma, customer.id)) return failure("limit", LIMIT_MESSAGE);

    const referral = await getReferral();

    let documents: { idFrontPath: string; idBackPath: string } | null = null;
    if (front?.ok && back?.ok) {
      const idFrontPath = await savePrivateDocument(customer.id, front.buf, front.kind);
      stored.push(idFrontPath);
      const idBackPath = await savePrivateDocument(customer.id, back.buf, back.kind);
      stored.push(idBackPath);
      documents = { idFrontPath, idBackPath };
    }

    const outcome = await writeRequest({ customer, referral, order, priced, documents, progress });

    if (outcome.kind !== "created") await removeDocuments(stored);
    if (outcome.kind === "limit") return failure("limit", LIMIT_MESSAGE);

    if (outcome.kind === "created") {
      for (const path of ["/admin", "/admin/requests", "/seller", "/seller/requests", "/account"]) {
        revalidatePath(path);
      }
    }
    return { ok: true, requestNo: outcome.requestNo };
  } catch (error) {
    if (error instanceof AuthError) {
      return failure("auth", "Sessiyanız bitib. Yenidən daxil olun — səbətiniz yadda qalacaq.");
    }
    console.error("[credit-request]", error);

    // Nağd sifarişdə fayl yoxdur: COMMIT göndərilibsə nəticə qeyri-müəyyəndir
    if (!stored.length && progress.commitPossible) return failure("server", UNKNOWN_MESSAGE);

    if (stored.length) {
      // Faylları yalnız sorğunun yazılmadığı dəqiq məlum olanda silmək olar.
      if (!progress.commitPossible) {
        await removeDocuments(stored);
      } else {
        // Yazı bazaya düşübsə (cavab yolda itibsə) uğur qaytarılır.
        const saved = await prisma.creditRequest
          .findFirst({ where: { idFrontPath: stored[0] }, select: { requestNo: true } })
          .catch(() => null);
        if (saved) return { ok: true, requestNo: saved.requestNo };
        console.error("[credit-request] nəticə qeyri-müəyyəndir, fayllar saxlanıldı", stored);
        return failure("server", UNKNOWN_MESSAGE);
      }
    }
    return failure("server", SERVER_MESSAGE);
  }
}
