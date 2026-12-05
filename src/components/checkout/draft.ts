/**
 * Kredit formasının klient tərəfdəki vəziyyəti və addım-addım yoxlanması.
 * Server (`submitCreditRequest`) hər şeyi yenidən yoxlayır — bu yalnız rahatlıqdır.
 */
import type { PaymentType } from "@prisma/client";
import { cashOrderSchema, creditContactSchema, type FieldErrors } from "@/lib/validators";
import { normalizePhone } from "@/lib/utils";

export type Step = 1 | 2 | 3;
export type PhotoSide = "idFront" | "idBack";
export type Photos = Record<PhotoSide, File | null>;

export type ContactDraft = { name: string; phone: string; relation: string };

export type Draft = {
  firstName: string;
  lastName: string;
  phone: string;
  address: string;
  contacts: [ContactDraft, ContactDraft];
  hasActiveDelay: "" | "yes" | "no";
};

export type CheckoutCustomer = {
  id: string;
  firstName: string;
  lastName: string;
  /** +994XXXXXXXXX */
  phone: string;
};

/** +994501234567 → 050 123 45 67 */
export function localPhone(phone: string): string {
  const m = /^\+994(\d{2})(\d{3})(\d{2})(\d{2})$/.exec(phone);
  return m ? `0${m[1]} ${m[2]} ${m[3]} ${m[4]}` : phone;
}

export function initialDraft(customer: CheckoutCustomer): Draft {
  return {
    firstName: customer.firstName,
    lastName: customer.lastName,
    phone: localPhone(customer.phone),
    address: "",
    contacts: [
      { name: "", phone: "", relation: "" },
      { name: "", phone: "", relation: "" },
    ],
    hasActiveDelay: "",
  };
}

/* ------------------------------------------------------------------ yaddaş -- */

// Yazılan mətn səhifə yenilənsə də qalsın deyə sessionStorage-də (tab bağlananda silinir).
const storageKey = (customerId: string) => `sg-credit-draft:${customerId}`;

export function loadDraft(customer: CheckoutCustomer): Draft {
  const base = initialDraft(customer);
  try {
    const raw = sessionStorage.getItem(storageKey(customer.id));
    if (!raw) return base;
    const saved = JSON.parse(raw) as Partial<Draft>;
    const text = (v: unknown, fallback: string) => (typeof v === "string" ? v : fallback);
    const contact = (i: 0 | 1): ContactDraft => ({
      name: text(saved.contacts?.[i]?.name, ""),
      phone: text(saved.contacts?.[i]?.phone, ""),
      relation: text(saved.contacts?.[i]?.relation, ""),
    });
    return {
      firstName: text(saved.firstName, base.firstName),
      lastName: text(saved.lastName, base.lastName),
      phone: text(saved.phone, base.phone),
      address: text(saved.address, ""),
      contacts: [contact(0), contact(1)],
      hasActiveDelay:
        saved.hasActiveDelay === "yes" || saved.hasActiveDelay === "no" ? saved.hasActiveDelay : "",
    };
  } catch {
    return base;
  }
}

export function saveDraft(customerId: string, draft: Draft): void {
  try {
    sessionStorage.setItem(storageKey(customerId), JSON.stringify(draft));
  } catch {
    /* yaddaş bağlıdırsa forma yenə işləyir */
  }
}

// Vəsiqə şəkilləri diskə YAZILMIR — yalnız yaddaşda (səbətə baxıb qayıdanda itməsin).
let photoMemory: { customerId: string; photos: Photos } | null = null;

export function recallPhotos(customerId: string): Photos {
  return photoMemory?.customerId === customerId
    ? photoMemory.photos
    : { idFront: null, idBack: null };
}

export function rememberPhoto(customerId: string, side: PhotoSide, file: File | null): void {
  photoMemory = { customerId, photos: { ...recallPhotos(customerId), [side]: file } };
  try {
    sessionStorage.setItem(photoMarkKey(customerId), "1");
  } catch {
    /* vacib deyil */
  }
}

// Yalnız "şəkil seçilmişdi" qeydi — şəklin özü yox.
const photoMarkKey = (customerId: string) => `sg-credit-photos:${customerId}`;

/** Şəkil seçilmişdi, amma səhifə yenidən yükləndiyi üçün yaddaşda qalmayıb */
export function photosWereLost(customerId: string): boolean {
  if (photoMemory?.customerId === customerId) return false;
  try {
    return sessionStorage.getItem(photoMarkKey(customerId)) !== null;
  } catch {
    return false;
  }
}

export function forgetCheckout(customerId: string): void {
  photoMemory = null;
  try {
    sessionStorage.removeItem(storageKey(customerId));
    sessionStorage.removeItem(photoMarkKey(customerId));
  } catch {
    /* vacib deyil */
  }
}

/* ------------------------------------------------------------------ yoxlama -- */

export function validateStep(
  step: Step,
  draft: Draft,
  photos: Photos,
  consent: boolean,
  accountPhone: string,
  payment: PaymentType,
): FieldErrors {
  const errors: FieldErrors = {};
  const cash = payment === "CASH";

  if (step === 1) {
    for (const key of ["firstName", "lastName", "phone", "address"] as const) {
      const result = cashOrderSchema.shape[key].safeParse(draft[key]);
      if (!result.success) errors[key] = result.error.issues[0].message;
    }
  }

  // Nağd alış bir addımdır: əsas sahələr və razılıq
  if (cash) {
    if (step === 1 && !consent) errors.consent = "Davam etmək üçün razılıq verin.";
    return errors;
  }

  if (step === 1) {
    if (!photos.idFront) errors.idFront = "Vəsiqənin ön üzünün şəklini əlavə edin.";
    if (!photos.idBack) errors.idBack = "Vəsiqənin arxa üzünün şəklini əlavə edin.";
  }

  if (step === 2) {
    const seen = new Set([normalizePhone(draft.phone)]);
    draft.contacts.forEach((contact, i) => {
      const result = creditContactSchema.safeParse(contact);
      if (!result.success) {
        for (const issue of result.error.issues) {
          const key = `contacts.${i}.${String(issue.path[0])}`;
          errors[key] ??= issue.message;
        }
      }
      if (!contact.phone.trim() || errors[`contacts.${i}.phone`]) return;
      const phone = normalizePhone(contact.phone);
      if (phone === accountPhone) {
        errors[`contacts.${i}.phone`] = "Öz nömrənizi yox, başqa şəxsin nömrəsini yazın.";
      } else if (seen.has(phone)) {
        errors[`contacts.${i}.phone`] = "Nömrələr bir-birindən fərqli olmalıdır.";
      }
      seen.add(phone);
    });
  }

  if (step === 3) {
    if (!draft.hasActiveDelay) errors.hasActiveDelay = "Bəli və ya Xeyr seçin.";
    if (!consent) errors.consent = "Davam etmək üçün razılıq verin.";
  }

  return errors;
}

/** Server xətasının hansı addıma aid olduğunu tapır */
export function stepOfError(key: string): Step {
  if (["firstName", "lastName", "phone", "address", "idFront", "idBack"].includes(key)) return 1;
  if (key.startsWith("contacts")) return 2;
  return 3;
}
