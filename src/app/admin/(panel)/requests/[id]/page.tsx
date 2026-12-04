import { notFound, redirect } from "next/navigation";
import { RequestDetailView } from "@/components/requests/RequestDetailView";
import { Alert } from "@/components/requests/ui";
import { can, getSession } from "@/lib/auth";
import { flattenSearchParams, type RawSearchParams } from "@/lib/searchParams";
import { listBackHref } from "@/server/credit/filters";
import { getRequestDetail, listSellerOptions } from "@/server/credit/queries";
import { adminViewer } from "@/server/credit/scope";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sorğu" };

export default async function AdminRequestPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<RawSearchParams>;
}) {
  const user = await getSession();
  if (!user) redirect("/admin/login?expired=1");
  if (!can(user.role, "request.read")) {
    return <Alert tone="warn">Sorğulara baxmaq üçün icazəniz yoxdur.</Alert>;
  }

  const viewer = adminViewer(user);
  const { id } = await params;
  const [request, sellers] = await Promise.all([
    getRequestDetail(viewer, id),
    listSellerOptions(),
  ]);
  if (!request) notFound();

  const { from } = flattenSearchParams(await searchParams);

  return (
    <RequestDetailView
      viewer={viewer}
      request={request}
      sellers={sellers}
      backHref={listBackHref(from, viewer)}
    />
  );
}
