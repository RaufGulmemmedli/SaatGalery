import { RequestListView } from "@/components/requests/RequestListView";
import { requireSellerPage } from "@/lib/auth";
import { flattenSearchParams, type RawSearchParams } from "@/lib/searchParams";
import { parseRequestFilters } from "@/server/credit/filters";
import { listRequests } from "@/server/credit/queries";
import { sellerViewer } from "@/server/credit/scope";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sorğularım" };

export default async function SellerRequestsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const viewer = sellerViewer(await requireSellerPage());
  const filters = parseRequestFilters(flattenSearchParams(await searchParams), viewer);
  const data = await listRequests(viewer, filters);

  return <RequestListView area="seller" data={data} filters={filters} />;
}
