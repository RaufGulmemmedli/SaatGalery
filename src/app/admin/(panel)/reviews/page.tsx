import { AdminCard, AdminTable, ConfirmSubmit, Notice, Td, Tr } from "@/components/admin/AdminUI";
import { SubmitButton } from "@/components/admin/AdminUI";
import { Badge, Stars } from "@/components/ui/Primitives";
import { listAdminReviews } from "@/server/queries/admin";
import { deleteReview, setReviewApproval } from "@/server/actions/admin";
import { getSession, can } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { t } from "@/lib/i18n";

export const dynamic = "force-dynamic";
export const metadata = { title: t.admin.reviews.title };

export default async function AdminReviewsPage() {
  const [reviews, user] = await Promise.all([listAdminReviews(), getSession()]);
  const canWrite = can(user?.role, "review.write");
  const canDelete = can(user?.role, "content.delete");

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-3xl font-light">{t.admin.reviews.title}</h1>

      <Notice tone="warn">{t.admin.reviews.notice}</Notice>

      <AdminCard>
        <AdminTable
          head={[
            t.admin.reviews.author,
            t.admin.reviews.product,
            t.admin.reviews.rating,
            t.admin.reviews.body,
            "",
            "",
          ]}
          empty={t.admin.reviews.empty}
        >
          {reviews.map((r) => (
            <Tr key={r.id}>
              <Td>
                {r.authorName}
                <span className="mt-0.5 block font-sans text-[10px] text-muted">
                  {r.city ? `${r.city} · ` : ""}
                  {formatDate(r.createdAt)}
                </span>
              </Td>
              <Td className="text-muted">
                {r.product ? `${r.product.brand.name} ${r.product.model}` : "—"}
              </Td>
              <Td>
                <Stars rating={r.rating} />
              </Td>
              <Td className="max-w-sm">
                <span className="line-clamp-3 text-xs leading-relaxed text-muted">{r.body}</span>
              </Td>
              <Td>
                {r.isApproved ? (
                  <Badge tone="success">{t.admin.reviews.approved}</Badge>
                ) : (
                  <Badge tone="muted">{t.admin.reviews.waiting}</Badge>
                )}
              </Td>
              <Td className="text-right">
                <span className="flex items-center justify-end gap-3">
                  {canWrite && (
                    <form action={setReviewApproval}>
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="approve" value={r.isApproved ? "0" : "1"} />
                      <SubmitButton variant="outline" size="sm">
                        {r.isApproved ? t.admin.reviews.unapprove : t.admin.reviews.approve}
                      </SubmitButton>
                    </form>
                  )}
                  {canDelete && (
                    <form action={deleteReview}>
                      <input type="hidden" name="id" value={r.id} />
                      <ConfirmSubmit message={t.admin.products.deleteConfirm}>
                        {t.common.delete}
                      </ConfirmSubmit>
                    </form>
                  )}
                </span>
              </Td>
            </Tr>
          ))}
        </AdminTable>
      </AdminCard>
    </div>
  );
}
