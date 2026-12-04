import { redirect } from "next/navigation";
import { RequestListView } from "@/components/requests/RequestListView";
import { Alert } from "@/components/requests/ui";
import { can, getSession } from "@/lib/auth";
import { flattenSearchParams, type RawSearchParams } from "@/lib/searchParams";
import { parseRequestFilters } from "@/server/credit/filters";
import { listRequests, listSellerOptions } from "@/server/credit/queries";
import { adminViewer } from "@/server/credit/scope";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sorğular" };

export default async function AdminRequestsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const user = await getSession();
  if (!user) redirect("/admin/login?expired=1");
  if (!can(user.role, "request.read")) {
    return <Alert tone="warn">Sorğulara baxmaq üçün icazəniz yoxdur.</Alert>;
  }

  const viewer = adminViewer(user);
  const query = flattenSearchParams(await searchParams);
  const filters = parseRequestFilters(query, viewer);
  const [data, sellers] = await Promise.all([listRequests(viewer, filters), listSellerOptions()]);

  return (
    <div className="flex min-w-0 flex-col gap-5">
      {query.deleted === "1" && (
        <Alert tone="info">Sorğu və vəsiqə faylları həmişəlik silindi.</Alert>
      )}
      <RequestListView area="admin" data={data} filters={filters} sellers={sellers} />
    </div>
  );
}
