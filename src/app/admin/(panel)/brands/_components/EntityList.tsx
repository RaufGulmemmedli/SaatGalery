import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ConfirmSubmit } from "@/components/admin/AdminUI";
import { t } from "@/lib/i18n";
import { isSafeImageUrl } from "@/app/admin/(panel)/products/_lib/price";

/** Telefonda da sığan siyahı (cədvəl yerinə): məzmun solda, əməliyyatlar sağda. */
export function EntityList({ empty, children }: { empty: string; children: ReactNode[] }) {
  if (children.length === 0) {
    return <p className="py-10 text-center font-sans text-sm text-muted">{empty}</p>;
  }
  return <ul className="divide-y divide-line">{children}</ul>;
}

export function EntityItem({
  title,
  sub,
  badges,
  image,
  editHref,
  deleteAction,
  id,
  confirmMessage,
  note,
}: {
  title: ReactNode;
  sub?: ReactNode;
  badges?: ReactNode;
  image?: string | null;
  editHref?: string;
  deleteAction?: (form: FormData) => Promise<void>;
  id: string;
  confirmMessage?: string;
  /** Sətrin altında izah (məs. niyə silmək olmur) */
  note?: string;
}) {
  return (
    <li className="flex flex-wrap items-center gap-3 py-3.5 first:pt-0 last:pb-0">
      {image && isSafeImageUrl(image) && (
        <div className="relative size-12 shrink-0 overflow-hidden bg-sand">
          <Image src={image} alt="" fill unoptimized sizes="48px" className="object-contain" />
        </div>
      )}
      <div className="min-w-0 flex-1 basis-40">
        <p className="break-words font-sans text-sm text-ink">{title}</p>
        {sub && <p className="mt-0.5 break-words font-sans text-[0.75rem] text-muted">{sub}</p>}
        {badges && <div className="mt-1.5 flex flex-wrap gap-1">{badges}</div>}
        {note && <p className="mt-1 font-sans text-[0.75rem] text-muted">{note}</p>}
      </div>
      <div className="ml-auto flex items-center gap-3">
        {editHref && (
          <Link
            href={editHref}
            className="py-2 font-sans text-[0.6875rem] uppercase tracking-wider text-muted hover:text-gold-deep"
          >
            {t.common.edit}
          </Link>
        )}
        {deleteAction && (
          <form action={deleteAction}>
            <input type="hidden" name="id" value={id} />
            <ConfirmSubmit message={confirmMessage ?? "Silinsin? Əməliyyat geri qaytarılmır."}>
              {t.common.delete}
            </ConfirmSubmit>
          </form>
        )}
      </div>
    </li>
  );
}
