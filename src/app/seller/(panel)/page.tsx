import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Download, Phone } from "lucide-react";
import QRCode from "qrcode";
import { requireSellerPage } from "@/lib/auth";
import { creditSchedule, STATUS_LABELS } from "@/lib/credit";
import { formatAzn } from "@/lib/money";
import { cn } from "@/lib/utils";
import { buttonClass } from "@/components/ui/Button";
import { Panel } from "@/components/seller/Panel";
import { ShareActions } from "@/components/seller/ShareActions";
import { ProductLinkBuilder } from "@/components/seller/ProductLinkBuilder";
import { formatBakuDateTime, formatPhone } from "@/components/requests/format";
import { TrackLink } from "@/components/requests/TrackLink";
import { getSiteOrigin } from "@/lib/site-origin";
import {
  getSellerAccount,
  getSellerDueCalls,
  getSellerNewRequests,
  getSellerShareProducts,
  getSellerStats,
} from "@/server/queries/seller";

export const metadata: Metadata = { title: "İcmal" };

function CallButton({ phone, name }: { phone: string; name: string }) {
  return (
    <a
      href={`tel:${phone}`}
      aria-label={`${name} — zəng et`}
      className="flex size-11 shrink-0 items-center justify-center self-center border border-line-strong text-gold-deep transition-colors hover:border-gold"
    >
      <Phone size={17} strokeWidth={1.5} aria-hidden="true" />
    </a>
  );
}

function Stat({ label, value, hint }: { label: string; value: number; hint: string }) {
  return (
    <div className="min-w-0 border border-line p-3 sm:p-4">
      <p className="font-sans text-[0.6875rem] uppercase leading-snug tracking-[0.08em] text-muted">
        {label}
      </p>
      <p className="mt-1 font-display text-3xl font-light tabular-nums text-ink">{value}</p>
      <p className="mt-1 font-sans text-[0.75rem] leading-snug text-muted">{hint}</p>
    </div>
  );
}

export default async function SellerDashboardPage() {
  const session = await requireSellerPage();
  const [account, stats, fresh, due, products, origin] = await Promise.all([
    getSellerAccount(session.id),
    getSellerStats(session.id),
    getSellerNewRequests(session.id),
    getSellerDueCalls(session.id),
    getSellerShareProducts(),
    getSiteOrigin(),
  ]);
  if (!account) notFound();


  const link = `${origin}/s/${account.code}`;
  const formLink = `${origin}/muraciet/${account.code}`;
  const qr = await QRCode.toDataURL(link, {
    width: 960,
    margin: 3,
    errorCorrectionLevel: "M",
    color: { dark: "#14130f", light: "#ffffff" },
  });
  const now = new Date();

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-3xl">İcmal</h1>

      <Panel title="Kredit müraciət forması linkiniz">
        <p className="mb-3 font-sans text-sm leading-relaxed text-muted">
          Özünüz tapdığınız müştəriyə bu linki göndərin. O, qeydiyyatsız formanı doldurur və sorğu
          birbaşa sizə düşür.
        </p>
        <ShareActions url={formLink} text="Kredit müraciət forması:" label="Müraciət forması linki" />

        <details className="mt-4 border border-line">
          <summary className="cursor-pointer select-none px-4 py-3 font-sans text-sm text-ink">
            Saatı əvvəlcədən seçilmiş link
          </summary>
          <div className="border-t border-line p-4">
            <ProductLinkBuilder mode="form" baseLink={formLink} products={products} />
          </div>
        </details>
      </Panel>

      <Panel title="Mağaza linkiniz">
        <p className="mb-3 font-sans text-sm leading-relaxed text-muted">
          Bu linki sosial şəbəkələrdə paylaşın. Linkinizlə gələn müştərinin sorğusu sizə düşür
          (müştəri sonradan başqa satıcının linki ilə daxil olarsa, sorğu həmin satıcıya gedir).
        </p>
        <ShareActions url={link} text="Saatı kreditlə seçin:" label="Mağaza linki" />

        <details className="mt-4 border border-line">
          <summary className="cursor-pointer select-none px-4 py-3 font-sans text-sm text-ink">
            QR kod
          </summary>
          <div className="flex flex-col items-center gap-3 border-t border-line p-4">
            {/* eslint-disable-next-line @next/next/no-img-element -- data URL, optimizasiya lazım deyil */}
            <img
              src={qr}
              alt={`${link} ünvanının QR kodu`}
              width={240}
              height={240}
              className="h-auto w-full max-w-60"
            />
            <a
              href={qr}
              download={`saat-gallery-qr-${account.code}.png`}
              className={buttonClass("outline", "md")}
            >
              <Download size={15} strokeWidth={1.6} aria-hidden="true" />
              QR kodu yüklə
            </a>
          </div>
        </details>
      </Panel>

      {due.total > 0 && (
        <Panel title={`Bu günün və gecikmiş zənglər (${due.total})`}>
          <ul className="flex flex-col divide-y divide-line">
            {due.rows.map((r) => {
              const name = `${r.firstName} ${r.lastName}`;
              const overdue = r.nextCallAt !== null && r.nextCallAt < now;
              return (
                <li key={r.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                  <Link href={`/seller/requests/${r.id}`} className="min-w-0 flex-1">
                    <span className="block break-words font-sans text-sm text-ink">{name}</span>
                    <span className="block font-sans text-xs text-muted">
                      {formatPhone(r.phone)} · {STATUS_LABELS[r.status]}
                    </span>
                    {r.nextCallAt && (
                      <span
                        className={cn(
                          "block font-sans text-xs",
                          overdue ? "text-red-700" : "text-amber-800",
                        )}
                      >
                        {overdue ? "Gecikib: " : "Bu gün: "}
                        {formatBakuDateTime(r.nextCallAt)}
                      </span>
                    )}
                  </Link>
                  <CallButton phone={r.phone} name={name} />
                </li>
              );
            })}
          </ul>
          {due.total > due.rows.length && (
            <Link
              href="/seller/requests?due=today"
              className="link-underline mt-3 py-1 font-sans text-xs text-gold-deep"
            >
              Hamısını göstər (daha {due.total - due.rows.length})
            </Link>
          )}
        </Panel>
      )}

      <Panel
        title={`Yeni sorğular (${fresh.total})`}
        action={
          <Link
            href="/seller/requests?status=NEW"
            className="link-underline py-1 font-sans text-xs text-gold-deep"
          >
            Hamısı
          </Link>
        }
      >
        {fresh.rows.length === 0 ? (
          <p className="py-4 text-center font-sans text-sm leading-relaxed text-muted">
            Hazırda yeni sorğu yoxdur. Linkinizi paylaşın — sorğular burada görünəcək.
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {fresh.rows.map((r) => {
              const name = `${r.firstName} ${r.lastName}`;
              const plan = creditSchedule(r);
              return (
                <li key={r.id} className="flex flex-wrap gap-3 py-3 first:pt-0 last:pb-0">
                  <Link href={`/seller/requests/${r.id}`} className="min-w-0 flex-1">
                    <span className="block break-words font-sans text-sm text-ink">{name}</span>
                    <span className="block font-sans text-xs text-muted">
                      {formatPhone(r.phone)}
                    </span>
                    <span className="block break-words font-sans text-xs text-muted">
                      {r.items
                        .map(
                          (i) =>
                            `${i.brandName} ${i.modelName}${i.quantity > 1 ? ` × ${i.quantity}` : ""}`,
                        )
                        .join(", ")}
                    </span>
                    <span className="block font-sans text-xs text-ink">
                      {plan ? (
                        <>
                          Kredit · {plan.months} ay · aylıq {formatAzn(plan.monthlyQepik)}
                          {plan.lastQepik !== plan.monthlyQepik &&
                            ` (son ay ${formatAzn(plan.lastQepik)})`}
                        </>
                      ) : (
                        <>Nağd · {formatAzn(r.cashTotalQepik)}</>
                      )}
                    </span>
                    <span className="block font-sans text-[0.75rem] text-muted">
                      {r.requestNo} · {formatBakuDateTime(r.createdAt)}
                    </span>
                    {r.hasActiveDelay && (
                      <span className="mt-1 inline-block border border-red-600/40 bg-red-50 px-2 py-0.5 font-sans text-[0.75rem] text-red-700">
                        Aktiv gecikmə var
                      </span>
                    )}
                  </Link>
                  <CallButton phone={r.phone} name={name} />
                  <TrackLink
                    url={`${origin}/status/${r.trackToken}`}
                    phone={r.phone}
                    requestNo={r.requestNo}
                    className="w-full"
                  />
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      <Panel title="Statistika">
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          <Stat
            label="Link açılışı"
            value={stats.visits.total}
            hint={`30 gün: ${stats.visits.month} · bu gün: ${stats.visits.today}`}
          />
          <Stat
            label="Sorğu"
            value={stats.requests.total}
            hint={`30 gün: ${stats.requests.month}`}
          />
          <Stat
            label="Təsdiq"
            value={stats.approved.total}
            hint={`30 gün: ${stats.approved.month}`}
          />
        </div>
        <p className="mt-3 font-sans text-[0.75rem] leading-relaxed text-muted">
          Böyük rəqəm bütün dövr üzrədir. “Təsdiq” — hazırda təsdiqlənmiş və ya rəsmiləşdirilmiş
          sorğular; onun “30 gün” rəqəmi son 30 gündə göndərilmiş sorğular üzrə hesablanır.
        </p>
      </Panel>

      {products.length > 0 && (
        <Panel title="Konkret saatı paylaş">
          <p className="mb-4 font-sans text-sm leading-relaxed text-muted">
            Saatı seçin — müştəri linkə basanda birbaşa həmin saatın səhifəsi açılacaq və sizə
            yazılacaq.
          </p>
          <ProductLinkBuilder baseLink={link} products={products} />
        </Panel>
      )}
    </div>
  );
}
