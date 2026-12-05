import Link from "next/link";
import { AlertTriangle, Copy, Download, Phone, PhoneCall } from "lucide-react";
import { Pagination } from "@/components/shop/Pagination";
import { Button, buttonClass } from "@/components/ui/Button";
import { Checkbox, Input, Select } from "@/components/ui/Field";
import { creditSchedule, PAYMENT_LABELS, REQUEST_STATUSES, STATUS_LABELS } from "@/lib/credit";
import { formatAzn } from "@/lib/money";
import { getSiteOrigin } from "@/lib/site-origin";
import { cn } from "@/lib/utils";
import { filterParams, type RequestFilters } from "@/server/credit/filters";
import type { RequestList, SellerOption } from "@/server/credit/queries";
import { requestsPath, type RequestArea } from "@/server/credit/scope";
import { formatBakuDateTime, formatPhone } from "./format";
import { TrackLink } from "./TrackLink";
import { Chip, RequestStatusBadge } from "./ui";

export async function RequestListView({
  area,
  data,
  filters,
  sellers,
}: {
  area: RequestArea;
  data: RequestList;
  filters: RequestFilters;
  /** yalnız admin üçün */
  sellers?: SellerOption[];
}) {
  const base = requestsPath(area);
  const params = filterParams(filters);
  const admin = area === "admin";
  const now = Date.now();
  const origin = await getSiteOrigin();

  const withParams = (path: string, patch: Record<string, string | null>) => {
    const sp = new URLSearchParams(params);
    for (const [key, value] of Object.entries(patch)) {
      if (value === null) sp.delete(key);
      else sp.set(key, value);
    }
    const qs = sp.toString();
    return qs ? `${path}?${qs}` : path;
  };

  // Sorğu səhifəsindən eyni filtrə və səhifəyə qayıtmaq üçün
  const listQuery = withParams("", { page: data.page > 1 ? String(data.page) : null }).slice(1);
  const fromQuery = listQuery ? `?from=${encodeURIComponent(listQuery)}` : "";

  const tabs = [
    { value: null, label: "Hamısı", count: data.allCount },
    ...REQUEST_STATUSES.map((s) => ({
      value: s,
      label: STATUS_LABELS[s],
      count: data.counts[s] ?? 0,
    })),
  ];

  const hasFilters = Boolean(
    filters.q || filters.seller || filters.customer || filters.delay || filters.due,
  );

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-light">
            {admin ? "Sorğular" : "Sorğularım"}
          </h1>
          <p className="mt-1 font-sans text-xs text-muted">{data.total} sorğu</p>
        </div>
        {admin && (
          // <a>: faylı Link kimi əvvəlcədən yükləməsin
          <a
            href={withParams("/api/admin/requests-export", {})}
            className={buttonClass("outline", "sm")}
          >
            <Download size={14} strokeWidth={1.5} />
            CSV (Excel)
          </a>
        )}
      </header>

      <nav aria-label="Status üzrə" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <ul className="flex w-max gap-2 pb-1 sm:w-auto sm:flex-wrap">
          {tabs.map((tab) => {
            const active = filters.status === tab.value;
            return (
              <li key={tab.value ?? "all"}>
                <Link
                  href={withParams(base, { status: tab.value })}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex items-center gap-2 whitespace-nowrap border bg-cream px-3 py-2.5 font-sans text-xs transition-colors",
                    active
                      ? "border-gold text-gold-deep"
                      : "border-line text-muted hover:border-line-strong hover:text-ink",
                  )}
                >
                  {tab.label}
                  <span className="tabular-nums opacity-70">{tab.count}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <form
        // URL dəyişəndə sahələr yeni dəyərlərlə yenidən qurulsun
        key={JSON.stringify(params)}
        action={base}
        method="get"
        role="search"
        className={cn(
          "grid grid-cols-1 gap-3 border border-line bg-cream p-4 sm:grid-cols-2",
          admin ? "xl:grid-cols-[2fr_1fr_1fr_auto]" : "xl:grid-cols-[2fr_1fr_auto]",
        )}
      >
        {filters.status && <input type="hidden" name="status" value={filters.status} />}
        {filters.customer && <input type="hidden" name="customer" value={filters.customer} />}
        <Input
          name="q"
          type="search"
          defaultValue={filters.q}
          maxLength={80}
          placeholder="Ad, telefon və ya sorğu nömrəsi"
          aria-label="Axtarış"
          className="text-base sm:text-sm"
        />
        {admin && (
          <Select
            name="seller"
            defaultValue={filters.seller ?? ""}
            aria-label="Satıcı üzrə"
            className="text-base sm:text-sm"
          >
            <option value="">Bütün satıcılar</option>
            <option value="none">Təyin edilməyib</option>
            {sellers?.map((s) => (
              <option key={s.id} value={s.id}>
                {s.fullName}
                {s.isActive ? "" : " (deaktiv)"}
              </option>
            ))}
          </Select>
        )}
        <Select
          name="due"
          defaultValue={params.due ?? ""}
          aria-label="Zəng xatırlatması üzrə"
          className="text-base sm:text-sm"
        >
          <option value="">Zəng vaxtı: hamısı</option>
          <option value="1">Zəng vaxtı çatıb</option>
          <option value="today">Bu gün və gecikmiş zənglər</option>
        </Select>
        <div className="flex flex-wrap items-center gap-3 xl:flex-nowrap">
          <Checkbox
            id="filter-delay"
            name="delay"
            value="1"
            defaultChecked={filters.delay}
            label="Gecikməsi olanlar"
            className="mr-auto"
          />
          <Button type="submit" size="sm">
            Axtar
          </Button>
          {hasFilters && (
            <Link
              href={filters.status ? `${base}?status=${filters.status}` : base}
              className="font-sans text-xs text-muted underline hover:text-gold-deep"
            >
              Sıfırla
            </Link>
          )}
        </div>
      </form>

      {filters.customer && (
        <p className="font-sans text-xs text-muted">Yalnız seçilmiş müştərinin sorğuları.</p>
      )}

      {data.items.length === 0 ? (
        <p className="border border-line bg-cream px-4 py-14 text-center font-sans text-sm text-muted">
          {hasFilters || filters.status ? "Bu filtrə uyğun sorğu yoxdur." : "Hələ sorğu yoxdur."}
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {data.items.map((r) => {
            const first = r.items[0];
            const more = r.items.length - 1;
            const due = r.nextCallAt && r.nextCallAt.getTime() <= now;
            const plan = creditSchedule(r);
            return (
              <li
                key={r.id}
                className="relative border border-line bg-cream p-4 transition-colors hover:border-gold"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="break-words font-sans text-base font-medium leading-snug">
                      {/* bütün kart kliklənir */}
                      <Link
                        href={`${base}/${r.id}${fromQuery}`}
                        className="after:absolute after:inset-0"
                      >
                        {r.firstName} {r.lastName}
                      </Link>
                    </h2>
                    <p className="mt-1 font-sans text-xs text-muted">
                      {r.requestNo} · {formatBakuDateTime(r.createdAt)}
                    </p>
                  </div>
                  <RequestStatusBadge status={r.status} />
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 font-sans text-sm">
                    {first && (
                      <p className="break-words text-charcoal">
                        {first.brandName} {first.modelName}
                        {first.quantity > 1 ? ` × ${first.quantity}` : ""}
                        {more > 0 && <span className="text-muted"> +{more} məhsul</span>}
                      </p>
                    )}
                    <p className="mt-0.5 tabular-nums text-muted">
                      {plan ? (
                        <>
                          {formatAzn(r.creditTotalQepik)} · {plan.months} ay ×{" "}
                          {formatAzn(plan.monthlyQepik)}
                          {plan.lastQepik !== plan.monthlyQepik &&
                            ` (son ay ${formatAzn(plan.lastQepik)})`}
                        </>
                      ) : (
                        <>{formatAzn(r.cashTotalQepik)} · nağd</>
                      )}
                    </p>
                  </div>
                  <a
                    href={`tel:${r.phone}`}
                    className="relative z-10 inline-flex min-h-11 items-center gap-2 border border-line-strong px-3 font-sans text-sm tabular-nums hover:border-gold hover:text-gold-deep"
                  >
                    <Phone size={14} strokeWidth={1.5} />
                    {formatPhone(r.phone)}
                  </a>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <Chip className={plan ? undefined : "border-emerald-600/40 bg-emerald-50 text-emerald-800"}>
                    {PAYMENT_LABELS[r.paymentType]}
                  </Chip>
                  {r.viaForm && <Chip className="text-gold-deep">Forma ilə</Chip>}
                  {r.hasActiveDelay && (
                    <Chip className="border-red-600/40 bg-red-50 text-red-700">
                      <AlertTriangle size={11} /> Aktiv gecikmə
                    </Chip>
                  )}
                  {r.hasDuplicate && (
                    <Chip className="border-amber-600/40 bg-amber-50 text-amber-900">
                      <Copy size={11} /> Təkrar sorğu var
                    </Chip>
                  )}
                  {r.nextCallAt && (
                    <Chip
                      className={
                        due ? "border-red-600/40 bg-red-50 text-red-700" : "text-gold-deep"
                      }
                    >
                      <PhoneCall size={11} />
                      {due ? "Zəng vaxtı çatıb: " : "Zəng: "}
                      {formatBakuDateTime(r.nextCallAt)}
                    </Chip>
                  )}
                  {admin &&
                    (r.sellerName ? (
                      <Chip>Satıcı: {r.sellerName}</Chip>
                    ) : (
                      <Chip className="border-gold text-gold-deep">Təyin edilməyib</Chip>
                    ))}
                </div>

                <TrackLink
                  url={`${origin}/status/${r.trackToken}`}
                  phone={r.phone}
                  requestNo={r.requestNo}
                  className="mt-3 border-t border-line pt-3"
                />
              </li>
            );
          })}
        </ul>
      )}

      <Pagination
        page={data.page}
        totalPages={data.totalPages}
        pathname={base}
        searchParams={params}
      />
    </div>
  );
}
