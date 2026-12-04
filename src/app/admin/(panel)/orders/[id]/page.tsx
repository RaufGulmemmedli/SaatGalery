import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AdminCard, AdminTable, StatusPill, Td, Tr } from "@/components/admin/AdminUI";
import { OrderStatusForm } from "@/components/admin/OrderStatusForm";
import { getAdminOrder } from "@/server/queries/admin";
import { getSession, can } from "@/lib/auth";
import { formatAzn } from "@/lib/money";
import { formatDateTime } from "@/lib/utils";
import { t } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = await getAdminOrder(id);
  if (!order) notFound();

  const user = await getSession();

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/admin/orders"
        className="inline-flex w-fit items-center gap-2 font-sans text-[11px] uppercase tracking-[0.16em] text-muted transition-colors hover:text-gold-deep"
      >
        <ArrowLeft size={13} strokeWidth={1.5} />
        {t.admin.orders.title}
      </Link>

      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-light">
            {t.admin.orders.detailTitle(order.orderNo)}
          </h1>
          <p className="mt-1.5 font-sans text-xs text-muted">{formatDateTime(order.createdAt)}</p>
        </div>
        <StatusPill status={order.status} label={t.orderStatus[order.status]} />
      </header>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.5fr_1fr]">
        <AdminCard title={t.admin.orders.items}>
          <AdminTable head={["", t.admin.products.model, t.admin.products.price, "Say", "Cəm"]}>
            {order.items.map((item) => (
              <Tr key={item.id}>
                <Td className="w-14">
                  <div className="relative h-14 w-11 overflow-hidden bg-sand">
                    {item.imageUrl && (
                      <Image
                        src={item.imageUrl}
                        alt={item.modelName}
                        fill
                        sizes="44px"
                        className="object-cover"
                      />
                    )}
                  </div>
                </Td>
                <Td>
                  <Link href={`/product/${item.slug}`} target="_blank" className="hover:text-gold-deep">
                    <span className="block text-[10px] uppercase tracking-wider text-muted">
                      {item.brandName}
                    </span>
                    {item.modelName}
                  </Link>
                </Td>
                <Td className="tabular-nums">{formatAzn(item.priceQepik)}</Td>
                <Td className="tabular-nums">{item.quantity}</Td>
                <Td className="tabular-nums">{formatAzn(item.lineQepik)}</Td>
              </Tr>
            ))}
          </AdminTable>

          <dl className="mt-6 flex flex-col gap-2.5 border-t border-line pt-5 font-sans text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">{t.cart.subtotal}</dt>
              <dd className="tabular-nums">{formatAzn(order.subtotalQepik)}</dd>
            </div>
            {order.discountQepik > 0 && (
              <div className="flex justify-between">
                <dt className="text-muted">
                  {t.cart.discount}
                  {order.discountCode && ` (${order.discountCode})`}
                </dt>
                <dd className="tabular-nums text-emerald-700">
                  −{formatAzn(order.discountQepik)}
                </dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-muted">{t.cart.delivery}</dt>
              <dd className="tabular-nums">
                {order.deliveryFeeQepik === 0
                  ? t.cart.deliveryFree
                  : formatAzn(order.deliveryFeeQepik)}
              </dd>
            </div>
            <div className="mt-2 flex justify-between border-t border-line pt-4 text-base">
              <dt className="uppercase tracking-[0.14em]">{t.cart.total}</dt>
              <dd className="tabular-nums text-gold-deep">{formatAzn(order.totalQepik)}</dd>
            </div>
          </dl>
        </AdminCard>

        <div className="flex flex-col gap-6">
          <AdminCard title={t.admin.orders.customerInfo}>
            <dl className="flex flex-col gap-3 font-sans text-sm">
              <Row label={t.checkout.fullName} value={order.fullName} />
              <Row label={t.checkout.phone} value={order.phone} href={`tel:${order.phone}`} />
              {order.email && (
                <Row label={t.checkout.email} value={order.email} href={`mailto:${order.email}`} />
              )}
              <Row label={t.checkout.city} value={order.city} />
              <Row label={t.checkout.address} value={order.address} />
              {order.notes && <Row label={t.checkout.notes} value={order.notes} />}
              <Row label={t.admin.orders.payment} value={t.paymentMethod[order.paymentMethod]} />
              <Row label="Ödəniş statusu" value={t.paymentStatus[order.paymentStatus]} />
            </dl>
          </AdminCard>

          {can(user?.role, "order.write") && (
            <AdminCard title={t.admin.orders.status}>
              <OrderStatusForm orderId={order.id} current={order.status} />
            </AdminCard>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, href }: { label: string; value: string; href?: string }) {
  return (
    <div className="flex flex-col gap-1 border-b border-line/60 pb-3 last:border-0">
      <dt className="label-muted">{label}</dt>
      <dd className="text-ink">
        {href ? (
          <a href={href} className="link-underline hover:text-gold-deep">
            {value}
          </a>
        ) : (
          value
        )}
      </dd>
    </div>
  );
}
