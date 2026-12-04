import { notFound } from "next/navigation";
import { RequestDetailView } from "@/components/requests/RequestDetailView";
import { requireSellerPage } from "@/lib/auth";
import { flattenSearchParams, type RawSearchParams } from "@/lib/searchParams";
import { listBackHref } from "@/server/credit/filters";
import { getRequestDetail } from "@/server/credit/queries";
import { sellerViewer } from "@/server/credit/scope";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sorğu" };

export default async function SellerRequestPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<RawSearchParams>;
}) {
  const viewer = sellerViewer(await requireSellerPage());
  const { id } = await params;
  // Başqa satıcının sorğusu "tapılmadı" kimi qaytarılır
  const request = await getRequestDetail(viewer, id);
  if (!request) notFound();

  const { from } = flattenSearchParams(await searchParams);

  return (
    <RequestDetailView viewer={viewer} request={request} backHref={listBackHref(from, viewer)} />
  );
}
