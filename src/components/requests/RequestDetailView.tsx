import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Phone } from "lucide-react";
import type { ActorKind } from "@prisma/client";
import { buttonClass } from "@/components/ui/Button";
import { creditSchedule, PAYMENT_LABELS, RELATION_LABELS, STATUS_LABELS } from "@/lib/credit";
import { formatAzn } from "@/lib/money";
import { getSiteOrigin } from "@/lib/site-origin";
import type { RequestDetail, SellerOption } from "@/server/credit/queries";
import { OPEN_STATUSES, requestsPath, type Viewer } from "@/server/credit/scope";
import { AssignForm } from "./AssignForm";
import { DeleteRequestForm } from "./DeleteRequestForm";
import { formatBakuDateTime, formatPhone } from "./format";
import { IdDocuments } from "./IdDocuments";
import { NoteForm } from "./NoteForm";
import { StatusForm } from "./StatusForm";
import { TrackLink } from "./TrackLink";
import { Alert, Card, RequestStatusBadge } from "./ui";

const ACTOR_LABELS: Record<ActorKind, string> = {
  CUSTOMER: "Müştəri",
  SELLER: "Satıcı",
  ADMIN: "Admin",
  SYSTEM: "Sistem",
};

export async function RequestDetailView({
  viewer,
  request,
  sellers,
  backHref,
}: {
  viewer: Viewer;
  request: RequestDetail;
  /** yalnız admin üçün */
  sellers?: SellerOption[];
  /** filtr və səhifəsi saxlanmış siyahı ünvanı */
  backHref?: string;
}) {
  const base = requestsPath(viewer.area);
  const admin = viewer.area === "admin";
  const canWrite = viewer.area === "seller" || viewer.canWrite;
  const canDocuments = viewer.area === "seller" || viewer.canDocuments;
  const canDelete = viewer.area === "admin" && viewer.canWrite && viewer.canDocuments;
  const plan = creditSchedule(request);
  const cash = request.paymentType === "CASH";
  const trackUrl = `${await getSiteOrigin()}/status/${request.trackToken}`;
  const fullName = `${request.firstName} ${request.lastName}`;
  const due = request.nextCallAt && request.nextCallAt.getTime() <= Date.now();
  const { items: duplicates, hasHidden } = request.duplicates;

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <Link
        href={backHref ?? base}
        className="inline-flex w-fit items-center gap-2 py-1 font-sans text-[0.75rem] uppercase tracking-[0.16em] text-muted transition-colors hover:text-gold-deep"
      >
        <ArrowLeft size={13} strokeWidth={1.5} />
        Sorğular
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="break-words font-display text-3xl font-light">{fullName}</h1>
          <p className="mt-1.5 font-sans text-xs text-muted">
            {request.requestNo} · {formatBakuDateTime(request.createdAt)} ·{" "}
            {PAYMENT_LABELS[request.paymentType]}
          </p>
        </div>
        <RequestStatusBadge status={request.status} />
      </header>

      {request.hasActiveDelay && (
        <Alert tone="danger">
          <strong>Diqqət:</strong> müştəri aktiv gecikməsi olduğunu bildirib.
        </Alert>
      )}

      {(duplicates.length > 0 || hasHidden) && (
        <Alert tone="warn">
          <strong>Bu müştərinin / nömrənin başqa sorğusu da var.</strong>
          {duplicates.length > 0 && (
            <ul className="mt-2 flex flex-col gap-1.5">
              {duplicates.map((d) => (
                <li key={d.id}>
                  <Link href={`${base}/${d.id}`} className="underline">
                    {d.requestNo}
                  </Link>{" "}
                  — {d.firstName} {d.lastName}, {STATUS_LABELS[d.status]},{" "}
                  {formatBakuDateTime(d.createdAt)}
                  {admin && ` · ${d.sellerName ?? "Təyin edilməyib"}`}
                </li>
              ))}
            </ul>
          )}
          {hasHidden && (
            <p className="mt-2">
              Sizə aid olmayan sorğu da mövcuddur. Dəqiqləşdirmək üçün adminə müraciət edin.
            </p>
          )}
        </Alert>
      )}

      {request.closeReason && (
        <Alert tone="info">
          <strong>{STATUS_LABELS[request.status]}. Səbəb:</strong>{" "}
          <span className="whitespace-pre-line break-words">{request.closeReason}</span>
        </Alert>
      )}

      {request.nextCallAt && (
        <Alert tone={due ? "warn" : "info"}>
          <strong>{due ? "Zəng vaxtı çatıb:" : "Yenidən zəng:"}</strong>{" "}
          {formatBakuDateTime(request.nextCallAt)}
        </Alert>
      )}

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          <Card title="Müştəri">
            <a href={`tel:${request.phone}`} className={buttonClass("primary", "lg", "w-full px-4")}>
              <Phone size={16} strokeWidth={1.5} />
              <span className="tabular-nums tracking-wide">{formatPhone(request.phone)}</span>
            </a>
            {canWrite && (
              // Telefonda formalar aşağıdadır — zəngdən sonra birbaşa keçid
              <a
                href="#request-actions"
                className={buttonClass("outline", "md", "mt-3 w-full xl:hidden")}
              >
                Zəngin nəticəsini yaz
              </a>
            )}
            <dl className="mt-5 flex flex-col gap-3 font-sans text-sm">
              <Row label="Alış növü">{PAYMENT_LABELS[request.paymentType]}</Row>
              <Row label="Ad, soyad">{fullName}</Row>
              <Row label="Ünvan">{request.address}</Row>
              <Row label="Hesab">
                {request.customer ? (
                  <>
                    {request.customer.fullName} ·{" "}
                    <a href={`tel:${request.customer.phone}`} className="underline">
                      {formatPhone(request.customer.phone)}
                    </a>
                    {!request.customer.isActive && " (hesab deaktivdir)"}
                  </>
                ) : (
                  "Hesabsız — satıcının müraciət forması ilə göndərilib"
                )}
              </Row>
              {!cash && (
                <Row label="Aktiv gecikmə">
                  <span className={request.hasActiveDelay ? "font-medium text-red-700" : undefined}>
                    {request.hasActiveDelay ? "Bəli" : "Xeyr"}
                  </span>
                </Row>
              )}
              <Row label="Məlumatların emalına razılıq">
                {formatBakuDateTime(request.consentAt)}
              </Row>
              {admin && (
                <Row label="Satıcı">
                  {request.seller ? (
                    <>
                      {request.seller.fullName}
                      {!request.seller.isActive && " (deaktiv)"}
                      {request.seller.phone && (
                        <>
                          {" · "}
                          <a href={`tel:${request.seller.phone}`} className="underline">
                            {formatPhone(request.seller.phone)}
                          </a>
                        </>
                      )}
                    </>
                  ) : (
                    "Təyin edilməyib"
                  )}
                </Row>
              )}
            </dl>
          </Card>

          {!cash && (
          <Card title="Əlavə əlaqə nömrələri">
            <ul className="flex flex-col gap-3">
              {request.contacts.map((c) => (
                <li
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-3 border-b border-line/60 pb-3 last:border-0 last:pb-0"
                >
                  <div className="min-w-0 font-sans text-sm">
                    <p className="break-words">{c.name}</p>
                    <p className="mt-0.5 text-xs text-muted">{RELATION_LABELS[c.relation]}</p>
                  </div>
                  <a
                    href={`tel:${c.phone}`}
                    className="inline-flex min-h-11 items-center gap-2 border border-line-strong px-3 font-sans text-sm tabular-nums hover:border-gold hover:text-gold-deep"
                  >
                    <Phone size={14} strokeWidth={1.5} />
                    {formatPhone(c.phone)}
                  </a>
                </li>
              ))}
            </ul>
          </Card>

          )}

          {!cash && (
            <Card title="Şəxsiyyət vəsiqəsi">
              {canDocuments ? (
                <IdDocuments key={request.id} requestId={request.id} />
              ) : (
                <p className="font-sans text-sm text-muted">
                  Vəsiqəyə baxmaq üçün icazəniz yoxdur.
                </p>
              )}
            </Card>
          )}

          <Card title="Seçilmiş saatlar">
            <ul className="flex flex-col gap-4">
              {request.items.map((item) => (
                <li key={item.id} className="flex gap-3 border-b border-line/60 pb-4 last:border-0">
                  <div className="relative h-20 w-16 shrink-0 overflow-hidden bg-sand">
                    {item.imageUrl && (
                      <Image
                        src={item.imageUrl}
                        alt={item.modelName}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0 font-sans text-sm">
                    <p className="text-[0.6875rem] uppercase tracking-wider text-muted">
                      {item.brandName}
                    </p>
                    <Link
                      href={`/product/${item.slug}`}
                      target="_blank"
                      className="break-words hover:text-gold-deep"
                    >
                      {item.modelName}
                    </Link>
                    {!cash && (
                      <p className="mt-1 tabular-nums text-charcoal">
                        Kredit: {formatAzn(item.creditPriceQepik)} × {item.quantity}
                      </p>
                    )}
                    <p className={cash ? "mt-1 tabular-nums text-charcoal" : "tabular-nums text-muted"}>
                      Nağd: {formatAzn(item.cashPriceQepik)} × {item.quantity}
                    </p>
                  </div>
                </li>
              ))}
            </ul>

            <dl className="mt-4 flex flex-col gap-2.5 border-t border-line pt-4 font-sans text-sm">
              <Total
                label="Nağd qiymət (cəmi)"
                value={formatAzn(request.cashTotalQepik)}
                strong={cash}
              />
              {plan && (
                <>
                  <Total label="Kredit qiyməti (cəmi)" value={formatAzn(request.creditTotalQepik)} />
                  <Total label="Müddət" value={`${plan.months} ay`} />
                  <Total label="Aylıq ödəniş" value={formatAzn(plan.monthlyQepik)} strong />
                  {plan.lastQepik !== plan.monthlyQepik && (
                    <Total label="Sonuncu ay" value={formatAzn(plan.lastQepik)} />
                  )}
                </>
              )}
            </dl>
          </Card>
        </div>

        <div id="request-actions" className="flex min-w-0 scroll-mt-20 flex-col gap-5">
          <Card title="Müştəri üçün status linki">
            <p className="mb-3 font-sans text-sm leading-relaxed text-muted">
              Müştəri bu linkdən sifarişinin vəziyyətinə girişsiz baxır.
            </p>
            <TrackLink url={trackUrl} phone={request.phone} requestNo={request.requestNo} showUrl />
          </Card>

          {canWrite && (
            <>
              <Card title="Status">
                <StatusForm
                  key={request.id}
                  area={viewer.area}
                  requestId={request.id}
                  current={request.status}
                />
              </Card>
              <Card title="Qeyd və xatırlatma">
                <NoteForm
                  key={request.id}
                  area={viewer.area}
                  requestId={request.id}
                  hasReminder={Boolean(request.nextCallAt)}
                  closed={!OPEN_STATUSES.includes(request.status)}
                />
              </Card>
              {admin && sellers && (
                <Card title="Satıcı təyinatı">
                  <AssignForm
                    key={request.id}
                    requestId={request.id}
                    current={request.sellerId}
                    sellers={sellers}
                  />
                </Card>
              )}
            </>
          )}

          <Card title="Tarixçə">
            {request.events.length === 0 ? (
              <p className="font-sans text-sm text-muted">Hələ qeyd yoxdur.</p>
            ) : (
              <ol className="flex flex-col gap-4">
                {request.events.map((e) => (
                  <li key={e.id} className="border-l-2 border-gold-soft pl-3 font-sans text-sm">
                    <p className="text-ink">{eventTitle(e)}</p>
                    {e.note && (
                      <p className="mt-1 whitespace-pre-line break-words text-charcoal">{e.note}</p>
                    )}
                    <p className="mt-1 text-xs text-muted">
                      {formatBakuDateTime(e.createdAt)} ·{" "}
                      {e.actorName
                        ? `${ACTOR_LABELS[e.actorKind]}: ${e.actorName}`
                        : "Başqa satıcı"}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </Card>

          {canDelete && (
            <Card title="Sorğunun silinməsi">
              <DeleteRequestForm
                key={request.id}
                requestId={request.id}
                requestNo={request.requestNo}
              />
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function eventTitle({ type, status }: RequestDetail["events"][number]) {
  switch (type) {
    case "CREATED":
      return "Sorğu göndərildi";
    case "STATUS":
      return status ? `Status: ${STATUS_LABELS[status]}` : "Status dəyişdi";
    case "NOTE":
      return "Qeyd";
    case "ASSIGNED":
      return "Satıcı təyinatı";
    case "DOCUMENT_VIEW":
      return "Sənədə baxıldı";
  }
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 border-b border-line/60 pb-3 last:border-0 last:pb-0">
      <dt className="label-muted">{label}</dt>
      <dd className="break-words text-ink">{children}</dd>
    </div>
  );
}

function Total({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className={`tabular-nums ${strong ? "text-base font-medium text-gold-deep" : ""}`}>
        {value}
      </dd>
    </div>
  );
}
